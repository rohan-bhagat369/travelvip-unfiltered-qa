import fs from 'fs';
import crypto from 'crypto';

const auth = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/auth.json', 'utf8'));
const BASE = auth.base || 'https://delta-api.travelvip.ai';
const TOKEN = auth.auth_token;
const KEY = 'palsgcvgscvvs';

function rid() {
  return 'req-' + crypto.randomUUID();
}

async function call(label, { path, query = {}, headers = {}, method = 'GET', body }) {
  const u = new URL(BASE + path);
  Object.entries(query).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  const res = await fetch(u, {
    method,
    headers: {
      Accept: 'application/json',
      'X-Request-Id': rid(),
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
  console.log('\n==', label, 'HTTP', res.status, JSON.stringify(data).slice(0, 350));
  return { status: res.status, data };
}

await call('porters Bearer+pid+key+X-Request-Id', {
  path: '/v1/porters',
  query: {
    airportId: '12',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    pid: 'smt',
    key: KEY,
  },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

await call('porters airportId 3110', {
  path: '/v1/porters',
  query: {
    airportId: '3110',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    pid: 'smt',
    key: KEY,
  },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

await call('porters Terminal 2 ARRIVAL BOM', {
  path: '/v1/porters',
  query: {
    airportId: '12',
    terminal: 'Terminal 2',
    terminalSide: 'ARRIVAL',
    pid: 'smt',
    key: KEY,
  },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

await call('fasttracks airports', {
  path: '/v1/fasttracks/airports/search',
  query: { q: 'mumbai', pid: 'smt', key: KEY },
  headers: { Authorization: `Bearer ${TOKEN}` },
});

await call('porters no auth pid+key', {
  path: '/v1/porters',
  query: {
    airportId: '12',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    pid: 'smt',
    key: KEY,
  },
});
