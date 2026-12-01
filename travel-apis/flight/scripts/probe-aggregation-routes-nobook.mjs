/**
 * Aggregation (TBO 402T + Riya 422R) — extra routes, NO BOOK. Hunts the cases that had no data on DEL→BOM/DXB:
 * E-tie (both suppliers same lowest price), M-N1 (same flight no., different time), M-N2 (codeshare), plus
 * full-page FIL-panel on round trips. Merged tier 22101801 only. 10 searches (8 OW + 2 RT); every page re-uses its search.
 *   AGG_ONWARD=2027-02-02 AGG_RETURN=2027-02-09 node travel-apis/flight/scripts/probe-aggregation-routes-nobook.mjs
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });
const BASE = (process.env.AGG_BASE_URL || 'https://preprod-api.travelvip.ai').replace(/\/$/, '');
const TIER = 22101801;
const ONWARD = process.env.AGG_ONWARD || '2027-02-02';
const RETURN = process.env.AGG_RETURN || '2027-02-09';
const PAGE = 50;
const OUT = path.resolve('travel-apis/flight/reports/aggregation-tbo-riya-preprod');
const ROUTES = [
  ['BLR-DEL ow', 'ONE_WAY', 'BLR', 'DEL'], ['BOM-GOI ow', 'ONE_WAY', 'BOM', 'GOI'], ['HYD-DEL ow', 'ONE_WAY', 'HYD', 'DEL'],
  ['CCU-DEL ow', 'ONE_WAY', 'CCU', 'DEL'], ['MAA-BOM ow', 'ONE_WAY', 'MAA', 'BOM'], ['DEL-LHR ow', 'ONE_WAY', 'DEL', 'LHR'],
  ['BOM-DXB ow', 'ONE_WAY', 'BOM', 'DXB'], ['DEL-SIN ow', 'ONE_WAY', 'DEL', 'SIN'], ['BLR-DEL rt', 'ROUND_TRIP', 'BLR', 'DEL'], ['DEL-BKK rt', 'ROUND_TRIP', 'DEL', 'BKK'],
];
const getPm = (() => {
  const p = `${process.env.USERPROFILE}/Downloads/B2B preprod.postman_environment.json`;
  const pm = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : { values: [] };
  return (k) => (pm.values || []).filter((v) => v.key === k && v.value).at(-1)?.value;
})();
const SIGN = getPm('signing_key') || process.env.PREPROD_SIGNING_KEY;
const corr = crypto.randomUUID();
const ledger = [];
let access;
let bearer;
async function post(p, body, tag, signed = true) {
  if (!/^\/(auth\/partner\/token|v1\/auth\/session|v1\/flights\/search)(\?|$)/.test(p)) throw new Error(`blocked ${p}`);
  const h = { 'content-type': 'application/json', 'X-Request-Id': `req-${crypto.randomBytes(8).toString('hex')}`, 'X-Correlation-ID': corr };
  if (access) h['X-Partner-Key'] = access;
  if (bearer && signed) h.Authorization = `Bearer ${bearer}`;
  const payload = JSON.stringify(body);
  if (signed) {
    const ts = String(Math.floor(Date.now() / 1000));
    h['X-Timestamp'] = ts;
    h['X-Signature'] = crypto.createHmac('sha256', SIGN).update(payload + ts).digest('hex');
  }
  const t0 = Date.now();
  const r = await fetch(`${BASE}${p}`, { method: 'POST', headers: h, body: payload });
  const data = await r.json().catch(() => ({}));
  const state = data?.progress?.state || data?.error?.code || '';
  ledger.push({ tag, http: r.status, ms: Date.now() - t0, state });
  console.log(`  ${tag} http=${r.status} ${state} ${Date.now() - t0}ms`);
  return { http: r.status, data, ms: Date.now() - t0 };
}
const normFn = (f) => String(f || '').toUpperCase().replace(/[\s-]/g, '').replace(/^([A-Z0-9]{2})0+/, '$1');
const mn = (t) => String(t || '').slice(0, 16);
const fnKey = (o) => o.segments.map((s) => normFn(s.flightNumber)).join('>');
const timeKey = (o) => o.segments.map((s) => `${s.departure?.airportCode}${mn(s.departure?.time)}-${s.arrival?.airportCode}${mn(s.arrival?.time)}`).join('>');
const vset = (o) => new Set((o.fares || []).map((f) => f.sourceCode));
const fAmt = (f) => Number(f?.pricing?.totalAmount);
const disp = (o) => Number(o?.displayPricing?.pricing?.totalAmount);
const near = (a, b, t = 0.01) => Math.abs(a - b) <= t;
const onwardOf = (d) => (d?.results || []).find((r) => r.direction === 'ONWARD')?.options || [];

access = (await post('/auth/partner/token', { partner_id: getPm('partner_id') || 'vgm', partner_secret: getPm('partner_secret') || process.env.PREPROD_PARTNER_SECRET }, 'token', false)).data.access_token;
bearer = (await post('/v1/auth/session', { tierId: TIER }, 'session', false)).data.auth_token;
const q = (page) => `/v1/flights/search?lang=en&currency=INR&page=${page}&perpage=${PAGE}&sortby=fare,asc`;
const results = [];
for (const [name, jt, o, d] of ROUTES) {
  const body = {
    itinerary: jt === 'ROUND_TRIP' ? [{ origin: o, destination: d, date: ONWARD }, { origin: d, destination: o, date: RETURN }] : [{ origin: o, destination: d, date: ONWARD }],
    travellers: { adults: 1, children: 0, infants: 0 }, cabinClass: 'ECONOMY', journeyType: jt, currency: 'INR', language: 'en',
    preferences: { airlines: [], maxStops: null, refundableOnly: false }, appliedFilters: {}, selection: { selectedSearchIds: [] }, fareType: 'NORMAL',
  };
  let s;
  let polls = 0;
  let firstMs;
  for (let i = 1; i <= 14; i += 1) {
    s = await post(q(0), body, `${name}#${i}`);
    polls = i;
    if (i === 1) firstMs = s.ms;
    const st = s.data?.progress?.state;
    if (s.http >= 400 || !st || st === 'COMPLETE' || st === 'FAILED') break;
    await new Promise((x) => setTimeout(x, s.data?.progress?.pollAfterMs || 2500));
  }
  const row = { name, jt, http: s.http, state: s.data?.progress?.state || s.data?.error?.code, firstMs, polls, total: s.data?.totalResults?.ONWARD ?? null, cacheTimeStamp: s.data?.cacheTimeStamp, checks: {} };
  if (s.http === 200 && row.total) {
    const pages = [s.data];
    const np = Math.ceil(row.total / PAGE);
    for (let p = 1; p < Math.min(np, 12); p += 1) {
      const x = await post(q(p), body, `${name}-p${p}`);
      if (x.data?.cacheTimeStamp !== row.cacheTimeStamp) { console.log('  !! new search — stop paging'); break; }
      pages.push(x.data);
    }
    const on = pages.flatMap(onwardOf);
    const fo = s.data.filters?.ONWARD || {};
    const duals = on.filter((c) => vset(c).size === 2);
    const tie = duals.filter((c) => near(Math.min(...c.fares.filter((f) => f.sourceCode === '402T').map(fAmt)), Math.min(...c.fares.filter((f) => f.sourceCode === '422R').map(fAmt))));
    const byFn = {};
    for (const c of on) (byFn[fnKey(c)] ||= []).push(c);
    const m1 = Object.values(byFn).filter((g) => new Set(g.map(timeKey)).size > 1);
    const byT = {};
    for (const c of on) (byT[timeKey(c)] ||= []).push(c);
    const m2 = Object.values(byT).filter((g) => new Set(g.map(fnKey)).size > 1);
    const dup = on.filter((c) => { const k = c.fares.map((f) => `${f.sourceCode}|${f.fareType}|${fAmt(f)}`); return new Set(k).size !== k.length; });
    const sup = new Set(on.flatMap((c) => [...vset(c)]));
    const stopsSum = Object.values(fo.stops || {}).reduce((a, b) => a + b, 0);
    const airSum = Object.values(fo.airlines || {}).reduce((a, b) => a + b, 0);
    const lc = {};
    for (const n of Object.keys(fo.airlines || {})) (lc[n.toLowerCase()] ||= []).push(n);
    Object.assign(row.checks, {
      cardsRead: on.length, merged: duals.length, suppliers: [...sup].sort().join('+'),
      tieCards: tie.length, tiePriceOk: tie.length ? tie.every((c) => near(disp(c), Math.min(...c.fares.map(fAmt)))) : null, tieExample: tie[0] ? `${fnKey(tie[0])} ₹${disp(tie[0])}` : null,
      m1Groups: m1.length, m1Separate: m1.length ? m1.every((g) => new Set(g.map((c) => c.searchId)).size === g.length) : null, m1Example: m1[0] ? m1[0].map(timeKey).join(' / ') : null,
      m2Groups: m2.length, m2Separate: m2.length ? m2.every((g) => new Set(g.map((c) => c.searchId)).size === g.length) : null, m2Example: m2[0] ? m2[0].map(fnKey).join(' vs ') : null,
      dupFareCards: dup.length, cardPriceBad: on.filter((c) => !near(disp(c), Math.min(...c.fares.map(fAmt)))).length,
      filStopsSum: stopsSum, filAirlinesSum: airSum, filPanelOk: stopsSum === row.total && airSum === row.total,
      nameCaseSplit: Object.values(lc).filter((v) => v.length > 1).map((v) => v.join('/')),
      riyaLeak: /(^|[^A-Za-z0-9+/])riya([^A-Za-z0-9+/=]|$)/i.test(JSON.stringify(pages)),
    });
  }
  results.push(row);
}
const out = { capturedAt: new Date().toISOString(), env: BASE, tier: TIER, onward: ONWARD, return: RETURN, correlationId: corr, scenarioLooks: ROUTES.length, searchHttp: ledger.filter((l) => /^[A-Z]{3}-[A-Z]{3}/.test(l.tag)).length, booking: 0, results };
fs.writeFileSync(path.join(OUT, `ROUTES-NOBOOK-RESULTS-${ONWARD}.json`), JSON.stringify(out, null, 2));
console.log(JSON.stringify(results.map((r) => ({ n: r.name, st: r.state, tot: r.total, ms: r.firstMs, ...r.checks })), null, 1));
