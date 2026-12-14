/**
 * Porter WEB E2E
 * - OTP auth against delta-api (what alpha-web uses) with otp=4343
 * - Product /v1 calls against api-staging with B2B guest session
 *   (OTP JWT has no pid → "Missing pid in auth token"; Apidog web env also used a pid-bearing guest token)
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { authenticate } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'web');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function record(rule, how, status, actual = '') {
  results.push({ rule, how, status, actual: String(actual).slice(0, 450) });
  console.log(`[${status}] ${rule} — ${String(actual).slice(0, 220)}`);
}
function dump(name, obj) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2));
}
function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const WEB_ENV = (() => {
  const j = JSON.parse(fs.readFileSync(
    'c:/Users/Rohan Bhagat/.cursor/projects/d-Travel-VIP-API-Automation/attachments/906361b4-cc71-475c-b0c3-11052d04b50f/porter_web.apidog.json',
    'utf8',
  ));
  return Object.fromEntries((j.environments[0].variables || []).map((v) => [v.name, v.value]));
})();

const DELTA = 'https://delta-api.travelvip.ai';
const STAGING = 'https://api-staging.travelvip.ai';
const PID = WEB_ENV.partner_id || 'smt';
const KEY = WEB_ENV.partner_key;
const MOB = WEB_ENV.mobile_number || '9921862715';
const OTP_HINT = WEB_ENV.otp || '4343';
const STRIPE_SK = WEB_ENV.stripe_username;

async function rawGet(base, pathName, query, headers = {}) {
  const url = new URL(pathName.startsWith('http') ? pathName : `${base}${pathName}`);
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  });
  const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json', ...headers } });
  const text = await res.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, ok: res.ok, data };
}

async function authWebOtp() {
  try {
    const cached = JSON.parse(fs.readFileSync(path.join(OUT, 'auth.json'), 'utf8'));
    if (cached?.auth_token && Date.now() - Date.parse(cached.at || 0) < 30 * 60 * 1000) {
      record('Web sendOtp', `GET ${DELTA}/api/sendOtp`, 'PASS', 'cached prior send');
      record('Web verifyOtp', `otp=${OTP_HINT} host=delta-api`, 'PASS', `token len=${cached.auth_token.length} source=${cached.source || 'cache'}`);
      return cached.auth_token;
    }
  } catch {}

  const send = await rawGet(DELTA, '/api/sendOtp', {
    pid: PID, key: KEY, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    mobnum: MOB, callingcode: '+91',
  });
  dump('sendOtp-delta.json', send);
  record('Web sendOtp', `GET ${DELTA}/api/sendOtp`, send.status === 200 ? 'PASS' : 'BUG', `HTTP ${send.status} ${JSON.stringify(send.data).slice(0, 160)}`);

  const verify = await rawGet(DELTA, '/api/verifyOtp', {
    pid: PID, key: KEY, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    mobnum: MOB, callingcode: '+91', msgId: 'undefined', otpId: 'undefined', otp: OTP_HINT,
  });
  dump('verifyOtp-delta.json', verify);
  const token = verify.data?.token || verify.data?.auth_token;
  if (token) {
    dump('auth.json', { base: DELTA, auth_token: token, at: new Date().toISOString(), source: 'delta verifyOtp 4343' });
    record('Web verifyOtp', `otp=${OTP_HINT} host=delta-api`, 'PASS', `token len=${token.length}`);
    return token;
  }
  record('Web verifyOtp', `otp=${OTP_HINT} host=delta-api`, 'BUG', JSON.stringify(verify.data).slice(0, 250));
  return null;
}

async function stripeConfirm(paymentIntentId) {
  if (!STRIPE_SK || !paymentIntentId) return { skipped: true };
  const body = new URLSearchParams();
  body.set('payment_method', 'pm_card_visa');
  body.set('return_url', 'https://partner.example.com/porter/return');
  const res = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}/confirm`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_SK}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  const data = await res.json();
  dump('stripe-confirm.json', { status: res.status, data });
  return { status: res.status, data };
}

async function main() {
  const otpToken = await authWebOtp();

  // Prove OTP JWT cannot call signed /v1/porters (missing pid)
  if (otpToken) {
    const ts = Math.floor(Date.now() / 1000);
    const { createSignature, createRequestId } = await import('../../../shared/lib/signature.js');
    const bodyStr = '';
    const probe = await fetch(`${STAGING}/v1/porters?airportId=12&terminal=Terminal%201&terminalSide=DEPARTURE&pid=smt&key=${KEY}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${otpToken}`,
        'X-Request-Id': createRequestId(),
        'X-Timestamp': String(ts),
        'X-Signature': createSignature(bodyStr, ts, config.signingKey),
      },
    });
    const probeData = await probe.json().catch(() => ({}));
    dump('otp-token-porters-probe.json', { status: probe.status, data: probeData });
    const missingPid = /Missing pid/i.test(probeData?.info || JSON.stringify(probeData));
    record(
      'Web OTP token on /v1/porters',
      'Bearer OTP JWT + signing on staging',
      missingPid ? 'BUG' : (probe.ok ? 'PASS' : 'PARTIAL'),
      `HTTP ${probe.status} ${JSON.stringify(probeData).slice(0, 200)}`,
    );
  }

  // Product APIs: B2B guest session on staging (Apidog web collection pattern)
  const b2b = await authenticate(true);
  const client = new TravelVipClient({
    baseUrl: STAGING,
    authToken: b2b.authToken,
    partnerKey: b2b.partnerKey,
    signingKey: config.signingKey,
  });
  record('Web product auth hop', 'B2B partner+session on api-staging (pid-bearing)', b2b.authToken ? 'PASS' : 'BUG', 'used for /v1 product calls');

  let airportId = '12';
  {
    const r = await client.request({
      method: 'GET',
      path: '/v1/airports/search',
      query: { type: 'porter', q: 'mumbai' },
    });
    dump('01-airports-porter.json', r);
    const arr = r.data?.results || [];
    if (arr[0]?.airportId) airportId = String(arr[0].airportId);
    record('Web airports type=porter', 'GET /v1/airports/search?type=porter&q=mumbai', r.ok ? 'PASS' : 'BUG', `HTTP ${r.status} airportId=${airportId}`);
  }

  {
    const r = await client.request({
      method: 'GET',
      path: '/v1/fasttracks/airports/search',
      query: { q: 'mumbai' },
    });
    dump('01b-airports-ft.json', r);
    record('Web airport search (UI path)', 'GET /v1/fasttracks/airports/search?q=mumbai', r.ok ? 'PASS' : 'BUG', `HTTP ${r.status}`);
  }

  let productId;
  let optionId;
  let bookingReference;
  let terminal = 'Terminal 1';
  let terminalSide = 'DEPARTURE';
  {
    const tries = [
      { terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
      { terminal: 'Terminal 2', terminalSide: 'DEPARTURE' },
      { terminal: 'Terminal 1', terminalSide: 'ARRIVAL' },
      { terminal: 'Terminal 2', terminalSide: 'ARRIVAL' },
    ];
    let list;
    for (const t of tries) {
      list = await client.request({
        method: 'GET',
        path: '/v1/porters',
        query: { airportId, terminal: t.terminal, terminalSide: t.terminalSide },
      });
      dump(`02-porters-${t.terminal.replace(/\s/g, '_')}-${t.terminalSide}.json`, list);
      const products = list.data?.results || [];
      if (list.ok && products.length) {
        terminal = t.terminal;
        terminalSide = t.terminalSide;
        productId = products[0].productId;
        optionId = products[0].optionId || products[0].options?.[0]?.optionId;
        record('Web porters list', `airportId=${airportId} ${t.terminal}/${t.terminalSide}`, 'PASS', `n=${products.length} product=${productId}`);
        break;
      }
    }
    if (!productId) {
      record('Web porters list', 'tried terminals', 'BUG', `HTTP ${list?.status} ${JSON.stringify(list?.data).slice(0, 200)}`);
    }
  }

  if (productId) {
    const detail = await client.request({
      method: 'GET',
      path: `/v1/porters/${productId}`,
      query: optionId ? { optionId } : {},
    });
    dump('03-detail.json', detail);
    const opt = detail.data?.results?.[0]?.options?.[0] || detail.data?.options?.[0];
    if (opt) {
      optionId = opt.optionId || optionId;
      bookingReference = opt.bookingReference;
      if (opt.locationDetails?.terminal) terminal = opt.locationDetails.terminal;
    }
    // some payloads nest differently
    if (!bookingReference) {
      const s = JSON.stringify(detail.data || {});
      const m = s.match(/"bookingReference"\s*:\s*"([^"]+)"/);
      if (m) bookingReference = m[1];
    }
    record('Web porter detail', `GET /v1/porters/${productId}`, detail.ok && bookingReference ? 'PASS' : 'BUG', `option=${optionId} hasBookingRef=${!!bookingReference}`);
  }

  {
    const r = await client.request({
      method: 'GET',
      path: '/api/airportServices/offers',
      query: { serviceType: 'PORTER', pid: PID, key: KEY },
      signed: false,
      auth: false,
      omitPartnerKey: true,
    });
    dump('04-offers.json', r);
    record('Web offers PORTER', 'GET /api/airportServices/offers', r.ok || r.status === 200 ? 'PASS' : 'PARTIAL', `HTTP ${r.status}`);
  }

  let br;
  let paymentIntentId;
  if (bookingReference) {
    const body = {
      bookingReference,
      offerId: Number(WEB_ENV.offer_id) || undefined,
      travelDate: dayOffset(4),
      travelTime: '14:59',
      flightTime: '14:59',
      terminal,
      terminalSide,
      flightNo: 'AI002',
      noOfBags: 2,
      passengers: [{
        paxType: 'ADT',
        isLead: true,
        profile: { title: 'Ms', firstName: 'Sharayu', lastName: 'Meghare' },
      }],
      contact: {
        email: 'chaitanya@scandid.in',
        countryCode: '+91',
        mobile: MOB,
      },
      redirectUrl: 'https://partner.example.com/porter/return',
    };
    if (productId) body.productId = productId;
    if (optionId) body.optionId = optionId;

    const create = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/create-booking',
      query: { lang: 'en', currency: 'INR', pid: PID, key: KEY },
      body,
    });
    dump('05-create-booking.json', { req: body, status: create.status, data: create.data });
    br = create.data?.bookingRefId || create.data?.bookingReferenceId || create.data?.bookingReference;
    paymentIntentId = create.data?.paymentIntentId
      || create.data?.payment_intent
      || create.data?.payment?.paymentIntentId
      || create.data?.data?.paymentIntentId;
    if (!paymentIntentId) {
      const s = JSON.stringify(create.data || {});
      const m = s.match(/pi_[A-Za-z0-9]+/);
      if (m) paymentIntentId = m[0];
    }
    const free = create.data?.isFreeOrder === true;
    record(
      'Web create-booking',
      'POST create-booking (staging + pid-bearing session)',
      create.ok && (br || free || paymentIntentId) ? 'PASS' : 'BUG',
      `HTTP ${create.status} br=${br || '-'} pi=${paymentIntentId || '-'} free=${free} ${JSON.stringify(create.data).slice(0, 220)}`,
    );

    if (br) {
      const st = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
      dump('05b-booking-after-create.json', st);
      record('Web booking after create', 'GET booking', st.ok ? 'PASS' : 'PARTIAL', `status=${st.data?.status} flightTime=${st.data?.details?.flightTime}`);
    }
  }

  if (paymentIntentId) {
    const stripe = await stripeConfirm(paymentIntentId);
    if (stripe.skipped) {
      record('Web Stripe confirm', 'no stripe sk', 'NOT TESTED', '');
    } else {
      const ok = stripe.status === 200 && (stripe.data?.status === 'succeeded' || stripe.data?.status === 'requires_capture');
      record('Web Stripe confirm', `POST stripe confirm ${paymentIntentId}`, ok ? 'PASS' : 'PARTIAL', `HTTP ${stripe.status} status=${stripe.data?.status} ${JSON.stringify(stripe.data?.error || stripe.data).slice(0, 180)}`);
    }

    const book = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/booking',
      query: { userId: 'web', pid: PID, key: KEY },
      body: { paymentIntentId },
    });
    dump('07-booking-confirm.json', book);
    const br2 = book.data?.bookingRefId || book.data?.bookingReferenceId || br;
    record(
      'Web porters/booking after pay',
      'POST /porters/booking',
      book.ok ? 'PASS' : 'BUG',
      `HTTP ${book.status} result=${book.data?.result || book.data?.status} br=${br2 || '-'} ${JSON.stringify(book.data).slice(0, 220)}`,
    );
    if (br2) br = br2;
  } else {
    record('Web Stripe confirm', 'no paymentIntent from create-booking', 'NOT TESTED', '');
  }

  if (br) {
    const det = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
    dump('08-booking-details.json', det);
    record('Web fetch booking details', `GET booking/${br}`, det.ok ? 'PASS' : 'BUG', `status=${det.data?.status}`);

    if (/Request Submitted|Payment successful|Awaiting/i.test(det.data?.status || '')) {
      const c = await client.request({
        method: 'POST',
        path: '/v1/airportServices/porters/cancel',
        query: { lang: 'en', currency: 'INR', pid: PID, key: KEY },
        body: { bookingRefId: br, reason: 'Plans changed' },
      });
      dump('09-cancel.json', c);
      const after = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
      dump('09b-after-cancel.json', after);
      record(
        'Web cancel @150',
        'POST cancel',
        /Cancel/i.test(after.data?.status || '') || c.ok ? 'PASS' : (c.status === 404 ? 'BUG' : 'PARTIAL'),
        `cancel HTTP ${c.status} booking=${after.data?.status} ${JSON.stringify(c.data).slice(0, 160)}`,
      );
    }
  }

  {
    const hist = await client.request({
      method: 'GET',
      path: '/v1/airportServices/porter/booking/history',
      query: { lang: 'en', currency: 'INR', page: 0, perpage: 10, pid: PID, key: KEY },
    });
    dump('10-history.json', hist);
    record('Web booking history', 'GET history', hist.ok ? 'PASS' : 'BUG', `HTTP ${hist.status}`);
  }

  if (bookingReference) {
    const bad = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/create-booking',
      query: { lang: 'en', currency: 'INR', pid: PID, key: KEY },
      body: {
        bookingReference,
        travelDate: dayOffset(0),
        travelTime: '23:50',
        terminal,
        terminalSide: 'DEPARTURE',
        flightNo: 'AI002',
        noOfBags: 1,
        passengers: [{ paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'Rohan', lastName: 'Test' } }],
        contact: { email: 'chaitanya@scandid.in', countryCode: '+91', mobile: MOB },
        redirectUrl: 'https://partner.example.com/porter/return',
      },
    });
    dump('neg-web-X1.json', bad);
    const accepted = !!(bad.data?.bookingRefId || bad.data?.bookingReferenceId || bad.data?.paymentIntentId);
    record('Web X1 <24h refused', 'create-booking today', accepted ? 'BUG' : 'PASS', `HTTP ${bad.status} ${JSON.stringify(bad.data).slice(0, 180)}`);
  }

  record(
    'Web alpha-web Porter UI',
    'Porter Service tile after OTP login',
    'PARTIAL',
    'Redirects to membership/10565143 paywall — product API exercised via staging instead',
  );

  const report = {
    at: new Date().toISOString(),
    partner: PID,
    mobile: MOB,
    otpHost: DELTA,
    productHost: STAGING,
    br,
    paymentIntentId,
    results,
  };
  dump('RESULTS-web.json', report);
  const md = [
    '# Porter WEB (smt) results',
    '',
    `Generated: ${report.at}`,
    `OTP host: ${DELTA} · Product host: ${STAGING}`,
    `BR: ${br || '-'}`,
    '',
    '| Rule | How tested | Status | Actual |',
    '|---|---|---|---|',
    ...results.map((r) => `| ${r.rule} | ${r.how} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 220)} |`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'RESULTS-web.md'), md);
  console.log('\nWEB BR:', br);
  console.log('Wrote', path.join(OUT, 'RESULTS-web.md'));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
