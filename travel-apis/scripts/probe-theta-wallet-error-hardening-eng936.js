/**
 * ENG-936 — Wallet booking error/refund hardening on theta
 *
 *   BASE_URL=https://theta-api.travelvip.ai node travel-apis/scripts/probe-theta-wallet-error-hardening-eng936.js
 *
 * Env:
 *   PRODUCTS=flight,hotel,cab   (default)
 *   TESTS=1,2,3,4,5,6           (5 = hotel only)
 *   REPORT_SUFFIX=-2026-11-26
 */
import fs from 'fs';
import path from 'path';
import { authenticate, clearSession } from '../../shared/lib/authService.js';
import { config } from '../../shared/config/env.js';
import { sleep } from '../../shared/lib/testUtils.js';
import { FlightService } from '../flight/src/service.js';
import {
  FLIGHT_QUERY,
  buildOneWaySearchBody,
  buildIssueTicketPayload,
} from '../flight/src/helpers.js';
import { HotelService } from '../hotel/src/service.js';
import {
  buildSearchBody,
  buildFinalizeBody,
  extractRequestId,
  extractBookingContext,
} from '../hotel/src/helpers.js';
import { CabService } from '../cab/src/service.js';
import {
  buildAirportSearchBody,
  buildFinalizeBody as buildCabFinalize,
  pickCab,
} from '../cab/src/helpers.js';

const BASE = (process.env.BASE_URL || config.baseUrl || 'https://theta-api.travelvip.ai').replace(/\/$/, '');
const OUT_DIR = path.join('travel-apis', 'reports');
const OUT_SUFFIX = process.env.REPORT_SUFFIX || '';
const OUT = path.join(OUT_DIR, `eng936-wallet-error-hardening${OUT_SUFFIX}.json`);
const MD = path.join(OUT_DIR, `eng936-wallet-error-hardening${OUT_SUFFIX}.md`);

const PRODUCTS = String(process.env.PRODUCTS || 'flight,hotel,cab')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const TESTS = String(process.env.TESTS || '1,2,3,4,5,6')
  .split(',').map((s) => s.trim()).filter(Boolean);

const TEST_HEADER = {
  1: null,
  2: 'provider_http_4xx',
  3: 'provider_http_5xx',
  4: 'provider_exception',
  5: 'provider_sync_confirmed', // hotel only
  6: 'provider_reject,wallet_refund_record_fail',
};

function brief(d, n = 500) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}
function errCode(res) {
  return res?.data?.error?.code || res?.data?.code || null;
}
function refundBlock(data) {
  return data?.refund || data?.error?.refund || data?.data?.refund || null;
}
function pickBr(product, data) {
  if (product === 'cab') return data?.bookingRefId || data?.bookingReference || null;
  return data?.bookingReference || data?.bookingReferenceId || data?.bookingRefId || null;
}
function uniqLast(tag) {
  const t = String(tag || 'X').replace(/[^A-Za-z]/g, '').slice(0, 6) || 'X';
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let stamp = '';
  let n = Date.now();
  while (stamp.length < 5) {
    stamp += alphabet[n % 26];
    n = Math.floor(n / 26);
  }
  return `Qa${t}${stamp}`;
}

async function walletFeed(accessToken) {
  const url = new URL(`${BASE}/v1/wallet/activity`);
  url.searchParams.set('page', '1');
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Request-Id': `wa-${Date.now()}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, summary: data?.summary || null };
}
function walletAvailable(summary) {
  if (!summary) return null;
  return summary.available ?? summary.cashBalance ?? summary.balance ?? null;
}

async function prepareFlight(flight, tag) {
  const pinOrigin = process.env.FLIGHT_ORIGIN || 'DEL';
  const pinDest = process.env.FLIGHT_DEST || 'PNQ';
  const pinDate = process.env.FLIGHT_DATE || '2027-01-15';
  const days = 28 + Math.floor(Math.random() * 10);
  const routes = [[pinOrigin, pinDest], ['DEL', 'PNQ'], ['DEL', 'BOM'], ['BOM', 'DEL']];
  let lastErr = null;
  for (const [origin, destination] of routes) {
    const body = buildOneWaySearchBody(days, {
      origin, destination, maxStops: null, fareType: 'NORMAL',
    });
    if (pinDate && origin === pinOrigin && destination === pinDest) {
      body.itinerary[0].date = pinDate;
    }
    const first = await flight.search(body);
    if (first.data?.error?.code === 'VENDOR_ERROR' || (!first.ok && first.status >= 400)) {
      lastErr = new Error(`FLIGHT_VENDOR_DOWN: ${errCode(first)}`);
      continue;
    }
    try {
      const search = await flight.searchUntilComplete(body);
      const searchId = search.searchId;
      if (!searchId) { lastErr = new Error('flight search empty'); continue; }
      const pricing = await flight.getPricing([searchId], 'ONE_WAY');
      if (!pricing.data?.priceId || !pricing.data?.bookingContext) {
        lastErr = new Error(`pricing missing: ${brief(pricing.data)}`);
        continue;
      }
      const lastName = uniqLast(tag);
      const payload = buildIssueTicketPayload({
        bookingContext: pricing.data.bookingContext,
        priceId: pricing.data.priceId,
        searchIds: [searchId],
        journeyType: 'ONE_WAY',
        passengerProfile: {
          title: 'Mr', firstName: 'Rohan', lastName, gender: 'Male', dob: '1992-11-18',
        },
      });
      return {
        amount: pricing.data?.pricing?.totalAmount ?? pricing.data?.totalAmount,
        payload,
        lastName,
        route: `${origin}-${destination}`,
        date: body.itinerary[0].date,
      };
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('flight prepare failed');
}

async function issueFlight(client, payload, simHeader) {
  const extraHeaders = simHeader ? { 'X-Simulate-Failure': simHeader } : {};
  return client.request({
    method: 'POST',
    path: '/api/v2/flights/booking/issue-ticket',
    query: {
      ...config.flight.issueTicketQuery,
      pid: process.env.FLIGHT_ISSUE_PID || config.flight.issueTicketQuery?.pid || 'vgm',
      ...FLIGHT_QUERY,
      count: 10, page: 0, perpage: 20,
    },
    body: payload,
    correlation: true,
    partnerKey: client.partnerKey,
    extraHeaders,
  });
}

async function prepareHotel(hotel, tag) {
  const lastName = process.env.HOTEL_LAST_NAME || 'Bhagat';
  const entityIds = String(process.env.HOTEL_ENTITY_IDS || '39627872,2869073,26185157')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const dayOffsets = [22, 25, 28, 32, 36, 40, 45, 50, 55, 60];
  const tagN = String(tag || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rotated = [...dayOffsets.slice(tagN % dayOffsets.length), ...dayOffsets.slice(0, tagN % dayOffsets.length)];
  let lastErr = null;
  for (const entityId of entityIds) {
    for (const checkinDays of rotated) {
      try {
        const searchBody = buildSearchBody({
          entityId, checkinDays, nights: 1,
          rooms: [{ adults: 1, children: 0, childrenAges: [] }],
        });
        const search = await hotel.search(searchBody);
        if (!search.ok) { lastErr = new Error(`hotel search ${search.status}`); continue; }
        const details = await hotel.getDetails(searchBody);
        const requestId = extractRequestId(details.data);
        const rooms = details.data?.results?.[0]?.rooms || [];
        const room = rooms.find((r) => r.available !== false && r.bookingCode) || rooms.find((r) => r.bookingCode);
        if (!room?.bookingCode || !requestId) { lastErr = new Error('no room'); continue; }
        const prebook = await hotel.prebook({ bookingCode: room.bookingCode, requestId });
        const bookingContext = extractBookingContext(prebook.data);
        if (!bookingContext) { lastErr = new Error('prebook failed'); continue; }
        const guests = [{ title: 'Mr', firstName: 'Rohan', lastName, type: 'Adult', isLead: true }];
        const body = buildFinalizeBody({
          bookingContext, bookingCode: room.bookingCode, requestId,
          checkin: searchBody.checkin, checkout: searchBody.checkout, guests,
        });
        body.rooms = [{ guests }];
        body.contact.panCardNumber = 'EUIPB1672M';
        body.contact.panCardName = `Rohan ${lastName}`;
        const stamp = `${tag || 'h'}${Date.now().toString().slice(-6)}`;
        body.contact.email = `theta.eng936.${stamp}@travelvip.ai`;
        body.contact.phone = `9${String(Date.now()).slice(-9)}`;
        return {
          amount: room?.price?.totalAmount || room?.totalAmount,
          body, lastName, checkin: searchBody.checkin, entityId,
        };
      } catch (e) { lastErr = e; }
    }
  }
  throw lastErr || new Error('hotel prepare failed');
}

async function finalizeHotel(client, body, simHeader) {
  const extraHeaders = simHeader ? { 'X-Simulate-Failure': simHeader } : {};
  const path = process.env.HOTEL_FINALIZE_PATH || '/v1/hotels/finalize-booking';
  return client.request({
    method: 'POST', path,
    query: { lang: 'en', currency: 'INR', page: 0, perpage: 20 },
    body, correlation: true, partnerKey: client.partnerKey, extraHeaders,
  });
}

async function prepareCab(cab, tag) {
  const body = buildAirportSearchBody();
  const d = new Date(body.pickupDatetime);
  d.setUTCMinutes(d.getUTCMinutes() + Math.floor(Math.random() * 40));
  body.pickupDatetime = d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const search = await cab.search(body);
  const selected = pickCab(search.data?.cabs);
  if (!selected?.searchId) throw new Error(`cab search empty: ${brief(search.data)}`);
  const fare = await cab.fare(selected.searchId);
  if (!fare.data?.priceId || !fare.data?.bookingReference) {
    throw new Error(`cab fare missing: ${brief(fare.data)}`);
  }
  const lastName = uniqLast(tag);
  const finBody = buildCabFinalize({
    bookingReference: fare.data.bookingReference,
    priceId: fare.data.priceId,
  });
  finBody.passengers[0].profile.lastName = lastName;
  return {
    amount: fare.data?.priceDetail?.totalAmount || fare.data?.totalAmount,
    body: finBody,
    lastName,
  };
}

async function finalizeCab(client, body, simHeader) {
  const extraHeaders = simHeader ? { 'X-Simulate-Failure': simHeader } : {};
  return client.request({
    method: 'POST',
    path: '/v1/airportServices/cabs/finalize-booking',
    query: { lang: 'en', currency: 'INR' },
    body, correlation: true, partnerKey: client.partnerKey, extraHeaders,
  });
}

function scoreTest(product, testId, ctx) {
  const { http, code, statusText, refund, balBefore, balAfter, bookRes, retryRes, retryBalAfter } = ctx;
  const delta = (balBefore != null && balAfter != null) ? Number(balAfter) - Number(balBefore) : null;
  const checks = [];
  const add = (rule, ok, actual) => checks.push({ rule, status: ok ? 'PASS' : 'BUG', actual });
  const br = pickBr(product, bookRes?.data);
  const st = String(statusText || bookRes?.data?.status || bookRes?.data?.bookingStatus || '');

  if (testId === '1') {
    add('HTTP not 500', http < 500, `http=${http}`);
    add('Has BR / accepted', Boolean(br) && !/WALLET_COMMIT|INSUFFICIENT/i.test(String(code || '')), `br=${br} code=${code} status=${st}`);
    add('No refund section', !refund, `refund=${brief(refund, 80)}`);
    if (balBefore != null && balAfter != null) add('Wallet charged or hold', delta <= 0.01, `delta=${delta}`);
  } else if (testId === '2') {
    const failed = /FAIL/i.test(st) || code === 'TICKET_ISSUANCE_FAILED' || http === 502 || bookRes?.data?.statusCode === 400;
    add('Booking failed response', failed, `http=${http} code=${code} status=${st}`);
    add('refund.status SUCCESS + walletTxnId', refund?.status === 'SUCCESS' && Boolean(refund?.walletTransactionId), `refund=${brief(refund, 200)}`);
    if (balBefore != null && balAfter != null) add('Balance restored (±5)', Math.abs(delta) <= 5, `delta=${delta}`);
  } else if (testId === '3') {
    add('Stays PENDING (not FAILED)', /PENDING/i.test(st) && !/FAIL/i.test(st), `status=${st}`);
    add('Has BR', Boolean(br), `br=${br}`);
    add('No refund section', !refund, `refund=${brief(refund, 80)}`);
    if (balBefore != null && balAfter != null) add('Charged (no refund yet)', delta < -0.01, `delta=${delta}`);
  } else if (testId === '4') {
    add('HTTP 200 (not 500)', http === 200, `http=${http}`);
    add('PENDING + BR', /PENDING/i.test(st) && Boolean(br), `status=${st} br=${br}`);
    add('No refund', !refund, `refund=${brief(refund, 60)}`);
    if (balBefore != null && balAfter != null) add('Charged once', delta < -0.01, `delta=${delta}`);
    if (retryRes) {
      const rBr = pickBr(product, retryRes.data);
      add('Retry same BR', rBr && rBr === br, `first=${br} retry=${rBr}`);
      if (balAfter != null && retryBalAfter != null) {
        add('Retry did not re-charge (±5)', Math.abs(Number(retryBalAfter) - Number(balAfter)) <= 5,
          `after=${balAfter} retryAfter=${retryBalAfter}`);
      }
    }
  } else if (testId === '5') {
    add('Confirmed status', /CONFIRM/i.test(st), `status=${st}`);
    add('Has BR', Boolean(br), `br=${br}`);
    add('No refund', !refund, `refund=${brief(refund, 60)}`);
  } else if (testId === '6') {
    const failed = /FAIL/i.test(st) || code === 'TICKET_ISSUANCE_FAILED' || http >= 400;
    add('Failure response', failed, `http=${http} code=${code} status=${st}`);
    add('refund.status SUCCESS (wallet credited)', refund?.status === 'SUCCESS', `refund=${brief(refund, 200)}`);
    if (balBefore != null && balAfter != null) add('Balance restored (±5)', Math.abs(delta) <= 5, `delta=${delta}`);
    checks.push({
      rule: 'DB payment stays captured / no refund_txn',
      status: 'NOT TESTED',
      actual: 'confirm in travelx: payment captured, no refund_transaction',
    });
  }

  checks.push({ rule: 'Mattermost', status: 'NOT TESTED', actual: 'check critical-partner-alerts-dev' });
  checks.push({ rule: 'DB Q1-Q8', status: 'NOT TESTED', actual: 'paste queries later' });

  const bugs = checks.filter((c) => c.status === 'BUG').length;
  const passes = checks.filter((c) => c.status === 'PASS').length;
  return {
    verdict: bugs ? 'BUG' : (passes ? 'PASS' : 'NOT TESTED'),
    checks,
    delta,
    balBefore,
    balAfter,
  };
}

async function bookOnce(product, services, header, tag) {
  const { flight, hotel, cab, client } = services;
  if (product === 'flight') {
    const prep = await prepareFlight(flight, tag);
    console.log('  prepared amount', prep.amount, 'route', prep.route, 'date', prep.date);
    const bookRes = await issueFlight(client, prep.payload, header);
    return { prep, bookRes };
  }
  if (product === 'hotel') {
    const prep = await prepareHotel(hotel, tag);
    console.log('  prepared amount', prep.amount, 'checkin', prep.checkin, 'entity', prep.entityId);
    await sleep(1200);
    const bookRes = await finalizeHotel(client, prep.body, header);
    return { prep, bookRes };
  }
  const prep = await prepareCab(cab, tag);
  console.log('  prepared amount', prep.amount);
  const bookRes = await finalizeCab(client, prep.body, header);
  return { prep, bookRes };
}

async function runTest(product, testId, services, accessToken) {
  if (testId === '5' && product !== 'hotel') {
    return {
      product, testId, verdict: 'NOT TESTED',
      note: 'Test 5 hotel only',
      checks: [{ rule: 'hotel only', status: 'NOT TESTED', actual: 'skipped' }],
    };
  }

  const header = TEST_HEADER[testId];
  console.log(`\n=== ${product.toUpperCase()} Test ${testId} header=${header || '(none)'} ===`);

  const waBefore = await walletFeed(accessToken);
  const balBefore = walletAvailable(waBefore.summary);
  console.log('  wallet before', balBefore);

  let prep; let bookRes;
  try {
    ({ prep, bookRes } = await bookOnce(product, services, header, `${product}T${testId}`));
  } catch (e) {
    const vendorDown = /FLIGHT_VENDOR_DOWN|VENDOR_ERROR|no room|prepare failed/i.test(e.message);
    console.log('  PREP/BOOK ERROR', e.message);
    return {
      product, testId, header,
      verdict: vendorDown ? 'NOT TESTED' : 'BUG',
      error: e.message,
      checks: [{ rule: 'prepare+book', status: vendorDown ? 'NOT TESTED' : 'BUG', actual: e.message }],
    };
  }

  await sleep(2000);
  const waAfter = await walletFeed(accessToken);
  const balAfter = walletAvailable(waAfter.summary);
  const br = pickBr(product, bookRes.data);
  const statusText = bookRes.data?.status || bookRes.data?.bookingStatus || bookRes.data?.ticketStatus;
  const refund = refundBlock(bookRes.data);
  console.log('  http', bookRes.status, 'code', errCode(bookRes), 'br', br, 'status', statusText);
  console.log('  refund', brief(refund, 180));
  console.log('  wallet after', balAfter);

  let retryRes = null;
  let retryBalAfter = null;
  if (testId === '4' && prep) {
    console.log('  retrying exact same finalize/issue...');
    await sleep(1500);
    if (product === 'flight') retryRes = await issueFlight(services.client, prep.payload, header);
    else if (product === 'hotel') retryRes = await finalizeHotel(services.client, prep.body, header);
    else retryRes = await finalizeCab(services.client, prep.body, header);
    await sleep(1500);
    const waR = await walletFeed(accessToken);
    retryBalAfter = walletAvailable(waR.summary);
    console.log('  retry http', retryRes.status, 'br', pickBr(product, retryRes.data), 'wallet', retryBalAfter);
  }

  const scored = scoreTest(product, testId, {
    http: bookRes.status,
    code: errCode(bookRes),
    statusText,
    refund,
    balBefore,
    balAfter,
    bookRes,
    retryRes,
    retryBalAfter,
  });

  return {
    product,
    testId,
    header,
    br,
    amount: prep?.amount,
    http: bookRes.status,
    code: errCode(bookRes),
    status: statusText,
    refund,
    responseSnippet: brief(bookRes.data, 900),
    retrySnippet: retryRes ? brief(retryRes.data, 400) : null,
    retryBr: retryRes ? pickBr(product, retryRes.data) : null,
    ...scored,
  };
}

async function main() {
  process.env.BASE_URL = BASE;
  clearSession();
  console.log('BASE', BASE);
  console.log('PRODUCTS', PRODUCTS.join(','));
  console.log('TESTS', TESTS.join(','));

  const session = await authenticate(true);
  const { client, accessToken } = session;
  const services = {
    flight: new FlightService(client),
    hotel: new HotelService(client),
    cab: new CabService(client),
    client,
  };

  const wa0 = await walletFeed(accessToken);
  console.log('wallet feed', wa0.status, brief(wa0.summary, 200));

  const rows = [];
  const order = ['2', '3', '4', '6', '5', '1'].filter((t) => TESTS.includes(t));
  for (const t of TESTS) if (!order.includes(t)) order.push(t);

  for (const product of PRODUCTS) {
    for (const testId of order) {
      try {
        const row = await runTest(product, testId, services, accessToken);
        rows.push(row);
        console.log(`  >> ${product} T${testId} = ${row.verdict}`);
      } catch (e) {
        rows.push({ product, testId, verdict: 'BUG', error: e.message });
        console.log(`  >> ${product} T${testId} = BUG ${e.message}`);
      }
      await sleep(product === 'hotel' ? 3500 : 1500);
    }
  }

  const summary = {
    PASS: rows.filter((r) => r.verdict === 'PASS').length,
    BUG: rows.filter((r) => r.verdict === 'BUG').length,
    NOT_TESTED: rows.filter((r) => r.verdict === 'NOT TESTED').length,
  };

  const report = {
    ranAt: new Date().toISOString(),
    task: 'ENG-936',
    baseUrl: BASE,
    partnerId: config.partnerId,
    tierId: config.tierId,
    products: PRODUCTS,
    tests: order,
    walletStart: wa0.summary,
    summary,
    rows,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

  const md = [
    `# ENG-936 wallet error/refund hardening`,
    '',
    `- Ran: ${report.ranAt}`,
    `- Base: \`${BASE}\``,
    `- Summary: PASS ${summary.PASS} · BUG ${summary.BUG} · NOT TESTED ${summary.NOT_TESTED}`,
    '',
    '| Product | Test | Header | Verdict | BR | Notes |',
    '|---------|------|--------|---------|----|-------|',
    ...rows.map((r) => {
      const note = r.error || r.code || r.status || '';
      return `| ${r.product} | ${r.testId} | \`${r.header || ''}\` | **${r.verdict}** | ${r.br || r.retryBr || '—'} | ${String(note).slice(0, 80)} |`;
    }),
    '',
  ];
  fs.writeFileSync(MD, md.join('\n'));
  console.log('\n=== SUMMARY ===', summary);
  console.log('Wrote', OUT);
  console.log('Wrote', MD);
  process.exitCode = summary.BUG ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
