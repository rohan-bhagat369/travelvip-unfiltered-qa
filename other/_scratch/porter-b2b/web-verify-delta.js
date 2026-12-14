/**
 * Web OTP on delta-api (what alpha-web actually calls).
 * Staging api-staging returns 500 on verifyOtp; delta works with otp=4343.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'web');
fs.mkdirSync(OUT, { recursive: true });

const BASE = process.env.WEB_API_BASE || 'https://delta-api.travelvip.ai';
const KEY = 'palsgcvgscvvs';
const MOB = '9921862715';
const OTP = '4343';

async function get(p, q) {
  const u = new URL(BASE + p);
  Object.entries(q).forEach(([k, v]) => {
    if (v !== undefined && v !== null) u.searchParams.set(k, String(v));
  });
  const res = await fetch(u, { headers: { Accept: 'application/json' } });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch {
    data = t;
  }
  return { status: res.status, data, url: u.toString() };
}

function extractToken(data) {
  if (!data || typeof data !== 'object') return null;
  const direct =
    data.auth_token ||
    data.token ||
    data.avpt ||
    data.data?.auth_token ||
    data.result?.auth_token ||
    data.user?.auth_token;
  if (direct) return direct;
  const s = JSON.stringify(data);
  const m = s.match(/"auth_token"\s*:\s*"([^"]+)"/) || s.match(/"avpt"\s*:\s*"([^"]+)"/);
  return m?.[1] || null;
}

const send = await get('/api/sendOtp', {
  pid: 'smt',
  key: KEY,
  platform: 'web',
  client: 'web',
  lang: 'en',
  currency: 'INR',
  mobnum: MOB,
  callingcode: '+91',
});
console.log('send', send.status, JSON.stringify(send.data).slice(0, 300));
fs.writeFileSync(path.join(OUT, 'delta-sendOtp.json'), JSON.stringify(send, null, 2));

const verify = await get('/api/verifyOtp', {
  pid: 'smt',
  key: KEY,
  platform: 'web',
  client: 'web',
  lang: 'en',
  currency: 'INR',
  mobnum: MOB,
  callingcode: '+91',
  msgId: 'undefined',
  otpId: 'undefined',
  otp: OTP,
});
console.log('verify', verify.status, JSON.stringify(verify.data).slice(0, 500));
fs.writeFileSync(path.join(OUT, 'delta-verifyOtp.json'), JSON.stringify(verify, null, 2));

const token = extractToken(verify.data);
if (!token) {
  console.error('NO_TOKEN');
  process.exit(2);
}

fs.writeFileSync(
  path.join(OUT, 'auth.json'),
  JSON.stringify(
    {
      base: BASE,
      auth_token: token,
      at: new Date().toISOString(),
      source: 'delta-api verifyOtp otp=4343',
    },
    null,
    2,
  ),
);
console.log('AUTH_OK', token.slice(0, 24) + '… len=' + token.length);
