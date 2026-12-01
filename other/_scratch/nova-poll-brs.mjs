import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../..', '.env') });

const BASE = process.env.NODE_BASE || 'https://dev-nova-api.travelvip.ai';
const PARTNER_ID = process.env.PARTNER_ID || 'vgm';
const PARTNER_SECRET = process.env.PARTNER_SECRET;
const SIGNING_KEY = process.env.SIGNING_KEY;
const TIER_ID = Number(process.env.TIER_ID || 10546901);

function sign(body, ts) {
  return crypto.createHmac('sha256', SIGNING_KEY).update(`${body || ''}${ts}`).digest('hex');
}

async function call(method, p, body, authToken, partnerKey, signed = true) {
  const bodyStr = body == null ? '' : JSON.stringify(body);
  const ts = Math.floor(Date.now() / 1000).toString();
  const h = {
    'Content-Type': 'application/json',
    'X-Request-Id': `chk-${Date.now()}`,
    'X-Correlation-ID': `chk-${Date.now()}`,
  };
  if (signed) {
    h['X-Timestamp'] = ts;
    h['X-Signature'] = sign(bodyStr, ts);
  }
  if (authToken) h.Authorization = `Bearer ${authToken}`;
  if (partnerKey) h['X-Partner-Key'] = partnerKey;
  const res = await fetch(`${BASE}${p}`, {
    method,
    headers: h,
    body: method === 'GET' || method === 'HEAD' ? undefined : bodyStr || undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text.slice(0, 400) };
  }
  return { status: res.status, data };
}

const paths = [
  ['stuck-flight', '/v1/flights/booking/BR1795694209673660/status'],
  ['ok-flight', '/v1/flights/booking/BR1795694347587583/status'],
  ['hotel', '/v1/hotels/bookings/BR1795694125480271/status'],
  ['cab', '/v1/airportServices/cabs/BR1795694152851057/status'],
];

const tok = await call('POST', '/auth/partner/token', { partner_id: PARTNER_ID, partner_secret: PARTNER_SECRET }, null, null, false);
const partnerKey = tok.data.access_token;
const ses = await call('POST', '/v1/auth/session', { tierId: TIER_ID }, partnerKey, partnerKey);
const auth = ses.data.auth_token;
console.log('AUTH', ses.status, 'base', BASE);
for (const [label, p] of paths) {
  const r = await call('GET', p, null, auth, partnerKey);
  const st = r.data?.status || r.data?.bookingResponse?.status || r.data?.message || '';
  console.log(label, r.status, st, JSON.stringify(r.data).slice(0, 350));
}
