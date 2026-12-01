import fs from 'fs';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[m[1].trim()]) process.env[m[1].trim()] = v;
}

const BASE = 'https://canary-api.travelvip.ai';
const KEY = 'palsgcvgscvvs';
const PID = 'smt';
const hash = Buffer.from(String(Date.now())).toString('base64');
const gr = await fetch(
  `${BASE}/api/checkGuestLogin?${new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  })}`,
  { headers: { 'X-Request-Id': createRequestId() } },
);
const token = (await gr.json()).token;

async function get(pathName, query) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', ...query,
  });
  const ts = createTimestamp();
  const r = await fetch(`${BASE}${pathName}?${q}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Partner-Key': KEY,
      'X-Request-Id': createRequestId(),
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    },
  });
  const d = await r.json();
  const list = d.result || d.results || [];
  const codes = list.slice(0, 6).map((h) => h.airportCode || h.code);
  console.log(r.status, pathName, JSON.stringify(query), `n=${list.length}`, `codes=${codes.join(',')}`);
}

const tries = [
  ['/v1/airports/search', { q: 'mumbay', type: 'lounge', page: '0', perpage: '10' }],
  ['/v1/airports/search', { q: 'mumbay', service: 'lounge', page: '0', perpage: '10' }],
  ['/v1/flights/airports', { airport: 'mumbay', type: 'lounge', page: '0', perpage: '10' }],
  ['/v1/airports/search', { q: 'DEL', type: 'porter', page: '0', perpage: '10' }],
  ['/v1/airports/search', { q: 'DEL', type: 'meetngreet', page: '0', perpage: '10' }],
  ['/v1/airports/search', { q: 'LHR', type: 'lounge', tripType: 'domestic', page: '0', perpage: '10' }],
  ['/v1/airports/search', { q: 'a', type: 'lounge', page: '0', perpage: '10' }],
  ['/v1/flights/airports', { airport: 'Chhatrapati', page: '0', perpage: '10' }],
  ['/v1/flights/airports', { airport: 'mumbay', page: '0', perpage: '10' }],
];
for (const [p, q] of tries) await get(p, q);
