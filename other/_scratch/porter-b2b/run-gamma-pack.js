/**
 * Full Porter customer-API pack on gamma-api (pairs with gamma-nexus).
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'gamma');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://gamma-api.travelvip.ai';
const STRIPE_SK = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SK || '';
const results = [];
const brs = [];

function record(rule, how, status, actual = '') {
  results.push({ rule, how, status, actual: String(actual).slice(0, 400) });
  console.log(`[${status}] ${rule} — ${String(actual).slice(0, 200)}`);
}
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
  if (!tok.ok) throw new Error('token ' + JSON.stringify(tok.data));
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

async function stripeConfirm(pi) {
  const body = new URLSearchParams();
  body.set('payment_method', 'pm_card_visa');
  body.set('return_url', 'https://partner.example.com/porter/return');
  const res = await fetch(`https://api.stripe.com/v1/payment_intents/${pi}/confirm`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_SK}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  return { status: res.status, data: await res.json() };
}

const client = await authGamma();
record('Gamma auth', 'partner token + session on gamma-api', 'PASS', BASE);

const air = await client.request({
  method: 'GET',
  path: '/v1/airports/search',
  query: { type: 'porter', q: 'mumbai' },
});
const airportId = String(air.data?.results?.[0]?.airportId || '12');
record('Airports type=porter', 'GET /v1/airports/search', air.ok ? 'PASS' : 'BUG', `airportId=${airportId}`);

let productId;
let optionId;
let bookingReference;
let terminal = 'Terminal 1';
let terminalSide = 'DEPARTURE';
for (const t of [
  { terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
  { terminal: 'Terminal 2', terminalSide: 'DEPARTURE' },
  { terminal: 'Terminal 2', terminalSide: 'ARRIVAL' },
]) {
  const list = await client.request({
    method: 'GET',
    path: '/v1/porters',
    query: { airportId, terminal: t.terminal, terminalSide: t.terminalSide },
  });
  const products = list.data?.results || [];
  if (list.ok && products.length) {
    terminal = t.terminal;
    terminalSide = t.terminalSide;
    productId = products[0].productId;
    optionId = products[0].optionId || products[0].options?.[0]?.optionId;
    record('Porters list', `${t.terminal}/${t.terminalSide}`, 'PASS', `product=${productId}`);
    break;
  }
}

const detail = await client.request({
  method: 'GET',
  path: `/v1/porters/${productId}`,
  query: optionId ? { optionId } : {},
});
dump('pack-detail.json', detail);
const s = JSON.stringify(detail.data || {});
bookingReference = (s.match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
optionId = (s.match(/"optionId"\s*:\s*"([^"]+)"/) || [])[1] || optionId;
record('Porter detail', `GET /v1/porters/${productId}`, bookingReference ? 'PASS' : 'BUG', `option=${optionId}`);

const baseBody = (ov = {}) => ({
  bookingReference,
  productId,
  optionId,
  travelDate: dayOffset(4),
  travelTime: '16:00',
  flightTime: '16:00',
  terminal,
  terminalSide,
  flightNo: 'AI202',
  noOfBags: 2,
  passengers: [{
    paxType: 'ADT',
    isLead: true,
    profile: { title: 'Mr', firstName: 'Rohan', lastName: 'GammaPack' },
  }],
  contact: {
    email: 'chaitanya@scandid.in',
    countryCode: '+91',
    mobile: '9921862715',
  },
  ...ov,
});

async function submit(body, label) {
  const res = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    body,
  });
  dump(`submit-${label}.json`, { body, ...res });
  const br = res.data?.bookingRefId || res.data?.bookingReferenceId;
  if (br) brs.push({ br, purpose: label });
  return { res, br };
}

// happy submit
{
  const { res, br } = await submit(baseBody(), 'happy');
  record('submit-request happy', 'wallet', res.ok && br ? 'PASS' : 'BUG', `br=${br} ${JSON.stringify(res.data).slice(0, 160)}`);
  if (br) {
    const get = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
    dump('booking-happy.json', get);
    const flightTime = get.data?.details?.flight?.time || get.data?.details?.flightTime;
    record(
      'flight/travel time stored',
      'GET booking after submit flightTime+travelTime=16:00',
      flightTime === '16:00' ? 'PASS' : 'BUG',
      `flight.time=${flightTime} details.flightTime=${get.data?.details?.flightTime}`,
    );
  }
}

// flightTime only
{
  const body = baseBody({ travelTime: undefined, flightTime: '17:15' });
  delete body.travelTime;
  const { res, br } = await submit(body, 'flightTime-only');
  if (br) {
    const get = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
    dump('booking-flightTime-only.json', get);
    const t = get.data?.details?.flight?.time || get.data?.details?.flightTime;
    record('flightTime-only persists', 'submit flightTime=17:15 no travelTime', t === '17:15' ? 'PASS' : 'BUG', `stored=${t}`);
  } else {
    record('flightTime-only persists', 'submit', 'BUG', JSON.stringify(res.data).slice(0, 160));
  }
}

// travelTime only
{
  const body = baseBody({ travelTime: '18:45' });
  delete body.flightTime;
  const { res, br } = await submit(body, 'travelTime-only');
  if (br) {
    const get = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
    const t = get.data?.details?.flight?.time || get.data?.details?.flightTime;
    record('travelTime-only persists', 'submit travelTime=18:45', t === '18:45' ? 'PASS' : 'BUG', `stored=${t}`);
  } else {
    record('travelTime-only persists', 'submit', 'BUG', JSON.stringify(res.data).slice(0, 160));
  }
}

// X1 <24h
{
  const { res, br } = await submit(baseBody({ travelDate: dayOffset(0), travelTime: '23:50', flightTime: '23:50' }), 'under24h');
  record(
    'X1 <24h refused',
    'submit today',
    br ? 'BUG' : (/BOOKING_TOO_LATE|24 hour/i.test(JSON.stringify(res.data)) ? 'PASS' : 'PARTIAL'),
    `HTTP ${res.status} br=${br || '-'} ${JSON.stringify(res.data).slice(0, 180)}`,
  );
}

// bad time
{
  const { res, br } = await submit(baseBody({ flightTime: '25:00', travelTime: '25:00' }), 'bad-time');
  record(
    'X2 bad flightTime 25:00',
    'submit',
    br ? 'BUG' : 'PASS',
    `HTTP ${res.status} br=${br || '-'} ${JSON.stringify(res.data).slice(0, 160)}`,
  );
}

// 2 pax
{
  const { res, br } = await submit(baseBody({
    passengers: [
      { paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'A', lastName: 'One' } },
      { paxType: 'ADT', isLead: false, profile: { title: 'Ms', firstName: 'B', lastName: 'Two' } },
    ],
  }), 'two-pax');
  const hasCode = !!(res.data?.error?.code || res.data?.code);
  record(
    'X3 two passengers refused',
    'submit 2 ADT',
    br ? 'BUG' : (hasCode && res.status >= 400 ? 'PASS' : (hasCode || /one passenger/i.test(JSON.stringify(res.data)) ? 'PARTIAL' : 'BUG')),
    `HTTP ${res.status} code=${res.data?.code || res.data?.error?.code || '-'} ${JSON.stringify(res.data).slice(0, 160)}`,
  );
}

// bags 100
{
  const { res, br } = await submit(baseBody({ noOfBags: 100 }), 'bags100');
  const hasCode = !!(res.data?.error?.code || res.data?.code);
  record(
    'noOfBags 100 refused',
    'submit',
    br ? 'BUG' : (hasCode ? 'PASS' : 'PARTIAL'),
    `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 160)}`,
  );
}

// cancel @150
{
  const { br } = await submit(baseBody({ flightNo: 'AI301' }), 'for-cancel');
  if (br) {
    const c = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/cancel',
      body: { bookingRefId: br, reason: 'Plans changed' },
    });
    dump('cancel-150.json', c);
    const after = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
    dump('after-cancel.json', after);
    record(
      'Cancel @150',
      'POST /porters/cancel',
      c.status === 404 ? 'BUG' : (/Cancel/i.test(after.data?.status || '') || c.ok ? 'PASS' : 'PARTIAL'),
      `cancel HTTP ${c.status} booking=${after.data?.status} ${JSON.stringify(c.data).slice(0, 140)}`,
    );
  } else {
    record('Cancel @150', 'could not create BR', 'NOT TESTED', '');
  }
}

// create-booking web card
{
  const create = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/create-booking',
    query: { lang: 'en', currency: 'INR', pid: 'smt', key: 'palsgcvgscvvs' },
    body: {
      ...baseBody({ travelDate: dayOffset(5), flightNo: 'AI404' }),
      redirectUrl: 'https://partner.example.com/porter/return',
      passengers: [{
        paxType: 'ADT',
        isLead: true,
        profile: { title: 'Ms', firstName: 'Sharayu', lastName: 'Meghare' },
      }],
    },
  });
  dump('create-booking.json', create);
  const br = create.data?.bookingReference || create.data?.bookingRefId;
  const piFull = create.data?.paymentData?.paymentIntent || '';
  const pi = (piFull.match(/pi_[A-Za-z0-9]+/) || [])[0];
  if (br) brs.push({ br, purpose: 'create-booking', pi });
  record(
    'Web create-booking',
    'POST create-booking',
    create.ok && (br || pi) ? 'PASS' : (create.status === 404 ? 'BUG' : 'PARTIAL'),
    `HTTP ${create.status} br=${br || '-'} pi=${pi || '-'}`,
  );

  if (pi) {
    const stripe = await stripeConfirm(pi);
    dump('stripe-confirm.json', stripe);
    const ok = stripe.status === 200 && (stripe.data?.status === 'succeeded' || stripe.data?.status === 'requires_capture');
    record('Stripe confirm', `pi=${pi}`, ok ? 'PASS' : 'PARTIAL', `HTTP ${stripe.status} status=${stripe.data?.status}`);

    const book = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/booking',
      query: { userId: 'web', pid: 'smt', key: 'palsgcvgscvvs' },
      body: { paymentIntentId: pi },
    });
    dump('porters-booking.json', book);
    record(
      'porters/booking after pay',
      'POST /porters/booking',
      book.ok ? 'PASS' : 'BUG',
      `HTTP ${book.status} ${JSON.stringify(book.data).slice(0, 180)}`,
    );
  }
}

// history
{
  const hist = await client.request({
    method: 'GET',
    path: '/v1/airportServices/porter/booking/history',
    query: { page: 0, perpage: 10 },
  });
  record('Booking history', 'GET history', hist.ok ? 'PASS' : 'BUG', `HTTP ${hist.status}`);
}

const report = {
  at: new Date().toISOString(),
  base: BASE,
  nexus: 'https://gamma-nexus.travelvip.ai',
  brs,
  results,
};
dump('RESULTS-gamma-pack.json', report);
const md = [
  '# Porter gamma-api pack',
  '',
  `Generated: ${report.at}`,
  `API: ${BASE} · Nexus: gamma-nexus`,
  '',
  '## BRs',
  ...brs.map((b) => `- ${b.br} (${b.purpose}${b.pi ? `, ${b.pi}` : ''})`),
  '',
  '| Rule | How tested | Status | Actual |',
  '|---|---|---|---|',
  ...results.map((r) => `| ${r.rule} | ${r.how} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 220)} |`),
  '',
].join('\n');
fs.writeFileSync(path.join(OUT, 'RESULTS-gamma-pack.md'), md);
console.log('\nWrote', path.join(OUT, 'RESULTS-gamma-pack.md'));
console.log('BRs', brs.map((b) => b.br).join(', '));
