/**
 * Deep read-only probe on dev-benepik-api for BR1796289864514262.
 * Flight status/detail/history + wallet capture/refund scan. No cancel/book.
 */
import fs from 'fs';
import { TravelVipClient } from '../../shared/lib/TravelVipClient.js';
import { config } from '../../shared/config/env.js';

const BASE = 'https://dev-benepik-api.travelvip.ai';
const BR = 'BR1796289864514262';

function brief(d, n = 2500) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function authForHost(base) {
  const c0 = new TravelVipClient({ baseUrl: base });
  const t = await c0.request({ method: 'POST', path: '/auth/partner/token', body: { partner_id: config.partnerId, partner_secret: config.partnerSecret }, signed: false, auth: false, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!t.ok) throw new Error(`partner token ${t.status} ${brief(t.data)}`);
  const s = await c0.request({ method: 'POST', path: '/v1/auth/session', body: { tierId: config.tierId }, signed: false, auth: false, partnerKey: t.data.access_token, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!s.ok) throw new Error(`session ${s.status} ${brief(s.data)}`);
  return { client: new TravelVipClient({ baseUrl: base, authToken: s.data.auth_token, partnerKey: t.data.access_token }), accessToken: t.data.access_token };
}

async function main() {
  const { client, accessToken } = await authForHost(BASE);
  const out = { ranAt: new Date().toISOString(), base: BASE, br: BR };

  for (const [name, path] of [
    ['flightStatus', `/v1/flights/booking/${BR}/status`],
    ['flightDetail', `/v1/flights/booking/${BR}`],
    ['flightHistory', `/v1/flights/bookings/history`],
  ]) {
    const res = await client.request({ method: 'GET', path, query: { lang: 'en', currency: 'INR' } });
    out[name] = { http: res.status, code: res.data?.error?.code || null, snippet: brief(res.data, 4000), full: res.data };
    console.log(`${name} http=${res.status} code=${out[name].code}`);
    await sleep(300);
  }

  // Wallet: summary + scan pages for BR (booking_payment reference = BR string)
  const wres = await fetch(`${BASE}/v1/wallet/activity?page=1`, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
  const wdata = await wres.json().catch(() => ({}));
  out.walletSummary = wdata?.summary || null;
  out.walletPagination = wdata?.pagination || null;
  console.log('wallet summary', brief(out.walletSummary));
  console.log('wallet pagination', brief(out.walletPagination));
  const matches = [];
  const totalPages = wdata?.pagination?.totalPages || 1;
  const maxP = Math.min(totalPages, 60);
  for (let p = 1; p <= maxP; p += 1) {
    const url = `${BASE}/v1/wallet/activity?page=${p}`;
    const r = await fetch(url, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
    const d = await r.json().catch(() => ({}));
    for (const a of (d?.activity || [])) {
      if (JSON.stringify(a).includes(BR)) matches.push({ page: p, ...a });
    }
    if (p % 10 === 0) console.log(`  wallet page ${p}/${maxP} matches=${matches.length}`);
    await sleep(150);
  }
  out.walletMatches = matches;
  console.log(`wallet total matches=${matches.length}`);
  for (const m of matches) console.log(`  p${m.page} [${m.category}/${m.kind}] amount=${m.amount} status=${m.status} ref=${m.reference} tx=${m.transactionId} date=${m.date}`);

  // Detail each match
  out.walletDetails = [];
  for (const m of matches) {
    const r = await fetch(`${BASE}/v1/wallet/activity/${encodeURIComponent(m.id)}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
    const d = await r.json().catch(() => ({}));
    out.walletDetails.push({ feedId: m.id, http: r.status, detail: d });
    await sleep(200);
  }

  fs.mkdirSync('travel-apis/reports', { recursive: true });
  const p = `travel-apis/reports/${BR}-benepik-deep-2026-12-03.json`;
  fs.writeFileSync(p, JSON.stringify(out, null, 2));
  console.log('Wrote', p);
}

main().catch((e) => { console.error(e); process.exit(1); });
