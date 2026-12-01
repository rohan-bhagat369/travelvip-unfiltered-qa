/**
 * Quick shape check: getAirportList vs old picker routes on canary.
 */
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
const KEY = process.env.SMT_KEY || 'palsgcvgscvvs';
const PID = 'smt';

function pickList(j) {
  const paths = [
    j?.result, j?.results, j?.data?.airportList, j?.data?.airports, j?.data?.result,
    j?.airportList, j?.airports, j?.data, j?.content,
  ];
  for (const p of paths) {
    if (Array.isArray(p)) return p;
    if (p && Array.isArray(p.list)) return p.list;
  }
  return [];
}

async function main() {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const aq = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const ar = await fetch(`${base}/api/checkGuestLogin?${aq}`);
  const ad = await ar.json();
  const token = ad.token || ad.auth_token;
  console.log('auth', ar.status, !!token);

  const routes = [
    { path: '/api/airportServices/getAirportList', q: { airport: 'DEL', type: 'lounge', page: 0, perpage: 10 } },
    { path: '/api/airportServices/getAirportList', q: { airport: 'mumbay', type: 'lounge', page: 0, perpage: 10 } },
    { path: '/api/airportServices/getAirportList', q: { airport: 'LHR', type: 'lounge', tripType: 'domestic', page: 0, perpage: 10 } },
    { path: '/api/airportServices/getAirportList', q: { airport: 'chenai', type: 'lounge', page: 0, perpage: 10 } },
    { path: '/v1/airports/search', q: { q: 'DEL', type: 'lounge', page: 0, perpage: 10 } },
    { path: '/api/airportServices/airport-services', q: { q: 'DEL', type: 'lounge', page: 0, size: 10 } },
    { path: '/v1/flights/airports', q: { airport: 'Chhatrapati', page: 0, perpage: 10 } },
    { path: '/v1/flights/airports', q: { airport: 'bangalor', page: 0, perpage: 10 } },
    { path: '/v1/flights/airports', q: { airport: 'madras', page: 0, perpage: 10 } },
    { path: '/v1/flights/airports', q: { airport: 'frankfurt', page: 0, perpage: 10 } },
  ];

  for (const r0 of routes) {
    const q = new URLSearchParams({
      key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
      ...Object.fromEntries(Object.entries(r0.q).map(([k, v]) => [k, String(v)])),
    });
    const ts = createTimestamp();
    const r = await fetch(`${base}${r0.path}?${q}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Partner-Key': KEY,
        'X-Request-Id': createRequestId(),
        'X-Correlation-ID': crypto.randomUUID(),
        'X-Timestamp': ts,
        'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
      },
    });
    const text = await r.text();
    let j;
    try { j = JSON.parse(text); } catch { j = { raw: text.slice(0, 400) }; }
    const arr = pickList(j);
    const top = arr.slice(0, 5).map((h) => `${h.airportCode || h.code || '?'}:${h.city || h.airportName || '-'}`).join(' | ');
    console.log('\n===', r0.path, JSON.stringify(r0.q));
    console.log('HTTP', r.status, 'keys', Object.keys(j || {}).join(','), 'n', arr.length);
    console.log('top', top || '(none)');
    console.log('preview', JSON.stringify(j).slice(0, 500));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
