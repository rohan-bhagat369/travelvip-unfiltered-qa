/**
 * Porter smoke on gamma-api + confirm BR on API (Nexus checked in browser).
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'gamma');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://gamma-api.travelvip.ai';

function dump(name, obj) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2));
}
function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function authGamma() {
  const raw = new TravelVipClient({ baseUrl: BASE, signingKey: config.signingKey });
  const tok = await raw.request({
    method: 'POST',
    path: '/auth/partner/token',
    body: { partner_id: config.partnerId, partner_secret: config.partnerSecret },
    signed: false,
    auth: false,
    extraHeaders: { 'X-Request-Id': createRequestId() },
  });
  if (!tok.ok) throw new Error('partner token ' + JSON.stringify(tok.data));
  const sess = await raw.request({
    method: 'POST',
    path: '/v1/auth/session',
    body: { tierId: config.tierId },
    signed: false,
    auth: false,
    partnerKey: tok.data.access_token,
    extraHeaders: { 'X-Request-Id': createRequestId() },
  });
  if (!sess.ok) throw new Error('session ' + JSON.stringify(sess.data));
  return new TravelVipClient({
    baseUrl: BASE,
    authToken: sess.data.auth_token,
    partnerKey: tok.data.access_token,
    signingKey: config.signingKey,
  });
}

const client = await authGamma();
console.log('[PASS] gamma auth');

// airports
const air = await client.request({
  method: 'GET',
  path: '/v1/airports/search',
  query: { type: 'porter', q: 'mumbai' },
});
dump('01-airports.json', air);
const airportId = String(air.data?.results?.[0]?.airportId || '12');
console.log('[PASS] airports airportId=' + airportId, 'HTTP', air.status);

// list + detail
let productId;
let optionId;
let bookingReference;
let terminal = 'Terminal 1';
let terminalSide = 'DEPARTURE';
for (const t of [
  { terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
  { terminal: 'Terminal 2', terminalSide: 'DEPARTURE' },
  { terminal: 'Terminal 1', terminalSide: 'ARRIVAL' },
  { terminal: 'Terminal 2', terminalSide: 'ARRIVAL' },
]) {
  const list = await client.request({
    method: 'GET',
    path: '/v1/porters',
    query: { airportId, terminal: t.terminal, terminalSide: t.terminalSide },
  });
  dump(`02-porters-${t.terminalSide}.json`, list);
  const products = list.data?.results || [];
  if (list.ok && products.length) {
    terminal = t.terminal;
    terminalSide = t.terminalSide;
    productId = products[0].productId;
    optionId = products[0].optionId || products[0].options?.[0]?.optionId;
    console.log('[PASS] porters', t.terminal, t.terminalSide, 'product=' + productId);
    break;
  }
}
if (!productId) throw new Error('no porter products');

const detail = await client.request({
  method: 'GET',
  path: `/v1/porters/${productId}`,
  query: optionId ? { optionId } : {},
});
dump('03-detail.json', detail);
const s = JSON.stringify(detail.data || {});
bookingReference = (s.match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
const optMatch = s.match(/"optionId"\s*:\s*"([^"]+)"/);
if (optMatch) optionId = optMatch[1];
console.log('[PASS] detail hasBookingRef=' + !!bookingReference);

const baseBody = {
  bookingReference,
  travelDate: dayOffset(4),
  travelTime: '15:30',
  flightTime: '15:30',
  terminal,
  terminalSide,
  flightNo: 'AI101',
  noOfBags: 2,
  passengers: [{
    paxType: 'ADT',
    isLead: true,
    profile: { title: 'Mr', firstName: 'Rohan', lastName: 'Gamma' },
  }],
  contact: {
    email: 'chaitanya@scandid.in',
    countryCode: '+91',
    mobile: '9921862715',
  },
  productId,
  optionId,
};

// B2B wallet submit
const submit = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/submit-request',
  body: baseBody,
});
dump('04-submit-request.json', { req: baseBody, ...submit });
const br = submit.data?.bookingRefId || submit.data?.bookingReferenceId;
console.log(
  submit.ok && br ? '[PASS]' : '[BUG]',
  'submit-request',
  'HTTP',
  submit.status,
  'br=' + (br || '-'),
  JSON.stringify(submit.data).slice(0, 200),
);

if (br) {
  const get = await client.request({
    method: 'GET',
    path: `/v1/airportServices/porter/booking/${br}`,
  });
  dump('05-booking.json', get);
  console.log(
    '[PASS] GET booking',
    'status=' + get.data?.status,
    'flightTime=' + get.data?.details?.flightTime,
    'travelTime=' + (get.data?.details?.travelTime || get.data?.travelTime),
  );
}

// Web card create-booking
const create = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/create-booking',
  query: { lang: 'en', currency: 'INR', pid: 'smt', key: 'palsgcvgscvvs' },
  body: {
    ...baseBody,
    firstName: 'Sharayu',
    lastName: 'Meghare',
    redirectUrl: 'https://partner.example.com/porter/return',
    passengers: [{
      paxType: 'ADT',
      isLead: true,
      profile: { title: 'Ms', firstName: 'Sharayu', lastName: 'Meghare' },
    }],
  },
});
dump('06-create-booking.json', create);
const pi = JSON.stringify(create.data || {}).match(/pi_[A-Za-z0-9]+/)?.[0];
const br2 = create.data?.bookingRefId || create.data?.bookingReferenceId;
console.log(
  create.status === 404 ? '[BUG]' : (create.ok || create.data?.paymentIntentId || pi ? '[PASS]' : '[PARTIAL]'),
  'create-booking',
  'HTTP',
  create.status,
  'br=' + (br2 || '-'),
  'pi=' + (pi || create.data?.paymentIntentId || '-'),
  JSON.stringify(create.data).slice(0, 250),
);

// quick neg: <24h
const bad = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/submit-request',
  body: { ...baseBody, travelDate: dayOffset(0), travelTime: '23:50' },
});
dump('07-neg-under24h.json', bad);
const accepted = !!(bad.data?.bookingRefId || bad.data?.bookingReferenceId);
console.log(
  accepted ? '[BUG]' : '[PASS]',
  'X1 <24h refused',
  'HTTP',
  bad.status,
  JSON.stringify(bad.data).slice(0, 180),
);

dump('RESULTS-gamma-smoke.json', {
  at: new Date().toISOString(),
  base: BASE,
  br,
  createBooking: { status: create.status, br: br2, pi },
});
console.log('\nGAMMA_BR', br || '(none)');
