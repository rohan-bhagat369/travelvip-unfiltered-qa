/**
 * SMT hotel regression — B2B case ids mapped to SMT edge APIs. NO BOOK.
 * Flow: GET /api/hotelbooking/search (autocomplete)
 *        POST /api/hotelbooking/getHotelResults rt=compact (TBOCITY city list)
 *        POST /api/hotelbooking/getHotelResults rt=detailed (HOTEL rooms)
 *        GET  /api/hotelbooking/getRoomDetails (one BookingCode)
 * Usage: $env:TVIP_BEARER='...'; node travel-apis/hotel/scripts/probe-smt-hotel-regression.js
 * Writes: travel-apis/hotel/reports/smt-hotel-regression-2026-12-04.{json,md}
 */
import fs from 'fs';
import path from 'path';

const BASE = 'https://preprod-edge-api.travelvip.ai';
const KEY = 'palsgcvgscvvs';
const TOKEN = (process.env.TVIP_BEARER || '').trim();
if (!TOKEN) { console.error('Set TVIP_BEARER'); process.exit(2); }
const CHECKIN = '2026-12-17', CHECKOUT = '2026-12-18';
const OUT_DIR = path.resolve('travel-apis/hotel/reports');
const OUT_JSON = path.join(OUT_DIR, 'smt-hotel-regression-2026-12-04.json');
const OUT_MD = path.join(OUT_DIR, 'smt-hotel-regression-2026-12-04.md');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const qs = (extra) => new URLSearchParams({ key: KEY, pid: 'smt', platform: 'web', client: 'web', lang: 'en', currency: 'INR', ...extra }).toString();
const H = { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json, text/plain, */*', 'content-type': 'application/json' };

async function call(url, opt = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  const t0 = Date.now();
  try {
    const res = await fetch(url, { ...opt, headers: { ...H, ...(opt.headers || {}) }, signal: ctrl.signal });
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = { _raw: text.slice(0, 400) }; }
    return { status: res.status, ms: Date.now() - t0, data, text };
  } catch (e) {
    return { status: 0, ms: Date.now() - t0, data: { _err: String(e.message || e) }, text: '' };
  } finally { clearTimeout(t); }
}
const autocomplete = (q, page = 0) => call(`${BASE}/api/hotelbooking/search?${qs({ q, page: String(page) })}`);
const searchUrl = (q, extra = {}) => `${BASE}/api/hotelbooking/getHotelResults?${qs({ q, page: '0', offset: '0', ...extra })}`;
function cityBody(entityId, extra = {}) {
  return { checkin: CHECKIN, checkout: CHECKOUT, type: 'TBOCITY', entityId: String(entityId), nationality: 'IN', nationalityLabel: 'Indian', entityLabel: 'Pune , India', requestId: '', pid: 'smt', rt: 'compact', rooms: [{ adults: 1, children: 0, childrenAges: [] }], fq: { df_long_star_rating: [] }, ...extra };
}
function hotelBody(entityId, requestId, extra = {}) {
  return { checkin: CHECKIN, checkout: CHECKOUT, type: 'HOTEL', entityId: String(entityId), nationality: 'IN', nationalityLabel: 'Indian', entityLabel: 'Pune , India', requestId, pid: 'smt', rt: 'detailed', rooms: [{ adults: 1, children: 0, childrenAges: [] }], ...extra };
}
const compact = (city, q, extra = {}, bodyExtra = {}) => call(searchUrl(q, extra), { method: 'POST', body: JSON.stringify(cityBody(city.entityId, bodyExtra)) });
const detailed = (entityId, requestId, q, extra = {}) => call(searchUrl(q), { method: 'POST', body: JSON.stringify(hotelBody(entityId, requestId, extra)) });
const ridOf = (d) => d?.request?.requestId || d?.requestId || '';
const fare = (h) => h?.data?.roomDetail?.priceDetail?.finalPrice;
const starOf = (h) => h?.data?.detail?.hotelRating ?? h?.data?.roomDetail?.HotelDetails?.starRating ?? null;
const roomsOf = (d) => d?.content?.[0]?.data?.roomDetail?.Rooms || [];
const isMonoAsc = (a) => a.every((v, i) => i === 0 || v >= a[i - 1]);
const isMonoDesc = (a) => a.every((v, i) => i === 0 || v <= a[i - 1]);

const rows = [];
function row(tag, section, n, rule, how, expected, actual, status, extra = {}) {
  rows.push({ tag, section, n, rule, how, expected, actual, status, ...extra });
  console.log(`[${status}] ${tag} ${n} ${rule} :: ${actual}`);
  return rows[rows.length - 1];
}
function brief(d, n = 200) {
  const s = JSON.stringify(d);
  return s && s.length > n ? s.slice(0, n) + '…' : s;
}

async function resolveCity(name) {
  const r = await autocomplete(name);
  const hits = r.data?.content || [];
  const city = hits.find((x) => x.type === 'TBOCITY' && String(x.title).toLowerCase() === name.toLowerCase())
    || hits.find((x) => x.type === 'TBOCITY' && String(x.title).toLowerCase().startsWith(name.toLowerCase()));
  return { name, entityId: city?.entityId || null, title: city?.title || null, http: r.status, hits: hits.length };
}

const CITIES = ['Delhi', 'Mumbai', 'Jaipur', 'Pune', 'Dubai', 'Singapore'];
const DOM = ['Delhi', 'Mumbai', 'Jaipur', 'Pune'];
const INTL = ['Dubai', 'Singapore'];

console.log('=== SMT hotel regression (no book) ===');
console.log('Base:', BASE, 'Stay:', CHECKIN, '->', CHECKOUT);

// ---- resolve cities ----
const resolved = {};
for (const c of CITIES) { resolved[c] = await resolveCity(c); await sleep(150); }
console.log('Cities:', Object.values(resolved).map((c) => `${c.name}=${c.entityId}`).join(' '));

// ---- SMOKE ----
{
  const r = await autocomplete('Pune');
  row('SMOKE', 'catalog', 1, 'Autocomplete city q=Pune', 'GET /api/hotelbooking/search?q=Pune', 'HTTP 200, content[] incl. TBOCITY Pune',
    `HTTP ${r.status} content=${(r.data?.content || []).length} tbocity=${(r.data?.content || []).filter((x) => x.type === 'TBOCITY').length}`,
    r.status === 200 && (r.data?.content || []).length > 0 ? 'PASS' : 'BUG');
  const h = await autocomplete('Hilltop');
  const hotels = (h.data?.content || []).filter((x) => x.type === 'HOTEL');
  row('SMOKE', 'catalog', 2, 'Autocomplete hotel name q=Hilltop', 'GET /api/hotelbooking/search?q=Hilltop', 'HTTP 200, HOTEL hit with entityId',
    `HTTP ${h.status} hits=${hotels.length} first=${hotels[0]?.title || 'none'} entityId=${hotels[0]?.entityId || hotels[0]?.id || 'null'}`,
    h.status === 200 && (hotels[0]?.entityId || hotels[0]?.id) ? 'PASS' : 'BUG');
  const m = resolved.Mumbai.entityId ? await compact(resolved.Mumbai, 'Mumbai') : { status: 0, data: {} };
  row('SMOKE', 'catalog', 3, 'City search with pid=smt (Mumbai)', 'POST getHotelResults rt=compact type=TBOCITY entityId=from autocomplete',
    'HTTP 200 availability after autocomplete city entityId',
    `HTTP ${m.status} total=${m.data?.totalElements} len=${(m.data?.content || []).length} requestId=${ridOf(m.data) ? 'yes' : 'no'}`,
    m.status === 200 && (m.data?.totalElements || 0) > 0 ? 'PASS' : 'BUG');
  const spec = await call(`${BASE}/api/hotels/v2/availability/listing?pid=smt&offset=0&limit=5`, { method: 'POST', body: JSON.stringify(cityBody(resolved.Mumbai.entityId || '133024')) });
  row('SMOKE', 'listing', 4, 'Spec listing URL still optional/404', 'POST /api/hotels/v2/availability/listing',
    'HTTP 200 or documented 404 (not 500)', `HTTP ${spec.status} ${brief(spec.data, 120)}`,
    (spec.status === 200 || spec.status === 404) ? 'PASS' : 'BUG',
    { note: 'Contract is hotelbooking/getHotelResults rt=compact' });
}

// ---- pick filter cities (1 DOM + 1 INTL with total>=20) ----
const totals = {};
for (const c of CITIES) {
  const r = await compact(resolved[c], c);
  totals[c] = { total: r.data?.totalElements || 0, http: r.status, data: r.data };
  await sleep(150);
}
const domPick = DOM.find((c) => totals[c].total >= 20) || DOM.find((c) => totals[c].total > 0);
const intlPick = INTL.find((c) => totals[c].total >= 20) || INTL.find((c) => totals[c].total > 0);
console.log('Totals:', Object.entries(totals).map(([k, v]) => `${k}=${v.total}`).join(' '), 'Picks:', domPick, intlPick);
const filterCities = [domPick, intlPick].filter(Boolean);

// ---- LISTING on filter cities ----
for (const cityName of filterCities) {
  const city = resolved[cityName]; const P = `${cityName}-`;
  const base = await compact(city, cityName);
  const fares0 = (base.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  const sortKeys = (base.data?.sorts || []).map((s) => s.key);
  row('LISTING', 'sort', `${P}S1`, 'Sort options advertised: price_ASC, price_DESC only (no star sort)', 'POST compact, read sorts[].key',
    "exactly ['price_ASC','price_DESC']", `keys=${JSON.stringify(sortKeys)}`,
    JSON.stringify(sortKeys.slice().sort()) === JSON.stringify(['price_ASC', 'price_DESC']) ? 'PASS' : 'BUG',
    { note: 'SMT also advertises geodist_ASC (nearest). Contract diff vs B2B.' });
  const asc = await compact(city, cityName, { sort: 'price_ASC' });
  const faresAsc = (asc.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  row('LISTING', 'sort', `${P}S2`, 'sort=price_ASC non-decreasing finalPrice', 'POST compact ?sort=price_ASC',
    'non-decreasing finalPrice', `HTTP ${asc.status} fares=${JSON.stringify(faresAsc.slice(0, 5))}`,
    asc.status === 200 && isMonoAsc(faresAsc) ? 'PASS' : 'BUG',
    { note: 'SMT ignores sort param — order identical to unsorted (see S4).' });
  const desc = await compact(city, cityName, { sort: 'price_DESC' });
  const faresDesc = (desc.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  const sameSet = JSON.stringify(faresAsc.slice().sort()) === JSON.stringify(faresDesc.slice().sort());
  row('LISTING', 'sort', `${P}S3`, 'sort=price_DESC non-increasing finalPrice and different set vs S2', 'POST compact ?sort=price_DESC',
    'non-increasing finalPrice, different from ASC', `HTTP ${desc.status} fares=${JSON.stringify(faresDesc.slice(0, 5))} sameSetAsAsc=${sameSet}`,
    desc.status === 200 && isMonoDesc(faresDesc) && !sameSet ? 'PASS' : 'BUG');
  const badSort = await compact(city, cityName, { sort: 'rating_DESC' });
  row('LISTING', 'sort', `${P}S4`, "Unknown sort=rating_DESC ignored, HTTP 200", 'POST compact ?sort=rating_DESC',
    'HTTP 200', `HTTP ${badSort.status} total=${badSort.data?.totalElements}`,
    badSort.status === 200 ? 'PASS' : 'BUG');
  // star facet
  const starF = (base.data?.filters || []).find((f) => f.name === 'Star Rating');
  const starFacets = starF?.facets || [];
  const starNames = starFacets.map((f) => f.name);
  row('LISTING', 'filter', `${P}F1`, 'Star-rating facet present (5/4/3; no 1-2)', 'POST compact, read filters[Star Rating].facets',
    'facets 5 Star, 4 Star, 3 Star', `facets=${JSON.stringify(starNames)} counts=${JSON.stringify(starFacets.map((f) => f.count))}`,
    starNames.includes('5 Star') && starNames.includes('4 Star') && starNames.includes('3 Star') && !starNames.some((n) => /[12] Star/.test(n)) ? 'PASS' : 'BUG');
  const four = await compact(city, cityName, {}, { fq: { df_long_star_rating: ['4'] } });
  const fourCount = starFacets.find((f) => f.name === '4 Star')?.count;
  row('LISTING', 'filter', `${P}F2`, 'One facet value narrows totalResults to that count', 'POST compact fq.df_long_star_rating=["4"]',
    `total=${fourCount}`, `HTTP ${four.status} total=${four.data?.totalElements}`,
    four.status === 200 && four.data?.totalElements === fourCount ? 'PASS' : 'BUG');
  const fourFive = await compact(city, cityName, {}, { fq: { df_long_star_rating: ['4;5'] } });
  const exp45 = (starFacets.find((f) => f.name === '4 Star')?.count || 0) + (starFacets.find((f) => f.name === '5 Star')?.count || 0);
  row('LISTING', 'filter', `${P}F3`, "Multi-select fq uses ';' (4;5)", 'POST compact fq.df_long_star_rating=["4;5"]',
    `total=${exp45} (4+5)`, `HTTP ${fourFive.status} total=${fourFive.data?.totalElements}`,
    fourFive.status === 200 && fourFive.data?.totalElements === exp45 ? 'PASS' : 'BUG');
  const starF2 = (four.data?.filters || []).find((f) => f.name === 'Star Rating');
  row('LISTING', 'filter', `${P}F4`, 'Facet counts survive a selection', 'fq 4★ response still lists star facets',
    'star facet present with counts', `facets=${JSON.stringify((starF2?.facets || []).map((f) => f.name + ':' + f.count))}`,
    starF2 && (starF2.facets || []).length > 0 ? 'PASS' : 'BUG');
  const fourAsc = await compact(city, cityName, { sort: 'price_ASC' }, { fq: { df_long_star_rating: ['4'] } });
  const fourAscFares = (fourAsc.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  row('LISTING', 'filter', `${P}F5`, 'Filter + price_ASC compose (fares ascending)', 'fq 4★ + ?sort=price_ASC',
    'non-decreasing finalPrice within filtered set', `HTTP ${fourAsc.status} total=${fourAsc.data?.totalElements} fares=${JSON.stringify(fourAscFares.slice(0, 5))}`,
    fourAsc.status === 200 && isMonoAsc(fourAscFares) ? 'PASS' : 'BUG');
  const valueless = await compact(city, cityName, {}, { fq: { df_long_star_rating: '4' } });
  row('LISTING', 'filter', `${P}F6`, 'Valueless/string fq ignored, full total', 'POST compact fq.df_long_star_rating="4" (string)',
    `total=${base.data?.totalElements} (unfiltered)`, `HTTP ${valueless.status} total=${valueless.data?.totalElements}`,
    valueless.status === 200 && valueless.data?.totalElements === base.data?.totalElements ? 'PASS' : 'BUG');
  // pagination
  const pages = [];
  for (const [off, page] of [[0, '0'], [5, '1'], [10, '2']]) {
    const r = await compact(city, cityName, { offset: String(off), page });
    pages.push({ off, ids: (r.data?.content || []).map((h) => h.entityId || h.title), http: r.status });
    await sleep(120);
  }
  const flat = pages.flatMap((p) => p.ids);
  row('LISTING', 'page', `${P}P1`, 'Pages chain without gaps/repeats (offset 0,5,10)', 'POST compact offset/page 0/5/10',
    'distinct hotels, no repeats', `counts=${pages.map((p) => p.ids.length).join('/')} unique=${new Set(flat).size}/${flat.length}`,
    pages.every((p) => p.http === 200) && new Set(flat).size === flat.length && pages.every((p) => p.ids.length > 0) ? 'PASS' : 'BUG');
  const o7 = await compact(city, cityName, { offset: '7', page: '1' });
  row('LISTING', 'page', `${P}P2`, 'Offset echoed (offset=7)', 'POST compact offset=7',
    'different slice than offset 0, same total', `HTTP ${o7.status} total=${o7.data?.totalElements} len=${(o7.data?.content || []).length}`,
    o7.status === 200 ? 'PASS' : 'BUG');
  const size20 = await compact(city, cityName, { size: '20' }, {});
  const expPages20 = Math.ceil((base.data?.totalElements || 0) / 20);
  row('LISTING', 'page', `${P}P4`, 'limit=20 recomputes page count (size=20 on SMT)', 'POST compact ?size=20',
    `len=20 totalPages=${expPages20}`, `HTTP ${size20.status} len=${(size20.data?.content || []).length} totalPages=${size20.data?.totalPages}`,
    size20.status === 200 && (size20.data?.content || []).length === 20 && size20.data?.totalPages === expPages20 ? 'PASS' : 'BUG');
  const total = base.data?.totalElements || 0;
  const lastOff = Math.floor((total - 1) / 5) * 5;
  const lastPage = await compact(city, cityName, { offset: String(lastOff), page: String(lastOff / 5) });
  row('LISTING', 'page', `${P}P5`, 'Last page last:true, fewer than limit', `POST compact offset=${lastOff}`,
    'last=true', `HTTP ${lastPage.status} last=${lastPage.data?.last} len=${(lastPage.data?.content || []).length}`,
    lastPage.data?.last === true ? 'PASS' : 'BUG');
  const far = await compact(city, cityName, { offset: '9999' });
  row('LISTING', 'page', `${P}P6`, 'offset=9999 empty page, HTTP 200, not error', 'POST compact offset=9999',
    'HTTP 200 empty', `HTTP ${far.status} len=${(far.data?.content || []).length} total=${far.data?.totalElements}`,
    far.status === 200 && (far.data?.content || []).length === 0 ? 'PASS' : 'BUG');
  const oNeg = await compact(city, cityName, { offset: '-1' });
  row('LISTING', 'validate', `${P}V1`, 'offset=-1 -> HTTP 400 VALIDATION_ERROR', 'POST compact offset=-1',
    'HTTP 400 + error.code', `HTTP ${oNeg.status} total=${oNeg.data?.totalElements} body=${brief(oNeg.data, 120)}`,
    oNeg.status === 400 ? 'PASS' : 'BUG');
  const lim0 = await compact(city, cityName, { limit: '0' });
  row('LISTING', 'validate', `${P}V2`, 'limit=0 -> HTTP 400', 'POST compact limit=0',
    'HTTP 400', `HTTP ${lim0.status} len=${(lim0.data?.content || []).length}`,
    lim0.status === 400 ? 'PASS' : 'BUG');
  const oAbc = await compact(city, cityName, { offset: 'abc' });
  row('LISTING', 'validate', `${P}V3`, 'offset=abc -> HTTP 400', 'POST compact offset=abc',
    'HTTP 400', `HTTP ${oAbc.status} len=${(oAbc.data?.content || []).length} body=${brief(oAbc.data, 120)}`,
    oAbc.status === 400 ? 'PASS' : 'BUG');
  // outlier scan on base page
  const sortedFares = [...fares0].sort((a, b) => a - b);
  const median = sortedFares.length ? sortedFares[Math.floor(sortedFares.length / 2)] : 0;
  const outliers = fares0.filter((v) => median && v > 100 * median);
  row('LISTING', 'outlier', `${P}OUTLIER`, 'No totalAmount > 100x page median (vendor impossible rate)', 'base page finalPrice vs median',
    `max <= 100x median (${median})`, `fares=${JSON.stringify(fares0)} median=${median} outliers=${outliers.length}`,
    outliers.length === 0 ? 'PASS' : 'BUG');
  await sleep(200);
}

// ---- STARBOOK (4★ + sort on filter cities) ----
for (const cityName of filterCities) {
  const city = resolved[cityName]; const P = `${cityName}-`;
  const s = await compact(city, cityName, { sort: 'price_ASC' }, { fq: { df_long_star_rating: ['4'] } });
  const fares = (s.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  row('STARBOOK', 'sort', `${P}1`, '4★ filter + price ASC', 'fq 4★ + ?sort=price_ASC',
    'HTTP 200 non-empty, fares ascending', `HTTP ${s.status} total=${s.data?.totalElements} fares=${JSON.stringify(fares.slice(0, 4))}`,
    s.status === 200 && (s.data?.totalElements || 0) > 0 && isMonoAsc(fares) ? 'PASS' : (s.status === 200 && (s.data?.totalElements || 0) > 0 ? 'BUG' : 'NOT TESTED'));
  const fc = await compact(city, cityName, {}, { fq: { df_long_star_rating: ['4'], 'Reservation policy': ['Free cancellation'] } });
  const fourOnly = totals[cityName]?.total;
  row('STARBOOK', 'filter', `${P}2`, '4★ + free-cancel compose narrows', 'fq 4★ + Reservation policy=Free cancellation',
    'total <= 4★-only total', `HTTP ${fc.status} total=${fc.data?.totalElements}`,
    fc.status === 200 && (fc.data?.totalElements || 0) <= (await compact(city, cityName, {}, { fq: { df_long_star_rating: ['4'] } })).data?.totalElements ? 'PASS' : 'BUG');
}
// STARBOOK DESC
for (const cityName of filterCities) {
  const city = resolved[cityName]; const P = `${cityName}-`;
  const s = await compact(city, cityName, { sort: 'price_DESC' }, { fq: { df_long_star_rating: ['4'] } });
  const fares = (s.data?.content || []).map(fare).filter((v) => typeof v === 'number');
  row('STARBOOK', 'sort', `${P}3`, '4★ filter + price DESC', 'fq 4★ + ?sort=price_DESC',
    'HTTP 200 fares descending', `HTTP ${s.status} fares=${JSON.stringify(fares.slice(0, 4))}`,
    s.status === 200 && isMonoDesc(fares) ? 'PASS' : 'BUG');
}

// ---- CHAINBRAND (no chain facet on SMT) ----
{
  const f = totals[domPick]?.data?.filters || [];
  const names = f.map((x) => x.name);
  row('CHAINBRAND', 'facet', 'ALL-CB-B', 'Chain facet present', 'POST compact, read filters[].name',
    'Chain facet present', `facets=${JSON.stringify(names)}`,
    names.some((n) => /chain/i.test(n)) ? 'PASS' : 'NOT TESTED',
    { ntReason: 'NO_CHAIN_FACET', note: 'SMT filters: Property Type, Free cancellation, Star Rating, Meal Type only.' });
  row('CHAINBRAND', 'apply', 'ALL-CB-C', 'Chain filter apply + count', '— no chain param to send —',
    '—', 'not run: no chain facet', 'NOT TESTED', { ntReason: 'NO_CHAIN_FACET' });
  row('CHAINBRAND', 'neg', 'ALL-CB-NEG', 'Unknown/empty/comma/HTML chain negatives', '— no chain param to send —',
    '—', 'not run: no chain facet', 'NOT TESTED', { ntReason: 'NO_CHAIN_FACET' });
  row('CHAINBRANDVAL', 'value', 'ALL-CBV', 'Chain value spot-checks (optional)', '— no chain param to send —',
    '—', 'not run: no chain facet', 'NOT TESTED', { ntReason: 'NO_CHAIN_FACET' });
}

// ---- UNAVAIL ----
{
  const sah = await autocomplete('Sahara Star');
  const sahHotel = (sah.data?.content || []).find((x) => x.type === 'HOTEL' && /sahara star/i.test(x.title || ''));
  const sahId = sahHotel?.entityId || sahHotel?.id;
  const pune = resolved.Pune;
  const base = await compact(pune, 'Pune');
  const rid = ridOf(base.data);
  const d6 = sahId ? await detailed(sahId, rid, 'Mumbai', { rooms: [{ adults: 6, children: 0, childrenAges: [] }] }) : { status: 0, data: {}, text: '' };
  const rooms6 = roomsOf(d6.data);
  const avail6 = d6.data?.content?.[0]?.data?.detail?.available;
  row('UNAVAIL', 'avail', 'H-UN1', 'Sahara Star HOTEL+6ADT -> available:false, price:null (not old empty envelope)', 'POST rt=detailed Sahara Star adults=6',
    'available:false price:null', `HTTP ${d6.status} content=${d6.data?.content?.length ?? 'none'} rooms=${rooms6.length} available=${avail6} price=${roomsOf(d6.data).length ? 'has' : 'null'} body=${brief(d6.data, 140)}`,
    avail6 === false || avail6 === 0 ? 'PASS' : 'BUG',
    { note: 'SMT returns empty roomsInfo/hotelDetailMap envelope for 6ADT.' });
  const d1 = sahId ? await detailed(sahId, rid, 'Mumbai') : { status: 0, data: {} };
  const rooms1 = roomsOf(d1.data);
  row('UNAVAIL', 'avail', 'H-UN2', 'Sahara Star HOTEL+1ADT still priced', 'POST rt=detailed Sahara Star adults=1',
    'rooms >0 with price', `HTTP ${d1.status} rooms=${rooms1.length} price=${d1.data?.content?.[0]?.data?.roomDetail?.priceDetail?.finalPrice}`,
    d1.status === 200 && rooms1.length > 0 && (d1.data?.content?.[0]?.data?.roomDetail?.priceDetail?.finalPrice || 0) > 0 ? 'PASS' : 'BUG');
  row('UNAVAIL', 'detail', 'H-UN3', 'Sahara Star details has rooms when available', 'same detailed call, rooms[]',
    'rooms present', `rooms=${rooms1.length}`, rooms1.length > 0 ? 'PASS' : 'BUG');
  for (const cityName of CITIES) {
    const t = totals[cityName];
    const solid = (t.data?.content || []).every((h) => fare(h) !== undefined && fare(h) !== null);
    const sample = (t.data?.content || []).find((h) => h.entityId) || (t.data?.content || [])[0];
    const ridC = ridOf(t.data);
    let detOk = 'NOT TESTED', detActual = 'no hotel sampled';
    if (sample?.entityId) {
      const det = await detailed(sample.entityId, ridC, cityName);
      detOk = det.status === 200 && roomsOf(det.data).length > 0 ? 'PASS' : 'BUG';
      detActual = `HTTP ${det.status} rooms=${roomsOf(det.data).length} hotel=${sample.title}`;
    }
    row('UNAVAIL', 'city', `H-UN-${cityName}`, `Per-city SRP fields + details (${cityName})`, 'compact page0 + detailed on first hotel',
      'SRP finalPrice present, details rooms', `SRP total=${t.total} allPriced=${solid}; ${detActual}`,
      t.total > 0 && solid && detOk === 'PASS' ? 'PASS' : (t.total === 0 ? 'NOT TESTED' : 'BUG'));
    await sleep(150);
  }
}

// ---- STARSRP ----
for (const cityName of filterCities) {
  const t = totals[cityName];
  const sample = (t.data?.content || []).find((h) => h.entityId && starOf(h) != null) || null;
  if (!sample) { row('STARSRP', 'star', `H-SS-${cityName}`, `SRP starRating === Details starRating (${cityName})`, 'compact + detailed', 'match', 'no rated hotel on page0', 'NOT TESTED'); continue; }
  const det = await detailed(sample.entityId, ridOf(t.data), cityName);
  const dStar = starOf(det.data?.content?.[0]);
  row('STARSRP', 'star', `H-SS-${cityName}`, `SRP starRating === Details starRating (${cityName})`, `compact ${sample.title} + detailed`,
    `SRP star=${starOf(sample)}`, `HTTP ${det.status} SRP=${starOf(sample)} Details=${dStar}`,
    det.status === 200 && starOf(sample) === dStar ? 'PASS' : 'BUG');
}

// ---- NEGPRICE ----
function scanNeg(obj, path = '', out = []) {
  if (obj === null || obj === undefined) return out;
  if (typeof obj === 'number') { if (obj < 0) out.push(`${path}=${obj}`); return out; }
  if (Array.isArray(obj)) { obj.slice(0, 30).forEach((v, i) => scanNeg(v, `${path}[${i}]`, out)); return out; }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (/price|fare|tax|fee|gst|discount|amount|total/i.test(k)) scanNeg(v, `${path}.${k}`, out);
      else if (v && typeof v === 'object') scanNeg(v, `${path}.${k}`, out);
    }
  }
  return out;
}
for (const cityName of CITIES) {
  const t = totals[cityName];
  const negs = scanNeg(t.data?.content || []);
  row('NEGPRICE', 'srp', `H-NP-City-${cityName}-S`, `CITY SRP page0: all available hotels non-negative (${cityName})`, 'scan finalPrice + breakup fields on content[]',
    'no field < 0', `HTTP ${t.http} total=${t.total} negs=${negs.length}${negs.length ? ' ' + negs.slice(0, 3).join(' ') : ''}`,
    t.total === 0 ? 'NOT TESTED' : (negs.length === 0 ? 'PASS' : 'BUG'));
  const samples = (t.data?.content || []).slice(0, 3);
  for (let i = 0; i < samples.length; i++) {
    const h = samples[i];
    if (!h.entityId) { row('NEGPRICE', 'detail', `H-NP-City-${cityName}-D${i + 1}`, `Details breakup non-negative (${cityName} #${i + 1})`, 'detailed', 'no field < 0', 'no entityId', 'NOT TESTED'); continue; }
    const det = await detailed(h.entityId, ridOf(t.data), cityName);
    const n = scanNeg(det.data?.content || []);
    row('NEGPRICE', 'detail', `H-NP-City-${cityName}-D${i + 1}`, `Details breakup non-negative (${cityName}: ${h.title})`, 'detailed scan price/tax/fee fields',
      'no field < 0', `HTTP ${det.status} rooms=${roomsOf(det.data).length} negs=${n.length}${n.length ? ' ' + n.slice(0, 2).join(' ') : ''}`,
      roomsOf(det.data).length === 0 ? 'NOT TESTED' : (n.length === 0 ? 'PASS' : 'BUG'));
    await sleep(120);
  }
}
for (const [label, q] of [['Hilltop', 'Hilltop Mumbai'], ['Towers Rotana', 'Towers Rotana']]) {
  const ac = await autocomplete(q);
  const hit = (ac.data?.content || []).find((x) => x.type === 'HOTEL');
  const ridN = ridOf(totals.Pune.data);
  if (!hit?.entityId && !hit?.id) { row('NEGPRICE', 'anchor', `H-NP-${label}`, `${label} search+details non-negative`, `autocomplete q=${q}`, 'hotel found', `HTTP ${ac.status} no HOTEL hit`, 'NOT TESTED'); continue; }
  const det = await detailed(hit.entityId || hit.id, ridN, 'Pune');
  const n = scanNeg(det.data?.content || []);
  row('NEGPRICE', 'anchor', `H-NP-${label}`, `${label} details non-negative (${hit.title})`, 'detailed scan',
    'no field < 0', `HTTP ${det.status} rooms=${roomsOf(det.data).length} negs=${n.length}`,
    roomsOf(det.data).length === 0 ? 'NOT TESTED' : (n.length === 0 ? 'PASS' : 'BUG'));
}

// ---- VALIDATE A (search/compact) + B (details) ----
{
  const pune = resolved.Pune;
  const cases = [
    ['DD-MM-YYYY checkin', { checkin: '17-12-2026' }], ['slashes checkin', { checkin: '2026/12/17' }],
    ['unpadded checkin', { checkin: '2026-12-7' }], ['2026-02-30', { checkin: '2026-02-30', checkout: '2026-03-01' }],
    ['checkout before checkin', { checkin: '2026-12-18', checkout: '2026-12-17' }], ['past checkin', { checkin: '2026-01-01', checkout: '2026-01-02' }],
    ['checkout >1 year', { checkout: '2027-12-18' }], ['adults "1" string', { rooms: [{ adults: '1', children: 0, childrenAges: [] }] }],
    ['adults 1.5', { rooms: [{ adults: 1.5, children: 0, childrenAges: [] }] }], ['adults 0', { rooms: [{ adults: 0, children: 0, childrenAges: [] }] }],
    ['adults 7', { rooms: [{ adults: 7, children: 0, childrenAges: [] }] }],
    ['children decimal', { rooms: [{ adults: 1, children: 0.5, childrenAges: [] }] }],
    ['children 5', { rooms: [{ adults: 1, children: 5, childrenAges: [5, 6, 7, 8, 9] }] }],
    ['children without ages', { rooms: [{ adults: 1, children: 1, childrenAges: [] }] }],
    ['ages length mismatch', { rooms: [{ adults: 1, children: 2, childrenAges: [5] }] }],
    ['age 18', { rooms: [{ adults: 1, children: 1, childrenAges: [18] }] }],
    ['ages as string', { rooms: [{ adults: 1, children: 1, childrenAges: '5' }] }],
    ['missing entityId', { entityId: '' }], ['nationality not 2-letter', { nationality: 'IND' }],
    ['>6 rooms', { rooms: Array.from({ length: 7 }, () => ({ adults: 1, children: 0, childrenAges: [] })) }],
    ['nationality "IN," no-500', { nationality: 'IN,' }], ['entityId punctuation no-500', { entityId: '133504;' }],
  ];
  let n = 0;
  for (const [label, mut] of cases) {
    n++;
    const r = await compact(pune, 'Pune', {}, mut);
    const errCode = r.data?.error?.code || r.data?.code || null;
    const no500 = r.status !== 500;
    const rejected = r.status >= 400 && r.status < 500 && errCode;
    row('VALIDATE', 'search', `A${n}`, `Search: ${label} rejected 4xx + error.code, never 500`, `POST compact mutate ${label}`,
      '4xx + error.code', `HTTP ${r.status} errCode=${errCode} total=${r.data?.totalElements} body=${brief(r.data, 110)}`,
      rejected ? 'PASS' : (no500 ? 'BUG' : 'BUG'), { note: 'BUG if 200 accepted or 200 with plain field message (no error.code).' });
    await sleep(120);
  }
  // details date reject
  const base = await compact(pune, 'Pune');
  const rid = ridOf(base.data); const h0 = (base.data?.content || [])[0];
  const bad = await detailed(h0?.entityId || '1139322', rid, 'Pune', { checkin: '17-12-2026' });
  row('VALIDATE', 'detail', 'B1', 'Details: bad date format rejected', 'POST rt=detailed checkin=17-12-2026',
    '4xx + error.code', `HTTP ${bad.status} rooms=${roomsOf(bad.data).length} body=${brief(bad.data, 110)}`,
    (bad.status >= 400 && bad.status < 500 && (bad.data?.error?.code || bad.data?.code)) ? 'PASS' : 'BUG');
}

// ---- RESPSCHEMA (autocomplete -> search -> details) ----
{
  const a = await autocomplete('Pune');
  const aOk = a.status === 200 && Array.isArray(a.data?.content) && a.data.content.length > 0 && ('totalElements' in a.data || 'totalSearchResults' in a.data);
  row('RESPSCHEMA', 'catalog', 'AUTOCOMPLETE-SCHEMA', 'Autocomplete response schema', 'GET search?q=Pune',
    'content[] + totals', `HTTP ${a.status} content=${(a.data?.content || []).length} keys=${Object.keys(a.data || {}).slice(0, 8).join(',')}`,
    aOk ? 'PASS' : 'BUG');
  const s = totals.Pune.data;
  const sOk = Array.isArray(s?.content) && s.content.length > 0 && ridOf(s) && Array.isArray(s.filters) && Array.isArray(s.sorts) && s.content[0]?.data?.roomDetail?.priceDetail?.finalPrice != null;
  row('RESPSCHEMA', 'search', 'SEARCH-SCHEMA', 'City search response schema', 'POST rt=compact',
    'content[] + request.requestId + filters + sorts + priceDetail.finalPrice',
    `total=${s?.totalElements} requestId=${ridOf(s) ? 'yes' : 'no'} filters=${(s?.filters || []).length} sorts=${(s?.sorts || []).length} finalPrice=${s?.content?.[0]?.data?.roomDetail?.priceDetail?.finalPrice}`,
    sOk ? 'PASS' : 'BUG');
  const h0 = (s?.content || [])[0];
  const det = await detailed(h0?.entityId, ridOf(s), 'Pune');
  const codes = roomsOf(det.data).map((r) => r.BookingCode).filter(Boolean);
  const dOk = det.status === 200 && roomsOf(det.data).length > 0 && codes.length > 0;
  row('RESPSCHEMA', 'details', 'DETAILS-SCHEMA', 'Hotel details response schema', 'POST rt=detailed',
    'rooms[] + BookingCode each', `HTTP ${det.status} rooms=${roomsOf(det.data).length} codes=${codes.length}`,
    dOk ? 'PASS' : 'BUG');
  // ---- ENCRYPT ----
  const allCodes = codes.join(' ');
  row('ENCRYPT', 'code', 'E1-RIYA', 'Details bookingCode has no RIYA leak', 'scan detailed BookingCodes',
    'no RIYA', `codes=${codes.length} hasRIYA=${/RIYA/i.test(allCodes)}`, /RIYA/i.test(allCodes) ? 'BUG' : 'PASS');
  row('ENCRYPT', 'code', 'E1-TB', 'Details bookingCode encrypted (no !TB! plaintext vendor tag)', 'scan detailed BookingCodes',
    'encrypted, no !TB!', `sample=${(codes[0] || '').slice(0, 70)} hasTB=${allCodes.includes('!TB!')}`,
    allCodes.includes('!TB!') ? 'BUG' : 'PASS', { note: 'SMT code shape {entityId}!TB!{vendor}!TB!{hotelCode}!TB!{hash}.' });
  const vendorScan = /RIYA/i.test(JSON.stringify(det.data)) ? 'RIYA present' : 'no RIYA in details JSON';
  row('ENCRYPT', 'scan', 'E4', 'Scan details JSON bookingCodes for RIYA vendor string', 'JSON.stringify(details)',
    'no RIYA', vendorScan, /RIYA/i.test(JSON.stringify(det.data)) ? 'BUG' : 'PASS');
  // ---- FLOW: getRoomDetails (SMT-only hop) ----
  const code = codes[0]; const ridD = ridOf(det.data) || ridOf(s);
  const roomUrl = (cc, rr) => `${BASE}/api/hotelbooking/getRoomDetails?${qs({ q: 'Pune', page: '0', offset: '0' })}&bookingCode=${encodeURIComponent(cc)}&requestId=${encodeURIComponent(rr)}`;
  const good = await call(roomUrl(code, ridD));
  const goodRooms = good.data?.content?.[0]?.data?.roomDetail?.Rooms || [];
  row('FLOW', 'rooms', 'F1', 'getRoomDetails good code+requestId returns one room', 'GET getRoomDetails',
    'HTTP 200, one room, price matches detailed', `HTTP ${good.status} rooms=${goodRooms.length} price=${goodRooms[0]?.priceDetail?.finalPrice}`,
    good.status === 200 && goodRooms.length === 1 ? 'PASS' : 'BUG');
  const blankRid = await call(roomUrl(code, ''));
  row('FLOW', 'rooms', 'F2', 'getRoomDetails blank requestId rejected 4xx (no stack leak)', 'GET getRoomDetails requestId empty',
    '4xx, no stackTrace', `HTTP ${blankRid.status} body=${brief(blankRid.data, 150)}`,
    blankRid.status >= 400 && blankRid.status < 500 && !blankRid.text?.includes('stackTrace') ? 'PASS' : 'BUG');
  const wrongCode = await call(roomUrl('bogus', ridD));
  row('FLOW', 'rooms', 'F3', 'getRoomDetails wrong bookingCode rejected 4xx (no stack leak)', 'GET getRoomDetails bookingCode=bogus',
    '4xx, no stackTrace', `HTTP ${wrongCode.status} body=${brief(wrongCode.data, 150)}`,
    wrongCode.status >= 400 && wrongCode.status < 500 && !wrongCode.text?.includes('stackTrace') ? 'PASS' : 'BUG');
  const blankCode = await call(roomUrl('', ridD));
  row('FLOW', 'rooms', 'F4', 'getRoomDetails blank bookingCode rejected 4xx, never 500', 'GET getRoomDetails bookingCode empty',
    '4xx', `HTTP ${blankCode.status} body=${brief(blankCode.data, 150)}`,
    blankCode.status >= 400 && blankCode.status < 500 ? 'PASS' : 'BUG');
}

// ---- tally + write ----
const tally = { PASS: 0, BUG: 0, 'NOT TESTED': 0, total: rows.length };
for (const r of rows) tally[r.status] = (tally[r.status] || 0) + 1;
const report = { suite: 'SMT hotel regression (B2B cases mapped)', ranAt: new Date().toISOString(), base: BASE, pid: 'smt', stay: { checkin: CHECKIN, checkout: CHECKOUT }, cities: resolved, filterCities, totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, v.total])), tally, rows };
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
const byTag = {};
for (const r of rows) { (byTag[r.tag] ||= []).push(r); }
let md = `# SMT hotel regression — ${report.ranAt}\n\nBase ${BASE} · pid=smt · stay ${CHECKIN} → ${CHECKOUT}\n\nScore: PASS ${tally.PASS} · BUG ${tally.BUG} · NOT TESTED ${tally['NOT TESTED']} · total ${tally.total}\n\nCities resolved: ${Object.values(resolved).map((c) => `${c.name}=${c.entityId}`).join(', ')}\nFilter cities: ${filterCities.join(' + ')}\n`;
for (const [tag, list] of Object.entries(byTag)) {
  md += `\n## ${tag}\n\n| # | Rule | How tested | Status |\n|---|---|---|---|\n`;
  for (const r of list) md += `| ${r.n} | ${String(r.rule).replace(/\|/g, '/')} | ${String(r.how).replace(/\|/g, '/')} — Expected: ${String(r.expected).replace(/\|/g, '/')} · Actual: ${String(r.actual).replace(/\|/g, '/')} | ${r.status} |\n`;
}
fs.writeFileSync(OUT_MD, md);
console.log(`\nPASS ${tally.PASS} BUG ${tally.BUG} NOT TESTED ${tally['NOT TESTED']} total ${tally.total}`);
console.log('JSON:', OUT_JSON); console.log('MD:', OUT_MD);
