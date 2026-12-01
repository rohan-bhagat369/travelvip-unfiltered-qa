/**
 * Verify ENG-943 manual canary-shop bookings (guest/tvs).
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

const BASE = 'https://canary-api.travelvip.ai';
const KEY = process.env.TVS_KEY || 'kvtrwspnfhxqm';
const PID = 'tvs';

const books = [
  { id: 'BR1796033514693491', service: 'Lounge', url: 'https://canary-shop.travelvip.ai/lounge/booking-confirmation/BR1796033514693491' },
  { id: 'BR1796033749523101', service: 'Fast Track', url: 'https://canary-shop.travelvip.ai/fasttrack/booking-confirmation/BR1796033749523101' },
  { id: 'SR1796034083273487', service: 'Service (SR1)', url: 'https://canary-shop.travelvip.ai/service/booking-details/SR1796034083273487' },
  { id: 'SR1796034160574828', service: 'Service (SR2)', url: 'https://canary-shop.travelvip.ai/service/booking-details/SR1796034160574828' },
  { id: 'TX1796034294363027', service: 'Duty Free', url: 'https://canary-shop.travelvip.ai/dutyfreeV2/order/TX1796034294363027' },
  { id: 'FB1796034542822358', service: 'Flight', url: 'https://canary-shop.travelvip.ai/flight-booking/v2/booking-confirmation/FB1796034542822358' },
];

function uuid() { return crypto.randomUUID(); }

async function guestAuth() {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    hash, user_type: 'bfl-non-prime',
  });
  const r = await fetch(`${BASE}/api/checkGuestLogin?${q}`);
  const data = await r.json();
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`auth failed ${r.status} ${JSON.stringify(data).slice(0, 200)}`);
  return token;
}

async function get(token, path) {
  const ts = createTimestamp();
  const sep = path.includes('?') ? '&' : '?';
  const url = `${BASE}${path}${sep}key=${KEY}&pid=${PID}&platform=web&client=web&lang=en&currency=INR`;
  const r = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Partner-Key': KEY,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': uuid(),
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    },
  });
  const text = await r.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 400) }; }
  return { http: r.status, data };
}

function pick(obj, keys) {
  const out = {};
  for (const k of keys) {
    if (obj && obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

async function main() {
  const token = await guestAuth();
  const rows = [];

  for (const b of books) {
    const paths = [];
    if (b.id.startsWith('BR') && b.service.includes('Lounge')) {
      paths.push(`/api/airportServices/getAirportServiceBookingDetails?bookingId=${b.id}`);
      paths.push(`/api/lounge/booking/${b.id}`);
      paths.push(`/v1/airportServices/lounges/${b.id}/status`);
      paths.push(`/api/getBookingDetails?bookingId=${b.id}`);
    } else if (b.id.startsWith('BR') && b.service.includes('Fast')) {
      paths.push(`/api/airportServices/getAirportServiceBookingDetails?bookingId=${b.id}`);
      paths.push(`/v1/airportServices/fasttrack/${b.id}/status`);
      paths.push(`/api/getBookingDetails?bookingId=${b.id}`);
    } else if (b.id.startsWith('SR')) {
      paths.push(`/api/airportServices/getAirportServiceBookingDetails?bookingId=${b.id}`);
      paths.push(`/api/getBookingDetails?bookingId=${b.id}`);
      paths.push(`/api/services/booking/${b.id}`);
    } else if (b.id.startsWith('TX')) {
      paths.push(`/api/dutyfree/order/${b.id}`);
      paths.push(`/api/getBookingDetails?bookingId=${b.id}`);
      paths.push(`/api/airportServices/getAirportServiceBookingDetails?bookingId=${b.id}`);
    } else if (b.id.startsWith('FB')) {
      paths.push(`/v1/flights/booking/${b.id}`);
      paths.push(`/v1/flights/booking/${b.id}/status`);
      paths.push(`/api/getBookingDetails?bookingId=${b.id}`);
    }

    const tries = [];
    for (const p of paths) {
      const res = await get(token, p);
      tries.push({
        path: p,
        http: res.http,
        preview: JSON.stringify(res.data).slice(0, 500),
        keys: Object.keys(res.data || {}).slice(0, 20),
      });
      const d = res.data?.result || res.data?.data || res.data?.booking || res.data;
      if (res.http === 200 && d && (d.bookingId || d.status || d.bookingStatus || d.orderId || d.pnr || d.serviceType || d.productType)) {
        rows.push({
          ...b,
          ok: true,
          via: p,
          status: d.status || d.bookingStatus || d.orderStatus || d.state || null,
          serviceType: d.serviceType || d.productType || d.type || d.category || null,
          airport: d.airportCode || d.airport || d.origin || null,
          summary: pick(d, [
            'bookingId', 'status', 'bookingStatus', 'serviceType', 'productType', 'airportCode',
            'airport', 'terminal', 'pnr', 'totalAmount', 'amount', 'currency', 'title', 'productName',
          ]),
        });
        break;
      }
    }
    if (!rows.find((r) => r.id === b.id)) {
      rows.push({ ...b, ok: false, tries });
    }
  }

  const out = {
    task: 'ENG-943',
    ranAt: new Date().toISOString(),
    partner: 'tvs',
    base: BASE,
    rows,
  };
  const outPath = 'travel-apis/flight/reports/eng943-manual-books-2026-11-30.json';
  fs.mkdirSync('travel-apis/flight/reports', { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  console.log('Wrote', outPath);
}

main().catch((e) => { console.error(e); process.exit(1); });
