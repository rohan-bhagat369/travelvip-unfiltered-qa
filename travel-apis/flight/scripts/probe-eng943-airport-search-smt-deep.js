/**
 * ENG-943 DEEP — Airport search SMT · canary-api vs ak-api
 * Full changelog + positive / negative / boundary / edge.
 *
 * Auth: Web Dev SMT guest (pid=smt, key=palsgcvgscvvs)
 *
 *   node travel-apis/flight/scripts/probe-eng943-airport-search-smt-deep.js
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
const FLIGHT = '/v1/flights/airports';
const PICKER = '/v1/airports/search';

const OUT_JSON = path.join('travel-apis', 'flight', 'reports', 'eng943-airport-search-smt-deep-2026-11-27.json');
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
    countryCode: h.countryCode || null,
    address: h.address ?? null,
    tag: h.tag ?? null,
    preOrderEnabled: h.preOrderEnabled ?? null,
    aiportCodeCity: h.aiportCodeCity ?? h.airportCodeCity ?? null,
    nearby: h.nearby ?? h.isNearby ?? null,
    distance: h.distance ?? h.distanceKm ?? h.distance_km ?? null,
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
function sameList(a, b) {
  return codes(a).join(',') === codes(b).join(',');
}
function sameTop(a, b, k = 1) {
  return codes(a).slice(0, k).join(',') === codes(b).slice(0, k).join(',');
}
function add(section, kind, rule, how, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ id: n, section, kind, rule, how, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section}/${kind} #${n} ${rule} — ${String(actual).slice(0, 240)}`);
}

async function guestAuth(base) {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json();
  const token = data?.token || data?.auth_token || null;
  if (!token) throw new Error(`guest auth failed ${base} ${r.status}`);
  return { base, token, partnerKey: KEY, correlationId: uuid() };
}

async function call(env, apiPath, query = {}) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(
      Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => [k, String(v)]),
    ),
  });
  const ts = createTimestamp();
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${env.token}`,
    'X-Partner-Key': env.partnerKey,
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': env.correlationId,
    'X-Timestamp': ts,
    'X-Signature': createSignature('', ts, SIGNING_KEY),
  };
  const r = await fetch(`${env.base}${apiPath}?${q}`, { method: 'GET', headers });
  let data;
  try { data = JSON.parse(await r.text()); } catch { data = {}; }
  return {
    http: r.status,
    hits: hitsOf(data).map(brief),
    total: data?.totalResults ?? data?.totalCount ?? null,
    info: data?.info || data?.error?.code || null,
    error: data?.error || null,
  };
}

function how(api, query) {
  return `GET ${api}?pid=smt&${new URLSearchParams(
    Object.fromEntries(Object.entries(query).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
  )}`;
}

async function both(cEnv, aEnv, api, query) {
  const [c, a] = await Promise.all([call(cEnv, api, query), call(aEnv, api, query)]);
  return { c, a, how: how(api, query) };
}

/** Classify: contract on canary first, then parity vs ak */
function verdict({ c, a, canaryPass, note }) {
  const parity = sameList(c.hits, a.hits) && c.total === a.total;
  const top1Same = sameTop(c.hits, a.hits, 1);
  let status = 'PASS';
  if (c.http >= 500) status = 'BUG';
  else if (!canaryPass) status = 'BUG';
  else if (!parity) status = 'DIFF';
  const actual = [
    `C HTTP ${c.http} n=${c.hits.length} total=${c.total ?? '-'} top=${topStr(c.hits, 5)}`,
    `A HTTP ${a.http} n=${a.hits.length} total=${a.total ?? '-'} top=${topStr(a.hits, 5)}`,
    parity ? 'parity' : top1Same ? 'DIFF(tail/total)' : 'DIFF(top1)',
    note || '',
  ].filter(Boolean).join(' | ');
  return {
    status,
    actual,
    evidence: {
      canary: { http: c.http, total: c.total, codes: codes(c.hits), hits: c.hits.slice(0, 10), info: c.info },
      ak: { http: a.http, total: a.total, codes: codes(a.hits), hits: a.hits.slice(0, 10), info: a.info },
    },
  };
}

async function main() {
  console.log('=== ENG-943 DEEP SMT canary vs ak ===');
  console.log({ CANARY, AK, PID, TIER });
  const cEnv = await guestAuth(CANARY);
  const aEnv = await guestAuth(AK);
  console.log('auth ok');

  // ── helpers for flight / picker ────────────────────────────────────────
  const flight = (q) => both(cEnv, aEnv, FLIGHT, { page: 0, perpage: 15, ...q });
  const picker = (q) => both(cEnv, aEnv, PICKER, { page: 0, perpage: 20, ...q });

  // ══════════════════════════════════════════════════════════════════════
  // 1. FLIGHT — airport codes (pos + case + whitespace boundary)
  // ══════════════════════════════════════════════════════════════════════
  for (const t of [
    { airport: 'DEL', expect: 'DEL', max: 1, kind: 'positive' },
    { airport: 'BOM', expect: 'BOM', max: 1, kind: 'positive' },
    { airport: 'PNQ', expect: 'PNQ', max: 1, kind: 'positive' },
    { airport: 'LHR', expect: 'LHR', max: 1, kind: 'positive' },
    { airport: 'del', expect: 'DEL', max: 1, kind: 'boundary' },
    { airport: 'bom', expect: 'BOM', max: 1, kind: 'boundary' },
    { airport: 'Del', expect: 'DEL', max: 1, kind: 'boundary' },
    { airport: ' BOM ', expect: 'BOM', max: 1, kind: 'boundary' },
    { airport: 'BLR', expect: 'BLR', max: 1, kind: 'positive' },
    { airport: 'HYD', expect: 'HYD', max: 1, kind: 'positive' },
    { airport: 'MAA', expect: 'MAA', max: 1, kind: 'positive' },
    { airport: 'CCU', expect: 'CCU', max: 1, kind: 'positive' },
    { airport: 'DXB', expect: 'DXB', max: 1, kind: 'positive' },
    { airport: 'SIN', expect: 'SIN', max: 1, kind: 'positive' },
    { airport: 'BKK', expect: 'BKK', max: 1, kind: 'positive' },
    { airport: 'JFK', expect: 'JFK', max: 1, kind: 'positive' },
    { airport: 'SEA', expect: 'SEA', max: 1, kind: 'positive' },
    { airport: 'CDG', expect: 'CDG', max: 1, kind: 'positive' },
    { airport: 'XXX', expect: null, max: 99, kind: 'negative', emptyOrMiss: true },
    { airport: 'ZZZ', expect: null, max: 99, kind: 'negative', emptyOrMiss: true },
  ]) {
    const { c, a, how: h } = await flight({ airport: t.airport });
    const rank = t.expect ? rankOf(c.hits, t.expect) : null;
    const canaryPass = t.emptyOrMiss
      ? c.http < 500 && (c.hits.length === 0 || rankOf(c.hits, t.airport) == null)
      : c.http === 200 && rank != null && rank <= t.max;
    const v = verdict({ c, a, canaryPass, note: t.expect ? `${t.expect}@${rank || 'MISS'}` : 'miss/empty' });
    add('FLIGHT_CODE', t.kind, `code ${JSON.stringify(t.airport)}`, h, t.emptyOrMiss ? 'safe empty/miss' : `${t.expect} rank<=${t.max}`, v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 2. FLIGHT — names
  // ══════════════════════════════════════════════════════════════════════
  for (const t of [
    { q: 'heathrow', expect: 'LHR', max: 1 },
    { q: 'Heathrow', expect: 'LHR', max: 1 },
    { q: 'kempegowda', expect: 'BLR', max: 2 },
    { q: 'changi', expect: 'SIN', max: 2 },
    { q: 'Chhatrapati', expect: 'BOM', max: 2 },
    { q: 'indira gandhi', expect: 'DEL', max: 2 },
  ]) {
    const { c, a, how: h } = await flight({ airport: t.q });
    const rank = rankOf(c.hits, t.expect);
    const v = verdict({ c, a, canaryPass: c.http === 200 && rank != null && rank <= t.max, note: `${t.expect}@${rank || 'MISS'}` });
    add('FLIGHT_NAME', 'positive', `name "${t.q}"`, h, `${t.expect} top ${t.max}`, v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 3. FLIGHT — city / state / country
  // ══════════════════════════════════════════════════════════════════════
  for (const t of [
    { q: 'mumbai', expect: ['BOM'], max: 1 },
    { q: 'new delhi', expect: ['DEL'], max: 1 },
    { q: 'delhi', expect: ['DEL'], max: 1 },
    { q: 'goa', expect: ['GOI', 'GOX'], max: 2 },
    { q: 'india', expectAnyIndia: true },
    { q: 'london', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY', 'LON'], max: 3 },
    { q: 'paris', expect: ['CDG', 'ORY', 'PAR'], max: 3 },
    { q: 'new york', expect: ['JFK', 'LGA', 'EWR', 'NYC'], max: 3 },
    { q: 'dubai', expect: ['DXB'], max: 2 },
    { q: 'singapore', expect: ['SIN'], max: 2 },
    { q: 'bangkok', expect: ['BKK', 'DMK'], max: 2 },
    { q: 'seattle', expect: ['SEA'], max: 2 },
    { q: 'maharashtra', expectAny: true },
    { q: 'karnataka', expectAny: true },
    { q: 'united kingdom', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY', 'MAN', 'BHX', 'EDI'], max: 5 },
  ]) {
    const { c, a, how: h } = await flight({ airport: t.q });
    let canaryPass = false;
    if (t.expectAnyIndia) canaryPass = c.http === 200 && c.hits.length > 0 && c.hits.some(isIndia);
    else if (t.expectAny) canaryPass = c.http === 200 && c.hits.length > 0;
    else {
      const rank = rankOf(c.hits, t.expect);
      canaryPass = c.http === 200 && rank != null && rank <= t.max;
    }
    const v = verdict({ c, a, canaryPass });
    add('FLIGHT_CITY', 'positive', `city/country "${t.q}"`, h, t.expect ? `${[].concat(t.expect).join('|')} top ${t.max}` : 'non-empty', v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 4. Normalize / synonym variants
  // ══════════════════════════════════════════════════════════════════════
  const normPairs = [
    ['mumbai', 'mumbai airport'],
    ['mumbai', 'MUMBAI,'],
    ['mumbai', 'Mumbai'],
    ['mumbai', 'MUMBAI'],
    ['delhi', 'new delhi'],
    ['bombay', 'mumbai'],
    ['bangalore', 'bengaluru'],
    ['madras', 'chennai'],
    ['calcutta', 'kolkata'],
  ];
  for (const [aQ, bQ] of normPairs) {
    const A = await flight({ airport: aQ });
    const B = await flight({ airport: bQ });
    const sameC = sameList(A.c.hits, B.c.hits);
    const sameA = sameList(A.a.hits, B.a.hits);
    // changelog explicit: mumbai airport == mumbai; MUMBAI, == mumbai
    const requiredSame = (aQ === 'mumbai' && (bQ === 'mumbai airport' || bQ === 'MUMBAI,'));
    const canaryPass = A.c.http === 200 && B.c.http === 200 && (requiredSame ? sameC : true);
    let status = canaryPass ? (sameC === sameA || !requiredSame ? (sameList(A.c.hits, A.a.hits) ? 'PASS' : 'DIFF') : 'DIFF') : 'BUG';
    if (requiredSame && !sameC) status = 'BUG';
    else if (requiredSame && sameC && !sameList(A.c.hits, A.a.hits)) status = 'DIFF';
    else if (requiredSame && sameC) status = sameList(A.c.hits, A.a.hits) && sameList(B.c.hits, B.a.hits) ? 'PASS' : 'DIFF';
    add(
      'FLIGHT_NORMALIZE',
      requiredSame ? 'positive' : 'boundary',
      `"${aQ}" vs "${bQ}"`,
      `${A.how} | ${B.how}`,
      requiredSame ? 'same code list' : 'document sameness',
      status,
      `canarySame=${sameC} akSame=${sameA} C[${aQ}]=${codes(A.c.hits).join(',')} C[${bQ}]=${codes(B.c.hits).join(',')}`,
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 5. Typos (changelog + extras)
  // ══════════════════════════════════════════════════════════════════════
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
    { q: 'dehli', expect: ['DEL'], max: 2 },
    { q: 'bangalor', expect: ['BLR'], max: 3 },
    { q: 'hydrabad', expect: ['HYD'], max: 2 },
    { q: 'punee', expect: ['PNQ'], max: 2 },
    { q: 'goaa', expect: ['GOI', 'GOX'], max: 3 },
  ]) {
    const { c, a, how: h } = await flight({ airport: t.q });
    const rank = rankOf(c.hits, t.expect);
    const v = verdict({ c, a, canaryPass: c.http === 200 && rank != null && rank <= t.max, note: `@${rank || 'MISS'}` });
    add('FLIGHT_TYPO', 'positive', `typo "${t.q}"`, h, `${t.expect.join('|')} top ${t.max}`, v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 6. Nearby — up to 3 after top + distance/flag
  // ══════════════════════════════════════════════════════════════════════
  for (const q of ['BOM', 'DEL', 'LHR', 'BLR', 'DXB', 'mumbai', 'heathrow', 'seattle']) {
    const { c, a, how: h } = await flight({ airport: q, perpage: 12 });
    const top = c.hits[0];
    const after = c.hits.slice(1, 4);
    const flagged = c.hits.filter((x) => x.nearby != null || x.distance != null);
    const canaryPass = c.http === 200 && c.hits.length >= 1 && (after.length > 0 || flagged.length > 0);
    const v = verdict({
      c, a, canaryPass,
      note: `afterTop=${codes(after).join(',')} flagged=${flagged.length} distSample=${JSON.stringify(after.map((x) => x.distance))}`,
    });
    add('FLIGHT_NEARBY', 'positive', `nearby after "${q}"`, h, 'top + up to 3 nearby', v.status, v.actual, {
      ...v.evidence,
      top,
      after,
      // known: nearby rows may lack label/address/preOrder/tag
      nearbyMissingDetails: after.map((x) => ({
        code: x.airportCode,
        label: x.aiportCodeCity,
        address: x.address,
        pre: x.preOrderEnabled,
        tag: x.tag,
      })),
    });
  }

  // ══════════════════════════════════════════════════════════════════════
  // 7. Paging deep — pages 0..4, no repeats, nearby not repeated
  // ══════════════════════════════════════════════════════════════════════
  for (const airport of ['del', 'mumb', 'lon', 'a', 'par', 'new', 'bom', 'sin']) {
    const pagesC = [];
    const pagesA = [];
    for (let page = 0; page <= 4; page += 1) {
      pagesC.push(await call(cEnv, FLIGHT, { airport, page, perpage: 5 }));
      pagesA.push(await call(aEnv, FLIGHT, { airport, page, perpage: 5 }));
    }
    const codesC = pagesC.map((p) => codes(p.hits));
    const all = codesC.flat();
    const uniq = new Set(all);
    const overlap = [];
    for (let i = 0; i < codesC.length - 1; i += 1) {
      const o = codesC[i].filter((x) => codesC[i + 1].includes(x));
      if (o.length) overlap.push({ pages: `${i}/${i + 1}`, codes: o });
    }
    const httpOk = pagesC.every((p) => p.http === 200);
    const totals = pagesC.map((p) => p.total);
    // known: total drops by 3 after first page — do not BUG on that alone
    const totalDrop3 = totals[0] != null && totals[1] != null && totals[0] - totals[1] === 3;
    const canaryPass = httpOk && pagesC[0].hits.length > 0 && overlap.length === 0;
    let status = canaryPass ? 'PASS' : 'BUG';
    if (canaryPass && !sameList(pagesC[0].hits, pagesA[0].hits)) status = 'DIFF';
    add(
      'FLIGHT_PAGE',
      'boundary',
      `pages 0-4 airport=${airport} perpage=5`,
      how(FLIGHT, { airport, page: '0..4', perpage: 5 }),
      'no repeats; totals noted (drop-by-3 known)',
      status,
      `overlap=${JSON.stringify(overlap)} uniq=${uniq.size}/${all.length} totals=${totals.join('→')} drop3known=${totalDrop3} p0=${codesC[0].join(',')} akP0=${codes(pagesA[0].hits).join(',')}`,
      { canaryPages: codesC, akPage0: codes(pagesA[0].hits), totals },
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 8. tripType domestic / international — deep
  // ══════════════════════════════════════════════════════════════════════
  const tripCases = [
    { kind: 'positive', q: { airport: 'BOM', tripType: 'domestic' }, pass: (r) => r.http === 200 && r.hits.length && r.hits.every(isIndia) && rankOf(r.hits, 'BOM') },
    { kind: 'positive', q: { airport: 'DEL', tripType: 'domestic' }, pass: (r) => r.http === 200 && r.hits.length && r.hits.every(isIndia) && rankOf(r.hits, 'DEL') },
    { kind: 'positive', q: { airport: 'mumbai', tripType: 'domestic' }, pass: (r) => r.http === 200 && r.hits.every(isIndia) && rankOf(r.hits, 'BOM') },
    { kind: 'positive', q: { airport: 'BLR', tripType: 'domestic' }, pass: (r) => r.http === 200 && r.hits.every(isIndia) },
    { kind: 'negative', q: { airport: 'LHR', tripType: 'domestic' }, pass: (r) => r.http < 500 && (r.hits.length === 0 || r.hits.every(isIndia)) && rankOf(r.hits, 'LHR') == null },
    { kind: 'negative', q: { airport: 'DXB', tripType: 'domestic' }, pass: (r) => r.http < 500 && rankOf(r.hits, 'DXB') == null },
    { kind: 'negative', q: { airport: 'SIN', tripType: 'domestic' }, pass: (r) => r.http < 500 && rankOf(r.hits, 'SIN') == null },
    { kind: 'negative', q: { airport: 'CDG', tripType: 'domestic' }, pass: (r) => r.http < 500 && rankOf(r.hits, 'CDG') == null },
    { kind: 'negative', q: { airport: 'JFK', tripType: 'domestic' }, pass: (r) => r.http < 500 && rankOf(r.hits, 'JFK') == null },
    { kind: 'positive', q: { airport: 'LHR', tripType: 'international' }, pass: (r) => r.http === 200 && rankOf(r.hits, 'LHR') },
    { kind: 'positive', q: { airport: 'DXB', tripType: 'international' }, pass: (r) => r.http === 200 && rankOf(r.hits, 'DXB') },
    { kind: 'positive', q: { airport: 'del', tripType: 'international', perpage: 20 }, pass: (r) => r.http === 200 && r.hits.some(isIndia) && r.hits.some((h) => !isIndia(h)) },
    { kind: 'positive', q: { airport: 'LHR' }, pass: (r) => r.http === 200 && rankOf(r.hits, 'LHR') }, // omit = unfiltered
    { kind: 'edge', q: { airport: 'del', tripType: 'DOMESTIC' }, pass: (r) => r.http < 500 && ((r.http >= 400) || r.hits.every(isIndia)) },
    { kind: 'edge', q: { airport: 'lhr', tripType: 'International' }, pass: (r) => r.http < 500 && ((r.http >= 400) || rankOf(r.hits, 'LHR') != null) },
    { kind: 'edge', q: { airport: 'del', tripType: '<script>' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: 'del', tripType: '!@#$' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: 'del', tripType: '' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: 'del', tripType: 'GARBAGE' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: 'del', tripType: 'true' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: 'del', tripType: 'domestic,' }, pass: (r) => r.http < 500 },
    { kind: 'edge', q: { airport: '<script>', tripType: 'domestic' }, pass: (r) => r.http < 500 },
    // picker domestic
    { kind: 'positive', api: 'picker', q: { q: 'BOM', type: 'lounge', tripType: 'domestic' }, pass: (r) => r.http < 500 && (r.hits.length === 0 || r.hits.every(isIndia) || rankOf(r.hits, 'BOM')) },
    { kind: 'negative', api: 'picker', q: { q: 'LHR', type: 'lounge', tripType: 'domestic' }, pass: (r) => r.http < 500 && rankOf(r.hits, 'LHR') == null },
  ];
  for (const t of tripCases) {
    const { c, a, how: h } = t.api === 'picker' ? await picker(t.q) : await flight(t.q);
    const v = verdict({ c, a, canaryPass: t.pass(c) });
    add('TRIPTYPE', t.kind, JSON.stringify(t.q), h, 'tripType contract', v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 9. Junk / XSS / injection / boundary lengths
  // ══════════════════════════════════════════════════════════════════════
  for (const t of [
    { q: '!@#$', kind: 'negative' },
    { q: '<script>', kind: 'negative' },
    { q: '<img src=x onerror=alert(1)>', kind: 'negative' },
    { q: "'; DROP TABLE airports;--", kind: 'negative' },
    { q: '../../../etc/passwd', kind: 'negative' },
    { q: '', kind: 'edge' },
    { q: '   ', kind: 'edge' },
    { q: '\t\n', kind: 'edge' },
    { q: ';;;;', kind: 'edge' },
    { q: 'a'.repeat(200), kind: 'boundary' },
    { q: 'a'.repeat(500), kind: 'boundary' },
    { q: 'a'.repeat(2000), kind: 'boundary' },
    { q: '中文', kind: 'edge' },
    { q: 'मुंबई', kind: 'edge' },
    { q: '🙂✈️', kind: 'edge' },
    { q: 'null', kind: 'edge' },
    { q: '%00BOM', kind: 'edge' },
    { q: 'BOM\u0000DEL', kind: 'edge' },
    { q: 'mumbai\nairport', kind: 'edge' },
  ]) {
    const { c, a, how: h } = await flight({ airport: t.q });
    const v = verdict({ c, a, canaryPass: c.http < 500 && (c.http === 200 || (c.http >= 400 && c.http < 500)) });
    add('FLIGHT_JUNK', t.kind, `junk ${JSON.stringify(t.q).slice(0, 50)}`, h, 'never 500', v.status, v.actual, v.evidence);
  }
  // missing airport
  {
    const { c, a, how: h } = await both(cEnv, aEnv, FLIGHT, { page: 0, perpage: 10 });
    const v = verdict({ c, a, canaryPass: c.http < 500 });
    add('FLIGHT_JUNK', 'edge', 'missing airport param', h, '4xx or safe; never 500', v.status, v.actual, v.evidence);
  }

  // ══════════════════════════════════════════════════════════════════════
  // 10. Browse / location (best-effort API)
  // ══════════════════════════════════════════════════════════════════════
  const browseTries = [
    { airport: 'a', perpage: 15 },
    { q: 'a', perpage: 15 }, // may 400 on flight
    { airport: 'a', lat: '47.6062', lng: '-122.3321', perpage: 15 },
    { airport: 'a', latitude: '47.6062', longitude: '-122.3321', perpage: 15 },
    { airport: 'a', lat: '28.6139', lng: '77.2090', perpage: 15 },
    { airport: 'a', location: 'seattle', perpage: 15 },
    { airport: 'a', location: 'delhi', perpage: 15 },
    { airport: 'a', location: 'invalid-xyz', perpage: 15 },
    { airport: 'a', location: '', perpage: 15 },
  ];
  for (const q of browseTries) {
    const { c, a, how: h } = await flight(q);
    const indiaFirst = c.hits.length > 0 && isIndia(c.hits[0]);
    const canaryPass = c.http < 500;
    const v = verdict({ c, a, canaryPass, note: `indiaFirst=${indiaFirst}` });
    add('BROWSE', 'boundary', `browse ${JSON.stringify(q)}`, h, 'never 500; SMT India-first when list returned', v.status, `${v.actual} | indiaFirst=${indiaFirst}`, v.evidence);
  }
  // blank location shouldn't break — already covered; mark shop-only geo nearest as NT if lat ignored
  {
    const sea = await flight({ airport: 'a', lat: '47.6062', lng: '-122.3321', perpage: 10 });
    const del = await flight({ airport: 'a', lat: '28.6139', lng: '77.2090', perpage: 10 });
    const seaFirst = codeOf(sea.c.hits[0]);
    const delFirst = codeOf(del.c.hits[0]);
    const geoWorks = seaFirst && delFirst && seaFirst !== delFirst;
    add(
      'BROWSE',
      'positive',
      'location allowed nearest (Seattle vs Delhi lat/lng)',
      'airport=a + lat/lng',
      'nearest airports differ by location',
      geoWorks ? (sameList(sea.c.hits, sea.a.hits) ? 'PASS' : 'DIFF') : 'NOT_TESTED',
      `seaTop=${seaFirst || '-'} delTop=${delFirst || '-'} sameOrder=${sameList(sea.c.hits, del.c.hits)} geoWorks=${geoWorks}`,
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 11. Service pickers — all types deep
  // ══════════════════════════════════════════════════════════════════════
  const services = [
    'lounge', 'fasttrack', 'dutyfree', 'meetngreet', 'porter', 'airportcompanion',
    'meetandgreet', 'duty-free', 'fast-track', 'airport-companion',
  ];
  const workingTypes = [];
  for (const type of services) {
    const { c, a, how: h } = await picker({ q: 'a', type, perpage: 50 });
    if (c.http === 200 && c.hits.length > 0) workingTypes.push(type);
    const missingCodes = c.hits.filter((h) => !codeOf(h));
    const delta = Math.abs((c.total ?? c.hits.length) - (a.total ?? a.hits.length));
    const knownFewer = /meet|porter|companion/i.test(type);
    let status = 'PASS';
    if (c.http >= 500) status = 'BUG';
    else if (c.hits.length === 0) status = 'NOT_TESTED';
    else if (missingCodes.length) status = 'BUG';
    else if (!sameList(c.hits, a.hits) || (delta > 0 && !(knownFewer && delta <= 3))) status = 'DIFF';
    add(
      'PICKER',
      'positive',
      `type=${type} list q=a codes+count vs ak`,
      h,
      'rows have codes; count≈ak (≤3 fewer known for M&G/porter/companion)',
      status,
      `n=${c.hits.length} total=${c.total} akTotal=${a.total} delta=${delta} missingCodes=${missingCodes.length} top=${codes(c.hits).slice(0, 8).join(',')}`,
      { canary: codes(c.hits).slice(0, 30), ak: codes(a.hits).slice(0, 30) },
    );
  }

  const primaryTypes = ['lounge', 'fasttrack', 'dutyfree', 'meetngreet', 'porter', 'airportcompanion'];
  for (const type of primaryTypes) {
    // code search first
    for (const code of ['BOM', 'PNQ', 'DEL', 'LHR']) {
      const { c, a, how: h } = await picker({ q: code, type });
      const rank = rankOf(c.hits, code);
      let status = 'PASS';
      if (c.http >= 500) status = 'BUG';
      else if (c.http !== 200 || c.hits.length === 0) status = 'NOT_TESTED';
      else if (rank !== 1) status = 'BUG';
      else if (!sameList(c.hits, a.hits)) status = 'DIFF';
      add('PICKER', 'positive', `type=${type} code ${code} first`, h, `${code} rank 1`, status, `rank=${rank || 'MISS'} top=${topStr(c.hits, 4)}`, {
        canary: codes(c.hits), ak: codes(a.hits),
      });
    }
    // city + typos — no flight nearby trio
    for (const t of [
      { q: 'mumbai', expect: 'BOM' },
      { q: 'mumbay', expect: 'BOM' },
      { q: 'london', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY'] },
      { q: 'dubai', expect: 'DXB' },
      { q: 'chenai', expect: 'MAA' },
    ]) {
      const { c, a, how: h } = await picker({ q: t.q, type });
      const flightR = await flight({ airport: t.q });
      const rank = rankOf(c.hits, t.expect);
      const pickerExtra = Math.max(0, c.hits.length - 1);
      const flightExtra = Math.max(0, flightR.c.hits.length - 1);
      let status = 'PASS';
      if (c.http >= 500) status = 'BUG';
      else if (c.http === 200 && c.hits.length === 0) status = 'BUG';
      else if (rank == null || rank > 2) status = 'BUG';
      else if (!sameList(c.hits, a.hits)) status = 'DIFF';
      add(
        'PICKER',
        'positive',
        `type=${type} city/typo "${t.q}" (no flight-nearby inject)`,
        h,
        'expected near top; picker ≠ flight nearby trio',
        status,
        `rank=${rank || 'MISS'} pickerN=${c.hits.length} flightN=${flightR.c.hits.length} pickerExtra=${pickerExtra} flightExtra=${flightExtra} top=${topStr(c.hits, 4)}`,
        { picker: codes(c.hits), flight: codes(flightR.c.hits), ak: codes(a.hits) },
      );
    }
    // junk in picker
    for (const q of ['!@#$', '<script>', 'zzzzxxx']) {
      const { c, a, how: h } = await picker({ q, type });
      const v = verdict({ c, a, canaryPass: c.http < 500 });
      add('PICKER', 'negative', `type=${type} junk ${q}`, h, 'never 500', v.status, v.actual, v.evidence);
    }
  }

  // terminals lounge/FT vs ak for several airports
  for (const type of ['lounge', 'fasttrack']) {
    for (const code of ['BOM', 'DEL', 'BLR', 'LHR', 'DXB']) {
      const { c, a, how: h } = await picker({ q: code, type });
      const hit = c.hits.find((x) => codeOf(x) === code) || c.hits[0];
      const aHit = a.hits.find((x) => codeOf(x) === code) || a.hits[0];
      const same =
        JSON.stringify(hit?.terminals) === JSON.stringify(aHit?.terminals) &&
        JSON.stringify(hit?.terminalSides) === JSON.stringify(aHit?.terminalSides);
      let status = 'PASS';
      if (c.http !== 200 || !hit) status = 'NOT_TESTED';
      else if (!same) status = 'DIFF';
      add(
        'PICKER',
        'positive',
        `type=${type} ${code} terminals vs ak`,
        h,
        'terminals+sides match ak',
        status,
        `C=${JSON.stringify(hit?.terminals)} A=${JSON.stringify(aHit?.terminals)} sidesC=${JSON.stringify(hit?.terminalSides)}`,
        { canary: hit, ak: aHit },
      );
    }
  }

  // SMT India-first on pickers (except Fast Track = global)
  for (const type of primaryTypes) {
    const { c, a, how: h } = await picker({ q: 'a', type, perpage: 15 });
    if (!c.hits.length) {
      add('PICKER_PARTNER', 'positive', `SMT India-first type=${type}`, h, type === 'fasttrack' ? 'global order OK' : 'India first', 'NOT_TESTED', 'empty');
      continue;
    }
    const indiaFirst = isIndia(c.hits[0]);
    let status = 'PASS';
    if (type === 'fasttrack') {
      // global order — just never 500 + document
      status = c.http === 200 ? (sameList(c.hits, a.hits) ? 'PASS' : 'DIFF') : 'BUG';
    } else if (!indiaFirst) status = 'BUG';
    else if (!sameList(c.hits, a.hits)) status = 'DIFF';
    add(
      'PICKER_PARTNER',
      'positive',
      `SMT order type=${type}`,
      h,
      type === 'fasttrack' ? 'Fast Track uses global order' : 'India first',
      status,
      `indiaFirst=${indiaFirst} top=${topStr(c.hits, 6)} countries=${c.hits.slice(0, 6).map((x) => x.country).join('|')}`,
      { canary: codes(c.hits), ak: codes(a.hits) },
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 12. Airport details — label / address / preOrder / tag
  // ══════════════════════════════════════════════════════════════════════
  const detailCases = [
    { code: 'DEL', pre: true },
    { code: 'BOM', pre: true },
    { code: 'BLR', pre: true },
    { code: 'CCU', pre: false },
    { code: 'MAA', pre: false },
    { code: 'PNQ', pre: false },
    { code: 'HYD', pre: null },
    { code: 'GOI', pre: null },
    { code: 'COK', pre: null },
    { code: 'CCJ', pre: null },
    { code: 'DED', pre: null },
    { code: 'LHR', pre: null },
    { code: 'DXB', pre: null },
  ];
  for (const t of detailCases) {
    const { c, a, how: h } = await flight({ airport: t.code });
    const hit = c.hits.find((x) => codeOf(x) === t.code) || c.hits[0];
    const aHit = a.hits.find((x) => codeOf(x) === t.code) || a.hits[0];
    const labelOk = !!(hit?.aiportCodeCity || (hit?.airportCode && hit?.city));
    const addrOk = hit?.address != null && String(hit.address).length > 0;
    const pre = hit?.preOrderEnabled;
    const preOk =
      t.pre == null
        ? true
        : t.pre
          ? pre === true || pre === 1 || pre === '1'
          : pre === false || pre === 0 || pre === '0';
    // Local Offers tag: shown for smt — expect non-null ideally; if null on both document BUG vs changelog
    const tag = hit?.tag;
    let status = 'PASS';
    if (c.http !== 200 || codeOf(hit) !== t.code) status = 'BUG';
    else if (!labelOk || !addrOk || !preOk) status = 'BUG';
    else if (!sameTop(c.hits, a.hits, 1) || JSON.stringify(hit) !== JSON.stringify({ ...aHit, ...hit, /* compare key fields */ })) {
      // field-level vs ak
      const fieldsDiffer =
        hit?.aiportCodeCity !== aHit?.aiportCodeCity ||
        hit?.address !== aHit?.address ||
        hit?.preOrderEnabled !== aHit?.preOrderEnabled ||
        hit?.tag !== aHit?.tag;
      if (fieldsDiffer) status = 'DIFF';
    }
    add(
      'DETAILS',
      'positive',
      `${t.code} label/address/preOrder(${t.pre == null ? 'any' : t.pre ? 'yes' : 'no'})/tag`,
      h,
      'label+address+preOrder; Local Offers tag for smt',
      status,
      `label=${hit?.aiportCodeCity} addr=${hit?.address} pre=${pre} tag=${tag} | ak label=${aHit?.aiportCodeCity} addr=${aHit?.address} pre=${aHit?.preOrderEnabled} tag=${aHit?.tag}`,
      { canary: hit, ak: aHit, expectedPre: t.pre },
    );
  }

  // Local Offers specifically
  {
    const { c, a, how: h } = await flight({ airport: 'BOM' });
    const tag = c.hits[0]?.tag;
    const status = c.http === 200 && tag != null && String(tag).length ? (tag === a.hits[0]?.tag ? 'PASS' : 'DIFF') : 'BUG';
    add(
      'DETAILS',
      'positive',
      'Local Offers tag present for SMT (BOM)',
      h,
      'tag shown for smt',
      status,
      `canary.tag=${tag} ak.tag=${a.hits[0]?.tag}`,
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 13. Known don't-report checks (document, don't fail product for known)
  // ══════════════════════════════════════════════════════════════════════
  for (const q of ['frankfrt', 'frankfurt']) {
    const { c, a, how: h } = await flight({ airport: q });
    const top = codeOf(c.hits[0]);
    const fra = rankOf(c.hits, 'FRA');
    const fft = rankOf(c.hits, 'FFT');
    add(
      'KNOWN',
      'edge',
      `"${q}" FFT-above-FRA known`,
      h,
      'FRA present; FFT-first known OK',
      c.http === 200 && (fra != null || top === 'FRA' || top === 'FFT') ? 'PASS' : 'BUG',
      `top=${top} FRA@${fra || 'MISS'} FFT@${fft || 'MISS'} akTop=${codeOf(a.hits[0])}`,
    );
  }
  // Ben Gurion / Beirut / Damascus hidden in flight; pickers may be ≤3 fewer
  for (const code of ['TLV', 'BEY', 'DAM']) {
    const { c, a, how: h } = await flight({ airport: code });
    add(
      'KNOWN',
      'edge',
      `flight hide/check ${code} (BenGurion/Beirut/Damascus known)`,
      h,
      'document presence',
      c.http < 500 ? 'PASS' : 'BUG',
      `C rank=${rankOf(c.hits, code) || 'MISS'} n=${c.hits.length} A rank=${rankOf(a.hits, code) || 'MISS'}`,
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // 14. Wide parity matrix
  // ══════════════════════════════════════════════════════════════════════
  const parityQs = [
    'BOM', 'DEL', 'PNQ', 'BLR', 'HYD', 'MAA', 'CCU', 'GOI', 'AMD', 'COK', 'CCJ', 'DED',
    'LHR', 'LGW', 'DXB', 'SIN', 'BKK', 'CDG', 'ORY', 'JFK', 'EWR', 'LGA', 'SEA', 'SFO', 'LAX',
    'mumbai', 'delhi', 'chennai', 'bangalore', 'bengaluru', 'hyderabad', 'kolkata', 'pune',
    'london', 'paris', 'dubai', 'singapore', 'bangkok', 'seattle', 'new york', 'frankfurt',
    'india', 'goa', 'ahmedabad',
  ];
  for (const q of parityQs) {
    const { c, a, how: h } = await flight({ airport: q, perpage: 12 });
    const v = verdict({ c, a, canaryPass: c.http < 500 && c.http === 200 && c.hits.length > 0 });
    add('PARITY', 'boundary', `parity "${q}"`, h, 'canary vs ak', v.status, v.actual, v.evidence);
  }

  // E2E booking — not in this catalog probe
  add('E2E', 'positive', 'Booking E2E all services vs ak-shop', 'not run', 'airport/terminal/products/prices', 'NOT_TESTED', 'catalog-only deep pass');

  // ══════════════════════════════════════════════════════════════════════
  // Report
  // ══════════════════════════════════════════════════════════════════════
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
  // meaningful diffs: top1 differs
  const top1Diffs = diffs.filter((d) => String(d.actual).includes('DIFF(top1)'));

  const report = {
    task: 'ENG-943',
    depth: 'deep',
    partner: PID,
    tierId: TIER,
    auth: 'Web Dev SMT guest',
    ranAt: new Date().toISOString(),
    canary: CANARY,
    ak: AK,
    workingPickerTypes: workingTypes,
    counts,
    bySection,
    byKind,
    bugs: bugs.map((b) => ({ id: b.id, section: b.section, kind: b.kind, rule: b.rule, actual: b.actual })),
    diffs: diffs.map((d) => ({ id: d.id, section: d.section, kind: d.kind, rule: d.rule, actual: d.actual })),
    top1Diffs: top1Diffs.map((d) => ({ id: d.id, section: d.section, rule: d.rule, actual: d.actual })),
    rows,
  };

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));

  const md = [
    `# ENG-943 DEEP — Airport search SMT · canary vs ak`,
    '',
    `**Ran:** ${report.ranAt}`,
    `**Partner:** \`${PID}\` · tier \`${TIER}\` · Web Dev SMT guest`,
    `**Canary:** \`${CANARY}\``,
    `**AK:** \`${AK}\``,
    `**Cases:** ${rows.length}`,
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
    `### By section`,
    '',
    `| Section | PASS | BUG | DIFF | NT |`,
    `|---------|-----:|----:|-----:|---:|`,
    ...Object.entries(bySection).map(([k, v]) => `| ${k} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.DIFF || 0} | ${v.NOT_TESTED || 0} |`),
    '',
    `## BUGs (canary fails contract)`,
    '',
    ...(bugs.length ? bugs.map((b) => `- **#${b.id}** [${b.section}/${b.kind}] ${b.rule} — ${b.actual}`) : ['- none']),
    '',
    `## Top-1 DIFFs (canary ranking ≠ ak)`,
    '',
    ...(top1Diffs.length ? top1Diffs.map((d) => `- **#${d.id}** [${d.section}] ${d.rule} — ${d.actual}`) : ['- none']),
    '',
    `## All DIFFs (${diffs.length})`,
    '',
    ...(diffs.length ? diffs.map((d) => `- **#${d.id}** [${d.section}] ${d.rule} — ${String(d.actual).slice(0, 200)}`) : ['- none']),
    '',
    `JSON: \`${OUT_JSON}\``,
  ].join('\n');
  fs.writeFileSync(OUT_MD, md);

  console.log('\n=== COUNTS ===', counts);
  console.log('BUGS', bugs.length, 'DIFFS', diffs.length, 'TOP1_DIFFS', top1Diffs.length);
  console.log('Report', OUT_JSON);
  if (counts.BUG > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
