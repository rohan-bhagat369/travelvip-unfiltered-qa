/**
 * Porter remaining cases (Nexus deferred): B2B cancel/negatives + web smt discovery/create-booking.
 */
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { createRequestId, createSignature, createTimestamp } from '../../../shared/lib/signature.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = __dirname;
const results = [];
const bookings = JSON.parse(fs.readFileSync(path.join(OUT, 'BOOKINGS-NEXUS-HANDOFF.json'), 'utf8'));

function record(rule, how, status, actual = '') {
  results.push({ rule, how, status, actual: String(actual).slice(0, 400) });
  console.log(`[${status}] ${rule} — ${String(actual).slice(0, 180)}`);
}

function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function dump(name, obj) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2));
}

function looksRejected(res) {
  const s = JSON.stringify(res.data || {});
  if (!res.ok) return true;
  // Some porter endpoints return HTTP 200 with a validation message / non-submitted status
  if (/Only one passenger|Invalid|must be|VALIDATION|not allowed|Request not|Page not found|USE_/i.test(s)
    && !/Request Submitted|bookingRefId|bookingReferenceId/i.test(s)) return true;
  if (res.data?.status === 'Request Submitted' || res.data?.bookingRefId) return false;
  if (res.data?.error?.code) return true;
  return false;
}

async function b2bCases(client) {
  const product = JSON.parse(fs.readFileSync(path.join(OUT, 'product.json'), 'utf8'));
  const option = product.option;
  const baseBody = (overrides = {}) => ({
    productId: product.product.productId,
    optionId: option.optionId,
    bookingReference: option.bookingReference,
    travelDate: dayOffset(3),
    flightTime: '15:30',
    terminal: option.locationDetails?.terminal || 'Terminal 2',
    terminalSide: 'DEPARTURE',
    flightNo: 'AI770',
    noOfBags: 1,
    specialInstructions: 'QA remaining',
    passengers: [{
      paxType: 'ADT',
      isLead: true,
      profile: {
        title: 'Mr',
        firstName: config.flight.passengerFirstName || 'Rohan',
        lastName: config.flight.passengerLastName || 'Bhagat',
      },
    }],
    contact: {
      email: config.flight.contactEmail,
      countryCode: config.flight.contactCountryCode || '+91',
      mobile: config.flight.contactMobile,
    },
    ...overrides,
  });

  async function submit(body, label) {
    const res = await client.request({
      method: 'POST',
      path: '/v1/airportServices/porters/submit-request',
      query: { lang: 'en', currency: 'INR' },
      body,
    });
    dump(label + '.json', { req: body, status: res.status, data: res.data });
    return res;
  }

  // Fresh booking for cancel@150
  {
    const res = await submit(baseBody({ specialInstructions: 'cancel@150 retry', flightNo: 'AI771' }), 're-flow3-submit');
    const br = res.data?.bookingRefId;
    record('B2B submit for cancel@150', 'submit-request', res.ok && br ? 'PASS' : 'BUG', JSON.stringify(res.data).slice(0, 200));
    if (br) {
      bookings.push({ br, purpose: 'cancel-150-retest' });
      // Try cancel variants
      const variants = [
        ['cancel-body-bookingRefId', { bookingRefId: br, reason: 'Plans changed' }],
        ['cancel-body-bookingReference', { bookingReference: br, reason: 'Plans changed' }],
        ['cancel-body-bookingReferenceId', { bookingReferenceId: br, reason: 'Plans changed' }],
      ];
      let cancelled = false;
      for (const [label, body] of variants) {
        const c = await client.request({
          method: 'POST',
          path: '/v1/airportServices/porters/cancel',
          query: { lang: 'en', currency: 'INR' },
          body,
        });
        dump(`re-${label}.json`, { body, status: c.status, data: c.data });
        const det = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
        const st = det.data?.status || '';
        if (/Cancel/i.test(st) || (/Cancel/i.test(JSON.stringify(c.data)) && c.ok)) {
          cancelled = true;
          record('Flow3.5 cancel at 150 → Cancelled', `${label}`, 'PASS', `cancel HTTP ${c.status} booking=${st}`);
          break;
        }
        record(`Cancel probe ${label}`, 'POST porters/cancel', c.status === 404 ? 'BUG' : 'PARTIAL', `HTTP ${c.status} ${JSON.stringify(c.data).slice(0, 180)} booking=${st}`);
      }
      if (!cancelled) {
        record('Flow3.5 cancel at 150', 'all body variants', 'BUG', 'still Request Submitted / cancel not working');
      }
    }
  }

  // Re-judge validations with clearer criteria
  {
    const res = await submit(baseBody({
      travelDate: dayOffset(0),
      flightTime: '23:50',
      specialInstructions: 'X1 retest',
    }), 're-X1');
    const accepted = !!(res.data?.bookingRefId);
    record('X1 <24h must refuse', 'submit today+23:50', accepted ? 'BUG' : 'PASS', `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 220)}`);
  }
  {
    const res = await submit(baseBody({ flightTime: '25:00', specialInstructions: 'X2 retest' }), 're-X2');
    const accepted = !!(res.data?.bookingRefId);
    record('X2 flightTime 25:00 must refuse', 'submit', accepted ? 'BUG' : 'PASS', `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 220)}`);
  }
  {
    const body = baseBody({ specialInstructions: 'X2 miss' });
    delete body.flightTime;
    const res = await submit(body, 're-X2-miss');
    const accepted = !!(res.data?.bookingRefId);
    record('X2 missing flightTime must refuse', 'submit', accepted ? 'BUG' : 'PASS', `HTTP ${res.status} accepted=${accepted}`);
  }
  {
    const res = await submit(baseBody({
      specialInstructions: 'X3 two',
      passengers: [
        { paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'Rohan', lastName: 'One' } },
        { paxType: 'ADT', isLead: false, profile: { title: 'Mr', firstName: 'Rahul', lastName: 'Two' } },
      ],
    }), 're-X3-two');
    const accepted = !!(res.data?.bookingRefId);
    // Message says only one passenger but HTTP 200 without bookingRefId → envelope bug if no error.code
    const hasCode = !!res.data?.error?.code;
    if (accepted) record('X3 two passengers', 'submit 2 pax', 'BUG', 'accepted');
    else if (!hasCode && res.status === 200) record('X3 two passengers', 'submit 2 pax', 'BUG', `refused without error.code envelope: ${JSON.stringify(res.data).slice(0, 180)}`);
    else record('X3 two passengers', 'submit 2 pax', 'PASS', JSON.stringify(res.data).slice(0, 180));
  }
  {
    const res = await submit(baseBody({ noOfBags: 100 }), 're-bags');
    const accepted = !!(res.data?.bookingRefId);
    const hasCode = !!res.data?.error?.code;
    if (accepted) record('noOfBags 100', 'submit', 'BUG', 'accepted');
    else if (!hasCode && res.status === 200) record('noOfBags 100', 'submit', 'BUG', `refused without error.code: ${JSON.stringify(res.data).slice(0, 160)}`);
    else record('noOfBags 100', 'submit', 'PASS', JSON.stringify(res.data).slice(0, 160));
  }

  // travelTime alias
  {
    const body = baseBody({ specialInstructions: 'travelTime alias' });
    delete body.flightTime;
    body.travelTime = '16:45';
    const res = await submit(body, 're-travelTime-alias');
    const br = res.data?.bookingRefId;
    if (br) {
      const det = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
      dump('re-travelTime-booking.json', det.data);
      record('travelTime alias accepted', 'submit travelTime instead of flightTime', 'PASS', `br=${br} flightTime=${det.data?.details?.flightTime}`);
      bookings.push({ br, purpose: 'travelTime-alias' });
    } else {
      record('travelTime alias accepted', 'submit travelTime', 'PARTIAL', JSON.stringify(res.data).slice(0, 180));
    }
  }

  // X12-ish: generic updateAirportServiceBooking on porter BR
  {
    const br = bookings.find((b) => b.purpose === 'flow1-approve-confirm')?.br || bookings[0]?.br;
    if (br) {
      const res = await client.request({
        method: 'POST',
        path: '/api/airportServices/updateAirportServiceBooking',
        query: { pid: 'vgm', key: process.env.PARTNER_SECRET?.replace(/^vgm_/, '') || 'ojny1swtigd4as', bookingId: br },
        body: { bookingRefId: br, status: 'BOOKING_CONFIRMED' },
      });
      dump('re-generic-update.json', { status: res.status, data: res.data });
      const pass = /USE_PORTER_UPDATE_BOOKING/i.test(JSON.stringify(res.data));
      record('X generic updateAirportServiceBooking on porter', 'POST updateAirportServiceBooking', pass ? 'PASS' : 'PARTIAL', `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 220)}`);
    }
  }

  // finalize / create-extra on open 150 booking
  {
    const br = bookings.find((b) => b.purpose === 'flow1-approve-confirm')?.br;
    if (br) {
      const fin = await client.request({
        method: 'POST',
        path: '/v1/airportServices/porters/finalize-booking',
        query: { lang: 'en', currency: 'INR' },
        body: { bookingRefId: br },
      });
      dump('re-finalize-150.json', fin.data);
      const finOk = !fin.data?.bookingRefId && (/not approved|INVALID|EXTRA|DUE|error/i.test(JSON.stringify(fin.data)) || !fin.ok || fin.data?.status !== 'Request Submitted');
      // Guide: should refuse. HTTP 200 "Request not approved" without error.code = envelope BUG
      const hasCode = !!fin.data?.error?.code;
      if (/Request not approved/i.test(JSON.stringify(fin.data)) && !hasCode && fin.status === 200) {
        record('finalize at 150 refused', 'finalize-booking', 'BUG', `HTTP 200 without error.code: ${JSON.stringify(fin.data).slice(0, 160)}`);
      } else if (!fin.ok || hasCode) {
        record('finalize at 150 refused', 'finalize-booking', 'PASS', JSON.stringify(fin.data).slice(0, 160));
      } else {
        record('finalize at 150 refused', 'finalize-booking', 'PARTIAL', JSON.stringify(fin.data).slice(0, 160));
      }

      const extra = await client.request({
        method: 'POST',
        path: '/v1/airportServices/porters/create-extra-payment',
        query: { lang: 'en', currency: 'INR' },
        body: { bookingRefId: br },
      });
      dump('re-create-extra-wallet.json', extra.data);
      record(
        '2e wallet create-extra-payment',
        'create-extra-payment as vgm',
        /USE_FINALIZE_BOOKING|404|Page not found/i.test(JSON.stringify(extra.data)) || !extra.ok ? 'PASS' : 'BUG',
        `HTTP ${extra.status} ${JSON.stringify(extra.data).slice(0, 180)}`,
      );
    }
  }

  // decline-extra-payment when not due
  {
    const br = bookings.find((b) => b.purpose === 'flow1-approve-confirm')?.br;
    if (br) {
      for (const pathTry of [
        '/v1/airportServices/porters/decline-extra-payment',
        '/v1/airportServices/porter/decline-extra-payment',
      ]) {
        const res = await client.request({
          method: 'POST',
          path: pathTry,
          query: { lang: 'en', currency: 'INR' },
          body: { bookingRefId: br },
        });
        dump(`re-decline-${pathTry.split('/').pop()}.json`, { path: pathTry, status: res.status, data: res.data });
        record(`decline-extra-payment @150 via ${pathTry}`, 'decline when not DUE', res.status === 404 ? 'PARTIAL' : (!res.ok || !!res.data?.error ? 'PASS' : 'BUG'), `HTTP ${res.status} ${JSON.stringify(res.data).slice(0, 160)}`);
      }
    }
  }

  // history pagination
  {
    const hist = await client.request({
      method: 'GET',
      path: '/v1/airportServices/porter/booking/history',
      query: { lang: 'en', currency: 'INR', page: 0, perpage: 10 },
    });
    dump('re-history.json', hist.data);
    const n = hist.data?.results?.length || hist.data?.data?.length || hist.data?.bookings?.length || 0;
    record('B2B booking history page0', 'GET history', hist.ok ? 'PASS' : 'BUG', `HTTP ${hist.status} n≈${n}`);
  }

  // status for known BR
  {
    const br = bookings.find((b) => b.purpose === 'flow1-approve-confirm')?.br;
    if (br) {
      const st = await client.request({ method: 'GET', path: `/v1/airportServices/porter/${br}/status` });
      dump('re-status.json', st.data);
      record('B2B status endpoint', `GET /porter/${br}/status`, st.ok ? 'PASS' : 'BUG', `${st.data?.status}`);
      const det = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
      record('B2B flightTime still null?', 'GET booking details', det.data?.details?.flightTime ? 'PASS' : 'BUG', `flightTime=${det.data?.details?.flightTime}`);
    }
  }
}

async function webCases() {
  // Load web env from Apidog
  const web = JSON.parse(fs.readFileSync(
    'c:/Users/Rohan Bhagat/.cursor/projects/d-Travel-VIP-API-Automation/attachments/906361b4-cc71-475c-b0c3-11052d04b50f/porter_web.apidog.json',
    'utf8',
  ));
  const env = (web.environments || [])[0];
  const vars = Object.fromEntries((env?.variables || []).map((v) => [v.name, v.value]));
  const partnerId = vars.partner_id || 'smt';
  const partnerKey = vars.partner_key; // may be short key not access token
  const mobile = vars.mobile_number || '9921862715';
  const callingCode = vars.calling_code || '+91';
  const otp = vars.otp;
  const baseUrl = vars.base_url || config.baseUrl;

  record('Web env from Apidog', 'porter_web.apidog.json', partnerId && partnerKey ? 'PASS' : 'BUG', `partner=${partnerId} keyLen=${(partnerKey || '').length} mobile=${mobile}`);

  // Try OTP login
  const bare = new TravelVipClient({ baseUrl, partnerKey: null, authToken: null });
  const send = await bare.request({
    method: 'GET',
    path: '/api/sendOtp',
    query: { mobile, callingCode, pid: partnerId, key: partnerKey },
    signed: false,
    auth: false,
    omitPartnerKey: true,
  });
  dump('web-sendOtp.json', { status: send.status, data: send.data });
  record('Web sendOtp', 'GET /api/sendOtp', send.ok || send.status === 200 ? 'PASS' : 'PARTIAL', `HTTP ${send.status} ${JSON.stringify(send.data).slice(0, 160)}`);

  let authToken = vars.auth_token;
  if (otp) {
    const verify = await bare.request({
      method: 'GET',
      path: '/api/verifyOtp',
      query: { mobile, callingCode, otp, pid: partnerId, key: partnerKey },
      signed: false,
      auth: false,
      omitPartnerKey: true,
    });
    dump('web-verifyOtp.json', { status: verify.status, data: verify.data });
    authToken = verify.data?.auth_token || verify.data?.token || verify.data?.data?.auth_token || authToken;
    record('Web verifyOtp', 'GET /api/verifyOtp with Apidog otp', verify.ok && authToken ? 'PASS' : 'PARTIAL', `HTTP ${verify.status} token=${authToken ? 'yes' : 'no'} ${JSON.stringify(verify.data).slice(0, 140)}`);
  } else {
    record('Web verifyOtp', 'no otp in env', 'NOT TESTED', 'otp empty in Apidog snapshot');
  }

  // Partner token hop for smt if secrets available
  let client;
  if (process.env.PARTNER_ID_2 && process.env.PARTNER_SECRET_2) {
    process.env.PARTNER_ID = process.env.PARTNER_ID_2;
    process.env.PARTNER_SECRET = process.env.PARTNER_SECRET_2;
    clearSession();
    // re-import won't reload config — build client manually
  }

  // Use stale auth_token from Apidog + partner_key as X-Partner-Key if present
  client = new TravelVipClient({
    baseUrl,
    authToken: authToken || null,
    partnerKey: partnerKey || null,
  });

  // Airport search via fasttracks (UI path)
  {
    const r = await client.request({
      method: 'GET',
      path: '/v1/fasttracks/airports/search',
      query: { q: 'mumbai' },
      signed: true,
      auth: !!authToken,
    });
    dump('web-airports-ft.json', { status: r.status, data: r.data });
    const n = r.data?.results?.length || r.data?.data?.length || 0;
    record('Web UI airport search', 'GET /v1/fasttracks/airports/search?q=mumbai', r.ok ? 'PASS' : 'BUG', `HTTP ${r.status} n=${n}`);
  }

  // Compare with type=porter airports
  {
    const r = await client.request({
      method: 'GET',
      path: '/v1/airports/search',
      query: { type: 'porter', q: 'mumbai' },
      signed: true,
      auth: !!authToken,
    });
    dump('web-airports-porter.json', { status: r.status, data: r.data });
    record('Web B2B-style airports type=porter', 'GET /v1/airports/search?type=porter&q=mumbai', r.ok ? 'PASS' : 'PARTIAL', `HTTP ${r.status}`);
  }

  // Porter list BOM-ish from web env samples
  {
    const airportId = vars.airport_id || '3110';
    const terminal = vars.terminal || 'Terminal 1';
    const side = (vars.terminal_side || 'Departure').toUpperCase() === 'ARRIVAL' ? 'ARRIVAL' : 'DEPARTURE';
    const r = await client.request({
      method: 'GET',
      path: '/v1/porters',
      query: { airportId, terminal, terminalSide: side },
      signed: true,
      auth: !!authToken,
    });
    dump('web-porters-list.json', { status: r.status, data: r.data });
    record('Web porters list', `GET /v1/porters airportId=${airportId}`, r.ok ? 'PASS' : 'BUG', `HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`);

    // detail + create-booking if we have product
    let productId = vars.product_id;
    let optionId = vars.option_id;
    let bookingReference = vars.booking_reference;
    // Prefer live detail
    const listData = r.data;
    const products = listData?.results || [];
    if (products[0]?.productId) {
      productId = products[0].productId;
      const detail = await client.request({
        method: 'GET',
        path: `/v1/porters/${productId}`,
        query: { optionId: products[0].optionId || optionId },
        signed: true,
        auth: !!authToken,
      });
      dump('web-porter-detail.json', detail.data);
      const opt = detail.data?.results?.[0]?.options?.[0];
      if (opt) {
        optionId = opt.optionId;
        bookingReference = opt.bookingReference;
      }
      record('Web porter detail', `GET /v1/porters/${productId}`, detail.ok ? 'PASS' : 'BUG', `option=${optionId}`);
    }

    if (bookingReference && authToken) {
      const body = {
        bookingReference,
        productId,
        optionId,
        travelDate: dayOffset(3),
        flightTime: '18:00',
        terminal: vars.terminal || 'Terminal 1',
        terminalSide: 'DEPARTURE',
        flightNo: 'AI002',
        noOfBags: 1,
        passengers: [{
          paxType: 'ADT',
          isLead: true,
          profile: { title: 'Mr', firstName: 'Rohan', lastName: 'Bhagat' },
        }],
        contact: {
          email: config.flight.contactEmail,
          countryCode: callingCode,
          mobile,
        },
      };
      const create = await client.request({
        method: 'POST',
        path: '/v1/airportServices/porters/create-booking',
        query: { lang: 'en', currency: 'INR', pid: partnerId, key: partnerKey },
        body,
        signed: true,
        auth: true,
      });
      dump('web-create-booking.json', { req: body, status: create.status, data: create.data });
      const br = create.data?.bookingRefId || create.data?.bookingReferenceId || create.data?.bookingReference;
      const pi = create.data?.paymentIntentId || create.data?.payment_intent || create.data?.clientSecret;
      record(
        'Web create-booking',
        'POST create-booking (card path start)',
        create.ok ? 'PASS' : 'BUG',
        `HTTP ${create.status} br=${br || '-'} pi=${pi ? 'yes' : 'no'} free=${create.data?.isFreeOrder} ${JSON.stringify(create.data).slice(0, 200)}`,
      );
      if (br) bookings.push({ br, purpose: 'web-create-booking' });
    } else {
      record('Web create-booking', 'need auth_token + bookingReference', authToken ? 'PARTIAL' : 'NOT TESTED', `auth=${!!authToken} bookingReference=${!!bookingReference}`);
    }
  }

  // Offers
  {
    const r = await client.request({
      method: 'GET',
      path: '/api/airportServices/offers',
      query: { serviceType: 'PORTER' },
      signed: true,
      auth: !!authToken,
    });
    dump('web-offers.json', { status: r.status, data: r.data });
    record('Web offers PORTER', 'GET /api/airportServices/offers?serviceType=PORTER', r.ok || r.status === 200 ? 'PASS' : 'PARTIAL', `HTTP ${r.status}`);
  }
}

async function writeReport() {
  dump('BOOKINGS-NEXUS-HANDOFF.json', bookings);
  const prev = fs.existsSync(path.join(OUT, 'RESULTS.json'))
    ? JSON.parse(fs.readFileSync(path.join(OUT, 'RESULTS.json'), 'utf8'))
    : { results: [] };
  const merged = [...(prev.results || []), ...results];
  dump('RESULTS.json', { at: new Date().toISOString(), bookings, results: merged });

  const lines = [
    '# Porter E2E — results (Nexus deferred)',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Bookings',
    '',
    '| BR | Purpose |',
    '|---|---|',
    ...bookings.map((b) => `| ${b.br} | ${b.purpose} |`),
    '',
    '## Results (this run + prior)',
    '',
    '| Rule | How tested | Status | Actual |',
    '|---|---|---|---|',
    ...merged.map((r) => `| ${r.rule} | ${r.how} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 220)} |`),
    '',
  ];
  fs.writeFileSync(path.join(OUT, 'RESULTS.md'), lines.join('\n'));
}

async function main() {
  const { client } = await authenticate(true);
  await b2bCases(client);
  await webCases();
  await writeReport();
  console.log('\nDone. See other/_scratch/porter-b2b/RESULTS.md');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
