/**
 * API-only: zero-preprod shop token + force tier_id=7678252 through prebook.
 * Expects AVPT / SHOP_KEY from env (taken from logged-in browser localStorage).
 *
 *   $env:AVPT='...'; node travel-apis/hotel/scripts/probe-zero-preprod-api-tier.js
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'reports', 'hotel-room-mapping-qa');
fs.mkdirSync(OUT_DIR, { recursive: true });

const BASE = (process.env.BASE_URL || 'https://preprod-api.travelvip.ai').replace(/\/$/, '');
const PID = process.env.PID || 'smt';
const KEY = process.env.SHOP_KEY || 'palsgcvgscvvs';
const TIER = Number(process.env.TIER_ID || '7678252');
const SIGNING_KEY = process.env.SIGNING_KEY || 'sk_test_7c3e91a84f2b6d5e9a1c4378f0e625bd';
const AVPT = (process.env.AVPT || '').trim();

if (!AVPT) {
  console.error('Set AVPT from zero-preprod localStorage');
  process.exit(2);
}

const HOTELS = [
  { city: 'New Delhi', name: 'Novotel New Delhi Aerocity', entityId: '900017521' },
  { city: 'New Delhi', name: 'Hilton Garden Inn Saket', entityId: '900004428' },
  { city: 'Mumbai', name: 'The Fountain Inn Fort', entityId: '900011930' },
];

const stay = {
  checkin: '2027-01-10',
  checkout: '2027-01-11',
  rooms: [{ adults: 2, children: 0, childrenAges: [] }],
  nationality: 'IN',
};

function uuid() {
  return crypto.randomUUID();
}

function brief(d, n = 500) {
  const s = JSON.stringify(d);
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function findRoomMatch(data) {
  if (!data || typeof data !== 'object') return null;
  return (
    data.roomMatch
    || data.results?.[0]?.roomMatch
    || data.content?.[0]?.roomMatch
    || data.content?.[0]?.data?.roomMatch
    || null
  );
}

function summarizeRoomMatch(rm) {
  if (!rm) return null;
  if (Array.isArray(rm)) {
    return {
      type: 'array',
      count: rm.length,
      sample: rm.slice(0, 3).map((x) => ({
        ourRoom: x?.ourRoom?.name || x?.name || null,
        keptVendor: x?.kept?.vendor || null,
        keptPrice: x?.kept?.price ?? null,
        mergedCount: Array.isArray(x?.mergedFrom) ? x.mergedFrom.length : 0,
        placed: x?.placed,
        reason: x?.reason || null,
      })),
    };
  }
  return { type: typeof rm, keys: Object.keys(rm).slice(0, 12) };
}

async function api(method, urlPath, { query = {}, body, signed = false } = {}) {
  const q = new URLSearchParams({
    key: KEY,
    pid: PID,
    platform: 'web',
    client: 'web',
    lang: 'en',
    currency: 'INR',
    ...Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])),
  });
  const bodyString = body === undefined ? '' : JSON.stringify(body);
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    Authorization: `Bearer ${AVPT}`,
    'X-Partner-Key': KEY,
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': uuid(),
  };
  if (signed) {
    const ts = createTimestamp();
    headers['X-Timestamp'] = ts;
    headers['X-Signature'] = createSignature(bodyString, ts, SIGNING_KEY);
  }
  const t0 = Date.now();
  const res = await fetch(`${BASE}${urlPath}?${q}`, {
    method,
    headers,
    body: body === undefined ? undefined : bodyString,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text.slice(0, 400) };
  }
  return { status: res.status, ok: res.ok, ms: Date.now() - t0, data };
}

const report = {
  at: new Date().toISOString(),
  mode: 'API-only (no UI)',
  base: BASE,
  pid: PID,
  keyLen: KEY.length,
  tierIdForced: TIER,
  userHint: process.env.USER_HINT || null,
  hotels: [],
  verdict: null,
};

console.log('API-only probe', BASE, 'tier_id=', TIER);

for (const hotel of HOTELS) {
  const row = { ...hotel, steps: [] };
  console.log(`\n--- ${hotel.name} (${hotel.entityId}) ---`);

  // details without tier
  const d0 = await api('POST', '/v1/hotels/details', {
    query: { page: 0, perpage: 20 },
    body: { ...stay, type: 'HOTEL', entityId: hotel.entityId },
    signed: false,
  });
  const rm0 = findRoomMatch(d0.data);
  row.steps.push({
    name: 'details no tier_id',
    status: d0.status,
    ms: d0.ms,
    roomCount: (d0.data?.results?.[0]?.rooms || []).length,
    hotelName: d0.data?.results?.[0]?.name || null,
    hasRoomMatch: !!rm0,
  });
  console.log('details no-tier', d0.status, 'rooms', row.steps.at(-1).roomCount, 'roomMatch', !!rm0);

  // details with tier_id
  const d1 = await api('POST', '/v1/hotels/details', {
    query: { page: 0, perpage: 20, tier_id: TIER },
    body: { ...stay, type: 'HOTEL', entityId: hotel.entityId },
    signed: false,
  });
  const rm1 = findRoomMatch(d1.data);
  row.steps.push({
    name: 'details tier_id query',
    status: d1.status,
    ms: d1.ms,
    roomCount: (d1.data?.results?.[0]?.rooms || []).length,
    hotelName: d1.data?.results?.[0]?.name || null,
    hasRoomMatch: !!rm1,
    roomMatch: summarizeRoomMatch(rm1),
    requestId: d1.data?.requestId || null,
  });
  console.log('details tier_id', d1.status, 'rooms', row.steps.at(-1).roomCount, 'roomMatch', !!rm1, brief(rm1, 200));

  // details signed + tier_id
  const d2 = await api('POST', '/v1/hotels/details', {
    query: { page: 0, perpage: 20, tier_id: TIER },
    body: { ...stay, type: 'HOTEL', entityId: hotel.entityId },
    signed: true,
  });
  const rm2 = findRoomMatch(d2.data);
  row.steps.push({
    name: 'details tier_id signed',
    status: d2.status,
    ms: d2.ms,
    roomCount: (d2.data?.results?.[0]?.rooms || []).length,
    hotelName: d2.data?.results?.[0]?.name || null,
    hasRoomMatch: !!rm2,
    roomMatch: summarizeRoomMatch(rm2),
    requestId: d2.data?.requestId || null,
  });
  console.log('details signed+tier', d2.status, 'rooms', row.steps.at(-1).roomCount, 'roomMatch', !!rm2);

  // also try body.tierId
  const d3 = await api('POST', '/v1/hotels/details', {
    query: { page: 0, perpage: 20, tier_id: TIER },
    body: { ...stay, type: 'HOTEL', entityId: hotel.entityId, tierId: TIER },
    signed: true,
  });
  const rm3 = findRoomMatch(d3.data);
  row.steps.push({
    name: 'details body.tierId + query signed',
    status: d3.status,
    ms: d3.ms,
    roomCount: (d3.data?.results?.[0]?.rooms || []).length,
    hasRoomMatch: !!rm3,
    roomMatch: summarizeRoomMatch(rm3),
  });
  console.log('details body.tierId', d3.status, 'roomMatch', !!rm3);

  const best = [d1, d2, d3].find((d) => (d.data?.results?.[0]?.rooms || []).some((r) => r?.bookingCode)) || d1;
  const rooms = best.data?.results?.[0]?.rooms || [];
  const room = rooms.find((r) => r?.bookingCode) || rooms[0];
  const requestId = best.data?.requestId;
  row.bestHasRoomMatch = !!(findRoomMatch(best.data));

  if (room?.bookingCode && requestId) {
    const pre = await api('POST', '/v1/hotels/prebook', {
      query: { tier_id: TIER },
      body: { bookingCode: room.bookingCode, requestId },
      signed: true,
    });
    row.prebook = {
      status: pre.status,
      ok: pre.ok,
      ms: pre.ms,
      hasBookingContext: !!pre.data?.bookingContext,
      brief: brief(pre.data, 300),
    };
    console.log('prebook', pre.status, 'bookingContext', !!pre.data?.bookingContext);
  } else {
    row.prebook = { skipped: true, reason: 'no bookingCode/requestId' };
  }

  report.hotels.push(row);
}

const anyMatch = report.hotels.some((h) => h.steps.some((s) => s.hasRoomMatch));
const anyDetails = report.hotels.some((h) => h.steps.some((s) => (s.roomCount || 0) > 0));
const anyPrebook = report.hotels.some((h) => h.prebook?.hasBookingContext);

report.verdict = {
  apiFlowWorks: anyDetails,
  prebookWorks: anyPrebook,
  roomMatchWithTierQuery: anyMatch,
  note: anyMatch
    ? 'tier_id=7678252 on shop token produces roomMatch — can run mapping QA via API'
    : 'Shop token + tier_id query reaches details/prebook, but roomMatch still absent (tier flag likely needs B2B session tierId bind, not query alone)',
};

const outJson = path.join(OUT_DIR, 'zero-preprod-api-tier-probe.json');
fs.writeFileSync(outJson, JSON.stringify(report, null, 2));
console.log('\nVERDICT', report.verdict);
console.log('Wrote', outJson);
process.exit(anyMatch ? 0 : 3);
