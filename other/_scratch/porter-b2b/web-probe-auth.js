/**
 * Probe which auth headers work for web porters on delta-api.
 */
import fs from 'fs';

const auth = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/auth.json', 'utf8'));
const BASE = auth.base || 'https://delta-api.travelvip.ai';
const TOKEN = auth.auth_token;
const KEY = 'palsgcvgscvvs';

async function call(label, { path, query = {}, headers = {} }) {
  const u = new URL(BASE + path);
  Object.entries(query).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const res = await fetch(u, {
    headers: { Accept: 'application/json', ...headers },
  });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch {
    data = t.slice(0, 200);
  }
  console.log(
    '\n==',
    label,
    'HTTP',
    res.status,
    JSON.stringify(data).slice(0, 280),
  );
  return { status: res.status, data };
}

// 1) Bearer only + pid query
await call('porters Bearer+pid', {
  path: '/v1/porters',
  query: { airportId: '3110', terminal: 'Terminal 1', terminalSide: 'DEPARTURE', pid: 'smt', key: KEY },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

// 2) Bearer + X-Partner-Key
await call('porters Bearer+X-Partner-Key', {
  path: '/v1/porters',
  query: { airportId: '3110', terminal: 'Terminal 1', terminalSide: 'DEPARTURE', pid: 'smt' },
  headers: { Authorization: `Bearer ${TOKEN}`, 'X-Partner-Key': KEY },
});

// 3) airports with key query
await call('airports type=porter', {
  path: '/v1/airports/search',
  query: { type: 'porter', q: 'mumbai', pid: 'smt', key: KEY },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

// 4) partner token hop?
const partner = await call('partner token', {
  path: '/auth/partner/token',
  query: {},
  headers: {},
});

// try POST partner token
{
  const res = await fetch(`${BASE}/auth/partner/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ partner_id: 'smt', partner_secret: KEY }),
  });
  const data = await res.json().catch(() => ({}));
  console.log('\n== POST partner token HTTP', res.status, JSON.stringify(data).slice(0, 300));
}

// 5) session with OTP token?
{
  const res = await fetch(`${BASE}/v1/auth/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${TOKEN}`,
      'X-Partner-Key': KEY,
    },
    body: JSON.stringify({ tierId: '10546901' }),
  });
  const data = await res.json().catch(() => ({}));
  console.log('\n== session with OTP token HTTP', res.status, JSON.stringify(data).slice(0, 400));
  const sessionTok = data?.auth_token || data?.data?.auth_token || data?.token;
  if (sessionTok) {
    await call('porters with session token', {
      path: '/v1/porters',
      query: { airportId: '3110', terminal: 'Terminal 1', terminalSide: 'DEPARTURE', pid: 'smt', key: KEY },
      headers: { Authorization: `Bearer ${sessionTok}`, 'X-Partner-Key': KEY },
    });
  }
}
