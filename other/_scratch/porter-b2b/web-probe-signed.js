import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const auth = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/auth.json', 'utf8'));
const BASE = auth.base || 'https://delta-api.travelvip.ai';
const TOKEN = auth.auth_token;
const KEY = 'palsgcvgscvvs';
const SK = process.env.SIGNING_KEY;

function sign(body, ts, key) {
  return crypto.createHmac('sha256', key).update(String(body) + String(ts)).digest('hex');
}

async function call(label, { base = BASE, path, query = {}, token = TOKEN, partnerHeader, signingKey = SK, body }) {
  const u = new URL(base + path);
  Object.entries(query).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const bodyStr = body ? JSON.stringify(body) : '';
  const ts = Math.floor(Date.now() / 1000);
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Request-Id': 'req-' + crypto.randomUUID(),
    'X-Timestamp': String(ts),
    'X-Signature': sign(bodyStr, ts, signingKey),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (partnerHeader) headers['X-Partner-Key'] = partnerHeader;

  const res = await fetch(u, { method: body ? 'POST' : 'GET', headers, body: body ? bodyStr : undefined });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch {
    data = t.slice(0, 200);
  }
  console.log('\n==', label, 'HTTP', res.status, JSON.stringify(data).slice(0, 400));
  return { status: res.status, data };
}

const q = {
  airportId: '12',
  terminal: 'Terminal 1',
  terminalSide: 'DEPARTURE',
  pid: 'smt',
  key: KEY,
};

await call('signed OTP no partnerHdr', { path: '/v1/porters', query: q });
await call('signed OTP + partnerHdr short key', { path: '/v1/porters', query: q, partnerHeader: KEY });
await call('signed OTP signing=palsg', { path: '/v1/porters', query: q, signingKey: KEY });
await call('signed OTP staging base', {
  base: 'https://api-staging.travelvip.ai',
  path: '/v1/porters',
  query: q,
});

// B2B-style session token from Apidog snapshot (has pid)
const apidogTok =
  'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiI2YTBkYTAwOGU5M2JkMS43NTYzOTkwMyIsInRva2VuRGF0ZSI6IjIwMjYtMDUtMjYgMTE6MzA6MDQiLCJrZXkiOiJvam55MXN3dGlnZDRhcyIsInBpZCI6InZnbSIsInRpZXJJZCI6MTA1NDY5MDEsInN1YnNjcmlwdGlvbklkIjoiNjUxMzIzMTE3NmEwZGEwMCIsInR5cGUiOiJndWVzdCIsImlhdCI6MTc3OTc5NTAwNSwiZXhwIjoxNzc5ODgxNDA1fQ.wUN3KisdEsatadurgKMWxnxlOYZdX6k70n-mukoffec0V2';

await call('Apidog guest tok delta', {
  path: '/v1/porters',
  query: { ...q, pid: 'vgm' },
  token: apidogTok,
  partnerHeader: process.env.PARTNER_SECRET,
});

// live B2B auth then porters on delta
{
  const { AuthService } = await import('../../../shared/lib/authService.js');
  // path relative wrong — use absolute import via file URL
}
