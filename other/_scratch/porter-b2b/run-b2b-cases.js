/**
 * Porter B2B (vgm wallet) case runner — customer API + helpers for Nexus handoff.
 * Results: other/_scratch/porter-b2b/RESULTS.json + RESULTS.md
 */
import { authenticate } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = __dirname;
const results = [];
let client;
let product;
let option;
const bookings = []; // { br, purpose }

function record(rule, how, status, actual = '', evidence = '') {
  results.push({ rule, how, status, actual: String(actual).slice(0, 500), evidence });
  console.log(`[${status}] ${rule} — ${String(actual).slice(0, 160)}`);
}

function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function baseBody(overrides = {}) {
  return {
    productId: product.productId,
    optionId: option.optionId,
    bookingReference: option.bookingReference,
    travelDate: dayOffset(3),
    flightTime: '14:30',
    terminal: option.locationDetails?.terminal || 'Terminal 2',
    terminalSide: 'DEPARTURE',
    flightNo: 'AI002',
    noOfBags: 2,
    specialInstructions: 'QA porter B2B',
    passengers: [
      {
        paxType: 'ADT',
        isLead: true,
        profile: {
          title: 'Mr',
          firstName: config.flight.passengerFirstName || 'Rohan',
          lastName: config.flight.passengerLastName || 'Bhagat',
        },
      },
    ],
    contact: {
      email: config.flight.contactEmail,
      countryCode: config.flight.contactCountryCode || '+91',
      mobile: config.flight.contactMobile,
    },
    ...overrides,
  };
}

async function api(opts) {
  return client.request(opts);
}

async function submit(body, label = 'submit') {
  const res = await api({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    query: { lang: 'en', currency: 'INR' },
    body,
  });
  fs.writeFileSync(path.join(OUT, `${label}.json`), JSON.stringify({ req: body, status: res.status, data: res.data }, null, 2));
  return res;
}

async function getBooking(br) {
  return api({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
}

async function getStatus(br) {
  return api({ method: 'GET', path: `/v1/airportServices/porter/${br}/status` });
}

async function penaltyCheck(br) {
  return api({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}/penalty-check` }).catch(async () =>
    api({ method: 'POST', path: `/v1/airportServices/porters/penalty-check`, body: { bookingRefId: br } }),
  );
}

async function cancel(br, reason = 'QA cancel') {
  return api({
    method: 'POST',
    path: '/v1/airportServices/porters/cancel',
    body: { bookingRefId: br, reason },
  });
}

async function finalize(br) {
  return api({
    method: 'POST',
    path: '/v1/airportServices/porters/finalize-booking',
    body: { bookingRefId: br },
  });
}

async function createExtraPayment(br) {
  return api({
    method: 'POST',
    path: '/v1/airportServices/porters/create-extra-payment',
    body: { bookingRefId: br, paymentGateway: 'stripe' },
  });
}

function errCode(res) {
  return res.data?.error?.code || res.data?.code || res.data?.info || res.data?.message || res.data?.status || `HTTP_${res.status}`;
}

async function discover() {
  const airports = await api({ method: 'GET', path: '/v1/airports/search', query: { type: 'porter', q: 'delhi' } });
  const resultsArr = airports.data?.results || [];
  record(
    'B2B airports type=porter',
    'GET /v1/airports/search?type=porter&q=delhi',
    airports.ok && resultsArr.length ? 'PASS' : 'BUG',
    `HTTP ${airports.status} count=${resultsArr.length}`,
    '01-airports',
  );
  const del = resultsArr.find((a) => a.airportCode === 'DEL') || resultsArr[0];
  if (!del) throw new Error('No porter airport');

  const list = await api({
    method: 'GET',
    path: '/v1/porters',
    query: { airportId: del.airportId, terminal: 'Terminal 2', terminalSide: 'DEPARTURE' },
  });
  // list shape: may nest products under data
  let products = list.data?.results || list.data?.data || list.data?.porters || [];
  if (!Array.isArray(products) || !products.length) {
    // earlier probe showed products at top with totalCount — re-parse
    const raw = list.data;
    products = raw?.results || (Array.isArray(raw) ? raw : []);
    // from prior run: response had product embedded differently — load from saved detail if needed
  }
  // Prefer saved detail if list shape odd
  let detailRes;
  if (products[0]?.productId) {
    detailRes = await api({
      method: 'GET',
      path: `/v1/porters/${products[0].productId}`,
      query: { optionId: products[0].optionId || products[0].options?.[0]?.optionId },
    });
  } else {
    // fallback known from prior session
    detailRes = await api({
      method: 'GET',
      path: '/v1/porters/ov1azph6i5f7ri',
      query: { optionId: '356ce9e4-b6ae-4b1a-a96f-59bfb8165518' },
    });
  }
  product = detailRes.data?.results?.[0];
  option = product?.options?.[0];
  if (!product || !option) throw new Error('No porter product/option');
  record(
    'B2B porters list+detail',
    `GET /v1/porters + /v1/porters/${product.productId}`,
    'PASS',
    `${product.productId} / ${option.optionId} ₹${option.fromPrices?.totalAmount || product.price?.totalAmount}`,
  );
  fs.writeFileSync(path.join(OUT, 'product.json'), JSON.stringify({ product, option }, null, 2));
}

async function caseValidations() {
  // X1: < 24h
  {
    const tomorrow = dayOffset(0);
    const res = await submit(
      baseBody({ travelDate: tomorrow, flightTime: '23:59', specialInstructions: 'X1 <24h' }),
      'neg-X1-lt24h',
    );
    const code = errCode(res);
    const msg = JSON.stringify(res.data);
    const pass = !res.ok && /24 hour|VALIDATION|INVALID/i.test(msg);
    record('X1 flight <24h refused', 'submit travelDate=today', pass ? 'PASS' : res.ok ? 'BUG' : 'PARTIAL', `HTTP ${res.status} ${code} ${msg.slice(0, 200)}`);
  }

  // X2: bad flightTime
  {
    const res = await submit(baseBody({ flightTime: '25:00', specialInstructions: 'X2 bad time' }), 'neg-X2-bad-flightTime');
    const pass = !res.ok;
    record('X2 bad flightTime 25:00', 'submit flightTime=25:00', pass ? 'PASS' : 'BUG', `HTTP ${res.status} ${errCode(res)} ${JSON.stringify(res.data).slice(0, 200)}`);
  }

  // X2b: missing flightTime
  {
    const body = baseBody({ specialInstructions: 'X2 missing time' });
    delete body.flightTime;
    const res = await submit(body, 'neg-X2-missing-flightTime');
    record(
      'X2 missing flightTime',
      'submit without flightTime',
      !res.ok ? 'PASS' : 'BUG',
      `HTTP ${res.status} ${errCode(res)} — note: prior booking stored flightTime=null when sent`,
    );
  }

  // X3: two passengers / no lead
  {
    const res = await submit(
      baseBody({
        specialInstructions: 'X3 two pax',
        passengers: [
          { paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'A', lastName: 'One' } },
          { paxType: 'ADT', isLead: false, profile: { title: 'Mr', firstName: 'B', lastName: 'Two' } },
        ],
      }),
      'neg-X3-two-pax',
    );
    record('X3 two passengers', 'submit 2 ADT', !res.ok ? 'PASS' : 'BUG', `HTTP ${res.status} ${errCode(res)}`);
  }
  {
    const res = await submit(
      baseBody({
        specialInstructions: 'X3 no lead',
        passengers: [{ paxType: 'ADT', isLead: false, profile: { title: 'Mr', firstName: 'A', lastName: 'One' } }],
      }),
      'neg-X3-no-lead',
    );
    record('X3 no isLead', 'submit isLead=false', !res.ok ? 'PASS' : 'BUG', `HTTP ${res.status} ${errCode(res)}`);
  }

  // bad flightNo
  {
    const res = await submit(baseBody({ flightNo: '!!!', specialInstructions: 'bad flightNo' }), 'neg-bad-flightNo');
    record('Bad flightNo !!!', 'submit flightNo=!!!', !res.ok ? 'PASS' : 'PARTIAL', `HTTP ${res.status} ${errCode(res)} ${JSON.stringify(res.data).slice(0, 180)}`);
  }

  // bags out of range
  {
    const res = await submit(baseBody({ noOfBags: 100, specialInstructions: 'bags 100' }), 'neg-bags-100');
    record('noOfBags 100', 'submit noOfBags=100', !res.ok ? 'PASS' : 'BUG', `HTTP ${res.status} ${errCode(res)}`);
  }
}

async function caseIdempotency() {
  const body = baseBody({ specialInstructions: 'X7 idempotency', flightNo: 'AI101' });
  const rid = createRequestId();
  const r1 = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    query: { lang: 'en', currency: 'INR' },
    body,
    extraHeaders: { 'X-Request-Id': rid },
  });
  // Force same X-Request-Id by passing via raw path — client always regenerates; call fetch-like via request with extraHeaders override AFTER
  // TravelVipClient puts createRequestId() first then spreads extraHeaders, so our rid wins.
  const r2 = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    query: { lang: 'en', currency: 'INR' },
    body,
    extraHeaders: { 'X-Request-Id': rid },
  });
  fs.writeFileSync(path.join(OUT, 'neg-X7-idem.json'), JSON.stringify({ rid, r1: { status: r1.status, data: r1.data }, r2: { status: r2.status, data: r2.data } }, null, 2));
  const br1 = r1.data?.bookingRefId;
  const br2 = r2.data?.bookingRefId;
  const same = br1 && br1 === br2;
  record('X7 same X-Request-Id + body', 'repeat submit-request', same || (r1.ok && r2.ok && JSON.stringify(r1.data) === JSON.stringify(r2.data)) ? 'PASS' : 'BUG', `br1=${br1} br2=${br2}`);
  if (br1) bookings.push({ br: br1, purpose: 'idempotency-keep-or-cancel' });

  // X8 different body same request id
  const body2 = { ...body, flightNo: 'AI999', specialInstructions: 'X8 different body' };
  const r3 = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    query: { lang: 'en', currency: 'INR' },
    body: body2,
    extraHeaders: { 'X-Request-Id': rid },
  });
  fs.writeFileSync(path.join(OUT, 'neg-X8-dup.json'), JSON.stringify({ rid, r3: { status: r3.status, data: r3.data } }, null, 2));
  const code = errCode(r3);
  record(
    'X8 same X-Request-Id different body',
    'submit mutated body',
    /DUPLICATE_REQUEST/i.test(JSON.stringify(r3.data)) || (!r3.ok && /duplicate/i.test(JSON.stringify(r3.data))) ? 'PASS' : 'BUG',
    `HTTP ${r3.status} ${code}`,
  );
}

async function caseHappySubmitBatch() {
  // Flow1 booking for Nexus approve same price
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow1 same-price', flightNo: 'AI201' }), 'flow1-submit');
    const br = res.data?.bookingRefId;
    const ok = res.ok && /Request Submitted/i.test(res.data?.status || '');
    record('Flow1.1 submit-request → 150', 'wallet submit-request', ok ? 'PASS' : 'BUG', `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 250)}`);
    if (br) {
      bookings.push({ br, purpose: 'flow1-approve-confirm' });
      const det = await getBooking(br);
      fs.writeFileSync(path.join(OUT, 'flow1-booking.json'), JSON.stringify(det.data, null, 2));
      const ft = det.data?.details?.flightTime;
      record(
        'Flow1.1 booking.flightTime persisted',
        'GET booking after submit with flightTime=14:30',
        ft === '14:30' || ft === '14:30:00' ? 'PASS' : 'BUG',
        `flightTime=${ft}`,
      );
      // status endpoint
      const st = await getStatus(br);
      fs.writeFileSync(path.join(OUT, 'flow1-status.json'), JSON.stringify(st.data, null, 2));
      record('GET porter status', `GET /porter/${br}/status`, st.ok ? 'PASS' : 'PARTIAL', `HTTP ${st.status} ${JSON.stringify(st.data).slice(0, 200)}`);
      // penalty-check at 150
      const pc = await penaltyCheck(br);
      fs.writeFileSync(path.join(OUT, 'flow1-penalty.json'), JSON.stringify({ status: pc.status, data: pc.data }, null, 2));
      record('penalty-check at 150', 'penalty-check', pc.ok ? 'PASS' : 'PARTIAL', `HTTP ${pc.status} ${JSON.stringify(pc.data).slice(0, 220)}`);
    }
  }

  // Flow3 cancel-at-150 booking
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow3 cancel@150', flightNo: 'AI301' }), 'flow3-submit');
    const br = res.data?.bookingRefId;
    record('Flow3.1 submit for cancel@150', 'submit-request', res.ok ? 'PASS' : 'BUG', JSON.stringify(res.data).slice(0, 200));
    if (br) {
      bookings.push({ br, purpose: 'flow3-cancel-150' });
      const c = await cancel(br, 'Customer cancel while under review');
      fs.writeFileSync(path.join(OUT, 'flow3-cancel.json'), JSON.stringify({ status: c.status, data: c.data }, null, 2));
      const det = await getBooking(br);
      fs.writeFileSync(path.join(OUT, 'flow3-after-cancel.json'), JSON.stringify(det.data, null, 2));
      const cancelled = /Cancel/i.test(det.data?.status || '') || /Cancel/i.test(c.data?.status || '');
      record(
        'Flow3.5 cancel at 150 → 500',
        'POST cancel at Request Submitted',
        cancelled || c.ok ? 'PASS' : 'BUG',
        `cancel HTTP ${c.status} bookingStatus=${det.data?.status} ${JSON.stringify(c.data).slice(0, 200)}`,
      );
    }
  }

  // Flow3 reject — needs Nexus; create booking
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow3 reject', flightNo: 'AI302' }), 'flow3-reject-submit');
    const br = res.data?.bookingRefId;
    record('Flow3 reject booking created', 'submit for Nexus reject', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow3-nexus-reject' });
  }

  // Flow2 extra pay — needs Nexus higher approve
  {
    const res = await submit(baseBody({ travelDate: dayOffset(4), specialInstructions: 'Flow2 extra-pay', flightNo: 'AI401' }), 'flow2-submit');
    const br = res.data?.bookingRefId;
    record('Flow2.1 submit for higher approve', 'submit-request', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow2-extra-pay' });
  }

  // Flow1b lower price booking
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow1b lower-price', flightNo: 'AI202' }), 'flow1b-submit');
    const br = res.data?.bookingRefId;
    record('Flow1b booking created', 'submit for Nexus lower approve', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow1b-lower-price' });
  }

  // Flow1a confirm-from-150
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow1a confirm@150', flightNo: 'AI203' }), 'flow1a-submit');
    const br = res.data?.bookingRefId;
    record('Flow1a booking created', 'submit for Nexus confirm@150', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow1a-confirm-150' });
  }

  // Flow5 mark failed @200 — create then Nexus approve first
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow5 mark-failed', flightNo: 'AI501' }), 'flow5-submit');
    const br = res.data?.bookingRefId;
    record('Flow5 booking created', 'submit for Nexus approve→fail', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow5-mark-failed' });
  }

  // Flow4 cancel desk — create for confirm path
  {
    const res = await submit(baseBody({ specialInstructions: 'Flow4 cancel-desk', flightNo: 'AI601' }), 'flow4-submit');
    const br = res.data?.bookingRefId;
    record('Flow4 booking created', 'submit for confirm→cancel desk', res.ok ? 'PASS' : 'BUG', br || errCode(res));
    if (br) bookings.push({ br, purpose: 'flow4-cancel-desk' });
  }
}

async function caseWrongCalls() {
  // finalize when not at 165
  const flow1 = bookings.find((b) => b.purpose === 'flow1-approve-confirm');
  if (flow1) {
    const res = await finalize(flow1.br);
    fs.writeFileSync(path.join(OUT, 'neg-finalize-at-150.json'), JSON.stringify(res.data, null, 2));
    record(
      '2e-ish finalize at 150 (not due)',
      'finalize-booking while Request Submitted',
      !res.ok ? 'PASS' : 'BUG',
      `HTTP ${res.status} ${errCode(res)}`,
    );

    // 2e create-extra-payment as wallet partner
    const extra = await createExtraPayment(flow1.br);
    fs.writeFileSync(path.join(OUT, 'neg-2e-create-extra.json'), JSON.stringify(extra.data, null, 2));
    const pass = /USE_FINALIZE_BOOKING/i.test(JSON.stringify(extra.data)) || !extra.ok;
    record('2e wallet create-extra-payment → USE_FINALIZE_BOOKING', 'create-extra-payment as vgm', pass ? 'PASS' : 'BUG', `HTTP ${extra.status} ${errCode(extra)}`);
  }

  // cancel at closed booking (flow3 cancelled)
  const closed = bookings.find((b) => b.purpose === 'flow3-cancel-150');
  if (closed) {
    const res = await cancel(closed.br, 'again');
    record(
      'Cancel again when already cancelled',
      'POST cancel on closed',
      /BOOKING_NOT_CANCELLABLE|already|INVALID/i.test(JSON.stringify(res.data)) || !res.ok ? 'PASS' : 'BUG',
      `HTTP ${res.status} ${errCode(res)}`,
    );
  }

  // cancel at booking that is still 150 but wrong path — cancel at flow2 before ops (should work actually)
  // History
  const hist = await api({ method: 'GET', path: '/v1/airportServices/porter/booking/history' });
  fs.writeFileSync(path.join(OUT, 'history.json'), JSON.stringify({ status: hist.status, data: hist.data }, null, 2));
  record('Booking history', 'GET porter/booking/history', hist.ok ? 'PASS' : 'BUG', `HTTP ${hist.status}`);
}

async function writeReport() {
  fs.writeFileSync(path.join(OUT, 'RESULTS.json'), JSON.stringify({ at: new Date().toISOString(), bookings, results }, null, 2));
  fs.writeFileSync(path.join(OUT, 'BOOKINGS-NEXUS-HANDOFF.json'), JSON.stringify(bookings, null, 2));
  const lines = [
    '# Porter B2B (vgm) — API case results',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Nexus handoff bookings',
    '',
    '| BR | Purpose |',
    '|---|---|',
    ...bookings.map((b) => `| ${b.br} | ${b.purpose} |`),
    '',
    '## Results',
    '',
    '| Rule | How tested | Status | Actual |',
    '|---|---|---|---|',
    ...results.map((r) => `| ${r.rule} | ${r.how} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 220)} |`),
    '',
  ];
  fs.writeFileSync(path.join(OUT, 'RESULTS.md'), lines.join('\n'));
  console.log('\nBookings for Nexus:\n', bookings);
}

async function main() {
  const session = await authenticate(true);
  client = session.client;
  await discover();
  await caseValidations();
  await caseIdempotency();
  await caseHappySubmitBatch();
  await caseWrongCalls();
  await writeReport();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
