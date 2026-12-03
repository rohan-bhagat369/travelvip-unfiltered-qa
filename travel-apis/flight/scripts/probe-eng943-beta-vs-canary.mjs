/**
 * ENG-943 — airport search: canary (new) vs beta (current), service by service.
 *
 *   node travel-apis/flight/scripts/probe-eng943-beta-vs-canary.mjs [--partners smt,tvs] [--phases count,query,neg,schema]
 *
 * Services: Parking, Porter, Meet & Greet, Lounge, Fast Track, Flights search, Flights v2 search, JSP flights search.
 * Output: travel-apis/flight/reports/eng943-beta-vs-canary/{summary.json, results.json, missing-*.csv}
 */
import fs from 'fs';
import path from 'path';
import {
  SERVICES, ENVS, guestAuth, rawGet, search, codeOf, nameOf, cityOf, countryOf, codes, topStr, pool,
} from './lib-eng943-compare.mjs';

const args = process.argv.slice(2);
const argv = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const PARTNERS = (argv('partners', 'smt,tvs')).split(',');
const PHASES = new Set((argv('phases', 'count,query,neg,schema')).split(','));
const ONLY = argv('services', '') ? argv('services').split(',') : Object.keys(SERVICES);
const OUT_DIR = path.join('travel-apis', 'flight', 'reports', 'eng943-beta-vs-canary');
const CONC = Number(process.env.CONC || 6);
fs.mkdirSync(OUT_DIR, { recursive: true });

const results = []; // every comparison row
const counters = {};
function add(row) {
  results.push(row);
  const k = `${row.phase}:${row.status}`;
  counters[k] = (counters[k] || 0) + 1;
}

/* ───────────────────────── helpers ───────────────────────── */
const HIDDEN_COUNTRY = /^(syria|syrian arab republic|israel|lebanon)$/i;
const HIDDEN_CC = new Set(['SY', 'IL', 'LB']);
const RAIL = /railway|railroad|rail\s+station|train\s+station|bus\s+station|bus\s+terminal|bahnhof|\bhbf\b|\brail\b|\bstation\b(?!.*(air|field|base))/i;
const CLOSED = /\bclosed\b|\bformer(ly)?\b|abandoned|decommission|disused|defunct|\(closed\)/i;

function hiddenReason(e) {
  const c = String(e.country || '');
  const cc = String(e.countryCode || '').toUpperCase();
  if (HIDDEN_COUNTRY.test(c) || HIDDEN_CC.has(cc)) return 'Syria/Israel/Lebanon (expected hidden)';
  const n = `${nameOf(e)} ${cityOf(e)}`;
  if (RAIL.test(n)) return 'Railway/bus station by name (expected hidden)';
  if (CLOSED.test(n)) return 'Closed airport by name (expected hidden)';
  return null;
}

async function crawl(env, partner, svc, { perpage = 500, maxPages = 60 } = {}) {
  const map = new Map();
  let raw = 0;
  let pages = 0;
  let http = 200;
  let apiTotal = null;
  for (let p = 0; p < maxPages; p += 1) {
    const r = await search(env, partner, svc, '', p, perpage);
    http = r.http;
    if (apiTotal == null && r.total != null) apiTotal = Number(r.total);
    if (!r.hits.length) break;
    pages += 1;
    raw += r.hits.length;
    let fresh = 0;
    for (const h of r.hits) {
      const c = codeOf(h);
      if (!c) continue;
      if (!map.has(c)) { map.set(c, h); fresh += 1; }
    }
    if (fresh === 0) break; // server repeating a page
    if (r.hits.length < perpage && apiTotal != null && map.size >= apiTotal) break;
  }
  return { map, raw, pages, http, apiTotal };
}

const slim = (h) => ({ code: codeOf(h), name: nameOf(h), city: cityOf(h), country: countryOf(h), countryCode: h.countryCode || null });

/* ───────────────────────── phase 1 : COUNT / MISSING ───────────────────────── */
async function phaseCount(partner) {
  const summary = [];
  for (const svc of ONLY) {
    const [beta, canary] = await Promise.all([crawl('beta', partner, svc), crawl('canary', partner, svc)]);
    const b = beta.map; const c = canary.map;
    const missing = [...b.keys()].filter((k) => !c.has(k)); // in beta, not in canary
    const extra = [...c.keys()].filter((k) => !b.has(k)); // in canary, not in beta
    const missingRows = missing.map((k) => {
      const e = slim(b.get(k));
      const why = hiddenReason(b.get(k));
      return { ...e, reason: why || 'UNEXPLAINED — please confirm' };
    });
    const unexplained = missingRows.filter((r) => r.reason.startsWith('UNEXPLAINED'));
    const extraRows = extra.map((k) => slim(c.get(k)));

    // data differences on airports present on both
    const nameDiffs = [];
    for (const [k, be] of b) {
      const ce = c.get(k);
      if (!ce) continue;
      const bn = nameOf(be).trim().toLowerCase();
      const cn = nameOf(ce).trim().toLowerCase();
      const bcity = cityOf(be).trim().toLowerCase();
      const ccity = cityOf(ce).trim().toLowerCase();
      const bco = countryOf(be).trim().toLowerCase();
      const cco = countryOf(ce).trim().toLowerCase();
      if ((bn && cn && bn !== cn) || (bcity && ccity && bcity !== ccity) || (bco && cco && bco !== cco)) {
        nameDiffs.push({ code: k, beta: `${nameOf(be)} | ${cityOf(be)} | ${countryOf(be)}`, canary: `${nameOf(ce)} | ${cityOf(ce)} | ${countryOf(ce)}` });
      }
    }

    // within-list duplicates / unusable entries on canary
    const emptyName = [...c.values()].filter((h) => !nameOf(h).trim()).length;
    const badCode = [...c.keys()].filter((k) => !/^[A-Z0-9]{3,4}$/.test(k));

    const pct = b.size ? (((c.size - b.size) / b.size) * 100).toFixed(1) : 'n/a';
    const statusCount = beta.http >= 500 || canary.http >= 500 ? 'BUG'
      : (unexplained.length === 0 && Math.abs(c.size - b.size) <= 0 ? 'PASS'
        : (unexplained.length === 0 ? 'EXPECTED-DIFF' : 'REVIEW'));

    const row = {
      phase: 'count', partner, service: svc, label: SERVICES[svc].label,
      status: statusCount,
      beta: { total: b.size, rawEntries: beta.raw, apiTotal: beta.apiTotal, pages: beta.pages },
      canary: { total: c.size, rawEntries: canary.raw, apiTotal: canary.apiTotal, pages: canary.pages },
      deltaPct: pct,
      missingOnCanary: missingRows.length,
      missingExpected: missingRows.length - unexplained.length,
      missingUnexplained: unexplained.length,
      extraOnCanary: extraRows.length,
      nameCityCountryDiffs: nameDiffs.length,
      canaryEmptyName: emptyName,
      canaryBadCode: badCode.length,
    };
    add(row);
    summary.push(row);

    const csv = ['code,name,city,country,reason',
      ...missingRows.map((r) => [r.code, r.name, r.city, r.country, r.reason].map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    fs.writeFileSync(path.join(OUT_DIR, `missing-on-canary-${partner}-${svc}.csv`), csv);
    const csv2 = ['code,name,city,country',
      ...extraRows.map((r) => [r.code, r.name, r.city, r.country].map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    fs.writeFileSync(path.join(OUT_DIR, `extra-on-canary-${partner}-${svc}.csv`), csv2);
    fs.writeFileSync(path.join(OUT_DIR, `name-diffs-${partner}-${svc}.json`), JSON.stringify(nameDiffs, null, 2));
    console.log(`[count][${partner}] ${svc}: beta=${b.size} canary=${c.size} missing=${missingRows.length} (unexplained ${unexplained.length}) extra=${extraRows.length} nameDiffs=${nameDiffs.length}`);
  }
  return summary;
}

/* ───────────────────────── phase 2 : QUERIES ───────────────────────── */
const QUERIES = [
  // IATA codes
  ...['DEL', 'BOM', 'BLR', 'MAA', 'HYD', 'CCU', 'PNQ', 'GOI', 'AMD', 'COK', 'JAI', 'LKO', 'DXB', 'AUH', 'LHR', 'JFK', 'SIN', 'BKK', 'CDG', 'FRA', 'HND', 'SYD', 'DOH', 'IST', 'LAX'].map((q) => ({ cat: 'code', q })),
  ...['del', 'bom', 'Del', ' BOM ', 'dxb', 'lhr'].map((q) => ({ cat: 'code-case/space', q })),
  // cities / countries / names
  ...['mumbai', 'delhi', 'new delhi', 'bangalore', 'bengaluru', 'chennai', 'madras', 'kolkata', 'hyderabad', 'pune', 'goa', 'jaipur', 'dubai', 'abu dhabi', 'london', 'paris', 'new york', 'singapore', 'bangkok', 'tokyo', 'frankfurt', 'sydney', 'istanbul'].map((q) => ({ cat: 'city', q })),
  ...['india', 'united arab emirates', 'united kingdom', 'singapore airport', 'thailand', 'japan'].map((q) => ({ cat: 'country', q })),
  ...['heathrow', 'changi', 'kempegowda', 'chhatrapati', 'indira gandhi', 'dubai international', 'schiphol', 'charles de gaulle'].map((q) => ({ cat: 'airport-name', q })),
  // typos
  ...['mumbay', 'chenai', 'bangalor', 'benglor', 'banglor', 'hyderbad', 'kolkatta', 'ahmedabd', 'dubaii', 'londn', 'singapor', 'bangkk', 'heathrw', 'frankfrt', 'delih', 'punee', 'goaa'].map((q) => ({ cat: 'typo', q })),
  // railway / hidden-by-design probes (should be absent on canary)
  ...['railway', 'station', 'beirut', 'tel aviv', 'damascus', 'syria', 'israel', 'lebanon', 'BEY', 'TLV', 'DAM', 'AMM'].map((q) => ({ cat: 'hidden-probe', q })),
  // short / blank
  ...['a', 'm', 'de', 'mum', 'lon'].map((q) => ({ cat: 'prefix', q })),
];

function compareQuery(svc, be, ce) {
  const bc = codes(be.hits); const cc = codes(ce.hits);
  const b5 = bc.slice(0, 5); const c5 = cc.slice(0, 5);
  const note = { beta: topStr(be.hits, 5), canary: topStr(ce.hits, 5), betaN: bc.length, canaryN: cc.length, betaHttp: be.http, canaryHttp: ce.http };
  if (be.http >= 500 || ce.http >= 500 || be.http === 0 || ce.http === 0) return { status: 'BUG', why: `HTTP beta=${be.http} canary=${ce.http}`, note };
  if (bc.length === 0 && cc.length === 0) return { status: 'SAME', why: 'both empty', note };
  if (bc.length > 0 && cc.length === 0) {
    const allHidden = be.hits.every((h) => hiddenReason(h));
    return allHidden
      ? { status: 'EXPECTED-DIFF', why: 'canary empty; every beta hit is a hidden-by-design airport', note }
      : { status: 'BUG', why: 'canary returns 0 results; beta has results', note };
  }
  if (bc.length === 0 && cc.length > 0) return { status: 'NEW', why: 'canary has results; beta empty', note };
  if (bc.slice(0, 10).join() === cc.slice(0, 10).join()) return { status: 'SAME', why: 'identical top-10', note };
  const hid = (h) => !!hiddenReason(h);
  const beTop = be.hits.find((h) => !hid(h)) || be.hits[0];
  const topB = codeOf(beTop);
  const topC = cc[0];
  if (topB === topC) return { status: 'OK-TOP1', why: 'top1 same; tail differs', note };
  const rankInC = cc.indexOf(topB);
  if (rankInC >= 0 && rankInC < 5) return { status: 'RANK-DIFF', why: `beta top1 ${topB} is canary #${rankInC + 1}`, note };
  if (rankInC >= 0) return { status: 'RANK-DIFF-LOW', why: `beta top1 ${topB} is only canary #${rankInC + 1}`, note };
  const hiddenTop = hid(beTop);
  return hiddenTop
    ? { status: 'EXPECTED-DIFF', why: `beta top1 ${topB} hidden by design`, note }
    : { status: 'MISSING-TOP1', why: `beta top1 ${topB} absent from canary results (canary top1 ${topC})`, note };
}

async function phaseQuery(partner) {
  const jobs = [];
  for (const svc of ONLY) for (const qq of QUERIES) jobs.push({ svc, ...qq });
  await pool(jobs, CONC, async (j) => {
    const [be, ce] = await Promise.all([search('beta', partner, j.svc, j.q, 0, 20), search('canary', partner, j.svc, j.q, 0, 20)]);
    const v = compareQuery(j.svc, be, ce);
    add({ phase: 'query', partner, service: j.svc, label: SERVICES[j.svc].label, category: j.cat, query: j.q, status: v.status, why: v.why, ...v.note });
  });
}

/* ───────────────────────── phase 3 : NEGATIVE / EDGE ───────────────────────── */
const NEG_Q = [
  ['empty', ''], ['spaces', '   '], ['special', '!@#$'], ['html', '<script>alert(1)</script>'], ['sqli-or', "' OR 1=1 --"],
  ['sqli-drop', "'; DROP TABLE airports;--"], ['null-byte', 'BOM%00DEL'], ['emoji', '😀'], ['devanagari', 'मुंबई'], ['japanese', '東京'],
  ['accents', 'São Paulo'], ['umlaut', 'Zürich'], ['long-300', 'a'.repeat(300)], ['numeric', '12345'], ['trailing-comma', 'DEL,'],
  ['two-codes', 'DEL BOM'], ['padded', '  bom  '], ['path-traversal', '../../etc/passwd'], ['template', '{{7*7}}'], ['el', '${7*7}'],
  ['word-null', 'null'], ['word-undefined', 'undefined'], ['word-true', 'true'], ['zero', '0'], ['neg-one', '-1'], ['star', '*'], ['percent', '%'], ['underscore', '_'],
];
const LEAK = /stack ?trace|exception|sqlstate|syntax error|mysql|pdo|warning:|fatal error|undefined index|traceback|at \w+\.\w+\(/i;

function classify(r) {
  const body = r.text || '';
  const json = r.data && typeof r.data === 'object' && Object.keys(r.data).length > 0;
  return { http: r.http, json, n: r.hits.length, leak: LEAK.test(body.slice(0, 4000)), reflect: /<script>alert/i.test(body) };
}

function compareNeg(beC, ceC) {
  const bad = (c) => c.http === 0 || c.http >= 500 || c.leak;
  if (bad(ceC) && !bad(beC)) return { status: 'BUG', why: `canary ${ceC.http}${ceC.leak ? ' + error text leak' : ''}; beta ${beC.http}` };
  if (bad(ceC) && bad(beC)) return { status: 'BUG-BOTH', why: `canary ${ceC.http}, beta ${beC.http} (pre-existing)` };
  if (!bad(ceC) && bad(beC)) return { status: 'FIXED', why: `beta ${beC.http}${beC.leak ? ' + leak' : ''}; canary ${ceC.http}` };
  if (ceC.reflect) return { status: 'BUG', why: 'canary reflects raw <script> in response body' };
  if (beC.http === ceC.http && ((beC.n === 0) === (ceC.n === 0))) return { status: 'SAME', why: `HTTP ${ceC.http}, beta n=${beC.n} canary n=${ceC.n}` };
  return { status: 'DIFF', why: `beta ${beC.http}/n=${beC.n} vs canary ${ceC.http}/n=${ceC.n}` };
}

function specFor(svc, env, q, page = 0, perpage = 20) { return SERVICES[svc][env](q, page, perpage); }

async function phaseNeg(partner) {
  const jobs = [];
  for (const svc of ONLY) {
    // query edge cases
    for (const [id, q] of NEG_Q) jobs.push({ svc, group: 'query-edge', id: `q:${id}`, run: (env) => search(env, partner, svc, q, 0, 20) });
    // paging edge cases: override raw param values
    const pageKey = (env) => Object.keys(specFor(svc, env, 'del').query).includes('size') ? 'size' : 'perpage';
    for (const [id, v] of [['page=-1', -1], ['page=abc', 'abc'], ['page=1.5', '1.5'], ['page=99999', 99999], ['page=empty', '']]) {
      jobs.push({ svc, group: 'paging', id, run: async (env) => {
        const auth = await guestAuth(env, partner); const s = specFor(svc, env, 'del');
        return rawGet(auth, s.path, { ...s.query, page: v });
      } });
    }
    for (const [id, v] of [['perpage=0', 0], ['perpage=-5', -5], ['perpage=abc', 'abc'], ['perpage=1', 1], ['perpage=100000', 100000], ['perpage=empty', '']]) {
      jobs.push({ svc, group: 'paging', id, run: async (env) => {
        const auth = await guestAuth(env, partner); const s = specFor(svc, env, 'del');
        return rawGet(auth, s.path, { ...s.query, [pageKey(env)]: v });
      } });
    }
    // auth / param edge cases
    jobs.push({ svc, group: 'auth', id: 'no-bearer', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, s.query, { dropAuth: true }); } });
    jobs.push({ svc, group: 'auth', id: 'bad-bearer', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet({ ...a, token: 'garbage.token.value' }, s.path, s.query); } });
    jobs.push({ svc, group: 'auth', id: 'no-key', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, s.query, { dropKey: true }); } });
    jobs.push({ svc, group: 'auth', id: 'bad-key', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, key: 'zzzzzzzz' }); } });
    jobs.push({ svc, group: 'auth', id: 'no-pid', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, pid: undefined }); } });
    jobs.push({ svc, group: 'auth', id: 'bad-pid', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, pid: 'zzz' }); } });
    // scope params
    jobs.push({ svc, group: 'scope', id: 'servicetype=garbage', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, ...(s.query.servicetype !== undefined ? { servicetype: 'garbage' } : {}), ...(s.query.type !== undefined ? { type: 'garbage' } : {}) }); } });
    jobs.push({ svc, group: 'scope', id: 'servicetype/type removed', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, servicetype: undefined, type: undefined }); } });
    jobs.push({ svc, group: 'scope', id: 'tripType=domestic', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'lhr'); return rawGet(a, s.path, { ...s.query, tripType: 'domestic' }); } });
    jobs.push({ svc, group: 'scope', id: 'tripType=international', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, tripType: 'international' }); } });
    jobs.push({ svc, group: 'scope', id: 'tripType=GARBAGE', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, tripType: 'GARBAGE' }); } });
    jobs.push({ svc, group: 'scope', id: 'fareType=GARBAGE', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, 'del'); return rawGet(a, s.path, { ...s.query, fareType: 'GARBAGE' }); } });
    jobs.push({ svc, group: 'scope', id: 'fareType=flexi_cancel', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, ''); return rawGet(a, s.path, { ...s.query, fareType: 'flexi_cancel' }); } });
    jobs.push({ svc, group: 'scope', id: 'lat/long Mumbai (nearby sort)', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, ''); return rawGet(a, s.path, { ...s.query, latitude: '19.0887', longitude: '72.8679' }); } });
    jobs.push({ svc, group: 'scope', id: 'lat/long invalid', run: async (env) => { const a = await guestAuth(env, partner); const s = specFor(svc, env, ''); return rawGet(a, s.path, { ...s.query, latitude: 'abc', longitude: '999' }); } });
  }
  await pool(jobs, CONC, async (j) => {
    const [be, ce] = await Promise.all([j.run('beta'), j.run('canary')]);
    const bc = classify(be); const cc = classify(ce);
    const v = compareNeg(bc, cc);
    add({
      phase: 'neg', partner, service: j.svc, label: SERVICES[j.svc].label, category: j.group, query: j.id, status: v.status, why: v.why,
      beta: topStr(be.hits, 3), canary: topStr(ce.hits, 3), betaHttp: be.http, canaryHttp: ce.http, betaN: be.hits.length, canaryN: ce.hits.length,
      betaMsg: (be.info || be.error?.message || '').toString().slice(0, 80), canaryMsg: (ce.info || ce.error?.message || '').toString().slice(0, 80),
    });
  });
}

/* ───────────────────────── phase 4 : SCHEMA / PAGING CONSISTENCY ───────────────────────── */
async function phaseSchema(partner) {
  for (const svc of ONLY) {
    for (const env of ['beta', 'canary']) {
      const p0 = await search(env, partner, svc, 'del', 0, 10);
      const p1 = await search(env, partner, svc, 'del', 1, 10);
      const p2 = await search(env, partner, svc, 'del', 2, 10);
      const c0 = codes(p0.hits); const c1 = codes(p1.hits); const c2 = codes(p2.hits);
      const overlap = [...new Set([...c0.filter((x) => c1.includes(x)), ...c1.filter((x) => c2.includes(x)), ...c0.filter((x) => c2.includes(x))])];
      add({
        phase: 'schema', partner, service: svc, label: SERVICES[svc].label, category: 'paging-no-overlap', query: `del p0/p1/p2 @ ${env}`,
        env, status: overlap.length === 0 ? 'PASS' : 'BUG', why: overlap.length ? `repeated codes across pages: ${overlap.join(',')}` : 'no overlap', beta: '', canary: '',
        betaN: c0.length, canaryN: c1.length,
      });
      const first = p0.hits[0] || {};
      const hasCode = /^[A-Z0-9]{3,4}$/.test(codeOf(first));
      const hasName = !!nameOf(first);
      const hasCity = !!cityOf(first);
      const hasCountry = !!countryOf(first);
      add({
        phase: 'schema', partner, service: svc, label: SERVICES[svc].label, category: 'required-fields', query: `first hit for "del" @ ${env}`,
        env, status: hasCode && hasName && hasCity && hasCountry ? 'PASS' : (p0.hits.length ? 'BUG' : 'NOT-TESTED'),
        why: p0.hits.length ? `code=${hasCode} name=${hasName} city=${hasCity} country=${hasCountry} keys=${Object.keys(first).join(',')}` : 'no hits', beta: '', canary: '',
      });
      // result-count and declared total consistency (blank browse, perpage 20)
      const b = await search(env, partner, svc, '', 0, 20);
      if (b.total != null) {
        add({ phase: 'schema', partner, service: svc, label: SERVICES[svc].label, category: 'total-present', query: `blank browse @ ${env}`, env, status: Number(b.total) >= b.hits.length ? 'PASS' : 'BUG', why: `totalResults=${b.total} page n=${b.hits.length}`, beta: '', canary: '' });
      }
    }
  }
}

/* ───────────────────────── run ───────────────────────── */
const t0 = Date.now();
const countSummaries = {};
for (const partner of PARTNERS) {
  console.log(`\n===== partner ${partner} =====`);
  if (PHASES.has('count')) countSummaries[partner] = await phaseCount(partner);
  if (PHASES.has('query')) { console.log('[query] running…'); await phaseQuery(partner); }
  if (PHASES.has('neg')) { console.log('[neg] running…'); await phaseNeg(partner); }
  if (PHASES.has('schema')) { console.log('[schema] running…'); await phaseSchema(partner); }
}

const stamp = new Date().toISOString();
fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify({ ranAt: stamp, envs: ENVS, partners: PARTNERS, counters, results }, null, 2));
console.log('\n=== COUNTERS ===');
console.log(JSON.stringify(counters, null, 2));
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s → ${OUT_DIR}`);
