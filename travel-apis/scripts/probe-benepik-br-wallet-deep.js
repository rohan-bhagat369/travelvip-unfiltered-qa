/**
 * Wallet deep check for BR1796289864514262 on dev-benepik-api.
 * Date-window query + full pagination scan filtered by amount/ref (no BR string filter only).
 * Read-only.
 */
import fs from 'fs';
import { TravelVipClient } from '../../shared/lib/TravelVipClient.js';
import { config } from '../../shared/config/env.js';

const BASE = 'https://dev-benepik-api.travelvip.ai';
const BR = 'BR1796289864514262';
function brief(d, n = 2000) { try { return JSON.stringify(d).slice(0, n); } catch { return String(d); } }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function authForHost(base) {
  const c0 = new TravelVipClient({ baseUrl: base });
  const t = await c0.request({ method: 'POST', path: '/auth/partner/token', body: { partner_id: config.partnerId, partner_secret: config.partnerSecret }, signed: false, auth: false, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!t.ok) throw new Error(`partner token ${t.status}`);
  const s = await c0.request({ method: 'POST', path: '/v1/auth/session', body: { tierId: config.tierId }, signed: false, auth: false, partnerKey: t.data.access_token, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!s.ok) throw new Error(`session ${s.status}`);
  return { client: new TravelVipClient({ baseUrl: base, authToken: s.data.auth_token, partnerKey: t.data.access_token }), accessToken: t.data.access_token };
}

async function wget(accessToken, qs) {
  const url = new URL(`${BASE}/v1/wallet/activity`);
  for (const [k, v] of Object.entries(qs)) url.searchParams.set(k, String(v));
  const r = await fetch(url, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
  const d = await r.json().catch(() => ({}));
  return { http: r.status, data: d };
}

async function main() {
  const { accessToken } = await authForHost(BASE);
  const out = { ranAt: new Date().toISOString(), base: BASE, br: BR };
  // 1) date window today 09:00-10:30
  const w1 = await wget(accessToken, { page: 1, from: '2026-12-03T09:00:00Z', to: '2026-12-03T10:30:00Z' });
  out.dateWindow = { http: w1.http, pagination: w1.data?.pagination || null, count: Array.isArray(w1.data?.activity) ? w1.data.activity.length : 0, rows: w1.data?.activity || [], summary: w1.data?.summary || null };
  console.log(`dateWindow http=${w1.http} count=${out.dateWindow.count} pagination=${brief(out.dateWindow.pagination)}`);
  for (const a of (out.dateWindow.rows || [])) console.log(`  [${a.category}/${a.kind}] ${a.amount} ${a.status} ref=${a.reference} tx=${a.transactionId} ${a.date} id=${a.id}`);

  // 2) full scan pages 1..432 in chunks, match BR OR amounts 25119.91 / 5379.98 / 5779.98
  const matches = [];
  const amtSet = new Set(['25119.91', '5379.98', '5779.98', '22891', '12277', '10614']);
  let pages = w1.data?.pagination?.totalPages || 432;
  // date-window totalPages likely smaller; use 432 for full
  const totalPages = 432;
  for (let p = 1; p <= totalPages; p += 1) {
    const w = await wget(accessToken, { page: p });
    if (w.http !== 200) { console.log(`page ${p} http=${w.http}`); continue; }
    for (const a of (w.data?.activity || [])) {
      const s = JSON.stringify(a);
      if (s.includes(BR) || amtSet.has(String(a.amount))) matches.push({ page: p, ...a });
    }
    if (p % 50 === 0) console.log(`  scanned ${p}/${totalPages} matches=${matches.length}`);
    await sleep(120);
  }
  out.fullScanMatches = matches;
  console.log(`fullScan matches=${matches.length}`);
  for (const m of matches) console.log(`  p${m.page} [${m.category}/${m.kind}] ${m.amount} ${m.status} ref=${m.reference} tx=${m.transactionId} ${m.date}`);
  out.walletDetails = [];
  for (const m of matches) {
    const r = await fetch(`${BASE}/v1/wallet/activity/${encodeURIComponent(m.id)}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
    const d = await r.json().catch(() => ({}));
    out.walletDetails.push({ feedId: m.id, http: r.status, detail: d });
    await sleep(200);
  }
  fs.writeFileSync(`travel-apis/reports/${BR}-benepik-wallet-deep-2026-12-03.json`, JSON.stringify(out, null, 2));
  console.log('Wrote report');
}
main().catch((e) => { console.error(e); process.exit(1); });
