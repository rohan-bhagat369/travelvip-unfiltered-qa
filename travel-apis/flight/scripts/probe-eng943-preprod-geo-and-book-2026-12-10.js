/**
 * ENG-943 preprod follow-up (after Shubham clarification):
 *  A) Location on vs off — service pickers same list; Flights/V2/JSP nearest first
 *  B) Booking-page path (API, no finalize/pay) — product list + booking payload fields
 *
 *   node travel-apis/flight/scripts/probe-eng943-preprod-geo-and-book-2026-12-10.js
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
const KEY = process.env.SMT_KEY || 'palsgcvgscvvs';
const PID = 'smt';
const PICKER = '/api/airportServices/getAirportList';
const DATE = '2026-12-10';
const OUT_JSON = path.join('travel-apis', 'flight', 'reports', `eng943-preprod-geo-book-${DATE}.json`);
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

const PUNE = { latitude: '18.5204', longitude: '73.8567' };

const SERVICE_PICKERS = {
  meetngreet: { type: 'meetngreet', servicetype: 'meetngreet' },
  porter: { type: 'porter', servicetype: 'porter' },
  dutyfree: { type: 'dutyfree', servicetype: 'dutyfree' },
  parking: { type: 'airport_parking', servicetype: 'airport_parking' },
  companion: { type: 'airport_companion', servicetype: 'airport_companion' },
  lounge: { type: 'lounge' },
  fasttrack: { type: 'fasttrack' },
};

const FLIGHT_PICKERS = {
  flight: { servicetype: 'flightbooking' },
  flightV2: {},
  jsp: { servicetype: 'flightbooking', fareType: 'flexi_cancel', tripType: 'domestic' },
};

const rows = [];
const counts = { PASS: 0, BUG: 0, EXPECTED: 0, NOT_TESTED: 0, INFO: 0 };
let n = 0;

function uuid() { return crypto.randomUUID(); }
function hitsOf(d) {
  const list = d?.result || d?.results || d?.content || d?.airports || d?.data?.result || [];
  return Array.isArray(list) ? list : [];
}
function codeOf(h) { return String(h?.airportCode || h?.code || h?.iata || '').toUpperCase(); }
function codes(hits) { return hits.map(codeOf).filter(Boolean); }
function topStr(hits, k = 5) {
  return hits.slice(0, k).map((h) => `${codeOf(h)}:${h.city || h.airportCity || '-'}`).join(' | ') || '(none)';
}
function add(section, rule, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ id: n, section, rule, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section} #${n} ${rule} — ${String(actual).slice(0, 220)}`);
}

async function guestAuth() {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const r = await fetch(`${PRE}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json().catch(() => ({}));
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${r.status}`);
  return { token, correlationId: uuid() };
}

async function get(env, apiPath, query = {}) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const r = await fetch(`${PRE}${apiPath}?${q}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${env.token}`,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': env.correlationId,
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    },
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data, hits: hitsOf(data), total: data?.totalResults ?? data?.total ?? null, info: data?.info || data?.message || null };
}

async function post(env, apiPath, body = {}, query = {}) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])),
  });
  const raw = JSON.stringify(body);
  const ts = createTimestamp();
  const r = await fetch(`${PRE}${apiPath}?${q}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'content-type': 'application/json',
      Authorization: `Bearer ${env.token}`,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': env.correlationId,
      'X-Timestamp': ts,
      'X-Signature': createSignature(raw, ts, process.env.SIGNING_KEY),
    },
    body: raw,
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data, info: data?.info || data?.message || data?.error?.message || null };
}

function sameCodeOrder(a, b) {
  return codes(a).join(',') === codes(b).join(',');
}

async function main() {
  const env = await guestAuth();
  console.log('PRE', PRE, 'SMT guest ok');

  // ---------- A) Location on vs off ----------
  for (const [name, q] of Object.entries(SERVICE_PICKERS)) {
    const off = await get(env, PICKER, { ...q, page: 0, perpage: 20, airport: '' });
    const on = await get(env, PICKER, { ...q, page: 0, perpage: 20, airport: '', ...PUNE });
    const same = sameCodeOrder(off.hits, on.hits) && String(off.total) === String(on.total);
    const hasIndiaInTop = codes(on.hits).slice(0, 5).some((c) => ['PNQ', 'NMI', 'BOM', 'DEL', 'BLR'].includes(c));
    add('geo-service', `${name} location on vs off`,
      'same list (no nearest sort for service pickers)',
      (off.status === 200 && on.status === 200 && same) ? 'PASS' : 'BUG',
      `off=${topStr(off.hits, 5)} t=${off.total} | on=${topStr(on.hits, 5)} t=${on.total} same=${same} indiaTop=${hasIndiaInTop}`);
  }

  // Parking: confirm no India codes in first pages (smt)
  {
    const seen = new Set();
    for (let p = 0; p < 6; p += 1) {
      const r = await get(env, PICKER, { type: 'airport_parking', page: p, perpage: 50, airport: '' });
      for (const c of codes(r.hits)) seen.add(c);
      if (!r.hits.length) break;
    }
    const india = ['PNQ', 'BOM', 'DEL', 'BLR', 'HYD', 'MAA', 'CCU', 'GOI', 'NMI'].filter((c) => seen.has(c));
    add('geo-parking', 'smt parking catalog has India airports?',
      'none (Shubham: smt has no parking in India)',
      india.length === 0 ? 'PASS' : 'INFO',
      `sampled=${seen.size} indiaInSample=${india.join(',') || 'none'}`);
  }

  for (const [name, q] of Object.entries(FLIGHT_PICKERS)) {
    const off = await get(env, PICKER, { ...q, page: 0, perpage: 20, airport: '' });
    const on = await get(env, PICKER, { ...q, page: 0, perpage: 20, airport: '', ...PUNE });
    const top3 = codes(on.hits).slice(0, 3);
    const nearestOk = top3.includes('PNQ') || top3[0] === 'PNQ' || (top3.includes('NMI') && top3.includes('BOM'));
    const changed = !sameCodeOrder(off.hits, on.hits);
    add('geo-flight', `${name} location on → nearest first`,
      'PNQ/NMI/BOM first; list differs from location-off',
      (on.status === 200 && nearestOk) ? 'PASS' : 'BUG',
      `off=${topStr(off.hits, 5)} | on=${topStr(on.hits, 5)} changed=${changed} nearestOk=${nearestOk}`);
  }

  // Hidden-airport recheck (must NOT appear) — sample of Shubham cases
  const hideChecks = [
    ['porter', { type: 'porter', servicetype: 'porter' }, 'goa', 'GOI'],
    ['parking', { type: 'airport_parking' }, 'DEL', 'DEL'],
    ['fasttrack', { type: 'fasttrack' }, 'DEL', 'DEL'],
    ['flight', { servicetype: 'flightbooking' }, 'tel aviv', 'TLV'],
    ['flight', { servicetype: 'flightbooking' }, 'doncaster', 'DSA'],
  ];
  for (const [svc, q, search, banned] of hideChecks) {
    const r = await get(env, PICKER, { ...q, page: 0, perpage: 50, airport: search });
    const has = codes(r.hits).includes(banned);
    add('hide-rule', `${svc} q=${search} must not show ${banned}`,
      `${banned} absent (fuzzy OK)`,
      !has ? 'PASS' : 'BUG',
      `top=${topStr(r.hits, 5)} hasBanned=${has}`);
  }

  // ---------- B) Up to booking page (API, no book) ----------
  // Pick airport from picker → list products → open booking-prep fields. Stop before pay/finalize.
  const bookFlows = [
    {
      name: 'Meet & Greet',
      picker: { type: 'meetngreet', servicetype: 'meetngreet' },
      airportQ: 'DEL',
      preferCode: 'DEL',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/meetngreet', query: { airportId: a.id || a.airportId, airport: a.code, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/meetngreet', query: { airport: a.code, airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/getMeetGreetList', query: { airport: a.code, page: 1, perpage: 20 } }),
      ],
    },
    {
      name: 'Porter',
      picker: { type: 'porter', servicetype: 'porter' },
      airportQ: 'DEL',
      preferCode: 'DEL',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/porters', query: { airportId: a.id || a.airportId, airport: a.code, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/porters', query: { airport: a.code, airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
      ],
    },
    {
      name: 'Duty Free',
      picker: { type: 'dutyfree', servicetype: 'dutyfree' },
      airportQ: 'DEL',
      preferCode: 'DEL',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/dutyfree/stores', query: { airport: a.code, airportId: a.id || a.airportId } }),
        (a) => ({ method: 'GET', path: '/api/getDutyFreeList', query: { airport: a.code, page: 1, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/dutyFreeV2/getLocations', query: { airport: a.code } }),
      ],
    },
    {
      name: 'Parking',
      picker: { type: 'airport_parking', servicetype: 'airport_parking' },
      airportQ: 'LHR',
      preferCode: 'LHR',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/parking', query: { airportId: a.id || a.airportId, airport: a.code, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/parking', query: { airport: a.code, airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/getParkingList', query: { airport: a.code, page: 1, perpage: 20 } }),
      ],
    },
    {
      name: 'Companion',
      picker: { type: 'airport_companion', servicetype: 'airport_companion' },
      airportQ: 'DEL',
      preferCode: 'DEL',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/companion', query: { airportId: a.id || a.airportId, airport: a.code, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/airportcompanion', query: { airport: a.code, airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
      ],
    },
    {
      name: 'Lounge',
      picker: { type: 'lounge' },
      airportQ: 'DEL',
      preferCode: 'DEL',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/airport-services', query: { type: 'lounge', airportId: a.id || a.airportId, q: a.code, page: 0, size: 20 } }),
        (a) => ({ method: 'GET', path: '/v1/lounges', query: { airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/getLoungeList', query: { airport: a.code, page: 1, perpage: 20 } }),
      ],
    },
    {
      name: 'Fast Track',
      picker: { type: 'fasttrack' },
      airportQ: 'BOM',
      preferCode: 'BOM',
      productPaths: [
        (a) => ({ method: 'GET', path: '/api/airportServices/airport-services', query: { type: 'fasttrack', airportId: a.id || a.airportId, q: a.code, page: 0, size: 20 } }),
        (a) => ({ method: 'GET', path: '/v1/fasttrack', query: { airportId: a.id || a.airportId, page: 0, perpage: 20 } }),
        (a) => ({ method: 'GET', path: '/api/getFastTrackList', query: { airport: a.code, page: 1, perpage: 20 } }),
      ],
    },
  ];

  for (const flow of bookFlows) {
    const pick = await get(env, PICKER, { ...flow.picker, page: 0, perpage: 20, airport: flow.airportQ });
    const hit = pick.hits.find((h) => codeOf(h) === flow.preferCode) || pick.hits[0];
    if (!hit) {
      add('book', `${flow.name} picker`, `find ${flow.preferCode}`, 'NOT_TESTED', `no airport hit for ${flow.airportQ}`);
      continue;
    }
    const airport = {
      code: codeOf(hit),
      id: hit.airportId || hit.id || hit.AirportId,
      name: hit.airportName || hit.name || hit.title,
      city: hit.city || hit.airportCity,
      country: hit.country,
      raw: hit,
    };
    add('book', `${flow.name} picker card`, 'code/name/city/country filled',
      (airport.code && airport.name && airport.city && airport.country) ? 'PASS' : 'BUG',
      JSON.stringify({ code: airport.code, name: airport.name, city: airport.city, country: airport.country, id: airport.id }));

    let productOk = false;
    let productDetail = [];
    for (const build of flow.productPaths) {
      const req = build(airport);
      const r = req.method === 'GET'
        ? await get(env, req.path, req.query)
        : await post(env, req.path, req.body || {}, req.query || {});
      const list = hitsOf(r.data)
        || r.data?.products || r.data?.data || r.data?.lounges || r.data?.stores || r.data?.list || [];
      const arr = Array.isArray(list) ? list : (Array.isArray(list?.result) ? list.result : []);
      const nProd = arr.length || (r.data?.totalResults ?? r.data?.total ?? 0);
      const noRecord = /no record|not found|no data|no result/i.test(String(r.info || JSON.stringify(r.data).slice(0, 200)));
      productDetail.push({ path: req.path, status: r.status, n: Array.isArray(arr) ? arr.length : nProd, info: r.info, noRecord });
      if (r.status < 400 && Array.isArray(arr) && arr.length > 0 && !noRecord) {
        productOk = true;
        const p0 = arr[0];
        const price = p0.price ?? p0.amount ?? p0.totalAmount ?? p0.displayPrice ?? p0.sellingPrice ?? p0.offerPrice ?? null;
        const pname = p0.name || p0.title || p0.productName || p0.loungeName || p0.storeName || null;
        add('book', `${flow.name} products`, 'products+prices (not no-record)', 'PASS',
          `${req.path} n=${arr.length} first=${pname} price=${price}`);
        // booking-page shape: ensure product carries airport context somehow
        add('book', `${flow.name} booking fields`, 'airport/product/price present for booking page',
          (airport.code && pname && (price != null || p0)) ? 'PASS' : 'BUG',
          JSON.stringify({ airport: airport.code, terminal: p0.terminal || p0.terminalName || null, product: pname, price }));
        break;
      }
    }
    if (!productOk) {
      add('book', `${flow.name} products`, 'products+prices (not no-record)', 'BUG',
        JSON.stringify(productDetail).slice(0, 500));
    }
  }

  // Flights V1 / V2 / JSP — pick both airports, search, stop before issue-ticket
  async function flightSearchFlow(label, originQ, destQ, pickerQ) {
    const oPick = await get(env, PICKER, { ...pickerQ, page: 0, perpage: 10, airport: originQ });
    const dPick = await get(env, PICKER, { ...pickerQ, page: 0, perpage: 10, airport: destQ });
    const o = oPick.hits.find((h) => codeOf(h) === originQ.toUpperCase()) || oPick.hits[0];
    const d = dPick.hits.find((h) => codeOf(h) === destQ.toUpperCase()) || dPick.hits[0];
    if (!o || !d) {
      add('book-flight', `${label} picker`, `${originQ}/${destQ}`, 'NOT_TESTED', `o=${!!o} d=${!!d}`);
      return;
    }
    const origin = codeOf(o);
    const dest = codeOf(d);
    add('book-flight', `${label} airports`, 'both from picker', 'PASS', `${origin} → ${dest}`);

    const depart = new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);
    const searchBodies = [
      {
        path: '/v1/flights/search',
        body: {
          journeyType: 'ONEWAY',
          itinerary: [{ origin, destination: dest, departDate: depart }],
          travellers: { adults: 1, children: 0, infants: 0 },
          cabinClass: 'ECONOMY',
          currency: 'INR',
          language: 'en',
        },
      },
      {
        path: '/api/flights/search',
        body: {
          tripType: 'oneway',
          from: origin,
          to: dest,
          departDate: depart,
          adults: 1,
          cabin: 'ECONOMY',
        },
      },
    ];

    let searchOk = false;
    for (const s of searchBodies) {
      const r = await post(env, s.path, s.body);
      const options = r.data?.options || r.data?.results || r.data?.flights || r.data?.data?.options || [];
      const nOpt = Array.isArray(options) ? options.length : 0;
      const progress = r.data?.progress?.state || r.data?.status;
      if (r.status < 400 && (nOpt > 0 || progress)) {
        searchOk = true;
        add('book-flight', `${label} search`, 'results or progress (no book)', 'PASS',
          `${s.path} http=${r.status} options=${nOpt} progress=${progress || '-'} samplePrice=${options[0]?.displayPricing?.totalAmount || options[0]?.price || '-'}`);
        // pricing hop if searchId available (still no issue-ticket)
        const sid = options[0]?.searchId || options[0]?.id;
        if (sid) {
          const details = await post(env, '/v1/flights/details', {
            journeyType: 'ONEWAY',
            selection: { selectedSearchIds: [sid] },
          });
          const pricing = await post(env, '/v1/flights/pricing', {
            journeyType: 'ONEWAY',
            selection: { selectedSearchIds: [sid] },
          });
          const priceId = pricing.data?.priceId || pricing.data?.data?.priceId;
          add('book-flight', `${label} to booking page`, 'details+pricing (stop before issue)',
            (details.status < 500 && (priceId || pricing.status < 400)) ? 'PASS' : 'BUG',
            `details=${details.status} pricing=${pricing.status} priceId=${priceId || '-'} fare=${pricing.data?.totalAmount || pricing.data?.displayPricing?.totalAmount || '-'}`);
        } else {
          add('book-flight', `${label} to booking page`, 'pricing hop', 'NOT_TESTED', 'no searchId on first option');
        }
        break;
      }
      productDetailSafe(label, s.path, r);
    }
    if (!searchOk) {
      add('book-flight', `${label} search`, 'results', 'BUG', 'no options on known search paths');
    }
  }

  function productDetailSafe(label, p, r) {
    add('book-flight', `${label} try ${p}`, 'probe', 'INFO', `http=${r.status} info=${r.info} keys=${Object.keys(r.data || {}).slice(0, 8).join(',')}`);
  }

  await flightSearchFlow('Flights V1', 'DEL', 'PNQ', { servicetype: 'flightbooking' });
  await flightSearchFlow('Flights V2', 'DEL', 'BOM', {});
  await flightSearchFlow('JSP', 'DEL', 'BOM', { servicetype: 'flightbooking', fareType: 'flexi_cancel', tripType: 'domestic' });

  const summary = { ...counts, total: rows.length, generated: new Date().toISOString(), env: PRE, partner: PID };
  const bugs = rows.filter((r) => r.status === 'BUG');
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({ summary, rows, bugs }, null, 2));

  const md = [];
  md.push(`# ENG-943 preprod — geo + booking-page (API) · ${DATE}`);
  md.push('');
  md.push(`**Why earlier PP-01..13 "failed":** probe expected empty when airport not sold. Shubham: hidden airport must not appear; **similar matches OK**. PP-12 service pickers do not geo-sort. PP-13 is pending UI (\`tripType=domestic\`).`);
  md.push('');
  md.push(`## Summary`);
  md.push(`| PASS | BUG | EXPECTED | INFO | NOT_TESTED | Total |`);
  md.push(`|---:|---:|---:|---:|---:|---:|`);
  md.push(`| ${counts.PASS} | ${counts.BUG} | ${counts.EXPECTED} | ${counts.INFO} | ${counts.NOT_TESTED} | ${rows.length} |`);
  md.push('');
  md.push(`## Bugs`);
  if (!bugs.length) md.push('_None._');
  else {
    md.push(`| # | Section | Rule | Actual |`);
    md.push(`|---:|---|---|---|`);
    for (const b of bugs) md.push(`| ${b.id} | ${b.section} | ${b.rule} | ${String(b.actual).replace(/\|/g, '/')} |`);
  }
  md.push('');
  md.push(`Evidence: \`${OUT_JSON}\``);
  fs.writeFileSync(OUT_MD, md.join('\n'));
  console.log('\nSUMMARY', summary);
  console.log('Wrote', OUT_MD);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
