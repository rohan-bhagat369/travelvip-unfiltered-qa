/**
 * Aggregation smoke test — are the B1–B19 fixes live on preprod? NO BOOK.
 * Fresh date so nothing comes from an old cache. ~5 searches (DEL→BOM OW, DEL→BOM CORPORATE, BLR→DEL multipax, BLR⇄DEL RT + selection).
 *   AGG_ONWARD=2027-02-16 AGG_RETURN=2027-02-23 node travel-apis/flight/scripts/probe-aggregation-smoke-nobook.mjs
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const BASE = (process.env.AGG_BASE_URL || 'https://preprod-api.travelvip.ai').replace(/\/$/, '');
const ONWARD = process.env.AGG_ONWARD || '2027-02-16';
const RETURN = process.env.AGG_RETURN || '2027-02-23';
const MERGED = 22101801; const TBO_ONLY = 22157551; const R8 = 8;
const OUT = path.resolve('travel-apis/flight/reports/aggregation-tbo-riya-preprod');
const Q = '?lang=en&currency=INR';
const pm = JSON.parse(fs.readFileSync(`${process.env.USERPROFILE}/Downloads/B2B preprod.postman_environment.json`, 'utf8'));
const g = (k) => (pm.values || []).filter((v) => v.key === k && v.value).at(-1)?.value;
const SIGN = g('signing_key');
const corr = crypto.randomUUID();
const ledger = [];
let access;
const auth = {};
const ALLOWED = /^\/(auth\/partner\/token|v1\/auth\/session|v1\/flights\/(search|details|pricing|ssr|seatmap|fareRules))(\?|$)/;
async function post(p, body, tag, tier = MERGED, signed = true) {
  if (!ALLOWED.test(p)) throw new Error(`blocked ${p}`);
  const h = { 'content-type': 'application/json', 'X-Request-Id': `req-${crypto.randomBytes(8).toString('hex')}`, 'X-Correlation-ID': corr };
  if (access) h['X-Partner-Key'] = access;
  if (signed && auth[tier]) h.Authorization = `Bearer ${auth[tier]}`;
  const payload = JSON.stringify(body);
  if (signed) { const ts = String(Math.floor(Date.now() / 1000)); h['X-Timestamp'] = ts; h['X-Signature'] = crypto.createHmac('sha256', SIGN).update(payload + ts).digest('hex'); }
  const t0 = Date.now();
  let r; let data;
  try { r = await fetch(`${BASE}${p}`, { method: 'POST', headers: h, body: payload }); data = await r.json().catch(() => ({})); } catch (e) { r = { status: 0 }; data = { error: { code: 'NETWORK', message: String(e) } }; }
  const state = data?.progress?.state || data?.error?.code || '';
  ledger.push({ tag, tier, path: p.split('?')[0], http: r.status, ms: Date.now() - t0, state });
  console.log(`  ${tag} [${tier}] http=${r.status} ${state} ${Date.now() - t0}ms`);
  return { http: r.status, data, ms: Date.now() - t0 };
}
const sBody = (jt, o, d, { travellers = { adults: 1, children: 0, infants: 0 }, fareType = 'NORMAL', selected = [] } = {}) => ({
  itinerary: jt === 'ROUND_TRIP' ? [{ origin: o, destination: d, date: ONWARD }, { origin: d, destination: o, date: RETURN }] : [{ origin: o, destination: d, date: ONWARD }],
  travellers, cabinClass: 'ECONOMY', journeyType: jt, currency: 'INR', language: 'en', preferences: { airlines: [], maxStops: null, refundableOnly: false },
  appliedFilters: {}, selection: { selectedSearchIds: selected }, fareType,
});
const sq = (extra = '') => `/v1/flights/search${Q}&page=0&perpage=50&sortby=fare,asc${extra}`;
const states = new Set();
const opts = (d, dir = 'ONWARD') => (d?.results || []).find((r) => r.direction === dir)?.options || [];
const sup = (d) => { const c = {}; opts(d).forEach((o) => o.fares.forEach((f) => { c[f.sourceCode] = (c[f.sourceCode] || 0) + 1; })); return c; };
const fAmt = (f) => Number(f?.pricing?.totalAmount);
const low = (cards, v) => cards.flatMap((c) => c.fares.filter((f) => f.sourceCode === v)).sort((a, b) => fAmt(a) - fAmt(b))[0];
const find = (o, k, r = []) => { if (Array.isArray(o)) o.forEach((x) => find(x, k, r)); else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) { if (kk === k) r.push(v); else find(v, k, r); } return r; };
const uniq = (a) => [...new Set(a.map((x) => (x === null ? 'null' : x === '' ? '(empty)' : String(x))))].slice(0, 8);
async function search(tag, body, tier = MERGED, { want = 0 } = {}) {
  let s;
  for (let attempt = 0; attempt <= want; attempt += 1) {
    for (let i = 1; i <= 14; i += 1) {
      s = await post(sq(), body, `${tag}#${attempt}.${i}`, tier);
      const st = s.data?.progress?.state; if (st) states.add(st);
      if (s.http >= 400 || !st || st !== 'INPROGRESS') break;
      await new Promise((x) => setTimeout(x, s.data?.progress?.pollAfterMs || 2500));
    }
    const sp = sup(s.data);
    if (!want || s.http >= 400 || (sp['402T'] && sp['422R'])) break;
    if (attempt < want) { console.log(`  ${tag}: suppliers ${Object.keys(sp)} state ${s.data?.progress?.state} — waiting 20s`); await new Promise((x) => setTimeout(x, 20000)); }
  }
  return s;
}
const R = {};
const pax = (first) => [{ paxRefNumber: '1', passengerType: 1, gender: 'Male', title: 'Mr', firstName: first, lastName: 'Nobook' }];

access = (await post('/auth/partner/token', { partner_id: g('partner_id') || 'vgm', partner_secret: g('partner_secret') }, 'token', MERGED, false)).data.access_token;
for (const t of [MERGED]) auth[t] = (await post('/v1/auth/session', { tierId: t }, `session-${t}`, MERGED, false)).data.auth_token;

// B15 page=abc
{ const r = await post(`/v1/flights/search${Q}&page=abc&perpage=50`, sBody('ONE_WAY', 'DEL', 'BOM'), 'B15 page=abc'); R.B15 = { http: r.http, code: r.data?.error?.code, message: String(r.data?.error?.message || '').slice(0, 100) }; }

// merged search DEL→BOM (wait for both suppliers)
const s1 = await search('S1 DEL-BOM', sBody('ONE_WAY', 'DEL', 'BOM'), MERGED, { want: 5 });
const cards = opts(s1.data);
R.S1 = { state: s1.data?.progress?.state, partial: s1.data?.progress?.partial, total: s1.data?.totalResults?.ONWARD, suppliers: sup(s1.data), cacheTimeStamp: s1.data?.cacheTimeStamp };
// B10 facet labels
const ftKeys = Object.keys(s1.data?.filters?.ONWARD?.fareTypes || {});
const lc = {}; ftKeys.forEach((k) => { (lc[k.toLowerCase()] ||= []).push(k); });
R.B10 = { facetLabels: ftKeys.length, caseSplit: Object.values(lc).filter((v) => v.length > 1) };
// B7 info (Riya side) and B6 info
R.B7 = { cardsWithDupFare: cards.filter((c) => { const k = c.fares.map((f) => `${f.sourceCode}|${f.fareType}|${fAmt(f)}`); return new Set(k).size !== k.length; }).length, of: cards.length };

// TBO + Riya flows (pricing → ssr → seatmap), try up to 3 TBO fares for VENDOR_ERROR
const flows = {};
for (const v of ['402T', '422R']) {
  const list = cards.flatMap((c) => c.fares.filter((f) => f.sourceCode === v)).sort((a, b) => fAmt(a) - fAmt(b)).filter((f, i, a) => a.findIndex((x) => x.searchId === f.searchId) === i);
  let done = null;
  for (const f of list.slice(0, v === '402T' ? 4 : 1)) {
    const sel = { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [f.searchId] } };
    const pr = await post(`/v1/flights/pricing${Q}`, sel, `${v} pricing`);
    if (pr.http !== 200 || !pr.data?.priceId) { done = { fare: f, pricingHttp: pr.http, code: pr.data?.error?.code }; continue; }
    const frr = await post(`/v1/flights/fareRules${Q}`, sel, `${v} fareRules`);
    const frText = JSON.stringify(frr.data || {});
    const ssr = await post('/v1/flights/ssr?currency=INR&lang=en', { priceId: pr.data.priceId }, `${v} ssr`);
    // Riya seat map times out on preprod (user instruction 2026-11-30): never call seatmap for 422R
    const skipSm = true; // all seat map calls skipped for both suppliers
    const sm = skipSm ? { http: 'skipped', data: {} } : await post(`/v1/flights/seatmap${Q}`, { currency: 'INR', requestReference: pr.data.bookingContext, passengers: pax('Aggqa') }, `${v} seatmap`);
    const smHtml = skipSm ? { http: 'skipped', data: {} } : await post(`/v1/flights/seatmap${Q}`, { currency: 'INR', requestReference: pr.data.bookingContext, passengers: pax('<b>x</b>') }, `${v} seatmap html-name`);
    done = {
      fareRules: { http: frr.http, blocks: (frr.data?.fareRules || frr.data?.rules || frr.data?.data || []).length ?? null, titles: uniq(find(frr.data, 'title')), mentionsCancel: /cancel/i.test(frText), mentionsChange: /(change|reschedul)/i.test(frText), mentionsFareType: frText.toLowerCase().includes(String(f.fareType).toLowerCase()) },
      fare: f, pricingHttp: 200, searchFare: fAmt(f), pricingTotal: Number(pr.data?.pricing?.totalAmount), priceId: Boolean(pr.data.priceId), ssrHttp: ssr.http, seatmapHttp: sm.http,
      legId: { pricing: uniq(find(pr.data, 'legId')), ssr: uniq(find(ssr.data, 'legId')), seatmap: uniq(find(sm.data, 'legId')) }, legNumber: { pricing: uniq(find(pr.data, 'legNumber')), seatmap: uniq(find(sm.data, 'legNumber')) },
      seat: { seatAvailability: uniq(find(sm.data, 'seatAvailability')), seatType: uniq(find(sm.data, 'seatType')), seatCategory: uniq(find(sm.data, 'seatCategory')), exitRow: uniq(find(sm.data, 'exitRow')), wingSeat: uniq(find(sm.data, 'wingSeat')), seatPosition: uniq(find(sm.data, 'seatPosition')), itinRef: uniq(find(sm.data, 'itinRef')), segmentReference: uniq(find(sm.data, 'segmentReference')), seatCharacterstic: uniq(find(sm.data, 'seatCharacterstic')) },
      B16_htmlName: { http: smHtml.http, code: smHtml.data?.error?.code },
    };
    break;
  }
  flows[v] = done;
}
R.flows = flows;

// B8 corporate lane
{ const s = await search('B8 CORPORATE', sBody('ONE_WAY', 'DEL', 'BOM', { fareType: 'CORPORATE' }), MERGED, { want: 2 }); const cat = {}; opts(s.data).forEach((o) => o.fares.forEach((f) => { const k = `${f.sourceCode} ${f.fareCategory}`; cat[k] = (cat[k] || 0) + 1; })); R.B8 = { state: s.data?.progress?.state, total: s.data?.totalResults?.ONWARD, byCategory: cat }; }

// B5 multipax BLR→DEL 2A+2C+1I
{ const s = await search('B5 multipax', sBody('ONE_WAY', 'BLR', 'DEL', { travellers: { adults: 2, children: 2, infants: 1 } }), MERGED, { want: 5 }); const c = opts(s.data); R.B5 = { suppliers: sup(s.data) };
  for (const v of ['402T', '422R']) { const f = low(c, v); if (!f) { R.B5[v] = 'missing'; continue; } const pr = await post(`/v1/flights/pricing${Q}`, { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [f.searchId] } }, `B5 ${v} pricing`); R.B5[v] = { searchFare: fAmt(f), pricingTotal: Number(pr.data?.pricing?.totalAmount), diff: +(Number(pr.data?.pricing?.totalAmount) - fAmt(f)).toFixed(2), http: pr.http, code: pr.data?.error?.code, priceId: pr.data?.priceId || null }; } }

// B17 / B18 round trip BLR⇄DEL
{ const body = sBody('ROUND_TRIP', 'BLR', 'DEL'); const s = await search('RT BLR-DEL', body, MERGED, { want: 3 }); const c = opts(s.data); const out = c[0]?.fares?.[0];
  if (out) { const sel = await search('RT select', sBody('ROUND_TRIP', 'BLR', 'DEL', { selected: [out.searchId] }), MERGED); const ret = opts(sel.data, 'RETURN')[0]?.fares?.[0];
    R.RT = { suppliers: sup(s.data), outbound: `${out.sourceCode} ${out.fareType} ${fAmt(out)}`, returnFound: Boolean(ret) };
    if (ret) {
      const ok = await post(`/v1/flights/pricing${Q}`, { journeyType: 'ROUND_TRIP', selection: { selectedSearchIds: [out.searchId, ret.searchId] } }, 'RT pricing normal order');
      const sw = await post(`/v1/flights/pricing${Q}`, { journeyType: 'ROUND_TRIP', selection: { selectedSearchIds: [ret.searchId, out.searchId] } }, 'B17 RT pricing swapped');
      const rid = await post(sq(), sBody('ROUND_TRIP', 'BLR', 'DEL', { selected: [ret.searchId] }), 'B18 return id as onward');
      R.B17 = { normalHttp: ok.http, normalCode: ok.data?.error?.code, swappedHttp: sw.http, swappedCode: sw.data?.error?.code };
      R.B18 = { http: rid.http, code: rid.data?.error?.code, cards: opts(rid.data).length };
    } } }

// B9 + other fare-type lanes (merged session only)
R.lanes = {};
for (const ft of ['flexi_cancel', 'STUDENT', 'DEFENCE', 'SENIOR_CITIZEN']) {
  const s = await search(`LANE ${ft}`, sBody('ONE_WAY', 'DEL', 'BOM', { fareType: ft }), MERGED, { want: 3 });
  const cs = opts(s.data); const cat = {}; let merged = 0;
  cs.forEach((o) => { o.fares.forEach((f) => { const k = `${f.sourceCode} ${f.fareCategory}`; cat[k] = (cat[k] || 0) + 1; }); if (new Set(o.fares.map((f) => f.sourceCode)).size === 2) merged += 1; });
  R.lanes[ft] = { http: s.http, code: s.data?.error?.code || null, state: s.data?.progress?.state, total: s.data?.totalResults?.ONWARD, suppliers: sup(s.data), byCategory: cat, mergedCardsPage0: merged };
}
// B4: TBO outbound fares on a round trip (BLR⇄DEL and DEL⇄BOM) — do they all have return flights?
R.B4 = {};
for (const [o, d] of [['DEL', 'BOM'], ['BLR', 'DEL']]) {
  const rs = await search(`B4 RT ${o}-${d}`, sBody('ROUND_TRIP', o, d), MERGED, { want: 5 });
  const rc = opts(rs.data);
  const tboFares = rc.flatMap((c) => c.fares.filter((f) => f.sourceCode === '402T')).filter((f, i, a) => a.findIndex((x) => x.searchId === f.searchId) === i).slice(0, 6);
  const rows = [];
  for (const f of tboFares) {
    const sel = await search(`B4 select ${f.fareType}`, sBody('ROUND_TRIP', o, d, { selected: [f.searchId] }), MERGED);
    rows.push({ fareType: f.fareType, amount: fAmt(f), returns: opts(sel.data, 'RETURN').length, http: sel.http });
  }
  R.B4[`${o}-${d}`] = { suppliers: sup(rs.data), tboOutboundsTried: rows.length, withZeroReturns: rows.filter((r) => r.returns === 0).length, rows };
}

// Tier tests run LAST: the API currently seems to take the tier from the most recently created session, so other sessions are created only now
for (const t of [TBO_ONLY, R8]) auth[t] = (await post('/v1/auth/session', { tierId: t }, `session-${t}`, MERGED, false)).data.auth_token;
// B1 tier routing
for (const t of [TBO_ONLY, R8]) { const s = await search(`B1 tier ${t}`, sBody('ONE_WAY', 'DEL', 'BOM'), t); R[`B1_tier${t}`] = { total: s.data?.totalResults?.ONWARD, suppliers: sup(s.data), state: s.data?.progress?.state }; }
// B2 cross-tier (expected still open, masked by B1) — fare supplier not on the session tier
if (low(cards, '422R')) { const f = low(cards, '422R'); const r = await post(`/v1/flights/pricing${Q}`, { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [f.searchId] } }, 'B2 Riya fare in TBO-only session', TBO_ONLY); R.B2_riyaInTboSession = { http: r.http, code: r.data?.error?.code, priceId: Boolean(r.data?.priceId) }; }
if (low(cards, '402T')) { const f = low(cards, '402T'); const r = await post(`/v1/flights/pricing${Q}`, { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [f.searchId] } }, 'B2 TBO fare in Riya-only session', R8); R.B2_tboInRiyaSession = { http: r.http, code: r.data?.error?.code, priceId: Boolean(r.data?.priceId) }; }
R.progressStatesSeen = [...states];
const out = { capturedAt: new Date().toISOString(), env: BASE, onward: ONWARD, return: RETURN, correlationId: corr, booking: 0, byPath: ledger.reduce((a, l) => { a[l.path] = (a[l.path] || 0) + 1; return a; }, {}), ...R };
fs.writeFileSync(path.join(OUT, `SMOKE-NOBOOK-RESULTS-${ONWARD}.json`), JSON.stringify(out, null, 2));
console.log('DONE', JSON.stringify(out.byPath));
