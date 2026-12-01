/**
 * Aggregation (TBO 402T + Riya 422R) — pending cases, NO BOOK.
 *  P1 cross-tier sessions incl. Riya fares and round trip (re-reads cached BLR-DEL searches)
 *  P2 details → fareRules → pricing → SSR → seatmap on extra routes (cached searches)
 *  P3 unused fare types: STUDENT, DEFENCE, SENIOR_CITIZEN, flexi_cancel (4 new lanes, DEL→BOM)
 *  P4 multi-pax 2ADT+2CHD+1INF on BLR→DEL (1 new search) + pricing/pax-sum
 *   AGG_ONWARD=2027-02-02 AGG_RETURN=2027-02-09 node travel-apis/flight/scripts/probe-aggregation-pending-nobook.mjs
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const BASE = (process.env.AGG_BASE_URL || 'https://preprod-api.travelvip.ai').replace(/\/$/, '');
const ONWARD = process.env.AGG_ONWARD || '2027-02-02';
const RETURN = process.env.AGG_RETURN || '2027-02-09';
const MERGED = 22101801; const TBO_ONLY = 22157551; const R8 = 8; const R15 = 15;
const TIERS = { [MERGED]: ['402T', '422R'], [TBO_ONLY]: ['402T'], [R8]: ['422R'], [R15]: ['422R'] };
const OUT = path.resolve('travel-apis/flight/reports/aggregation-tbo-riya-preprod');
const Q = '?lang=en&currency=INR';
const pmFile = `${process.env.USERPROFILE}/Downloads/B2B preprod.postman_environment.json`;
const pm = JSON.parse(fs.readFileSync(pmFile, 'utf8'));
const g = (k) => (pm.values || []).filter((v) => v.key === k && v.value).at(-1)?.value;
const SIGN = g('signing_key');
const corr = crypto.randomUUID();
const ledger = [];
let access;
const auth = {};
const ALLOWED = /^\/(auth\/partner\/token|v1\/auth\/session|v1\/flights\/(search|details|fareRules|pricing|ssr|seatmap))(\?|$)/;
async function post(p, body, tag, tier = MERGED, signed = true) {
  if (!ALLOWED.test(p)) throw new Error(`blocked ${p}`);
  const h = { 'content-type': 'application/json', 'X-Request-Id': `req-${crypto.randomBytes(8).toString('hex')}`, 'X-Correlation-ID': corr };
  if (access) h['X-Partner-Key'] = access;
  if (signed && auth[tier]) h.Authorization = `Bearer ${auth[tier]}`;
  const payload = JSON.stringify(body);
  if (signed) { const ts = String(Math.floor(Date.now() / 1000)); h['X-Timestamp'] = ts; h['X-Signature'] = crypto.createHmac('sha256', SIGN).update(payload + ts).digest('hex'); }
  const t0 = Date.now();
  let r; let data;
  try { r = await fetch(`${BASE}${p}`, { method: 'POST', headers: h, body: payload }); data = await r.json().catch(() => ({})); } catch (e) { data = { error: { code: 'NETWORK', message: String(e) } }; r = { status: 0 }; }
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
const sq = `/v1/flights/search${Q}&page=0&perpage=50&sortby=fare,asc`;
const hasRiya = (d) => (d?.results || []).some((r) => (r.options || []).some((o) => (o.fares || []).some((f) => f.sourceCode === '422R')));
async function search(tag, body, tier = MERGED, { waitRiya = 0 } = {}) {
  let s;
  for (let attempt = 0; attempt <= waitRiya; attempt += 1) {
    for (let i = 1; i <= 14; i += 1) {
      s = await post(sq, body, `${tag}#${attempt}.${i}`, tier);
      const st = s.data?.progress?.state;
      if (s.http >= 400 || !st || st === 'COMPLETE' || st === 'FAILED') break;
      await new Promise((x) => setTimeout(x, s.data?.progress?.pollAfterMs || 2500));
    }
    if (!waitRiya || s.http >= 400 || hasRiya(s.data)) break;
    if (attempt < waitRiya) { console.log(`  no 422R yet (${tag}) — waiting 20s`); await new Promise((x) => setTimeout(x, 20000)); }
  }
  s.riya = hasRiya(s.data);
  return s;
}
const opts = (d, dir = 'ONWARD') => (d?.results || []).find((r) => r.direction === dir)?.options || [];
const amt = (x) => Number(x?.totalAmount);
const fAmt = (f) => amt(f?.pricing);
const low = (o, v) => (o?.fares || []).filter((f) => f.sourceCode === v).sort((a, b) => fAmt(a) - fAmt(b))[0];
const near = (a, b, t = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= t;
const selB = (jt, ids) => ({ journeyType: jt, selection: { selectedSearchIds: ids } });
const riyaLeak = (o) => /(^|[^A-Za-z0-9+/])riya([^A-Za-z0-9+/=]|$)/i.test(JSON.stringify(o ?? {}));
const pax1 = [{ paxRefNumber: '1', passengerType: 1, gender: 'Male', title: 'Mr', firstName: 'Aggqa', lastName: 'Nobook' }];
const parts = (p) => ['baseFare', 'taxes', 'convenienceFee', 'flexiCancelFee', 'platformFee'].reduce((a, k) => a + (Number(p?.[k]) || 0), 0);

access = (await post('/auth/partner/token', { partner_id: g('partner_id') || 'vgm', partner_secret: g('partner_secret') }, 'token', MERGED, false)).data.access_token;
for (const t of Object.keys(TIERS)) auth[t] = (await post('/v1/auth/session', { tierId: Number(t) }, `session-${t}`, MERGED, false)).data.auth_token;
const res = { P1: [], P1routing: [], P2: [], P3: [], P4: {} };

// ── P1 cross-tier, Riya + round trip ──
for (const [name, jt] of [['BLR-DEL ow', 'ONE_WAY'], ['BLR-DEL rt', 'ROUND_TRIP']]) {
  const body = sBody(jt, 'BLR', 'DEL');
  const base = await search(`P1 ${name} merged`, body, MERGED, { waitRiya: 6 });
  // routing re-check: what do single-supplier tiers return for the same search?
  for (const t of [TBO_ONLY, R8]) {
    const s = await post(sq, body, `P1 ${name} routing as tier ${t}`, t);
    const sup = {};
    opts(s.data).forEach((o) => o.fares.forEach((f) => { sup[f.sourceCode] = (sup[f.sourceCode] || 0) + 1; }));
    res.P1routing.push({ route: name, tier: t, http: s.http, total: s.data?.totalResults?.ONWARD, fares: sup });
  }
  const cards = opts(base.data);
  for (const v of ['402T', '422R']) {
    const card = cards.find((o) => low(o, v)) ;
    if (!card) { res.P1.push({ route: name, vendor: v, missing: true }); continue; }
    const f = low(card, v);
    let ids = [f.searchId];
    if (jt === 'ROUND_TRIP') {
      const after = await search(`P1 ${name} ${v} select`, sBody(jt, 'BLR', 'DEL', { selected: [f.searchId] }), MERGED);
      const ret = opts(after.data, 'RETURN').find((o) => low(o, v)) || opts(after.data, 'RETURN')[0];
      const rf = ret ? (low(ret, v) || ret.fares[0]) : null;
      if (!rf) { res.P1.push({ route: name, vendor: v, noReturn: true }); continue; }
      ids = [f.searchId, rf.searchId];
    }
    for (const st of Object.keys(TIERS)) {
      const allowed = TIERS[st].includes(v);
      const d = await post(`/v1/flights/details${Q}`, selB(jt, ids), `P1 ${name} ${v} details in session ${st}`, st);
      const p = await post(`/v1/flights/pricing${Q}`, selB(jt, ids), `P1 ${name} ${v} pricing in session ${st}`, st);
      res.P1.push({ route: name, vendor: v, sessionTier: st, supplierAllowedOnTier: allowed, detailsHttp: d.http, detailsCode: d.data?.error?.code || null, pricingHttp: p.http, pricingCode: p.data?.error?.code || null, priceId: Boolean(p.data?.priceId), total: p.data?.pricing?.totalAmount ?? null });
    }
  }
}

// ── P2 post-search calls on extra routes (cached searches) ──
for (const [o, d] of [['BLR', 'DEL'], ['DEL', 'SIN'], ['BOM', 'GOI'], ['DEL', 'LHR']]) {
  const route = `${o}-${d}`;
  const base = await search(`P2 ${route}`, sBody('ONE_WAY', o, d), MERGED, { waitRiya: 6 });
  const cards = opts(base.data);
  for (const v of ['402T', '422R']) {
    const card = cards.find((c) => c.fares.some((f) => f.sourceCode === v) && c.fares.some((f) => f.sourceCode !== v)) || cards.find((c) => c.fares.some((f) => f.sourceCode === v));
    const row = { route, vendor: v };
    if (!card) { row.missing = true; res.P2.push(row); continue; }
    const f = low(card, v);
    const sel = selB('ONE_WAY', [f.searchId]);
    const T = `P2 ${route} ${v}`;
    const det = await post(`/v1/flights/details${Q}`, sel, `${T} details`);
    const fr = await post(`/v1/flights/fareRules${Q}`, sel, `${T} fareRules`);
    const pr = await post(`/v1/flights/pricing${Q}`, sel, `${T} pricing`);
    let ssr = null; let sm = null;
    if (pr.data?.priceId) ssr = await post('/v1/flights/ssr?currency=INR&lang=en', { priceId: pr.data.priceId }, `${T} ssr`);
    if (pr.data?.bookingContext) sm = await post(`/v1/flights/seatmap${Q}`, { currency: 'INR', requestReference: pr.data.bookingContext, passengers: pax1 }, `${T} seatmap`);
    const P = amt(pr.data?.pricing);
    const paxSum = (pr.data?.passengerOptions || []).reduce((a, p) => a + (amt(p.pricing) || 0) * (Number(p.count ?? p.paxCount ?? 1)), 0);
    Object.assign(row, {
      searchFare: fAmt(f), detailsHttp: det.http, fareRulesHttp: fr.http, fareRulesBlocks: (fr.data?.fareRules || fr.data?.rules || []).length,
      pricingHttp: pr.http, pricingCode: pr.data?.error?.code || null, priceId: Boolean(pr.data?.priceId), pricingTotal: P,
      priceEqualsSearch: near(P, fAmt(f)), breakdownOk: near(parts(pr.data?.pricing), P), paxSum, paxSumOk: near(paxSum, P),
      ssrHttp: ssr?.http ?? null, seatmapHttp: sm?.http ?? null, seatmapCode: sm?.data?.error?.code || null, leak: riyaLeak([det.data, fr.data, pr.data, ssr?.data, sm?.data]),
    });
    res.P2.push(row);
  }
}

// ── P3 unused fare types (DEL→BOM) ──
for (const ft of ['STUDENT', 'DEFENCE', 'SENIOR_CITIZEN', 'flexi_cancel']) {
  const s = await search(`P3 ${ft}`, sBody('ONE_WAY', 'DEL', 'BOM', { fareType: ft }), MERGED, { waitRiya: 3 });
  const cards = opts(s.data);
  const sup = {}; const cat = {}; const ftypes = {};
  cards.forEach((o) => o.fares.forEach((f) => { sup[f.sourceCode] = (sup[f.sourceCode] || 0) + 1; cat[`${f.sourceCode} ${f.fareCategory}`] = (cat[`${f.sourceCode} ${f.fareCategory}`] || 0) + 1; ftypes[`${f.sourceCode} ${f.fareType}`] = (ftypes[`${f.sourceCode} ${f.fareType}`] || 0) + 1; }));
  res.P3.push({ fareType: ft, http: s.http, code: s.data?.error?.code || null, message: String(s.data?.error?.message || '').slice(0, 140), state: s.data?.progress?.state, total: s.data?.totalResults?.ONWARD ?? null, cardsPage0: cards.length, merged: cards.filter((o) => new Set(o.fares.map((f) => f.sourceCode)).size === 2).length, suppliers: sup, categories: cat, fareTypes: Object.fromEntries(Object.entries(ftypes).slice(0, 8)), leak: riyaLeak(s.data) });
}

// ── P4 multi-pax 2ADT+2CHD+1INF on BLR→DEL ──
{
  const s = await search('P4 multipax', sBody('ONE_WAY', 'BLR', 'DEL', { travellers: { adults: 2, children: 2, infants: 1 } }), MERGED, { waitRiya: 6 });
  const cards = opts(s.data);
  res.P4 = { http: s.http, state: s.data?.progress?.state, total: s.data?.totalResults?.ONWARD, cardPriceBad: cards.filter((o) => !near(amt(o.displayPricing?.pricing), Math.min(...o.fares.map(fAmt)), 0.01)).length, vendors: {} };
  for (const v of ['402T', '422R']) {
    const card = cards.find((c) => low(c, v) && c.fares.some((f) => f.sourceCode !== v)) || cards.find((c) => low(c, v));
    if (!card) { res.P4.vendors[v] = { missing: true }; continue; }
    const f = low(card, v);
    const pr = await post(`/v1/flights/pricing${Q}`, selB('ONE_WAY', [f.searchId]), `P4 ${v} pricing`);
    const P = amt(pr.data?.pricing);
    const lines = (pr.data?.passengerOptions || []).map((p) => ({ type: p.passengerType ?? p.paxType, count: p.count ?? p.paxCount, each: amt(p.pricing) }));
    const paxSum = (pr.data?.passengerOptions || []).reduce((a, p) => a + (amt(p.pricing) || 0) * (Number(p.count ?? p.paxCount ?? 1)), 0);
    res.P4.vendors[v] = { searchFare: fAmt(f), pricingHttp: pr.http, code: pr.data?.error?.code || null, pricingTotal: P, priceEqualsSearch: near(P, fAmt(f)), diff: Number.isFinite(P) ? +(P - fAmt(f)).toFixed(2) : null, paxLines: lines, paxSum, paxSumOk: near(paxSum, P) };
  }
}
const out = { capturedAt: new Date().toISOString(), env: BASE, onward: ONWARD, return: RETURN, correlationId: corr, booking: 0, httpCalls: ledger.length, byPath: ledger.reduce((a, l) => { a[l.path] = (a[l.path] || 0) + 1; return a; }, {}), ...res };
fs.writeFileSync(path.join(OUT, `PENDING-NOBOOK-RESULTS-${ONWARD}${process.env.AGG_TAG || ''}.json`), JSON.stringify(out, null, 2));
console.log('DONE', JSON.stringify(out.byPath));
