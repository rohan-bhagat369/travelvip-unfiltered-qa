import { authenticate } from '../../../shared/lib/authService.js';
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import fs from 'fs';
import crypto from 'crypto';

const otpAuth = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/auth.json', 'utf8'));
const OTP = otpAuth.auth_token;
const KEY = 'palsgcvgscvvs';
const BASE = 'https://delta-api.travelvip.ai';

const tokens = await authenticate(true);
console.log('B2B auth ok', { hasTok: !!tokens.authToken, partnerKeyPrefix: String(tokens.partnerKey || '').slice(0, 16) });

async function raw(label, { base = BASE, method = 'GET', path, query = {}, headers = {}, body }) {
  const u = new URL(base + path);
  Object.entries(query).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const res = await fetch(u, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Request-Id': 'req-' + crypto.randomUUID(),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch {
    data = t.slice(0, 200);
  }
  console.log('\n==', label, res.status, JSON.stringify(data).slice(0, 350));
  return { status: res.status, data };
}

// Live B2B session against staging + delta
for (const base of ['https://api-staging.travelvip.ai', BASE]) {
  const client = new TravelVipClient({
    baseUrl: base,
    authToken: tokens.authToken,
    partnerKey: tokens.partnerKey,
    signingKey: config.signingKey,
  });
  const r = await client.request({
    method: 'GET',
    path: '/v1/porters',
    query: { airportId: '12', terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
  });
  console.log('\n== B2B client porters', base, r.status, JSON.stringify(r.data).slice(0, 300));
}

// Try endpoints that might mint pid-bearing token from OTP
const candidates = [
  { method: 'GET', path: '/api/getUserToken', query: { pid: 'smt', key: KEY } },
  { method: 'GET', path: '/api/refreshToken', query: { pid: 'smt', key: KEY } },
  { method: 'GET', path: '/api/getAuthToken', query: { pid: 'smt', key: KEY } },
  { method: 'POST', path: '/api/createAuthToken', query: { pid: 'smt', key: KEY }, body: { token: OTP } },
  { method: 'GET', path: '/v1/auth/token', query: { pid: 'smt', key: KEY } },
  { method: 'POST', path: '/v1/auth/customer-session', query: {}, body: { tierId: '10546901' } },
  { method: 'POST', path: '/v1/auth/session', query: {}, body: { tierId: '10546901' } },
];

for (const c of candidates) {
  await raw(c.path, {
    method: c.method,
    path: c.path,
    query: c.query,
    body: c.body,
    headers: {
      Authorization: `Bearer ${OTP}`,
      ...(c.path.includes('/v1/auth')
        ? {
            'X-Partner-Key': tokens.partnerKey,
            'X-Timestamp': String(Math.floor(Date.now() / 1000)),
            'X-Signature': crypto
              .createHmac('sha256', config.signingKey)
              .update((c.body ? JSON.stringify(c.body) : '') + String(Math.floor(Date.now() / 1000)))
              .digest('hex'),
          }
        : {}),
    },
  });
}

// Partner token for smt with various secrets
const secrets = [KEY, process.env.PARTNER_SECRET, 'smt_' + KEY, 'ojny1swtigd4as'];
for (const secret of secrets.filter(Boolean)) {
  const body = JSON.stringify({ partner_id: 'smt', partner_secret: secret });
  const ts = Math.floor(Date.now() / 1000);
  await raw('partner token secret=' + String(secret).slice(0, 12), {
    method: 'POST',
    path: '/auth/partner/token',
    base: 'https://api-staging.travelvip.ai',
    body: { partner_id: 'smt', partner_secret: secret },
    headers: {
      'X-Timestamp': String(ts),
      'X-Signature': crypto.createHmac('sha256', config.signingKey).update(body + ts).digest('hex'),
      'X-Request-Id': 'req-' + crypto.randomUUID(),
    },
  });
}
