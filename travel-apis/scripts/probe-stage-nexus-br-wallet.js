/**
 * Read-only probe for a Stage-nexus booking: product detect + wallet capture/refund.
 * Does NOT cancel or book. GET only + wallet feed scan.
 *
 *   node travel-apis/scripts/probe-stage-nexus-br-wallet.js BR1796289864514262
 *
 * Hosts tried (staging vgm creds from .env):
 *   - BASE_URL env / api-staging (default)
 *   - delta-api, zeta-api, theta-api (recent sanity envs)
 *   - stage-api (guess for Stage-nexus backend)
 *
 * Report: travel-apis/reports/bR-wallet-2026-12-03.{json,md}
 */
import fs from 'fs';
import { TravelVipClient } from '../../shared/lib/TravelVipClient.js';
import { config } from '../../shared/config/env.js';

const BR = process.argv[2] || 'BR1796289864514262';
const HOSTS = [
  (process.env.BASE_URL || 'https://api-staging.travelvip.ai').replace(/\/$/, ''),
  'https://delta-api.travelvip.ai',
  'https://zeta-api.travelvip.ai',
  'https://theta-api.travelvip.ai',
  'https://stage-api.travelvip.ai',
  'https://staging-api.travelvip.ai',
  'https://canary-api.travelvip.ai',
].filter((v, i, a) => a.indexOf(v) === i);

function brief(d, n = 1200) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function authForHost(base) {
  const client0 = new TravelVipClient({ baseUrl: base });
  const t = await client0.request({ method: 'POST', path: '/auth/partner/token', body: { partner_id: config.partnerId, partner_secret: config.partnerSecret }, signed: false, auth: false, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!t.ok || !t.data?.access_token) throw new Error(`partner token ${t.status} ${brief(t.data)}`);
  const s = await client0.request({ method: 'POST', path: '/v1/auth/session', body: { tierId: config.tierId }, signed: false, auth: false, partnerKey: t.data.access_token, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!s.ok || !s.data?.auth_token) throw new Error(`session ${s.status} ${brief(s.data)}`);
  const client = new TravelVipClient({ baseUrl: base, authToken: s.data.auth_token, partnerKey: t.data.access_token });
  return { client, accessToken: t.data.access_token };
}

async function tryHost(base) {
  const out = { base, auth: null, found: null, errors: [] };
  try {
    const { client, accessToken } = await authForHost(base);
    out.auth = { ok: true };

    // Product detect: detail endpoints
    const checks = [
      { product: 'flight', path: `/v1/flights/booking/${BR}`, key: 'flightDetail' },
      { product: 'flight-status', path: `/v1/flights/booking/${BR}/status`, key: 'flightStatus' },
      { product: 'hotel', path: `/v1/hotels/bookings/${BR}`, key: 'hotelDetail' },
      { product: 'hotel-status', path: `/v1/hotels/bookings/${BR}/status`, key: 'hotelStatus' },
      { product: 'cab', path: `/v1/airportServices/cabs/bookings/${BR}`, key: 'cabDetail' },
    ];
    for (const c of checks) {
      try {
        const res = await client.request({ method: 'GET', path: c.path, query: { lang: 'en', currency: 'INR' }});
        out[c.key] = { http: res.status, code: res.data?.error?.code || null, snippet: brief(res.data, 1500), statusField: res.data?.status || res.data?.bookingStatus || null };
        if (res.status === 200 && !out.found) out.found = c.product;
      } catch (e) { out.errors.push(`${c.key}: ${e.message}`); }
      await sleep(300);
    }

    // Wallet feed scan (page 1..5, look for BR in reference/label)
    try {
      const url = new URL(`${base}/v1/wallet/activity`);
      url.searchParams.set('page', '1');
      const res = await fetch(url, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
      const data = await res.json().catch(() => ({}));
      out.walletFeed = { http: res.status, summary: data?.summary || null, pagination: data?.pagination || null, activityCount: Array.isArray(data?.activity) ? data.activity.length : 0 };
      out.walletSample = (data?.activity || []).slice(0, 3);
      const matches = (data?.activity || []).filter((a) => JSON.stringify(a).includes(BR) || JSON.stringify(a).includes(BR.replace(/^BR/, '')));
      out.walletPage1Matches = matches;
      // scan more pages if not found
      if (!matches.length && data?.pagination?.totalPages > 1) {
        const maxP = Math.min(data.pagination.totalPages, 20);
        for (let p = 2; p <= maxP && !out.walletPage1Matches.length; p += 1) {
          const u2 = new URL(`${base}/v1/wallet/activity`);
          u2.searchParams.set('page', String(p));
          const r2 = await fetch(u2, { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, 'X-Request-Id': `wa-${Date.now()}` } });
          const d2 = await r2.json().catch(() => ({}));
          const m2 = (d2?.activity || []).filter((a) => JSON.stringify(a).includes(BR));
          if (m2.length) { out.walletPage1Matches = m2; out.walletPage = p; }
          await sleep(200);
        }
      }
    } catch (e) { out.walletError = e.message; }
  } catch (e) {
    out.auth = { ok: false, error: e.message };
  }
  return out;
}

async function main() {
  const results = [];
  for (const h of HOSTS) {
    console.log(`\n=== ${h} ===`);
    const r = await tryHost(h);
    console.log(`auth=${r.auth?.ok} found=${r.found || 'none'} err=${(r.errors || []).join('; ')}`);
    if (r.flightDetail) console.log(` flight detail http=${r.flightDetail.http} code=${r.flightDetail.code} status=${r.flightDetail.statusField}`);
    if (r.hotelDetail) console.log(` hotel detail http=${r.hotelDetail.http} code=${r.hotelDetail.code} status=${r.hotelDetail.statusField}`);
    if (r.walletFeed) console.log(` wallet http=${r.walletFeed.http} count=${r.walletFeed.activityCount} matches=${(r.walletPage1Matches || []).length}`);
    results.push(r);
  }
  fs.mkdirSync('travel-apis/reports', { recursive: true });
  const outPath = `travel-apis/reports/${BR}-wallet-2026-12-03.json`;
  fs.writeFileSync(outPath, JSON.stringify({ ranAt: new Date().toISOString(), br: BR, results }, null, 2));
  console.log('\nWrote', outPath);
}

main().catch((e) => { console.error(e); process.exit(1); });
