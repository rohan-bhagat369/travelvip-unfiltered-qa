/**
 * ENG-943 — Airport search QA (canary-api vs ak-api)
 * Staging partner creds from .env for BOTH hosts.
 *
 * Covers positive / negative / boundary-edge from Shubham's changelog:
 * Flight search, tripType, paging, junk, typos, service pickers, details fields.
 * Shop-only (location geo browse UI, E2E book) → NOT_TESTED when no API surface.
 *
 *   node travel-apis/flight/scripts/probe-eng943-airport-search-canary-vs-ak.js
 */
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';

const CANARY = (process.env.CANARY_BASE || 'https://canary-api.travelvip.ai').replace(/\/$/, '');
const AK = (process.env.AK_BASE || 'https://ak-api.travelvip.ai').replace(/\/$/, '');
const FLIGHT_API = '/v1/flights/airports';
const PICKER_API = '/v1/airports/search';
const PERPAGE = Number(process.env.AIRPORT_PERPAGE || '10');
const OUT_JSON = path.join(
  'travel-apis',
  'flight',
  'reports',
  process.env.REPORT_OUT || 'eng943-airport-search-canary-vs-ak-2026-11-27.json',
);
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

const rows = [];
const counts = { PASS: 0, BUG: 0, NOT_TESTED: 0, DIFF: 0 };
let n = 0;

function hitsOf(data) {
  const list = data?.result || data?.results || data?.content || data?.airports || [];
  return Array.isArray(list) ? list : [];
}

function codeOf(h) {
  return String(h?.airportCode || h?.code || h?.iata || '').toUpperCase();
}

function brief(h) {
  if (!h) return null;
  return {
    airportCode: codeOf(h) || null,
    airportName: h.airportName || h.name || null,
    city: h.city || h.cityName || null,
    country: h.country || h.countryName || null,
    countryCode: h.countryCode || null,
    address: h.address ?? null,
    tag: h.tag ?? null,
    preOrderEnabled: h.preOrderEnabled ?? null,
    aiportCodeCity: h.aiportCodeCity ?? h.airportCodeCity ?? null,
    nearby: h.nearby ?? h.isNearby ?? h.nearbyAirports ?? null,
    distance: h.distance ?? h.distanceKm ?? h.distance_km ?? null,
    terminals: h.terminals ?? null,
    terminalSides: h.terminalSides ?? null,
    latitude: h.latitude ?? null,
    longitude: h.longitude ?? null,
  };
}

function codes(hits) {
  return hits.map(codeOf).filter(Boolean);
}

function topStr(hits, k = 5) {
  return hits
    .slice(0, k)
    .map((h) => `${codeOf(h)}:${h.city || '-'}`)
    .join(' | ') || '(none)';
}

function isIndia(h) {
  const c = String(h?.country || '').trim().toLowerCase();
  const cc = String(h?.countryCode || '').trim().toUpperCase();
  return c === 'india' || cc === 'IN';
}

function rankOf(hits, want) {
  const set = (Array.isArray(want) ? want : [want]).map((c) => String(c).toUpperCase());
  for (let i = 0; i < hits.length; i += 1) {
    if (set.includes(codeOf(hits[i]))) return i + 1;
  }
  return null;
}

function sameCodeList(a, b) {
  return codes(a).join(',') === codes(b).join(',');
}

function add(section, kind, rule, how, expected, status, actual, extra = {}) {
  n += 1;
  const row = { id: n, section, kind, rule, how, expected, status, actual, ...extra };
  rows.push(row);
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section}/${kind} #${n} ${rule} — ${String(actual).slice(0, 220)}`);
  return row;
}

async function authClient(base) {
  process.env.BASE_URL = base;
  process.env.CORRELATION_ID = randomUUID();
  clearSession();
  const session = await authenticate(true);
  session.client.setCorrelationId(process.env.CORRELATION_ID);
  return { client: session.client, base, correlationId: process.env.CORRELATION_ID };
}

async function call(env, pathName, query = {}) {
  const q = { lang: 'en', currency: 'INR', ...query };
  const res = await env.client.request({
    method: 'GET',
    path: pathName,
    query: q,
    signed: true,
    auth: true,
  });
  const hits = hitsOf(res.data).map(brief);
  return {
    http: res.status,
    ok: res.ok,
    hits,
    total: res.data?.totalResults ?? res.data?.totalCount ?? null,
    error: res.data?.error || null,
    info: res.data?.info || null,
    apiStatus: res.data?.status ?? null,
    rawKeys: res.data ? Object.keys(res.data) : [],
    query: q,
  };
}

function howOf(pathName, q) {
  const params = new URLSearchParams();
  Object.entries(q || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) params.set(k, String(v));
  });
  return `GET ${pathName}?${params}`;
}

function never500(r) {
  return r.http < 500;
}

function scoreBoth(canary, ak, { passIf, note }) {
  const canaryOk = passIf(canary);
  const akOk = passIf(ak);
  const codeDiff = !sameCodeList(canary.hits, ak.hits);
  const totalDiff = canary.total !== ak.total;
  let status = 'PASS';
  if (!canaryOk) status = 'BUG';
  else if (codeDiff || (totalDiff && canary.http === 200 && ak.http === 200)) status = 'DIFF';
  // If canary fails expectation → BUG even if ak matches failure
  if (!canaryOk) status = 'BUG';
  const actual = [
    `canary HTTP ${canary.http} n=${canary.hits.length} total=${canary.total ?? '-'} top=${topStr(canary.hits, 4)}`,
    `ak HTTP ${ak.http} n=${ak.hits.length} total=${ak.total ?? '-'} top=${topStr(ak.hits, 4)}`,
    note || '',
    codeDiff ? 'CODE_ORDER_DIFF' : 'codes_match',
  ]
    .filter(Boolean)
    .join(' | ');
  return {
    status,
    actual,
    canaryOk,
    akOk,
    codeDiff,
    canary: { http: canary.http, total: canary.total, codes: codes(canary.hits), hits: canary.hits.slice(0, 8), info: canary.info, error: canary.error },
    ak: { http: ak.http, total: ak.total, codes: codes(ak.hits), hits: ak.hits.slice(0, 8), info: ak.info, error: ak.error },
  };
}

async function main() {
  console.log('=== ENG-943 Airport search canary vs ak (staging creds) ===');
  console.log('CANARY', CANARY);
  console.log('AK', AK);
  console.log('PARTNER', process.env.PARTNER_ID, 'TIER', process.env.TIER_ID);

  const canaryEnv = await authClient(CANARY);
  const akEnv = await authClient(AK);

  async function bothFlight(query) {
    const [c, a] = await Promise.all([
      call(canaryEnv, FLIGHT_API, { page: 0, perpage: PERPAGE, ...query }),
      call(akEnv, FLIGHT_API, { page: 0, perpage: PERPAGE, ...query }),
    ]);
    return { canary: c, ak: a, how: howOf(FLIGHT_API, { page: 0, perpage: PERPAGE, ...query }) };
  }

  async function bothPicker(query) {
    const [c, a] = await Promise.all([
      call(canaryEnv, PICKER_API, { page: 0, perpage: PERPAGE, ...query }),
      call(akEnv, PICKER_API, { page: 0, perpage: PERPAGE, ...query }),
    ]);
    return { canary: c, ak: a, how: howOf(PICKER_API, { page: 0, perpage: PERPAGE, ...query }) };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // A. FLIGHT SEARCH — Positive (codes / names / city-state-country)
  // ═══════════════════════════════════════════════════════════════════════
  const iataPos = [
    { q: 'DEL', expect: 'DEL', maxRank: 1 },
    { q: 'BOM', expect: 'BOM', maxRank: 1 },
    { q: 'PNQ', expect: 'PNQ', maxRank: 1 },
    { q: 'LHR', expect: 'LHR', maxRank: 1 },
    { q: 'del', expect: 'DEL', maxRank: 1 },
    { q: 'bom', expect: 'BOM', maxRank: 1 },
  ];
  for (const t of iataPos) {
    const { canary, ak, how } = await bothFlight({ airport: t.q });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.maxRank,
      note: `expect ${t.expect} rank<=${t.maxRank}`,
    });
    add('FLIGHT_CODE', 'positive', `airport code ${t.q} → ${t.expect}`, how, `${t.expect} first`, scored.status, scored.actual, scored);
  }

  const namePos = [
    { q: 'heathrow', expect: 'LHR', maxRank: 1 },
    { q: 'kempegowda', expect: 'BLR', maxRank: 2 },
    { q: 'changi', expect: 'SIN', maxRank: 2 },
  ];
  for (const t of namePos) {
    const { canary, ak, how } = await bothFlight({ airport: t.q });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.maxRank,
    });
    add('FLIGHT_NAME', 'positive', `airport name "${t.q}" → ${t.expect}`, how, `${t.expect} in top ${t.maxRank}`, scored.status, scored.actual, scored);
  }

  const cityPos = [
    { q: 'mumbai', expect: ['BOM'], maxRank: 1 },
    { q: 'new delhi', expect: ['DEL'], maxRank: 1 },
    { q: 'goa', expect: ['GOI', 'GOX'], maxRank: 2 },
    { q: 'india', expectMaxNonEmpty: true },
    { q: 'london', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY', 'LON'], maxRank: 3 },
    { q: 'paris', expect: ['CDG', 'ORY', 'PAR'], maxRank: 3 },
    { q: 'new york', expect: ['JFK', 'LGA', 'EWR', 'NYC'], maxRank: 3 },
  ];
  for (const t of cityPos) {
    const { canary, ak, how } = await bothFlight({ airport: t.q });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http !== 200) return false;
        if (t.expectMaxNonEmpty) return r.hits.length > 0;
        return rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.maxRank;
      },
    });
    add(
      'FLIGHT_CITY',
      'positive',
      `city/country "${t.q}"`,
      how,
      t.expectMaxNonEmpty ? 'non-empty India-ish results' : `${(t.expect || []).join('|')} in top ${t.maxRank}`,
      scored.status,
      scored.actual,
      scored,
    );
  }

  // Same-results variants
  {
    const a = await bothFlight({ airport: 'mumbai' });
    const b = await bothFlight({ airport: 'mumbai airport' });
    const canarySame = sameCodeList(a.canary.hits, b.canary.hits);
    const akSame = sameCodeList(a.ak.hits, b.ak.hits);
    // Changelog: "mumbai airport" gives same results as "mumbai"
    const status = a.canary.http === 200 && b.canary.http === 200 && canarySame ? 'PASS' : 'BUG';
    add(
      'FLIGHT_NORMALIZE',
      'positive',
      '"mumbai airport" same results as "mumbai"',
      `${a.how} vs ${b.how}`,
      'same code list on canary (ak noted)',
      status,
      `canarySame=${canarySame} akSame=${akSame} mumbai=${codes(a.canary.hits).join(',')} mumbai_airport=${codes(b.canary.hits).join(',')}`,
      {
        canary: { mumbai: codes(a.canary.hits), mumbaiAirport: codes(b.canary.hits), totals: [a.canary.total, b.canary.total] },
        ak: { mumbai: codes(a.ak.hits), mumbaiAirport: codes(b.ak.hits), totals: [a.ak.total, b.ak.total] },
      },
    );
  }
  {
    const a = await bothFlight({ airport: 'mumbai' });
    const b = await bothFlight({ airport: 'MUMBAI,' });
    const canarySame = sameCodeList(a.canary.hits, b.canary.hits);
    add(
      'FLIGHT_NORMALIZE',
      'positive',
      '"MUMBAI," same results as "mumbai"',
      `${a.how} vs ${b.how}`,
      'same code list',
      a.canary.http === 200 && b.canary.http === 200 && canarySame ? 'PASS' : 'BUG',
      `canarySame=${canarySame} mumbai=${codes(a.canary.hits).join(',')} MUMBAI,=${codes(b.canary.hits).join(',')}`,
      { canaryTotals: [a.canary.total, b.canary.total], akSame: sameCodeList(a.ak.hits, b.ak.hits) },
    );
  }
  {
    const a = await bothFlight({ airport: 'mumbai' });
    const b = await bothFlight({ airport: 'Mumbai' });
    const c = await bothFlight({ airport: 'MUMBAI' });
    const same =
      sameCodeList(a.canary.hits, b.canary.hits) && sameCodeList(a.canary.hits, c.canary.hits);
    add(
      'FLIGHT_NORMALIZE',
      'boundary',
      'case variants mumbai / Mumbai / MUMBAI same',
      a.how,
      'same codes',
      a.canary.http === 200 && same ? 'PASS' : 'BUG',
      `same=${same} tops=${codes(a.canary.hits).slice(0, 4)} / ${codes(b.canary.hits).slice(0, 4)} / ${codes(c.canary.hits).slice(0, 4)}`,
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // B. Typos (changelog list)
  // ═══════════════════════════════════════════════════════════════════════
  const typos = [
    { q: 'mumbay', expect: ['BOM'], maxRank: 2 },
    { q: 'chenai', expect: ['MAA'], maxRank: 2 },
    { q: 'hyderbad', expect: ['HYD'], maxRank: 2 },
    { q: 'kolkatta', expect: ['CCU'], maxRank: 2 },
    { q: 'ahmedabd', expect: ['AMD'], maxRank: 2 },
    { q: 'singapor', expect: ['SIN'], maxRank: 2 },
    { q: 'londn', expect: ['LHR', 'LGW', 'LON', 'STN', 'LTN'], maxRank: 3 },
    { q: 'dubaii', expect: ['DXB'], maxRank: 2 },
    { q: 'bangkk', expect: ['BKK', 'DMK'], maxRank: 3 },
    { q: 'heathrw', expect: ['LHR'], maxRank: 2 },
  ];
  for (const t of typos) {
    const { canary, ak, how } = await bothFlight({ airport: t.q });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => r.http === 200 && rankOf(r.hits, t.expect) != null && rankOf(r.hits, t.expect) <= t.maxRank,
    });
    add('FLIGHT_TYPO', 'positive', `typo "${t.q}" → ${t.expect.join('|')}`, how, `in top ${t.maxRank}`, scored.status, scored.actual, scored);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // C. Nearby airports (up to 3 after top)
  // ═══════════════════════════════════════════════════════════════════════
  for (const q of ['BOM', 'DEL', 'LHR', 'mumbai', 'heathrow']) {
    const { canary, ak, how } = await bothFlight({ airport: q, perpage: 10 });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http !== 200 || r.hits.length < 1) return false;
        // Nearby may be explicit field OR subsequent rows after exact match
        const withFlag = r.hits.filter((h) => h.nearby != null || h.distance != null);
        const afterTop = r.hits.length >= 2 && r.hits.length <= 12;
        return withFlag.length > 0 || afterTop;
      },
      note: 'up to 3 nearby after top (field or following rows)',
    });
    const cNearby = canary.hits.filter((h) => h.nearby != null || h.distance != null);
    add(
      'FLIGHT_NEARBY',
      'positive',
      `nearby after top for "${q}"`,
      how,
      'top hit + up to 3 nearby (distance/flag or next rows)',
      scored.status,
      `${scored.actual} | canaryNearbyFlags=${cNearby.length} afterTopCodes=${codes(canary.hits).slice(1, 4).join(',')}`,
      scored,
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // D. Paging — no repeats / no missing nearby repeats
  // ═══════════════════════════════════════════════════════════════════════
  for (const q of ['del', 'mumb', 'lon', 'a']) {
    const pagesC = [];
    const pagesA = [];
    for (const page of [0, 1, 2, 3]) {
      const [c, a] = await Promise.all([
        call(canaryEnv, FLIGHT_API, { airport: q, page, perpage: 5 }),
        call(akEnv, FLIGHT_API, { airport: q, page, perpage: 5 }),
      ]);
      pagesC.push(c);
      pagesA.push(a);
    }
    const codesC = pagesC.map((p) => codes(p.hits));
    const allC = codesC.flat();
    const uniqC = new Set(allC);
    const overlap = [];
    for (let i = 0; i < codesC.length - 1; i += 1) {
      const o = codesC[i].filter((c) => codesC[i + 1].includes(c));
      if (o.length) overlap.push({ pages: `${i}/${i + 1}`, codes: o });
    }
    const httpOk = pagesC.every((p) => p.http === 200);
    const noDupAcross = allC.length === uniqC.size;
    const status = httpOk && pagesC[0].hits.length > 0 && overlap.length === 0 ? 'PASS' : 'BUG';
    // Known: total drops by 3 after first page — do not BUG solely on total shrink
    const totals = pagesC.map((p) => p.total);
    add(
      'FLIGHT_PAGE',
      'boundary',
      `paging pages 0-3 airport=${q} perpage=5`,
      howOf(FLIGHT_API, { airport: q, page: '0..3', perpage: 5 }),
      'HTTP 200; no airport repeated across consecutive pages',
      status,
      `httpOk=${httpOk} overlap=${JSON.stringify(overlap)} uniq=${uniqC.size}/${allC.length} totals=${totals.join('→')} akP0=${codes(pagesA[0].hits).join(',')}`,
      { canaryPages: codesC, akPage0: codes(pagesA[0].hits), totals },
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // E. Domestic / international
  // ═══════════════════════════════════════════════════════════════════════
  const tripPos = [
    { q: { airport: 'BOM', tripType: 'domestic' }, expect: 'only-india', must: 'BOM' },
    { q: { airport: 'DEL', tripType: 'domestic' }, expect: 'only-india', must: 'DEL' },
    { q: { airport: 'mumbai', tripType: 'domestic' }, expect: 'only-india', must: 'BOM' },
    { q: { airport: 'LHR', tripType: 'international' }, expect: 'has-LHR', must: 'LHR' },
    { q: { airport: 'DXB', tripType: 'international' }, expect: 'has-DXB', must: 'DXB' },
    { q: { airport: 'del', tripType: 'international', perpage: 20 }, expect: 'both' },
    { q: { airport: 'LHR' }, expect: 'has-LHR', must: 'LHR' }, // omit = unfiltered
  ];
  for (const t of tripPos) {
    const { canary, ak, how } = await bothFlight(t.q);
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http !== 200) return false;
        const india = r.hits.filter(isIndia).length;
        const non = r.hits.length - india;
        if (t.expect === 'only-india') {
          return r.hits.length > 0 && non === 0 && (!t.must || rankOf(r.hits, t.must) != null);
        }
        if (t.expect === 'has-LHR' || t.expect === 'has-DXB') {
          return rankOf(r.hits, t.must) != null;
        }
        if (t.expect === 'both') return india > 0 && non > 0;
        return false;
      },
    });
    add('FLIGHT_TRIPTYPE', 'positive', `tripType ${JSON.stringify(t.q)}`, how, t.expect, scored.status, scored.actual, scored);
  }

  const tripNeg = [
    { q: { airport: 'LHR', tripType: 'domestic' }, rule: 'domestic hides LHR' },
    { q: { airport: 'DXB', tripType: 'domestic' }, rule: 'domestic hides DXB' },
    { q: { airport: 'SIN', tripType: 'domestic' }, rule: 'domestic hides SIN' },
    { q: { airport: 'CDG', tripType: 'domestic' }, rule: 'domestic hides CDG' },
  ];
  for (const t of tripNeg) {
    const { canary, ak, how } = await bothFlight(t.q);
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http >= 500) return false;
        if (r.http === 200) return r.hits.every(isIndia) || r.hits.length === 0;
        return r.http >= 400 && r.http < 500;
      },
    });
    add('FLIGHT_TRIPTYPE', 'negative', t.rule, how, 'no foreign / empty / 4xx; never 500', scored.status, scored.actual, scored);
  }

  const tripEdge = [
    { q: { airport: 'del', tripType: '<script>' }, rule: 'tripType=<script>', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: '!@#$' }, rule: 'tripType=!@#$', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: '' }, rule: 'tripType empty', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: 'GARBAGE' }, rule: 'tripType=GARBAGE', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: 'true' }, rule: 'tripType=true', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: 'domestic,' }, rule: 'tripType trailing comma', expect: 'reject-or-safe' },
    { q: { airport: 'del', tripType: 'DOMESTIC' }, rule: 'tripType=DOMESTIC case', expect: 'case-domestic' },
    { q: { airport: 'lhr', tripType: 'International' }, rule: 'tripType=International case', expect: 'case-intl' },
    { q: { airport: '<script>', tripType: 'domestic' }, rule: 'airport=<script> + domestic', expect: 'never-500' },
  ];
  for (const t of tripEdge) {
    const { canary, ak, how } = await bothFlight(t.q);
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http >= 500) return false;
        if (t.expect === 'never-500') return true;
        if (t.expect === 'case-domestic') {
          if (r.http >= 400 && r.http < 500) return true;
          return r.http === 200 && r.hits.every(isIndia);
        }
        if (t.expect === 'case-intl') {
          if (r.http >= 400 && r.http < 500) return true;
          return r.http === 200 && (rankOf(r.hits, 'LHR') != null || r.hits.some((h) => !isIndia(h)));
        }
        // reject-or-safe
        if (r.http >= 400 && r.http < 500) return true;
        return r.http === 200; // some envs ignore invalid tripType
      },
    });
    add('FLIGHT_TRIPTYPE', 'edge', t.rule, how, t.expect, scored.status, scored.actual, scored);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // F. Junk / boundary input
  // ═══════════════════════════════════════════════════════════════════════
  const junk = [
    { q: '!@#$', label: 'special !@#$' },
    { q: '<script>', label: 'HTML <script>' },
    { q: '<img src=x onerror=alert(1)>', label: 'HTML img xss' },
    { q: "'; DROP TABLE airports;--", label: 'sql injection-ish' },
    { q: '../../../etc/passwd', label: 'path traversal' },
    { q: '', label: 'empty string' },
    { q: '   ', label: 'spaces only' },
    { q: '\t\n', label: 'whitespace tab/newline' },
    { q: ';;;;', label: 'semicolons' },
    { q: 'a'.repeat(200), label: '200-char' },
    { q: 'a'.repeat(500), label: '500-char' },
    { q: 'a'.repeat(2000), label: '2000-char' },
    { q: '中文', label: 'unicode CJK' },
    { q: 'मुंबई', label: 'unicode Devanagari mumbai' },
    { q: '🙂', label: 'emoji' },
    { q: 'null', label: 'literal null' },
    { q: 'undefined', label: 'literal undefined' },
    { q: '%00BOM', label: 'null-byte-ish percent' },
    { q: 'BOM\u0000', label: 'BOM with null char' },
  ];
  for (const t of junk) {
    const { canary, ak, how } = await bothFlight({ airport: t.q });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => never500(r) && (r.http === 200 || (r.http >= 400 && r.http < 500)),
      note: 'junk must not break (never 500)',
    });
    add('FLIGHT_JUNK', 'negative', t.label, how, 'never 500; 200 empty/default or 4xx', scored.status, scored.actual, scored);
  }

  // Missing airport param
  {
    const [c, a] = await Promise.all([
      call(canaryEnv, FLIGHT_API, { page: 0, perpage: PERPAGE }),
      call(akEnv, FLIGHT_API, { page: 0, perpage: PERPAGE }),
    ]);
    // delete airport key — call() always merges; so request without airport:
    const scored = scoreBoth(c, a, {
      passIf: (r) => never500(r) && ((r.http >= 400 && r.http < 500) || r.http === 200),
    });
    add(
      'FLIGHT_JUNK',
      'edge',
      'missing airport param',
      howOf(FLIGHT_API, { page: 0, perpage: PERPAGE }),
      '4xx MISSING_AIRPORT or safe 200; never 500',
      scored.status,
      scored.actual,
      scored,
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // G. Service pickers
  // ═══════════════════════════════════════════════════════════════════════
  const services = [
    'lounge',
    'fasttrack',
    'dutyfree',
    'meetngreet',
    'porter',
    'airportcompanion',
  ];
  // also try alternate type spellings
  const serviceAliases = {
    meetngreet: ['meetngreet', 'meetandgreet', 'meet-greet'],
    airportcompanion: ['airportcompanion', 'airport-companion', 'companion'],
    dutyfree: ['dutyfree', 'duty-free'],
    fasttrack: ['fasttrack', 'fast-track'],
  };

  for (const type of services) {
    const { canary, ak, how } = await bothPicker({ q: 'BOM', type });
    const bomRank = rankOf(canary.hits, 'BOM');
    let status = 'PASS';
    if (canary.http >= 500 || ak.http >= 500) status = 'BUG';
    else if (canary.http !== 200) status = canary.http >= 400 ? 'NOT_TESTED' : 'BUG';
    else if (bomRank !== 1) status = 'BUG';
    else if (!sameCodeList(canary.hits, ak.hits)) status = 'DIFF';
    add(
      'PICKER',
      'positive',
      `type=${type} code search BOM first`,
      how,
      'BOM rank 1; never 500',
      status,
      `canary HTTP ${canary.http} BOM@${bomRank || 'MISS'} top=${topStr(canary.hits, 4)} | ak top=${topStr(ak.hits, 4)}`,
      { canary: codes(canary.hits), ak: codes(ak.hits) },
    );
  }

  // Resolve working type param for meetngreet / companion if primary fails empty
  for (const [canon, aliases] of Object.entries(serviceAliases)) {
    let best = null;
    for (const type of aliases) {
      const { canary } = await bothPicker({ q: 'a', type, perpage: 5 });
      if (canary.http === 200 && canary.hits.length > 0) {
        best = type;
        break;
      }
    }
    add(
      'PICKER',
      'edge',
      `resolve type alias for ${canon}`,
      `try ${aliases.join('|')}`,
      'at least one alias returns rows for q=a',
      best ? 'PASS' : 'NOT_TESTED',
      best ? `working type=${best}` : `no alias returned rows for ${canon}`,
      { aliases, best },
    );
  }

  // City / typo in pickers — no flight-style nearby trio
  const pickerCity = [
    { q: 'mumbai', type: 'lounge', expect: 'BOM' },
    { q: 'mumbay', type: 'lounge', expect: 'BOM' },
    { q: 'london', type: 'lounge', expect: ['LHR', 'LGW', 'STN', 'LTN', 'LCY'] },
    { q: 'dubai', type: 'lounge', expect: 'DXB' },
    { q: 'BOM', type: 'fasttrack', expect: 'BOM' },
    { q: 'PNQ', type: 'fasttrack', expect: 'PNQ' },
  ];
  for (const t of pickerCity) {
    const { canary, ak, how } = await bothPicker({ q: t.q, type: t.type });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => {
        if (r.http !== 200) return false;
        const rank = rankOf(r.hits, t.expect);
        return rank != null && rank <= 2;
      },
    });
    // Changelog: picker search does NOT add 3 nearby after top like flight search
    const flight = await bothFlight({ airport: t.q });
    const flightExtra = Math.max(0, flight.canary.hits.length - 1);
    const pickerExtra = Math.max(0, canary.hits.length - 1);
    add(
      'PICKER',
      'positive',
      `picker type=${t.type} q=${t.q} → ${Array.isArray(t.expect) ? t.expect.join('|') : t.expect}`,
      how,
      'expected code near top; picker should not inject flight nearby trio',
      scored.status,
      `${scored.actual} | flightAfterTop=${flightExtra} pickerAfterTop=${pickerExtra}`,
      { ...scored, flightCodes: codes(flight.canary.hits), pickerCodes: codes(canary.hits) },
    );
  }

  // Airport code on every picker row
  for (const type of ['lounge', 'fasttrack', 'dutyfree']) {
    const { canary, ak, how } = await bothPicker({ q: 'a', type, perpage: 20 });
    const missing = canary.hits.filter((h) => !codeOf(h));
    const status =
      canary.http === 200 && canary.hits.length > 0 && missing.length === 0
        ? sameCodeList(canary.hits, ak.hits)
          ? 'PASS'
          : 'DIFF'
        : canary.http < 500 && canary.hits.length === 0
          ? 'NOT_TESTED'
          : 'BUG';
    add(
      'PICKER',
      'positive',
      `type=${type} every row has airportCode`,
      how,
      'airportCode present on all rows',
      status,
      `http=${canary.http} n=${canary.hits.length} missingCodes=${missing.length} vsAk=${sameCodeList(canary.hits, ak.hits)}`,
      { canaryCodes: codes(canary.hits), akCodes: codes(ak.hits) },
    );
  }

  // Terminals for lounge / fasttrack vs ak
  for (const type of ['lounge', 'fasttrack']) {
    const { canary, ak, how } = await bothPicker({ q: 'BOM', type, perpage: 5 });
    const cTerm = canary.hits[0]?.terminals;
    const aTerm = ak.hits[0]?.terminals;
    const same =
      JSON.stringify(cTerm) === JSON.stringify(aTerm) &&
      JSON.stringify(canary.hits[0]?.terminalSides) === JSON.stringify(ak.hits[0]?.terminalSides);
    add(
      'PICKER',
      'positive',
      `type=${type} BOM terminals match ak`,
      how,
      'terminals + terminalSides match ak-api',
      canary.http === 200 && ak.http === 200 && same ? 'PASS' : canary.http === 200 ? 'DIFF' : 'BUG',
      `canary terminals=${JSON.stringify(cTerm)} ak=${JSON.stringify(aTerm)} same=${same}`,
      { canaryHit: canary.hits[0], akHit: ak.hits[0] },
    );
  }

  // Picker junk
  for (const t of [
    { q: '!@#$', type: 'lounge' },
    { q: '<script>', type: 'lounge' },
    { q: 'zzzzxxx', type: 'fasttrack' },
  ]) {
    const { canary, ak, how } = await bothPicker(t);
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => never500(r),
    });
    add('PICKER', 'negative', `picker junk q=${t.q} type=${t.type}`, how, 'never 500', scored.status, scored.actual, scored);
  }

  // Counts per picker vs ak (first page q=a)
  for (const type of services) {
    const { canary, ak, how } = await bothPicker({ q: 'a', type, perpage: 50 });
    // Known: Meet & Greet / Porter / Companion may show up to 3 fewer — note DIFF not BUG if within 3 for those
    const delta = Math.abs((canary.total ?? canary.hits.length) - (ak.total ?? ak.hits.length));
    const knownFewer = ['meetngreet', 'porter', 'airportcompanion'].includes(type);
    let status = 'PASS';
    if (canary.http >= 500 || ak.http >= 500) status = 'BUG';
    else if (canary.http !== 200 || canary.hits.length === 0) status = 'NOT_TESTED';
    else if (delta > 0 && !(knownFewer && delta <= 3)) status = 'DIFF';
    else if (delta > 0 && knownFewer && delta <= 3) status = 'PASS'; // known don't report
    add(
      'PICKER',
      'boundary',
      `type=${type} total vs ak (q=a)`,
      how,
      knownFewer ? 'allow ≤3 fewer (known)' : 'totals match ak',
      status,
      `canary total=${canary.total ?? canary.hits.length} ak=${ak.total ?? ak.hits.length} delta=${delta}`,
      { canaryTop: codes(canary.hits).slice(0, 10), akTop: codes(ak.hits).slice(0, 10) },
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // H. Airport details fields
  // ═══════════════════════════════════════════════════════════════════════
  const detailCodes = [
    { code: 'DEL', preOrder: true },
    { code: 'BOM', preOrder: true },
    { code: 'BLR', preOrder: true },
    { code: 'CCU', preOrder: false },
    { code: 'MAA', preOrder: false },
    { code: 'PNQ', preOrder: false },
  ];
  for (const t of detailCodes) {
    const { canary, ak, how } = await bothFlight({ airport: t.code });
    const hit = canary.hits.find((h) => codeOf(h) === t.code) || canary.hits[0];
    const akHit = ak.hits.find((h) => codeOf(h) === t.code) || ak.hits[0];
    const hasLabel = !!(hit?.aiportCodeCity || (hit?.airportCode && hit?.city));
    const fields = {
      code: hit?.airportCode,
      city: hit?.city,
      label: hit?.aiportCodeCity,
      address: hit?.address,
      preOrderEnabled: hit?.preOrderEnabled,
      tag: hit?.tag,
      country: hit?.country,
    };
    // Label can be composed client-side as "DEL - New Delhi" if aiportCodeCity null
    const labelOk = hasLabel;
    const pre =
      hit?.preOrderEnabled === true || hit?.preOrderEnabled === false || hit?.preOrderEnabled === null
        ? hit?.preOrderEnabled
        : hit?.preOrderEnabled;
    let status = 'PASS';
    if (canary.http !== 200 || codeOf(hit) !== t.code) status = 'BUG';
    else if (hit?.preOrderEnabled == null && hit?.address == null && hit?.aiportCodeCity == null) {
      // fields null on partner API — still document; treat as BUG vs changelog expectation for pre-order flag presence
      status = 'BUG';
    }
    add(
      'DETAILS',
      'positive',
      `${t.code} code-city / address / preOrder(expected ${t.preOrder ? 'yes' : 'no'}) / tag`,
      how,
      `label present; preOrder=${t.preOrder}; address; tag per partner`,
      status,
      `fields=${JSON.stringify(fields)} akPre=${akHit?.preOrderEnabled} labelOk=${labelOk}`,
      { canary: hit, ak: akHit, expectedPreOrder: t.preOrder },
    );
  }

  // Known catalog city name diffs — don't report as bugs
  for (const t of [
    { code: 'COK', note: 'Kochi (known city-name catalog diff)' },
    { code: 'GOI', note: 'Dabolim (known)' },
    { code: 'CCJ', note: 'Kozhikode (known)' },
    { code: 'DED', note: 'Dehradun (known)' },
  ]) {
    const { canary, ak, how } = await bothFlight({ airport: t.code });
    add(
      'DETAILS',
      'edge',
      `${t.code} city vs ak (${t.note})`,
      how,
      'document city/address; known diff OK',
      canary.http === 200 && rankOf(canary.hits, t.code) === 1 ? 'PASS' : 'BUG',
      `canary city=${canary.hits[0]?.city} addr=${canary.hits[0]?.address} | ak city=${ak.hits[0]?.city}`,
      { canary: canary.hits[0], ak: ak.hits[0] },
    );
  }

  // Known frankfrt / frankfurt
  for (const q of ['frankfrt', 'frankfurt']) {
    const { canary, ak, how } = await bothFlight({ airport: q });
    const top = codeOf(canary.hits[0]);
    // Known: FFT above FRA — don't report; PASS if FRA or known FFT-first
    const status =
      canary.http === 200 && (top === 'FRA' || top === 'FFT' || rankOf(canary.hits, 'FRA') != null)
        ? 'PASS'
        : 'BUG';
    add(
      'KNOWN',
      'edge',
      `"${q}" ranking (known FFT-above-FRA OK)`,
      how,
      'FRA present; FFT-first is known do-not-report',
      status,
      `top=${top} FRA@${rankOf(canary.hits, 'FRA') || 'MISS'} FFT@${rankOf(canary.hits, 'FFT') || 'MISS'} vsAkTop=${codeOf(ak.hits[0])}`,
      { canary: codes(canary.hits), ak: codes(ak.hits) },
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // I. Partner / homepage browse — API surfaces limited
  // ═══════════════════════════════════════════════════════════════════════
  for (const pid of ['smt', 'ent', 'tvs', 'vgm', '']) {
    const { canary, ak, how } = await bothFlight({ airport: 'a', pid: pid || undefined, perpage: 15 });
    // Document order; smt should prefer India first when supported
    const topCountries = canary.hits.slice(0, 8).map((h) => h.country);
    const indiaFirst = canary.hits.length > 0 && isIndia(canary.hits[0]);
    let status = 'PASS';
    if (!never500(canary) || !never500(ak)) status = 'BUG';
    else if (pid === 'smt' && canary.http === 200 && canary.hits.length > 0 && !indiaFirst) {
      // may only apply on blank browse / shop — mark DIFF if foreign first
      status = canary.hits.some(isIndia) ? 'DIFF' : 'PASS';
    }
    add(
      'PARTNER',
      'boundary',
      `pid=${pid || '(omit)'} airport=a order`,
      how,
      'smt → India first; others global; never 500',
      status,
      `topCountries=${topCountries.join('|')} indiaFirst=${indiaFirst} codes=${codes(canary.hits).slice(0, 6).join(',')}`,
      { canary: codes(canary.hits), ak: codes(ak.hits) },
    );
  }

  // Location browse — no working lat/lng on flight airports without airport param
  {
    add(
      'BROWSE',
      'edge',
      'Homepage location blocked/allowed (Seattle/Delhi nearest)',
      'no partner-API blank browse with lat/lng found (MISSING_AIRPORT / query required)',
      'shop UI / catalog browse',
      'NOT_TESTED',
      'API requires airport/q; geo browse not exposed on /v1/flights/airports or /v1/airports/search without q',
    );
    add(
      'PARTNER',
      'edge',
      'smt India-first / ent UK lounge-first on blank picker browse',
      'blank picker returns "query parameter is required"',
      'shop UI partner ordering',
      'NOT_TESTED',
      'needs canary-shop / ak-shop or catalog auth',
    );
    add(
      'DETAILS',
      'edge',
      'Local Offers tag smt vs other partners',
      'tag field null on partner flight airports response',
      'shown for smt / no partner; hidden others',
      'NOT_TESTED',
      'tag always null on sampled /v1/flights/airports hits',
    );
    add(
      'E2E',
      'positive',
      'Booking E2E lounge/FT/M&G/porter/DF/companion/flights vs ak-shop',
      'out of this catalog compare pass',
      'correct airport/terminal/products/prices',
      'NOT_TESTED',
      'book flow not run in this probe',
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // J. Cross-host parity spot matrix (extra diffs)
  // ═══════════════════════════════════════════════════════════════════════
  const parityQs = [
    'BOM', 'DEL', 'PNQ', 'BLR', 'HYD', 'MAA', 'CCU', 'GOI', 'AMD', 'COK',
    'LHR', 'DXB', 'SIN', 'BKK', 'CDG', 'JFK', 'SEA',
    'mumbai', 'delhi', 'chennai', 'bangalore', 'hyderabad',
    'paris', 'dubai', 'singapore', 'bangkok', 'seattle',
  ];
  for (const q of parityQs) {
    const { canary, ak, how } = await bothFlight({ airport: q, perpage: 10 });
    const scored = scoreBoth(canary, ak, {
      passIf: (r) => never500(r) && r.http === 200 && r.hits.length > 0,
    });
    // Force DIFF visibility when codes differ even if both "pass"
    let status = scored.status;
    if (scored.canaryOk && scored.codeDiff) status = 'DIFF';
    add('PARITY', 'boundary', `parity q=${q}`, how, 'canary codes match ak', status, scored.actual, scored);
  }

  // Summary
  const bySection = {};
  const byKind = {};
  for (const row of rows) {
    bySection[row.section] = bySection[row.section] || { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0 };
    bySection[row.section][row.status] = (bySection[row.section][row.status] || 0) + 1;
    byKind[row.kind] = byKind[row.kind] || { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0 };
    byKind[row.kind][row.status] = (byKind[row.kind][row.status] || 0) + 1;
  }

  const bugs = rows.filter((r) => r.status === 'BUG');
  const diffs = rows.filter((r) => r.status === 'DIFF');

  const report = {
    task: 'ENG-943',
    ranAt: new Date().toISOString(),
    canary: CANARY,
    ak: AK,
    partner: process.env.PARTNER_ID,
    tierId: process.env.TIER_ID,
    apis: { flight: FLIGHT_API, picker: PICKER_API },
    note: 'Staging .env creds on both hosts. Catalog :8181/:8686 not used (401 without catalog auth). Shop geo/E2E NOT_TESTED.',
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
    `# ENG-943 — Airport search canary vs ak`,
    '',
    `**Ran:** ${report.ranAt}`,
    `**Canary (new):** \`${CANARY}\``,
    `**AK (current):** \`${AK}\``,
    `**Creds:** api-staging partner \`${report.partner}\` tier \`${report.tierId}\``,
    `**APIs:** \`${FLIGHT_API}\` · \`${PICKER_API}\``,
    '',
    `## Score`,
    '',
    `| PASS | BUG | DIFF | NOT_TESTED |`,
    `|-----:|----:|-----:|-----------:|`,
    `| ${counts.PASS} | ${counts.BUG} | ${counts.DIFF} | ${counts.NOT_TESTED} |`,
    '',
    `### By kind`,
    '',
    `| Kind | PASS | BUG | DIFF | NOT_TESTED |`,
    `|------|-----:|----:|-----:|-----------:|`,
    ...Object.entries(byKind).map(
      ([k, v]) => `| ${k} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.DIFF || 0} | ${v.NOT_TESTED || 0} |`,
    ),
    '',
    `### By section`,
    '',
    `| Section | PASS | BUG | DIFF | NOT_TESTED |`,
    `|---------|-----:|----:|-----:|-----------:|`,
    ...Object.entries(bySection).map(
      ([k, v]) => `| ${k} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.DIFF || 0} | ${v.NOT_TESTED || 0} |`,
    ),
    '',
    `## BUGs`,
    '',
    ...(bugs.length
      ? bugs.map((b) => `- **#${b.id}** [${b.section}/${b.kind}] ${b.rule} — ${b.actual}`)
      : ['- none']),
    '',
    `## DIFFs (canary ≠ ak)`,
    '',
    ...(diffs.length
      ? diffs.map((d) => `- **#${d.id}** [${d.section}/${d.kind}] ${d.rule} — ${d.actual}`)
      : ['- none']),
    '',
    `## Full table`,
    '',
    `| # | Section | Kind | Rule | Status | Actual |`,
    `|---|---------|------|------|--------|--------|`,
    ...rows.map(
      (r) =>
        `| ${r.id} | ${r.section} | ${r.kind} | ${String(r.rule).replace(/\|/g, '\\|')} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 180)} |`,
    ),
    '',
    `## Notes`,
    '',
    `- Known don't-report (changelog): frankfrt/FFT, total drop-by-3 after page 1, nearby missing detail fields, COK/GOI/CCJ/DED city names, M&G/Porter/Companion ≤3 fewer.`,
    `- Catalog \`34.100.165.39:8181|:8686\` returns 401 with partner staging token — not in this run.`,
    `- Homepage geo browse / Local Offers / E2E book → NOT_TESTED (shop or catalog auth).`,
    '',
    `JSON: \`${OUT_JSON}\``,
  ].join('\n');

  fs.writeFileSync(OUT_MD, md);
  console.log('\n=== COUNTS ===', counts);
  console.log('BY KIND', byKind);
  console.log('BY SECTION', bySection);
  console.log('BUGS', bugs.length, 'DIFFS', diffs.length);
  console.log('Report', OUT_JSON);
  console.log('MD', OUT_MD);
  if (counts.BUG > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
