/**
 * Read-only: GET status for one or more Benepik (bnp) BRs on dev-benepik-api.
 * Usage: node travel-apis/scripts/probe-benepik-status-poll.js BR1 BR2 ...
 */
import { TravelVipClient } from '../../shared/lib/TravelVipClient.js';
import { config } from '../../shared/config/env.js';

const BASE = 'https://dev-benepik-api.travelvip.ai';
const BRS = process.argv.slice(2);

function brief(d, n = 1800) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}

async function auth() {
  const c0 = new TravelVipClient({ baseUrl: BASE });
  const t = await c0.request({ method: 'POST', path: '/auth/partner/token', body: { partner_id: config.partnerId, partner_secret: config.partnerSecret }, signed: false, auth: false, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!t.ok) throw new Error(`partner token ${t.status} ${brief(t.data)}`);
  const s = await c0.request({ method: 'POST', path: '/v1/auth/session', body: { tierId: config.tierId }, signed: false, auth: false, partnerKey: t.data.access_token, extraHeaders: { 'X-Request-Id': `req-${Date.now()}` } });
  if (!s.ok) throw new Error(`session ${s.status} ${brief(s.data)}`);
  return new TravelVipClient({ baseUrl: BASE, authToken: s.data.auth_token, partnerKey: t.data.access_token });
}

const client = await auth();
for (const br of BRS) {
  const res = await client.request({ method: 'GET', path: `/v1/flights/booking/${br}/status`, query: { lang: 'en', currency: 'INR' } });
  console.log(`\n${br} http=${res.status} code=${res.data?.error?.code || '-'}`);
  console.log(brief(res.data));
}
