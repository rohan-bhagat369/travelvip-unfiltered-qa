/**
 * Full Porter case pack on gamma-api (customer APIs).
 * Seeds BRs for Nexus Flow1–5 ops (driven separately in browser).
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId, createSignature, createTimestamp } from '../../../shared/lib/signature.js';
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
const KEY_SMT = 'palsgcvgscvvs';
const results = [];
const seeds = [];

function record(rule, how, status, actual = '') {
  results.push({ rule, how, status, actual: String(actual).slice(0, 420) });
  console.log(`[${status}] ${rule}`);
}
function dump(name, obj) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2));
}
function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function hasCode(data) {
  return !!(data?.code || data?.error?.code);
}
function acceptedBr(data) {
  return !!(data?.bookingRefId || data?.bookingReferenceId || data?.bookingReference);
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
  if (!tok.ok) throw new Error(JSON.stringify(tok.data));
  const sess = await raw.request({
    method: 'POST',
    path: '/v1/auth/session',
    body: { tierId: config.tierId },
    signed: false,
    auth: false,
    partnerKey: tok.data.access_token,
    extraHeaders: { 'X-Request-Id': createRequestId() },
  });
  if (!sess.ok) throw new Error(JSON.stringify(sess.data));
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
record('Auth gamma-api', 'partner token + session', 'PASS', BASE);

// —— Discover ——
const air = await client.request({
  method: 'GET',
  path: '/v1/airports/search',
  query: { type: 'porter', q: 'mumbai' },
});
const airportId = String(air.data?.results?.[0]?.airportId || '12');
record('Airports type=porter', 'GET /v1/airports/search?q=mumbai', air.ok ? 'PASS' : 'BUG', `airportId=${airportId}`);

const ft = await client.request({
  method: 'GET',
  path: '/v1/fasttracks/airports/search',
  query: { q: 'mumbai' },
});
record('Airports UI path', 'GET /v1/fasttracks/airports/search', ft.ok ? 'PASS' : 'BUG', `HTTP ${ft.status}`);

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
    ({ terminal, terminalSide } = t);
    productId = products[0].productId;
    optionId = products[0].optionId || products[0].options?.[0]?.optionId;
    record('Porters list', `${t.terminal}/${t.terminalSide}`, 'PASS', `n=${products.length} product=${productId}`);
    break;
  }
}
if (!productId) throw new Error('no products');

const detail = await client.request({
  method: 'GET',
  path: `/v1/porters/${productId}`,
  query: optionId ? { optionId } : {},
});
const s = JSON.stringify(detail.data || {});
bookingReference = (s.match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
optionId = (s.match(/"optionId"\s*:\s*"([^"]+)"/) || [])[1] || optionId;
record('Porter detail', `GET /v1/porters/${productId}`, bookingReference ? 'PASS' : 'BUG', `option=${optionId}`);

const baseBody = (ov = {}) => ({
  bookingReference,
  productId,
  optionId,
  travelDate: dayOffset(5),
  travelTime: '14:30',
  flightTime: '14:30',
  terminal,
  terminalSide,
  flightNo: 'AI500',
  noOfBags: 2,
  passengers: [{
    paxType: 'ADT',
    isLead: true,
    profile: { title: 'Mr', firstName: 'Rohan', lastName: 'Full' },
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
  dump(`full-submit-${label}.json`, { body, status: res.status, data: res.data });
  const br = res.data?.bookingRefId || res.data?.bookingReferenceId;
  if (br) seeds.push({ br, purpose: label });
  return { res, br };
}

async function getBooking(br) {
  return client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
}

// —— Flow 1.1 happy ——
{
  const { res, br } = await submit(baseBody({ flightNo: 'AI501' }), 'flow1-happy');
  record('Flow1.1 submit-request → 150', 'POST submit-request wallet', res.ok && br ? 'PASS' : 'BUG', `br=${br}`);
  if (br) {
    const g = await getBooking(br);
    dump('full-booking-happy.json', g);
    record('GET booking details', `GET .../porter/booking/${br}`, g.ok ? 'PASS' : 'BUG', `status=${g.data?.status}`);
    const st = await client.request({
      method: 'GET',
      path: `/v1/airportServices/porter/booking/${br}/status`,
    });
    record('GET booking status', 'GET .../status', st.ok || st.status === 200 ? 'PASS' : 'PARTIAL', `HTTP ${st.status} ${JSON.stringify(st.data).slice(0, 120)}`);
  }
}

// —— time fields ——
{
  const body = baseBody({ flightNo: 'AI502', flightTime: '17:15' });
  delete body.travelTime;
  const { br } = await submit(body, 'flightTime-only');
  const g = br ? await getBooking(br) : null;
  const t = g?.data?.details?.flight?.time;
  record('flightTime-only persists', 'submit flightTime=17:15', t === '17:15' ? 'PASS' : 'BUG', `stored=${t}`);
}
{
  const body = baseBody({ flightNo: 'AI503', travelTime: '18:45' });
  delete body.flightTime;
  const { br } = await submit(body, 'travelTime-only');
  const g = br ? await getBooking(br) : null;
  const t = g?.data?.details?.flight?.time;
  record('travelTime-only persists', 'submit travelTime=18:45', t === '18:45' ? 'PASS' : 'BUG', `stored=${t}`);
}
{
  const { br } = await submit(baseBody({ flightNo: 'AI504', travelTime: '19:10', flightTime: '11:00' }), 'both-times');
  const g = br ? await getBooking(br) : null;
  const t = g?.data?.details?.flight?.time;
  record('both times — which wins', 'travelTime=19:10 flightTime=11:00', t ? 'PASS' : 'BUG', `stored=${t}`);
}

// —— validations ——
{
  const { res, br } = await submit(baseBody({ travelDate: dayOffset(0), travelTime: '23:50', flightTime: '23:50' }), 'X1');
  record('X1 <24h refused', 'submit today', !br && /BOOKING_TOO_LATE|24/.test(JSON.stringify(res.data)) ? 'PASS' : (br ? 'BUG' : 'PARTIAL'), JSON.stringify(res.data).slice(0, 180));
}
{
  const { res, br } = await submit(baseBody({ flightTime: '25:00', travelTime: '25:00' }), 'X2-bad');
  record('X2 bad flightTime 25:00', 'submit', !br && hasCode(res.data) ? 'PASS' : (br ? 'BUG' : 'PARTIAL'), JSON.stringify(res.data).slice(0, 160));
}
{
  const body = baseBody({ flightNo: 'AI505' });
  delete body.flightTime;
  delete body.travelTime;
  const { res, br } = await submit(body, 'X2-miss');
  record('X2 missing time', 'submit no time', !br && hasCode(res.data) ? 'PASS' : (br ? 'BUG' : 'PARTIAL'), JSON.stringify(res.data).slice(0, 160));
}
{
  const { res, br } = await submit(baseBody({
    passengers: [
      { paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'A', lastName: 'One' } },
      { paxType: 'ADT', isLead: false, profile: { title: 'Ms', firstName: 'B', lastName: 'Two' } },
    ],
  }), 'X3-two');
  const ok = !br && hasCode(res.data);
  record('X3 two passengers', 'submit 2 ADT', ok ? (res.status >= 400 ? 'PASS' : 'PARTIAL') : 'BUG', `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 140)}`);
}
{
  const { res, br } = await submit(baseBody({
    passengers: [{ paxType: 'ADT', isLead: false, profile: { title: 'Mr', firstName: 'No', lastName: 'Lead' } }],
  }), 'X3-nolead');
  record('X3 no isLead', 'submit', !br ? (hasCode(res.data) ? 'PASS' : 'PARTIAL') : 'BUG', JSON.stringify(res.data).slice(0, 140));
}
{
  const { res, br } = await submit(baseBody({ noOfBags: 100 }), 'bags100');
  record('noOfBags 100', 'submit', !br && hasCode(res.data) ? 'PASS' : (br ? 'BUG' : 'PARTIAL'), JSON.stringify(res.data).slice(0, 140));
}
{
  const { res, br } = await submit(baseBody({ flightNo: '!!!' }), 'bad-flightNo');
  record('Bad flightNo !!!', 'submit', br ? 'PARTIAL' : 'PASS', `accepted=${!!br} ${JSON.stringify(res.data).slice(0, 120)}`);
}

// —— idempotency ——
{
  const rid = createRequestId();
  const body = baseBody({ flightNo: 'AI601' });
  const bodyStr = JSON.stringify(body);
  async function signedSubmit(extraHeaders = {}) {
    const ts = createTimestamp();
    return client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/submit-request',
      body,
      extraHeaders: {
        'X-Request-Id': rid,
        'X-Timestamp': String(ts),
        'X-Signature': createSignature(bodyStr, ts, config.signingKey),
        ...extraHeaders,
      },
    });
  }
  // TravelVipClient overwrites X-Request-Id — call raw
  async function rawSubmit(reqId, b) {
    const ts = createTimestamp();
    const bs = JSON.stringify(b);
    const res = await fetch(`${BASE}/v1/airportServices/porters/submit-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${client.authToken}`,
        'X-Partner-Key': client.partnerKey,
        'X-Request-Id': reqId,
        'X-Timestamp': String(ts),
        'X-Signature': createSignature(bs, ts, config.signingKey),
        'X-Correlation-ID': client.correlationId || createRequestId(),
      },
      body: bs,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  }
  const r1 = await rawSubmit(rid, body);
  const r2 = await rawSubmit(rid, body);
  const br1 = r1.data?.bookingRefId;
  const br2 = r2.data?.bookingRefId;
  if (br1) seeds.push({ br: br1, purpose: 'X7-idem' });
  if (br2 && br2 !== br1) seeds.push({ br: br2, purpose: 'X7-dup' });
  dump('full-X7.json', { rid, r1, r2 });
  record('X7 same X-Request-Id + body', 'repeat submit', br1 && br2 && br1 === br2 ? 'PASS' : (br1 && !br2 ? 'PASS' : 'BUG'), `br1=${br1} br2=${br2}`);

  const rid2 = createRequestId();
  const bA = baseBody({ flightNo: 'AI602' });
  const bB = baseBody({ flightNo: 'AI603' });
  const a1 = await rawSubmit(rid2, bA);
  const a2 = await rawSubmit(rid2, bB);
  const bra = a1.data?.bookingRefId;
  const brb = a2.data?.bookingRefId;
  dump('full-X8.json', { rid2, a1, a2 });
  record(
    'X8 same X-Request-Id different body',
    'mutated body',
    /DUPLICATE_REQUEST/i.test(JSON.stringify(a2.data)) || (bra && !brb) ? 'PASS' : 'BUG',
    `brA=${bra} brB=${brb} ${JSON.stringify(a2.data).slice(0, 120)}`,
  );
}

// —— cancel @150 ——
{
  const { br } = await submit(baseBody({ flightNo: 'AI701' }), 'flow3-cancel150');
  if (br) {
    const pen = await client.request({
      method: 'GET',
      path: `/v1/airportServices/porters/penalty-check`,
      query: { bookingRefId: br },
    });
    dump('full-penalty-get.json', pen);
    const pen2 = await client.request({
      method: 'POST',
      path: `/v1/airportServices/porters/penalty-check`,
      body: { bookingRefId: br },
    });
    dump('full-penalty-post.json', pen2);
    record(
      'penalty-check @150',
      'GET/POST penalty-check',
      pen.status === 404 && pen2.status === 404 ? 'BUG' : (pen.ok || pen2.ok || hasCode(pen.data) || hasCode(pen2.data) ? 'PASS' : 'PARTIAL'),
      `GET ${pen.status} POST ${pen2.status}`,
    );

    const c = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/cancel',
      body: { bookingRefId: br, reason: 'Plans changed' },
    });
    const after = await getBooking(br);
    dump('full-cancel.json', { c, after });
    record(
      'Flow3.5 cancel @150',
      'POST /porters/cancel',
      /Cancel/i.test(after.data?.status || '') ? 'PASS' : (c.status === 404 ? 'BUG' : 'PARTIAL'),
      `cancel HTTP ${c.status} status=${after.data?.status} refund=${after.data?.refund?.status || c.data?.refund?.status}`,
    );
  }
}

// —— finalize / create-extra at 150 ——
{
  const { br } = await submit(baseBody({ flightNo: 'AI702' }), 'neg-finalize');
  if (br) {
    const fin = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/finalize-booking',
      body: { bookingRefId: br },
    });
    dump('full-finalize-150.json', fin);
    const rejected = !acceptedBr(fin.data) && (hasCode(fin.data) || /not allowed|USE_|INVALID|pending/i.test(JSON.stringify(fin.data)));
    record(
      'finalize @150 refused',
      'POST finalize-booking',
      rejected ? (fin.status >= 400 || hasCode(fin.data) ? 'PASS' : 'PARTIAL') : 'BUG',
      `HTTP ${fin.status} ${JSON.stringify(fin.data).slice(0, 160)}`,
    );

    const extra = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/create-extra-payment',
      body: { bookingRefId: br },
    });
    dump('full-create-extra-150.json', extra);
    record(
      '2e create-extra on wallet @150',
      'POST create-extra-payment',
      extra.status === 404
        ? 'BUG'
        : (/USE_FINALIZE|not allowed|INVALID|EXTRA/i.test(JSON.stringify(extra.data)) || hasCode(extra.data) ? 'PASS' : 'PARTIAL'),
      `HTTP ${extra.status} ${JSON.stringify(extra.data).slice(0, 160)}`,
    );

    const decl = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/decline-extra-payment',
      body: { bookingRefId: br },
    });
    dump('full-decline-150.json', decl);
    record(
      'decline-extra @150',
      'POST decline-extra-payment',
      decl.status === 404 ? 'BUG' : 'PARTIAL',
      `HTTP ${decl.status} ${JSON.stringify(decl.data).slice(0, 140)}`,
    );
  }
}

// —— generic update ——
{
  const { br } = await submit(baseBody({ flightNo: 'AI703' }), 'generic-update');
  if (br) {
    const upd = await client.request({
      method: 'POST',
      path: '/api/airportServices/updateAirportServiceBooking',
      query: { key: 'ojny1swtigd4as', pid: 'vgm', bookingId: br },
      body: { status: 'Confirmed' },
      signed: false,
    });
    dump('full-generic-update.json', upd);
    const blocked = /USE_PORTER|not allowed|INVALID/i.test(JSON.stringify(upd.data)) || (upd.status >= 400 && !/Booking updated/i.test(JSON.stringify(upd.data)));
    record(
      'Generic updateAirportServiceBooking on porter',
      'POST updateAirportServiceBooking',
      blocked ? 'PASS' : (/Booking updated/i.test(JSON.stringify(upd.data)) ? 'BUG' : 'PARTIAL'),
      `HTTP ${upd.status} ${JSON.stringify(upd.data).slice(0, 160)}`,
    );
  }
}

// —— seed Nexus ops BRs ——
for (const [label, flightNo] of [
  ['nexus-flow1-confirm', 'AI801'],
  ['nexus-flow1b-lower', 'AI802'],
  ['nexus-flow2-higher', 'AI803'],
  ['nexus-flow3-reject', 'AI804'],
  ['nexus-flow4-cancel-desk', 'AI805'],
  ['nexus-flow5-mark-failed', 'AI806'],
]) {
  const { br } = await submit(baseBody({
    flightNo,
    passengers: [{
      paxType: 'ADT',
      isLead: true,
      profile: { title: 'Mr', firstName: 'Nexus', lastName: label.replace(/nexus-flow/, 'F') },
    }],
  }), label);
  record(`Seed ${label}`, 'submit-request for Nexus', br ? 'PASS' : 'BUG', `br=${br || '-'}`);
}

// —— Web card path ——
{
  const create = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/create-booking',
    query: { lang: 'en', currency: 'INR', pid: 'smt', key: KEY_SMT },
    body: {
      ...baseBody({ flightNo: 'AI900', travelDate: dayOffset(6) }),
      redirectUrl: 'https://partner.example.com/porter/return',
      passengers: [{
        paxType: 'ADT',
        isLead: true,
        profile: { title: 'Ms', firstName: 'Sharayu', lastName: 'Meghare' },
      }],
    },
  });
  dump('full-create-booking.json', create);
  const br = create.data?.bookingReference || create.data?.bookingRefId;
  const piFull = create.data?.paymentData?.paymentIntent || '';
  const pi = (piFull.match(/pi_[A-Za-z0-9]+/) || [])[0];
  if (br) seeds.push({ br, purpose: 'web-create-booking', pi });
  record('Web create-booking', 'POST create-booking', create.ok && pi ? 'PASS' : 'BUG', `br=${br} pi=${pi}`);

  if (pi) {
    const stripe = await stripeConfirm(pi);
    dump('full-stripe.json', stripe);
    record(
      'Web Stripe confirm',
      `confirm ${pi}`,
      stripe.data?.status === 'succeeded' ? 'PASS' : 'PARTIAL',
      `status=${stripe.data?.status}`,
    );
    const book = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/booking',
      query: { userId: 'web', pid: 'smt', key: KEY_SMT },
      body: { paymentIntentId: pi },
    });
    dump('full-porters-booking.json', book);
    record(
      'Web porters/booking after pay',
      'POST /porters/booking',
      book.ok && /SUBMITTED|Request Submitted/i.test(JSON.stringify(book.data)) ? 'PASS' : 'BUG',
      JSON.stringify(book.data).slice(0, 160),
    );
  }
}

// —— Web OTP (delta — alpha-web host; also try gamma) ——
{
  const send = await fetch(`${BASE}/api/sendOtp?pid=smt&key=${KEY_SMT}&platform=web&client=web&lang=en&currency=INR&mobnum=9921862715&callingcode=%2B91`);
  const sendData = await send.json().catch(() => ({}));
  record('Web sendOtp on gamma-api', 'GET /api/sendOtp', send.status === 200 ? 'PASS' : 'PARTIAL', JSON.stringify(sendData).slice(0, 120));

  const ver = await fetch(`${BASE}/api/verifyOtp?pid=smt&key=${KEY_SMT}&platform=web&client=web&lang=en&currency=INR&mobnum=9921862715&callingcode=%2B91&otp=4343&otpId=undefined&msgId=undefined`);
  const verData = await ver.json().catch(() => ({}));
  const tok = verData?.token;
  record('Web verifyOtp 4343 on gamma-api', 'GET /api/verifyOtp', tok ? 'PASS' : 'PARTIAL', `HTTP ${ver.status} token=${tok ? 'yes' : 'no'} ${JSON.stringify(verData).slice(0, 100)}`);
}

// history
{
  const hist = await client.request({
    method: 'GET',
    path: '/v1/airportServices/porter/booking/history',
    query: { page: 0, perpage: 20 },
  });
  record('Booking history', 'GET history', hist.ok ? 'PASS' : 'BUG', `HTTP ${hist.status}`);
}

const report = {
  at: new Date().toISOString(),
  base: BASE,
  nexus: 'https://gamma-nexus.travelvip.ai',
  seeds,
  results,
};
dump('RESULTS-gamma-full.json', report);
dump('SEEDS-NEXUS.json', seeds);

const md = [
  '# Porter FINAL — gamma-api full pack',
  '',
  `Generated: ${report.at}`,
  `API: \`${BASE}\` · Nexus: \`gamma-nexus\``,
  '',
  '## Seed BRs for Nexus',
  ...seeds.map((b) => `- **${b.br}** — ${b.purpose}${b.pi ? ` (${b.pi})` : ''}`),
  '',
  '| # | Rule | How tested | Status | Actual |',
  '|---|---|---|---|---|',
  ...results.map((r, i) => `| ${i + 1} | ${r.rule} | ${r.how} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 200)} |`),
  '',
];
fs.writeFileSync(path.join(OUT, 'FINAL-GAMMA-REPORT.md'), md.join('\n'));
console.log('\nSeeds for Nexus:');
for (const b of seeds.filter((x) => String(x.purpose).startsWith('nexus-'))) {
  console.log(b.purpose, b.br);
}
console.log('Wrote', path.join(OUT, 'FINAL-GAMMA-REPORT.md'));
const counts = results.reduce((a, r) => {
  a[r.status] = (a[r.status] || 0) + 1;
  return a;
}, {});
console.log('Summary', counts);
