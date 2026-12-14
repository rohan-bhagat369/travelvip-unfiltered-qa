/**
 * Zero-preprod shop creds + QA tier 7678252 — auth bind + hotel flow to prebook.
 * Checks whether roomMatch appears when tier is forced.
 *
 *   node travel-apis/hotel/scripts/probe-zero-preprod-tier-7678252.js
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
const AVPT = process.env.AVPT || '';

const HOTEL = {
  name: 'Novotel New Delhi Aerocity',
  entityIdPlan: '900017521',
  entityIdShop: '39676515:IN',
  checkin: '2027-01-10',
  checkout: '2027-01-11',
  rooms: [{ adults: 2, children: 0, childrenAges: [] }],
};

function uuid() {
  return crypto.randomUUID();
}

function brief(d, n = 400) {
  try {
    const s = JSON.stringify(d);
    return s.length > n ? `${s.slice(0, n)}…` : s;
  } catch {
    return String(d);
  }
}

function jwtPeek(token) {
  try {
    const payload = JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString());
    return {
      userId: payload.userId || payload.user_id || null,
      tierId: payload.tierId || payload.tier_id || null,
      pid: payload.pid || null,
      type: payload.type || null,
      keys: Object.keys(payload).slice(0, 20),
    };
  } catch {
    return null;
  }
}

function findRoomMatch(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.roomMatch) return data.roomMatch;
  if (data.results?.[0]?.roomMatch) return data.results[0].roomMatch;
  const content0 = data.content?.[0];
  if (content0?.roomMatch) return content0.roomMatch;
  if (content0?.data?.roomMatch) return content0.data.roomMatch;
  return null;
}

async function api(method, urlPath, { query = {}, body, authToken, partnerKey, signed = false } = {}) {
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
  const timestamp = createTimestamp();
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': uuid(),
  };
  if (signed) {
    headers['X-Timestamp'] = timestamp;
    headers['X-Signature'] = createSignature(bodyString, timestamp, SIGNING_KEY);
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (partnerKey) headers['X-Partner-Key'] = partnerKey;

  const t0 = Date.now();
  const r = await fetch(`${BASE}${urlPath}?${q}`, {
    method,
    headers,
    body: body === undefined ? undefined : bodyString,
  });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text.slice(0, 400) };
  }
  return { status: r.status, ok: r.ok, ms: Date.now() - t0, data };
}

const report = {
  at: new Date().toISOString(),
  base: BASE,
  pid: PID,
  keyLen: KEY.length,
  tierId: TIER,
  signingLen: SIGNING_KEY.length,
  hasAvptInput: !!AVPT,
  steps: [],
  verdict: null,
};

function step(name, res, extra = {}) {
  const row = {
    name,
    status: res.status,
    ok: res.ok,
    ms: res.ms,
    brief: brief(res.data),
    ...extra,
  };
  report.steps.push(row);
  console.log(`\n== ${name} == ${res.status} (${res.ms}ms)`);
  console.log(row.brief);
  return row;
}

let authToken = AVPT || null;
let partnerKey = KEY;

// 1) Fresh guest login if no AVPT passed
if (!authToken) {
  const hash = Buffer.from(String(Date.now())).toString('base64');
  const guest = await api('GET', '/api/checkGuestLogin', {
    query: { hash, user_type: 'guest' },
  });
  step('checkGuestLogin', guest);
  authToken =
    guest.data?.avpt
    || guest.data?.auth_token
    || guest.data?.token
    || guest.data?.data?.avpt
    || null;
}

report.jwtBefore = jwtPeek(authToken);
console.log('JWT before tier bind', report.jwtBefore);

// 2) Try bind /v1/auth/session with tier 7678252 using shop token + shop key
const bindAttempts = [
  { label: 'session Bearer=avpt PartnerKey=shopKey', authToken, partnerKey: KEY },
  { label: 'session PartnerKey=shopKey only', authToken: null, partnerKey: KEY },
  { label: 'session Bearer=avpt only', authToken, partnerKey: null },
];

for (const attempt of bindAttempts) {
  const sess = await api('POST', '/v1/auth/session', {
    body: { tierId: TIER },
    authToken: attempt.authToken || undefined,
    partnerKey: attempt.partnerKey || undefined,
  });
  step(attempt.label, sess, { jwt: jwtPeek(pickTok(sess.data) || attempt.authToken) });
  const tok = pickTok(sess.data);
  if (tok) {
    authToken = tok;
    report.sessionBound = attempt.label;
    break;
  }
}

function pickTok(data) {
  return (
    data?.auth_token
    || data?.authToken
    || data?.token
    || data?.avpt
    || data?.data?.auth_token
    || data?.data?.token
    || null
  );
}

// 3) Also try partner token using shop key as secret (expect fail, record it)
{
  const tok = await api('POST', '/auth/partner/token', {
    body: { partner_id: PID, partner_secret: KEY },
  });
  step('partner_token shopKey-as-secret', tok);
  if (tok.data?.access_token) {
    partnerKey = tok.data.access_token;
    const sess = await api('POST', '/v1/auth/session', {
      body: { tierId: TIER },
      partnerKey,
    });
    step('session via shopKey partner token', sess);
    const t = pickTok(sess.data);
    if (t) authToken = t;
  }
}

report.jwtAfter = jwtPeek(authToken);
console.log('JWT after tier bind', report.jwtAfter);

if (!authToken) {
  report.verdict = 'BLOCKED — no auth token from zero-preprod shop creds';
  fs.writeFileSync(path.join(OUT_DIR, 'zero-preprod-tier-probe.json'), JSON.stringify(report, null, 2));
  console.error(report.verdict);
  process.exit(1);
}

const detailsBody = {
  checkin: HOTEL.checkin,
  checkout: HOTEL.checkout,
  entityId: HOTEL.entityIdShop,
  nationality: 'IN',
  type: 'HOTEL',
  rooms: HOTEL.rooms,
};

// 4) Details with / without tier_id query, signed / unsigned
const detailVariants = [
  { label: 'details no-tier unsigned', query: { page: 0, perpage: 20 }, signed: false },
  { label: 'details tier_id query unsigned', query: { page: 0, perpage: 20, tier_id: TIER }, signed: false },
  { label: 'details tier_id query signed', query: { page: 0, perpage: 20, tier_id: TIER }, signed: true },
  { label: 'details plan-id 900017521 + tier signed', query: { page: 0, perpage: 20, tier_id: TIER }, signed: true, body: { ...detailsBody, entityId: HOTEL.entityIdPlan } },
];

let bestDetails = null;
for (const v of detailVariants) {
  const body = v.body || detailsBody;
  const res = await api('POST', '/v1/hotels/details', {
    query: v.query,
    body,
    authToken,
    partnerKey,
    signed: v.signed,
  });
  const rm = findRoomMatch(res.data);
  const rooms = res.data?.results?.[0]?.rooms || [];
  const row = step(v.label, res, {
    hotelName: res.data?.results?.[0]?.name || null,
    roomCount: rooms.length,
    hasRoomMatch: !!rm,
    roomMatchCount: Array.isArray(rm) ? rm.length : rm ? Object.keys(rm).length : 0,
    requestId: res.data?.requestId || null,
  });
  if (res.ok && rooms.length && (!bestDetails || row.hasRoomMatch)) {
    bestDetails = { res, rooms, rm, label: v.label, body };
  }
}

if (!bestDetails) {
  report.verdict = 'Auth worked but hotel details returned no rooms';
  fs.writeFileSync(path.join(OUT_DIR, 'zero-preprod-tier-probe.json'), JSON.stringify(report, null, 2));
  console.error(report.verdict);
  process.exit(2);
}

const room = bestDetails.rooms.find((r) => r?.bookingCode) || bestDetails.rooms[0];
const requestId = bestDetails.res.data?.requestId;
report.pickedRoom = {
  name: room?.name || room?.roomName || null,
  bookingCodePrefix: String(room?.bookingCode || '').slice(0, 24),
  price: room?.price?.totalAmount ?? room?.price?.finalPrice ?? null,
  from: bestDetails.label,
  hasRoomMatch: !!bestDetails.rm,
};

// 5) Prebook
const pre = await api('POST', '/v1/hotels/prebook', {
  query: { tier_id: TIER },
  body: { bookingCode: room.bookingCode, requestId },
  authToken,
  partnerKey,
  signed: true,
});
step('prebook signed + tier_id', pre, {
  hasBookingContext: !!pre.data?.bookingContext,
  prebookPrice: pre.data?.results?.[0]?.price?.totalAmount ?? null,
});

report.verdict = {
  auth: !!authToken,
  sessionBoundTried: true,
  jwtTierBefore: report.jwtBefore?.tierId ?? null,
  jwtTierAfter: report.jwtAfter?.tierId ?? null,
  roomMatchPresent: !!bestDetails.rm,
  detailsOk: true,
  prebookOk: !!(pre.ok && pre.data?.bookingContext),
  note: bestDetails.rm
    ? 'roomMatch present — tier force appears to work for mapping QA'
    : 'Flow works through prebook, but roomMatch still absent (tier 7678252 not active on this session)',
};

fs.writeFileSync(path.join(OUT_DIR, 'zero-preprod-tier-probe.json'), JSON.stringify(report, null, 2));
console.log('\nVERDICT', report.verdict);
console.log('Wrote', path.join(OUT_DIR, 'zero-preprod-tier-probe.json'));
process.exit(bestDetails.rm ? 0 : 3);
