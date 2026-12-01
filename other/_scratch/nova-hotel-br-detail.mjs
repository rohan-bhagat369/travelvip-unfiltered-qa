import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(ROOT, '.env') });

const BASE = 'https://dev-nova-api.travelvip.ai';
const BR = process.argv[2] || 'BR1795679263513032';
const sign = (b, t) => crypto.createHmac('sha256', process.env.SIGNING_KEY).update((b || '') + t).digest('hex');

async function call(method, p, body, auth, partner) {
  const bodyStr = body == null ? '' : JSON.stringify(body);
  const ts = String(Math.floor(Date.now() / 1000));
  const h = {
    'Content-Type': 'application/json',
    'X-Request-Id': 'd-' + Date.now(),
    'X-Correlation-ID': 'd-' + Date.now(),
    'X-Timestamp': ts,
    'X-Signature': sign(bodyStr, ts),
  };
  if (auth) h.Authorization = 'Bearer ' + auth;
  if (partner) h['X-Partner-Key'] = partner;
  const r = await fetch(BASE + p, {
    method,
    headers: h,
    body: method === 'GET' ? undefined : bodyStr || undefined,
  });
  const t = await r.text();
  let d;
  try {
    d = JSON.parse(t);
  } catch {
    d = { _raw: t.slice(0, 800) };
  }
  return { status: r.status, data: d };
}

const tok = await call('POST', '/auth/partner/token', {
  partner_id: process.env.PARTNER_ID,
  partner_secret: process.env.PARTNER_SECRET,
});
const access = tok.data.access_token;
const sess = await call('POST', '/v1/auth/session', { tierId: Number(process.env.TIER_ID || 10546901) }, null, access);
const auth = sess.data.auth_token;
const st = await call('GET', `/v1/hotels/bookings/${BR}/status?currency=INR&lang=en`, null, auth, access);
const dt = await call('GET', `/v1/hotels/bookings/${BR}?lang=en&currency=INR`, null, auth, access);
console.log('STATUS', st.status, JSON.stringify(st.data, null, 2).slice(0, 1500));
console.log('DETAIL', dt.status, JSON.stringify(dt.data, null, 2).slice(0, 2500));
