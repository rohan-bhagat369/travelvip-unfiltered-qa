import fs from 'fs';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  const k = m[1].trim();
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[k]) process.env[k] = v;
}

const base = 'https://canary-api.travelvip.ai';
const KEY = 'palsgcvgscvvs';

const hash = Buffer.from(`${Date.now()}`).toString('base64');
const ar = await fetch(`${base}/api/checkGuestLogin?` + new URLSearchParams({
  key: KEY, pid: 'smt', platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
}));
const token = (await ar.json()).token;

async function call(api, q) {
  const qs = new URLSearchParams({ key: KEY, pid: 'smt', platform: 'web', client: 'web', lang: 'en', currency: 'INR', ...q });
  const ts = createTimestamp();
  const r = await fetch(`${base}${api}?${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Partner-Key': KEY,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': crypto.randomUUID(),
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    },
  });
  const j = await r.json();
  const hits = j.result || j.results || [];
  const top = (hits || []).slice(0, 6).map((h) => `${h.airportCode}:${h.city}:${h.country}`).join(' | ');
  console.log(api, JSON.stringify(q), 'n=' + (hits || []).length, top || j.info || JSON.stringify(j).slice(0, 200));
}

await call('/v1/flights/airports', { airport: '', page: '0', perpage: '10' });
await call('/v1/flights/airports', { page: '0', perpage: '10' });
await call('/v1/flights/airports', { airport: 'a', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { airport: '', type: 'lounge', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { type: 'lounge', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { airport: 'a', type: 'lounge', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { airport: 'MAA', type: 'lounge', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { airport: 'BOM', type: 'lounge', page: '0', perpage: '10' });
await call('/api/airportServices/getAirportList', { airport: 'chennai', type: 'lounge', page: '0', perpage: '10' });

// try common tvs keys
const keys = ['palsgcvgscvvs', 'hdbchdgvdffdh', process.env.PARTNER_SECRET, process.env.TVS_KEY].filter(Boolean);
for (const key of [...new Set(keys)]) {
  const h = Buffer.from(`${Date.now()}-${key}`).toString('base64');
  const r = await fetch(`${base}/api/checkGuestLogin?` + new URLSearchParams({
    key, pid: 'tvs', platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash: h, user_type: 'guest',
  }));
  const j = await r.json();
  console.log('tvs auth key=', key.slice(0, 4) + '…', r.status, !!(j.token || j.auth_token), j.error?.code || 'ok');
}
