/**
 * ENG-943 — Airport search preprod vs prod (SMT), no book.
 * Steps 1–4 at API (getAirportList). Step 5 = shop UI separately.
 *
 *   node travel-apis/flight/scripts/probe-eng943-preprod-smt-2026-12-10.js
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[m[1].trim()]) process.env[m[1].trim()] = v;
}

const PRE = (process.env.PREPROD_BASE || 'https://preprod-api.travelvip.ai').replace(/\/$/, '');
const PROD = (process.env.PROD_BASE || 'https://api.travelvip.ai').replace(/\/$/, '');
const PID = 'smt';
const KEY = process.env.SMT_KEY || 'palsgcvgscvvs';
const PICKER = '/api/airportServices/getAirportList';
const DATE = '2026-12-10';
const OUT_JSON = path.join('travel-apis', 'flight', 'reports', `eng943-preprod-smt-${DATE}.json`);
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

/** Picker params as shop sends (canary/preprod style). */
const PICKERS = {
  meetngreet: { label: 'Meet & Greet', query: { type: 'meetngreet', servicetype: 'meetngreet' }, prodExpect: 889, preExpect: 883 },
  porter: { label: 'Porter', query: { type: 'porter', servicetype: 'porter' }, prodExpect: 416, preExpect: 414 },
  dutyfree: { label: 'Duty Free', query: { type: 'dutyfree', servicetype: 'dutyfree' }, prodExpect: 182, preExpect: 179 },
  parking: { label: 'Parking', query: { type: 'airport_parking', servicetype: 'airport_parking' }, prodExpect: 284, preExpect: 282 },
  companion: { label: 'Companion', query: { type: 'airport_companion', servicetype: 'airport_companion' }, prodExpect: 615, preExpect: 610 },
  lounge: { label: 'Lounge', query: { type: 'lounge' }, prodExpect: 710, preExpect: 709 },
  fasttrack: { label: 'Fast Track', query: { type: 'fasttrack' }, prodExpect: 114, preExpect: 114 },
  flight: { label: 'Flight search', query: { servicetype: 'flightbooking' }, prodExpect: 9637, preExpect: 9637 },
  flightV2: { label: 'Flight search V2', query: {}, prodExpect: null, preExpect: null },
  jsp: { label: 'JSP flexi-cancel', query: { servicetype: 'flightbooking', fareType: 'flexi_cancel', tripType: 'domestic' }, prodExpect: null, preExpect: 174 },
};

const SEARCHES = [
  { q: 'del', expect: 'DEL', note: 'code lowercase' },
  { q: 'DEL', expect: 'DEL', note: 'code uppercase' },
  { q: 'man', expect: 'MAN', note: 'code also a word' },
  { q: 'lhr', expect: 'LHR', note: 'code LHR' },
  { q: 'jfk', expect: 'JFK', note: 'code JFK' },
  { q: 'mumbai', expect: 'BOM', note: 'city mumbai' },
  { q: 'bangalore', expect: 'BLR', note: 'city bangalore' },
  { q: 'bengaluru', expect: 'BLR', note: 'city bengaluru' },
  { q: 'delhi', expect: 'DEL', note: 'city delhi' },
  { q: 'chennai', expect: 'MAA', note: 'city chennai' },
  { q: 'kolkata', expect: 'CCU', note: 'city kolkata' },
  { q: 'hyderabad', expect: 'HYD', note: 'city hyderabad' },
  { q: 'pune', expect: 'PNQ', note: 'city pune' },
  { q: 'benglor', expect: 'BLR', note: 'typo benglor' },
  { q: 'mumbay', expect: 'BOM', note: 'typo mumbay' },
  { q: 'frankfrt', expect: 'FRA', note: 'typo frankfrt' },
  { q: 'heathrw', expect: 'LHR', note: 'typo heathrw' },
  { q: 'madras', expect: 'MAA', note: 'old madras' },
  { q: 'calcutta', expect: 'CCU', note: 'old calcutta' },
  { q: 'poona', expect: 'PNQ', note: 'old poona' },
  { q: 'ayodhya', expect: 'AYJ', note: 'new ayodhya' },
  { q: 'goa', expect: 'GOI', note: 'state goa not Genoa' },
  { q: 'london', expect: 'LHR', note: 'intl london' },
  { q: 'new york', expect: 'JFK', note: 'intl new york' },
  { q: 'paris', expect: 'CDG', note: 'intl paris; no XS6', ban: 'XS6' },
  { q: 'dubai', expect: 'DXB', note: 'intl dubai' },
  { q: 'singapore', expect: 'SIN', note: 'intl singapore' },
  { q: 'bangkok', expect: 'BKK', note: 'intl bangkok' },
  { q: 'istanbul', expect: 'IST', note: 'intl istanbul' },
  { q: 'abu dhabi', expect: 'AUH', note: 'alt abu dhabi' },
  { q: 'zayed', expect: 'AUH', note: 'alt zayed' },
  { q: 'sao paulo', expect: 'GRU', note: 'two-word sao paulo' },
  { q: 'd', expect: null, note: 'single letter d — results, no error', anyResults: true },
  { q: '\'"<', expect: null, note: 'special chars — no airport found, no error', emptyOk: true },
  { q: '', expect: null, note: 'clear/empty — full list', fullList: true },
];

const NOT_FOUND = {
  meetngreet: ['TXL', 'BEY', 'DAM', 'TLV', 'DSA', 'PLH'],
  porter: ['TXL', 'BEY', 'TRV'],
  dutyfree: ['CCU', 'MAA', 'IAH'],
  parking: ['TXL', 'DSA'],
  companion: ['TXL', 'DSA', 'BEY', 'TLV', 'ETM', 'KTM'],
  lounge: ['BEY'],
  flight: ['beirut', 'tel aviv', 'damascus', 'doncaster'],
};

const rows = [];
const counts = { PASS: 0, BUG: 0, EXPECTED: 0, NOT_TESTED: 0, INFO: 0 };
let n = 0;

function uuid() { return crypto.randomUUID(); }
function hitsOf(d) {
  const list = d?.result || d?.results || d?.content || d?.airports || [];
  return Array.isArray(list) ? list : [];
}
function codeOf(h) { return String(h?.airportCode || h?.code || h?.iata || '').toUpperCase(); }
function codes(hits) { return hits.map(codeOf).filter(Boolean); }
function topStr(hits, k = 5) {
  return hits.slice(0, k).map((h) => `${codeOf(h)}:${h.city || h.airportCity || '-'}`).join(' | ') || '(none)';
}
function blankFields(h) {
  if (!h) return ['no hit'];
  const bad = [];
  if (!codeOf(h)) bad.push('code');
  if (!(h.airportName || h.name || h.title)) bad.push('name');
  if (!(h.city || h.airportCity)) bad.push('city');
  if (!(h.country || h.countryName)) bad.push('country');
  return bad;
}
function add(section, rule, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ id: n, section, rule, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section} #${n} ${rule} — ${String(actual).slice(0, 220)}`);
}

async function guestAuth(base) {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json().catch(() => ({}));
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${base} ${r.status}`);
  return { base, token, correlationId: uuid() };
}

async function call(env, query = {}) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    page: '0', perpage: '20',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${env.token}`,
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': env.correlationId,
    'X-Timestamp': ts,
    'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
  };
  const r = await fetch(`${env.base}${PICKER}?${q}`, { headers });
  const data = await r.json().catch(() => ({}));
  return {
    status: r.status,
    total: data?.totalResults ?? data?.total ?? null,
    hits: hitsOf(data),
    info: data?.info || data?.message || null,
    data,
  };
}

async function main() {
  console.log('Auth SMT guest…');
  const pre = await guestAuth(PRE);
  const prod = await guestAuth(PROD);
  console.log('PRE', PRE, 'PROD', PROD);

  // ---------- Step 1: counts ----------
  const countTable = [];
  for (const [key, p] of Object.entries(PICKERS)) {
    const [rPre, rProd] = await Promise.all([
      call(pre, { ...p.query, page: 0, perpage: 20, airport: '' }),
      call(prod, { ...p.query, page: 0, perpage: 20, airport: '' }),
    ]);
    // companion fallback if underscore type empty
    let preTotal = rPre.total;
    let preHits = rPre.hits;
    let preQuery = p.query;
    if (key === 'companion' && (preTotal == null || preTotal === 0) && preHits.length === 0) {
      const alt = await call(pre, { type: 'airportcompanion', servicetype: 'airportcompanion', airport: '' });
      if ((alt.total || alt.hits.length) > 0) {
        preTotal = alt.total;
        preHits = alt.hits;
        preQuery = { type: 'airportcompanion', servicetype: 'airportcompanion' };
        p.query = preQuery;
      }
    }
    if (key === 'companion' && (rProd.total == null || rProd.total === 0) && rProd.hits.length === 0) {
      const alt = await call(prod, { type: 'airportcompanion', servicetype: 'airportcompanion', airport: '' });
      if ((alt.total || alt.hits.length) > 0) {
        rProd.total = alt.total;
        rProd.hits = alt.hits;
      }
    }
    const row = {
      picker: p.label,
      key,
      query: preQuery,
      prod: rProd.total,
      preprod: preTotal,
      prodExpect: p.prodExpect,
      preExpect: p.preExpect,
      prodHttp: rProd.status,
      preHttp: rPre.status,
      preTop: topStr(preHits, 3),
      prodTop: topStr(rProd.hits, 3),
    };
    countTable.push(row);

    if (p.preExpect != null) {
      const ok = Number(preTotal) === Number(p.preExpect);
      // Lower than prod expected is OK per brief; exact match to preExpect preferred
      const nearOk = p.preExpect != null && Math.abs(Number(preTotal) - Number(p.preExpect)) <= 2;
      const lowerThanProdOk = p.prodExpect != null && Number(preTotal) <= Number(p.prodExpect);
      let status = 'BUG';
      if (ok) status = 'PASS';
      else if (nearOk && lowerThanProdOk) status = 'PASS';
      else if (lowerThanProdOk && preTotal != null) status = 'EXPECTED'; // lower counts vs prod OK if intentional drift
      add('Step1-count', `${p.label} totalResults`, `pre≈${p.preExpect} (prod ${p.prodExpect})`, status,
        `pre=${preTotal} prod=${rProd.total} top=${row.preTop}`, row);
    } else if (key === 'jsp') {
      const indiaOnly = Number(preTotal) > 0 && Number(preTotal) < 500;
      add('Step1-count', 'JSP flexi-cancel tripType=domestic', '~174 India-only', indiaOnly ? 'PASS' : 'BUG',
        `pre=${preTotal} prod=${rProd.total}`, row);
    } else {
      add('Step1-count', `${p.label} totalResults`, 'report totals', 'INFO',
        `pre=${preTotal} prod=${rProd.total}`, row);
    }
  }

  // JSP without tripType — must report if shop/API omits filter
  {
    const noTrip = await call(pre, { servicetype: 'flightbooking', fareType: 'flexi_cancel', airport: '' });
    const withTrip = await call(pre, { servicetype: 'flightbooking', fareType: 'flexi_cancel', tripType: 'domestic', airport: '' });
    const bad = Number(noTrip.total) > 1000;
    add('Step4-jsp', 'fareType=flexi_cancel without tripType=domestic',
      'should be India-only if shop sends tripType; report if missing',
      bad ? 'BUG' : 'PASS',
      `noTripType total=${noTrip.total} withDomestic=${withTrip.total}`,
      { noTripTotal: noTrip.total, withTripTotal: withTrip.total });
  }

  // ---------- Step 2: searches per picker ----------
  const pickerKeys = ['meetngreet', 'porter', 'dutyfree', 'parking', 'companion', 'lounge', 'fasttrack', 'flight', 'flightV2', 'jsp'];
  for (const pk of pickerKeys) {
    const p = PICKERS[pk];
    for (const s of SEARCHES) {
      const r = await call(pre, { ...p.query, airport: s.q, page: 0, perpage: 20 });
      const top = codeOf(r.hits[0]);
      const allCodes = codes(r.hits);
      const err = r.status >= 500 || /error|exception/i.test(String(r.info || ''));

      if (s.anyResults) {
        add(`Step2-${pk}`, `${s.note} q=${JSON.stringify(s.q)}`, 'results, no error',
          (!err && r.hits.length > 0) ? 'PASS' : (err ? 'BUG' : 'BUG'),
          `http=${r.status} n=${r.hits.length} top=${topStr(r.hits, 3)} info=${r.info}`);
        continue;
      }
      if (s.emptyOk) {
        const empty = r.hits.length === 0 || /not found|no data|no airport/i.test(String(r.info || ''));
        add(`Step2-${pk}`, `${s.note} q=${JSON.stringify(s.q)}`, 'no airport found, no error',
          (!err && empty) ? 'PASS' : (err ? 'BUG' : 'BUG'),
          `http=${r.status} n=${r.hits.length} info=${r.info} top=${topStr(r.hits, 2)}`);
        continue;
      }
      if (s.fullList) {
        const ok = !err && (Number(r.total) > 50 || r.hits.length >= 10);
        add(`Step2-${pk}`, `${s.note}`, 'full list again',
          ok ? 'PASS' : 'BUG',
          `http=${r.status} total=${r.total} n=${r.hits.length}`);
        continue;
      }

      // If airport not sold at this service → empty is correct (not a bug)
      if (!top || r.hits.length === 0) {
        add(`Step2-${pk}`, `${s.note} q=${s.q} expect ${s.expect} first`,
          `${s.expect} first OR not found if not sold`,
          'EXPECTED',
          `not found / empty (ok if service not sold) http=${r.status} info=${r.info}`);
        continue;
      }

      let status = top === s.expect ? 'PASS' : 'BUG';
      let note = `top=${top} want=${s.expect} list=${topStr(r.hits, 5)}`;
      if (s.ban && allCodes.includes(s.ban)) {
        status = 'BUG';
        note += ` BAN ${s.ban} present`;
      }
      // goa: must be GOI not Genoa (GOA/GOA-like)
      if (s.q === 'goa' && top !== 'GOI') {
        status = 'BUG';
        note += ' (not GOI — Genoa risk)';
      }
      add(`Step2-${pk}`, `${s.note} q=${s.q}`, `${s.expect} first`, status, note);
    }

    // scroll / page 1 no repeats
    {
      const p0 = await call(pre, { ...p.query, airport: '', page: 0, perpage: 20 });
      const p1 = await call(pre, { ...p.query, airport: '', page: 1, perpage: 20 });
      const c0 = new Set(codes(p0.hits));
      const overlap = codes(p1.hits).filter((c) => c0.has(c));
      const more = p1.hits.length > 0;
      add(`Step2-${pk}`, 'scroll page1 empty search', 'more airports, no repeats',
        (more && overlap.length === 0 && p0.status < 500 && p1.status < 500) ? 'PASS' : (more && overlap.length ? 'BUG' : (more ? 'PASS' : 'BUG')),
        `p0=${codes(p0.hits).slice(0, 5).join(',')} p1=${codes(p1.hits).slice(0, 5).join(',')} overlap=${overlap.join(',') || 'none'} totals=${p0.total}`);
    }
  }

  // ---------- Step 3: not found ----------
  for (const [pk, queries] of Object.entries(NOT_FOUND)) {
    const p = PICKERS[pk];
    if (!p) continue;
    for (const q of queries) {
      const r = await call(pre, { ...p.query, airport: q, page: 0, perpage: 20 });
      const top = codeOf(r.hits[0]);
      const foundExact = codes(r.hits).includes(String(q).toUpperCase()) || top === String(q).toUpperCase();
      // city-name searches: any hit means "found" wrongly for beirut etc — check if city/airport matches banned intent
      const empty = r.hits.length === 0;
      let status;
      if (['beirut', 'tel aviv', 'damascus', 'doncaster'].includes(q.toLowerCase())) {
        status = empty ? 'PASS' : 'BUG';
      } else {
        status = empty || !foundExact ? 'PASS' : 'BUG';
        // if wrong airport shown as first for a code search that's supposed to be absent → BUG only when that code appears
        if (codes(r.hits).includes(String(q).toUpperCase())) status = 'BUG';
        else if (empty) status = 'PASS';
        else status = 'PASS'; // other airports may show for fuzzy; brief: report only wrong airport first or error
        // For IATA codes, "not found" means that code must not appear
        if (/^[A-Z]{3}$/i.test(q) && codes(r.hits).includes(q.toUpperCase())) status = 'BUG';
        if (/^[A-Z]{3}$/i.test(q) && !codes(r.hits).includes(q.toUpperCase())) status = empty || !codes(r.hits).includes(q.toUpperCase()) ? 'PASS' : 'PASS';
      }
      if (/^[A-Z]{3}$/i.test(q)) {
        status = codes(r.hits).includes(q.toUpperCase()) ? 'BUG' : 'PASS';
      }
      add(`Step3-${pk}`, `not found q=${q}`, 'not found', status,
        `n=${r.hits.length} top=${topStr(r.hits, 3)} info=${r.info}`);
    }
  }

  // Flight: railway
  {
    const r = await call(pre, { ...PICKERS.flight.query, airport: 'railway', page: 0, perpage: 50 });
    const railish = r.hits.filter((h) => /rail|station|train/i.test(JSON.stringify(h)));
    add('Step3-flight', 'search railway', 'no railway stations listed',
      railish.length === 0 ? 'PASS' : 'BUG',
      `n=${r.hits.length} railish=${railish.length} top=${topStr(r.hits, 5)}`);
  }

  // ---------- Step 4: specific ----------
  for (const pk of ['lounge', 'dutyfree']) {
    const r = await call(pre, { ...PICKERS[pk].query, airport: 'PNQ', page: 0, perpage: 10 });
    const top = codeOf(r.hits[0]);
    add(`Step4-${pk}`, 'search PNQ', 'PNQ first (not BOM)',
      top === 'PNQ' ? 'PASS' : (r.hits.length === 0 ? 'EXPECTED' : 'BUG'),
      `top=${top} list=${topStr(r.hits, 4)}`);
  }

  // location allowed — Pune lat/lon
  for (const pk of ['meetngreet', 'flight', 'lounge', 'parking']) {
    const r = await call(pre, {
      ...PICKERS[pk].query, airport: '', page: 0, perpage: 10,
      latitude: '18.5204', longitude: '73.8567',
    });
    const top3 = codes(r.hits).slice(0, 3);
    const nearOk = top3.includes('PNQ') || top3[0] === 'PNQ';
    add(`Step4-geo-${pk}`, 'location Pune, empty search', 'nearest first (PNQ, NMI, BOM)',
      r.status < 500 && r.hits.length > 0 ? (nearOk ? 'PASS' : 'BUG') : 'BUG',
      `top=${topStr(r.hits, 5)} http=${r.status}`);
  }

  // location blocked — omit lat/lon (already tested empty); also bogus block: no coords
  {
    const r = await call(pre, { ...PICKERS.flight.query, airport: '', page: 0, perpage: 10 });
    add('Step4-geo', 'location blocked / no coords, empty', 'list loads, no error',
      r.status === 200 && r.hits.length > 0 ? 'PASS' : 'BUG',
      `http=${r.status} n=${r.hits.length} total=${r.total}`);
  }

  // Porter DEL found
  {
    const r = await call(pre, { ...PICKERS.porter.query, airport: 'DEL', page: 0, perpage: 10 });
    const found = codes(r.hits).includes('DEL');
    add('Step4-porter', 'search DEL', 'found', found ? 'PASS' : 'BUG', `top=${topStr(r.hits, 3)}`);
  }

  // Airport card fields on sample hits
  for (const pk of ['meetngreet', 'flight', 'lounge', 'dutyfree']) {
    const r = await call(pre, { ...PICKERS[pk].query, airport: 'DEL', page: 0, perpage: 5 });
    const sample = r.hits[0];
    const bad = blankFields(sample);
    add(`Step4-card-${pk}`, 'airport card fields DEL', 'name, code, city, country filled',
      bad.length === 0 ? 'PASS' : 'BUG',
      bad.length ? `blank: ${bad.join(',')}` : JSON.stringify({
        code: codeOf(sample),
        name: sample.airportName || sample.name,
        city: sample.city || sample.airportCity,
        country: sample.country,
      }));
  }

  // ---------- write reports ----------
  const summary = { ...counts, total: rows.length, generated: new Date().toISOString(), env: { PRE, PROD, PID } };
  const bugs = rows.filter((r) => r.status === 'BUG');
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({ summary, countTable, rows, bugs }, null, 2));

  const md = [];
  md.push(`# ENG-943 — Airport search preprod SMT vs prod (${DATE})`);
  md.push('');
  md.push(`**Preprod API:** ${PRE}  `);
  md.push(`**Prod API:** ${PROD}  `);
  md.push(`**Partner:** SMT (\`${PID}\` / key palsg…)  `);
  md.push(`**Auth:** guest \`checkGuestLogin\`  `);
  md.push(`**Endpoint:** \`${PICKER}\`  `);
  md.push(`**No bookings.**`);
  md.push('');
  md.push(`## Summary`);
  md.push('');
  md.push(`| PASS | BUG | EXPECTED (ok empty/lower) | INFO | NOT_TESTED | Total |`);
  md.push(`|---:|---:|---:|---:|---:|---:|`);
  md.push(`| ${counts.PASS} | ${counts.BUG} | ${counts.EXPECTED} | ${counts.INFO} | ${counts.NOT_TESTED} | ${rows.length} |`);
  md.push('');
  md.push(`## Step 1 — counts`);
  md.push('');
  md.push(`| Picker | Prod (live) | Preprod (live) | Prod expect | Preprod expect | Verdict |`);
  md.push(`|---|---:|---:|---:|---:|---|`);
  for (const c of countTable) {
    const verdictRow = rows.find((r) => r.section === 'Step1-count' && r.rule.startsWith(c.picker));
    md.push(`| ${c.picker} | ${c.prod ?? '—'} | ${c.preprod ?? '—'} | ${c.prodExpect ?? '—'} | ${c.preExpect ?? '—'} | ${verdictRow?.status || '—'} |`);
  }
  md.push('');
  md.push(`## Bugs`);
  md.push('');
  if (!bugs.length) md.push('_None._');
  else {
    md.push(`| # | Section | Rule | Actual |`);
    md.push(`|---:|---|---|---|`);
    for (const b of bugs) md.push(`| ${b.id} | ${b.section} | ${b.rule} | ${String(b.actual).replace(/\|/g, '/')} |`);
  }
  md.push('');
  md.push(`## Notes`);
  md.push('');
  md.push(`- Lower counts than prod and Step 3 "not found" are **expected**, not bugs.`);
  md.push(`- Empty search when service not sold at that airport → EXPECTED.`);
  md.push(`- Step 5 (shop booking page, no book) is separate UI pass on preprod-shop.`);
  md.push('');
  md.push(`Evidence JSON: \`${OUT_JSON}\``);
  fs.writeFileSync(OUT_MD, md.join('\n'));
  console.log('\nSUMMARY', summary);
  console.log('Wrote', OUT_MD);
  console.log('BUGS', bugs.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
