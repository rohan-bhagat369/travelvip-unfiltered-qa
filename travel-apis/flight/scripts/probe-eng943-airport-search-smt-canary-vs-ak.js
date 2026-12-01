/**
 * ENG-943 retest — partner SMT (Web Dev smt guest auth)
 * canary-api vs ak-api
 *
 *   node travel-apis/flight/scripts/probe-eng943-airport-search-smt-canary-vs-ak.js
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  const k = m[1].trim();
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[k]) process.env[k] = v;
}

const CANARY = (process.env.CANARY_BASE || 'https://canary-api.travelvip.ai').replace(/\/$/, '');
const AK = (process.env.AK_BASE || 'https://ak-api.travelvip.ai').replace(/\/$/, '');
const PID = 'smt';
const KEY = process.env.SMT_KEY || 'palsgcvgscvvs';
const TIER = process.env.SMT_TIER_ID || '10997401';
const SIGNING_KEY = process.env.SIGNING_KEY;
const FLIGHT_API = '/v1/flights/airports';
const PICKER_API = '/v1/airports/search';
const PERPAGE = 10;

const OUT_JSON = path.join(
  'travel-apis',
  'flight',
  'reports',
  'eng943-airport-search-smt-canary-vs-ak-2026-11-27.json',
);
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

const rows = [];
const counts = { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0 };
let n = 0;

function uuid() {
  return crypto.randomUUID();
}

function hitsOf(data) {
  const list = data?.result || data?.results || data?.content || data?.airports || [];
  return Array.isArray(list) ? list : [];
}

function codeOf(h) {
  return String(h?.airportCode || h?.code || h?.iata || '').toUpperCase();
}

function codes(hits) {
  return hits.map(codeOf).filter(Boolean);
}

function brief(h) {
  if (!h) return null;
  return {
    airportCode: codeOf(h) || null,
    airportName: h.airportName || h.name || null,
    city: h.city || null,
    country: h.country || null,
    address: h.address ?? null,
    tag: h.tag ?? null,
    preOrderEnabled: h.preOrderEnabled ?? null,
    aiportCodeCity: h.aiportCodeCity ?? h.airportCodeCity ?? null,
    terminals: h.terminals ?? null,
    terminalSides: h.terminalSides ?? null,
    latitude: h.latitude ?? null,
    longitude: h.longitude ?? null,
  };
}

function topStr(hits, k = 5) {
  return hits.slice(0, k).map((h) => `${codeOf(h)}:${h.city || '-'}`).join(' | ') || '(none)';
}

function isIndia(h) {
  return String(h?.country || '').trim().toLowerCase() === 'india' || String(h?.countryCode || '').toUpperCase() === 'IN';
}

function rankOf(hits, want) {
  const set = (Array.isArray(want) ? want : [want]).map((c) => String(c).toUpperCase());
  for (let i = 0; i < hits.length; i += 1) if (set.includes(codeOf(hits[i]))) return i + 1;
  return null;
}

function sameCodes(a, b) {
  return codes(a).join(',') === codes(b).join(',');
}

function add(section, kind, rule, how, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ id: n, section, kind, rule, how, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section}/${kind} #${n} ${rule} — ${String(actual).slice(0, 220)}`);
}

async function guestAuth(base) {
  const hash = Buffer.from(String(Date.now()) + Math.random()).toString('base64');
  const q = new URLSearchParams({
    key: KEY,
    pid: PID,
    platform: 'web',
    client: 'web',
    lang: 'en',
    currency: 'INR',
    hash,
    user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json();
  const token = data?.token || data?.auth_token || data?.authToken || null;
  if (!token) throw new Error(`guest auth failed on ${base}: ${r.status} ${JSON.stringify(data).slice(0, 200)}`);

  // try bind tier session (optional)
  let sessionToken = token;
  try {
    const body = JSON.stringify({ tierId: Number(TIER) });
    const ts = createTimestamp();
    const sr = await fetch(`${base}/v1/auth/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Partner-Key': KEY,
        'X-Request-Id': createRequestId(),
        'X-Correlation-ID': uuid(),
        'X-Timestamp': ts,
        'X-Signature': createSignature(body, ts, SIGNING_KEY),
      },
      body,
    });
    const sd = await sr.json();
    if (sd?.auth_token) sessionToken = sd.auth_token;
    console.log(`session ${base} ${sr.status} auth=${!!sd?.auth_token}`);
  } catch (e) {
    console.log(`session skip ${base}`, e.message);
  }

  return { base, token: sessionToken, partnerKey: KEY, correlationId: uuid() };
}

async function call(env, apiPath, query = {}, { signed = true } = {}) {
  const q = new URLSearchParams({
    key: KEY,
    pid: PID,
    platform: 'web',
    client: 'web',
    lang: 'en',
    currency: 'INR',
    ...Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)]),
    ),
  });
  const bodyString = '';
  const ts = createTimestamp();
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${env.token}`,
    'X-Partner-Key': env.partnerKey,
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': env.correlationId,
  };
  if (signed) {
    headers['X-Timestamp'] = ts;
    headers['X-Signature'] = createSignature(bodyString, ts, SIGNING_KEY);
  }
  const r = await fetch(`${env.base}${apiPath}?${q}`, { method: 'GET', headers });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text.slice(0, 300) };
  }
  const hits = hitsOf(data).map(brief);
  return {
    http: r.status,
    hits,
    total: data?.totalResults ?? data?.totalCount ?? null,
    info: data?.info || data?.error?.code || null,
    error: data?.error || null,
    query: Object.fromEntries(q),
    rawKeys: data && typeof data === 'object' ? Object.keys(data) : [],
  };
}

function how(apiPath, query) {
  const p = new URLSearchParams({ pid: PID, ...query });
  return `GET ${apiPath}?${p}`;
}

async function both(canary, ak, apiPath, query) {
  const [c, a] = await Promise.all([
    call(canary, apiPath, { page: 0, perpage: PERPAGE, ...query }),
    call(ak, apiPath, { page: 0, perpage: PERPAGE, ...query }),
  ]);
  return { canary: c, ak: a, how: how(apiPath, { page: 0, perpage: PERPAGE, ...query }) };
}

function score(canary, ak, passIf) {
  const canaryOk = passIf(canary);
  const codeDiff = !sameCodes(canary.hits, ak.hits) || canary.total !== ak.total;
  let status = 'PASS';
  if (!canaryOk || canary.http >= 500) status = 'BUG';
  else if (codeDiff && canary.http === 200 && ak.http === 200) status = 'DIFF';
  return {
    status,
    actual: `canary HTTP ${canary.http} n=${canary.hits.length} total=${canary.total ?? '-'} top=${topStr(canary.hits, 4)} | ak HTTP ${ak.http} n=${ak.hits.length} total=${ak.total ?? '-'} top=${topStr(ak.hits, 4)} | ${codeDiff ? 'CODE_OR_TOTAL_DIFF' : 'match'}`,
    canary: { http: canary.http, total: canary.total, codes: codes(canary.hits), hits: canary.hits.slice(0, 8), info: canary.info },
    ak: { http: ak.http, total: ak.total, codes: codes(ak.hits), hits: ak.hits.slice(0, 8), info: ak.info },
  };
}

async function main() {
  console.log('=== ENG-943 SMT canary vs ak ===');
  console.log({ CANARY, AK, PID, KEY: KEY.slice(0, 4) + '***', TIER });

  const canary = await guestAuth(CANARY);
  const ak = await guestAuth(AK);
  console.log('auth ok canary+ak');

  // smoke auth path
  {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: 'BOM' });
    const s = score(c, a, (r) => r.http === 200 && rankOf(r.hits, 'BOM') === 1);
    add('AUTH', 'positive', 'SMT guest auth + airport=BOM', h, 'BOM rank 1 both hosts', s.status, s.actual, s);
  }

  // Flight positive codes/names/cities
  for (const t of [
    { airport: 'DEL', expect: 'DEL', max: 1 },
    { airport: 'BOM', expect: 'BOM', max: 1 },
    { airport: 'PNQ', expect: 'PNQ', max: 1 },
    { airport: 'LHR', expect: 'LHR', max: 1 },
    { airport: 'heathrow', expect: 'LHR', max: 1 },
    { airport: 'kempegowda', expect: 'BLR', max: 2 },
    { airport: 'changi', expect: 'SIN', max: 2 },
    { airport: 'mumbai', expect: 'BOM', max: 1 },
    { airport: 'new delhi', expect: 'DEL', max: 1 },
    { airport: 'goa', expect: ['GOI', 'GOX'], max: 2 },
    { airport: 'london', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY', 'LON'], max: 3 },
    { airport: 'paris', expect: ['CDG', 'ORY', 'PAR'], max: 3 },
    { airport: 'new york', expect: ['JFK', 'LGA', 'EWR', 'NYC'], max: 3 },
  ]) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: t.airport });
    const s = score(c, a, (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.max);
    add('FLIGHT', 'positive', `q=${t.airport}`, h, `${[].concat(t.expect).join('|')} top ${t.max}`, s.status, s.actual, s);
  }

  // normalize
  {
    const m = await both(canary, ak, FLIGHT_API, { airport: 'mumbai' });
    const ma = await both(canary, ak, FLIGHT_API, { airport: 'mumbai airport' });
    const same = sameCodes(m.canary.hits, ma.canary.hits);
    add(
      'FLIGHT',
      'positive',
      '"mumbai airport" same as "mumbai"',
      `${m.how} vs mumbai airport`,
      'same codes',
      m.canary.http === 200 && ma.canary.http === 200 && same ? 'PASS' : 'BUG',
      `same=${same} mumbai=${codes(m.canary.hits).join(',')} airport=${codes(ma.canary.hits).join(',')} vsAkSame=${sameCodes(m.ak.hits, ma.ak.hits)}`,
    );
  }
  {
    const m = await both(canary, ak, FLIGHT_API, { airport: 'mumbai' });
    const mc = await both(canary, ak, FLIGHT_API, { airport: 'MUMBAI,' });
    add(
      'FLIGHT',
      'positive',
      '"MUMBAI," same as "mumbai"',
      m.how,
      'same codes',
      sameCodes(m.canary.hits, mc.canary.hits) ? 'PASS' : 'BUG',
      `same=${sameCodes(m.canary.hits, mc.canary.hits)}`,
    );
  }

  // typos
  for (const t of [
    { q: 'mumbay', expect: ['BOM'], max: 2 },
    { q: 'chenai', expect: ['MAA'], max: 2 },
    { q: 'hyderbad', expect: ['HYD'], max: 2 },
    { q: 'kolkatta', expect: ['CCU'], max: 2 },
    { q: 'ahmedabd', expect: ['AMD'], max: 2 },
    { q: 'singapor', expect: ['SIN'], max: 2 },
    { q: 'londn', expect: ['LHR', 'LGW', 'LON', 'STN', 'LTN'], max: 3 },
    { q: 'dubaii', expect: ['DXB'], max: 2 },
    { q: 'bangkk', expect: ['BKK', 'DMK'], max: 3 },
    { q: 'heathrw', expect: ['LHR'], max: 2 },
  ]) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: t.q });
    const s = score(c, a, (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.max);
    add('TYPO', 'positive', `typo ${t.q}`, h, t.expect.join('|'), s.status, s.actual, s);
  }

  // tripType
  for (const t of [
    { q: { airport: 'BOM', tripType: 'domestic' }, pass: (r) => r.http === 200 && r.hits.length && r.hits.every(isIndia) && rankOf(r.hits, 'BOM') },
    { q: { airport: 'LHR', tripType: 'domestic' }, pass: (r) => r.http < 500 && (r.hits.length === 0 || r.hits.every(isIndia)) },
    { q: { airport: 'LHR', tripType: 'international' }, pass: (r) => r.http === 200 && rankOf(r.hits, 'LHR') },
    { q: { airport: 'DXB', tripType: 'international' }, pass: (r) => r.http === 200 && rankOf(r.hits, 'DXB') },
    { q: { airport: 'del', tripType: 'international', perpage: 20 }, pass: (r) => r.http === 200 && r.hits.some(isIndia) && r.hits.some((h) => !isIndia(h)) },
  ]) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, t.q);
    const s = score(c, a, t.pass);
    add('TRIPTYPE', t.q.tripType === 'domestic' && t.q.airport === 'LHR' ? 'negative' : 'positive', JSON.stringify(t.q), h, 'tripType contract', s.status, s.actual, s);
  }

  // junk
  for (const q of ['!@#$', '<script>', '', '   ', 'a'.repeat(500), '🙂', '中文']) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: q });
    const s = score(c, a, (r) => r.http < 500);
    add('JUNK', 'negative', `junk airport=${JSON.stringify(q).slice(0, 40)}`, h, 'never 500', s.status, s.actual, s);
  }

  // paging overlap
  for (const airport of ['del', 'mumb', 'lon']) {
    const pagesC = [];
    const pagesA = [];
    for (const page of [0, 1, 2]) {
      pagesC.push(await call(canary, FLIGHT_API, { airport, page, perpage: 5 }));
      pagesA.push(await call(ak, FLIGHT_API, { airport, page, perpage: 5 }));
    }
    const codesC = pagesC.map((p) => codes(p.hits));
    const overlap = [];
    for (let i = 0; i < codesC.length - 1; i += 1) {
      const o = codesC[i].filter((x) => codesC[i + 1].includes(x));
      if (o.length) overlap.push({ pages: `${i}/${i + 1}`, codes: o });
    }
    const httpOk = pagesC.every((p) => p.http === 200);
    const status = httpOk && pagesC[0].hits.length && overlap.length === 0 ? 'PASS' : 'BUG';
    const diff = !sameCodes(pagesC[0].hits, pagesA[0].hits);
    add(
      'PAGE',
      'boundary',
      `paging ${airport}`,
      how(FLIGHT_API, { airport, page: '0..2', perpage: 5 }),
      'no repeats across pages',
      diff && status === 'PASS' ? 'DIFF' : status,
      `overlap=${JSON.stringify(overlap)} totals=${pagesC.map((p) => p.total).join('→')} p0=${codesC[0].join(',')} akP0=${codes(pagesA[0].hits).join(',')}`,
    );
  }

  // SMT India-first browse-ish (airport=a)
  {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: 'a', perpage: 15 });
    const indiaFirst = c.hits.length > 0 && isIndia(c.hits[0]);
    const topCountries = c.hits.slice(0, 8).map((h) => h.country);
    let status = 'PASS';
    if (c.http >= 500) status = 'BUG';
    else if (c.http === 200 && c.hits.length && !indiaFirst) status = 'BUG';
    else if (!sameCodes(c.hits, a.hits)) status = 'DIFF';
    add(
      'PARTNER_SMT',
      'positive',
      'SMT India-first on airport=a',
      h,
      'India airports first for smt',
      status,
      `indiaFirst=${indiaFirst} topCountries=${topCountries.join('|')} codes=${codes(c.hits).slice(0, 8).join(',')}`,
      { canary: codes(c.hits), ak: codes(a.hits) },
    );
  }

  // Local Offers / details fields under SMT
  for (const code of ['DEL', 'BOM', 'BLR', 'CCU', 'MAA', 'PNQ']) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: code });
    const hit = c.hits.find((h) => codeOf(h) === code) || c.hits[0];
    const fields = {
      code: hit?.airportCode,
      city: hit?.city,
      label: hit?.aiportCodeCity,
      address: hit?.address,
      preOrderEnabled: hit?.preOrderEnabled,
      tag: hit?.tag,
    };
    // changelog: Local Offers tag shown for smt
    let status = 'PASS';
    if (c.http !== 200 || codeOf(hit) !== code) status = 'BUG';
    else if (hit?.preOrderEnabled == null && hit?.address == null && hit?.tag == null) status = 'BUG';
    else if (!sameCodes(c.hits, a.hits)) status = 'DIFF';
    add(
      'DETAILS',
      'positive',
      `${code} details+tag under SMT`,
      h,
      'address/preOrder/tag populated for smt where applicable',
      status,
      `fields=${JSON.stringify(fields)} akTag=${a.hits[0]?.tag} akPre=${a.hits[0]?.preOrderEnabled}`,
      { canary: hit, ak: a.hits[0] },
    );
  }

  // pickers
  const services = ['lounge', 'fasttrack', 'dutyfree', 'meetngreet', 'porter', 'airportcompanion'];
  for (const type of services) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, PICKER_API, { q: 'BOM', type });
    const bomRank = rankOf(c.hits, 'BOM');
    let status = 'PASS';
    if (c.http >= 500) status = 'BUG';
    else if (c.http !== 200 || bomRank !== 1) status = c.hits.length ? 'BUG' : 'NOT_TESTED';
    else if (!sameCodes(c.hits, a.hits)) status = 'DIFF';
    add('PICKER', 'positive', `SMT type=${type} BOM first`, h, 'BOM rank 1', status, `BOM@${bomRank || 'MISS'} top=${topStr(c.hits, 4)} | ak=${topStr(a.hits, 4)}`, {
      canary: codes(c.hits),
      ak: codes(a.hits),
    });
  }

  for (const t of [
    { q: 'mumbai', type: 'lounge', expect: 'BOM' },
    { q: 'mumbay', type: 'lounge', expect: 'BOM' },
    { q: 'london', type: 'lounge', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY'] },
    { q: 'dubai', type: 'lounge', expect: 'DXB' },
    { q: 'PNQ', type: 'fasttrack', expect: 'PNQ' },
  ]) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, PICKER_API, { q: t.q, type: t.type });
    const s = score(c, a, (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= 2);
    add('PICKER', 'positive', `SMT ${t.type} q=${t.q}`, h, [].concat(t.expect).join('|'), s.status, s.actual, s);
  }

  // terminals lounge/FT BOM
  for (const type of ['lounge', 'fasttrack']) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, PICKER_API, { q: 'BOM', type });
    const same =
      JSON.stringify(c.hits[0]?.terminals) === JSON.stringify(a.hits[0]?.terminals) &&
      JSON.stringify(c.hits[0]?.terminalSides) === JSON.stringify(a.hits[0]?.terminalSides);
    add(
      'PICKER',
      'positive',
      `SMT ${type} BOM terminals vs ak`,
      h,
      'terminals match',
      c.http === 200 && a.http === 200 && same ? 'PASS' : c.http === 200 ? 'DIFF' : 'BUG',
      `canary=${JSON.stringify(c.hits[0]?.terminals)} ak=${JSON.stringify(a.hits[0]?.terminals)}`,
    );
  }

  // parity spot
  for (const q of ['BOM', 'DEL', 'SIN', 'DXB', 'SEA', 'mumbai', 'hyderabad', 'singapore', 'seattle']) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: q });
    const s = score(c, a, (r) => r.http < 500 && r.http === 200 && r.hits.length > 0);
    let status = s.status;
    if (s.status === 'PASS' && !sameCodes(c.hits, a.hits)) status = 'DIFF';
    add('PARITY', 'boundary', `SMT parity q=${q}`, h, 'canary==ak', status, s.actual, s);
  }

  // known frankfrt
  for (const q of ['frankfrt', 'frankfurt']) {
    const { canary: c, ak: a, how: h } = await both(canary, ak, FLIGHT_API, { airport: q });
    const top = codeOf(c.hits[0]);
    add(
      'KNOWN',
      'edge',
      `SMT ${q}`,
      h,
      'FRA present; FFT-first known OK',
      c.http === 200 && (top === 'FRA' || top === 'FFT' || rankOf(c.hits, 'FRA')) ? 'PASS' : 'BUG',
      `top=${top} FRA@${rankOf(c.hits, 'FRA') || 'MISS'} akTop=${codeOf(a.hits[0])}`,
    );
  }

  const bySection = {};
  const byKind = {};
  for (const row of rows) {
    bySection[row.section] = bySection[row.section] || { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0 };
    bySection[row.section][row.status] += 1;
    byKind[row.kind] = byKind[row.kind] || { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0 };
    byKind[row.kind][row.status] += 1;
  }
  const bugs = rows.filter((r) => r.status === 'BUG');
  const diffs = rows.filter((r) => r.status === 'DIFF');

  const report = {
    task: 'ENG-943',
    partner: PID,
    tierId: TIER,
    auth: 'Web Dev smt guest (/api/checkGuestLogin) + staging SIGNING_KEY',
    ranAt: new Date().toISOString(),
    canary: CANARY,
    ak: AK,
    counts,
    bySection,
    byKind,
    bugs: bugs.map((b) => ({ id: b.id, section: b.section, kind: b.kind, rule: b.rule, actual: b.actual })),
    diffs: diffs.map((d) => ({ id: d.id, section: d.section, kind: d.kind, rule: d.rule, actual: d.actual })),
    rows,
  };

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
  const md = [
    `# ENG-943 — Airport search SMT canary vs ak`,
    '',
    `**Ran:** ${report.ranAt}`,
    `**Partner:** \`${PID}\` (Web Dev smt guest) · tier \`${TIER}\``,
    `**Canary:** \`${CANARY}\``,
    `**AK:** \`${AK}\``,
    '',
    `## Score`,
    '',
    `| PASS | BUG | DIFF | NOT_TESTED |`,
    `|-----:|----:|-----:|-----------:|`,
    `| ${counts.PASS} | ${counts.BUG} | ${counts.DIFF} | ${counts.NOT_TESTED} |`,
    '',
    `### By kind`,
    '',
    `| Kind | PASS | BUG | DIFF | NT |`,
    `|------|-----:|----:|-----:|---:|`,
    ...Object.entries(byKind).map(([k, v]) => `| ${k} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.DIFF || 0} | ${v.NOT_TESTED || 0} |`),
    '',
    `## BUGs`,
    '',
    ...(bugs.length ? bugs.map((b) => `- **#${b.id}** [${b.section}] ${b.rule} — ${b.actual}`) : ['- none']),
    '',
    `## DIFFs (canary ≠ ak)`,
    '',
    ...(diffs.length ? diffs.map((d) => `- **#${d.id}** [${d.section}] ${d.rule} — ${d.actual}`) : ['- none']),
    '',
    `JSON: \`${OUT_JSON}\``,
  ].join('\n');
  fs.writeFileSync(OUT_MD, md);

  console.log('\n=== COUNTS ===', counts);
  console.log('BUGS', bugs.length, 'DIFFS', diffs.length);
  console.log('Report', OUT_JSON);
  if (counts.BUG > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
