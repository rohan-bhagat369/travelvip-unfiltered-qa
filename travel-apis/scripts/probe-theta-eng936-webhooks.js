/**
 * ENG-936 webhook follow-ups on theta
 *
 *   BASE_URL=https://theta-api.travelvip.ai node travel-apis/scripts/probe-theta-eng936-webhooks.js
 *
 * Covers:
 *   T3b  FAILED webhook on provider_http_5xx / no_response PENDING → refund
 *   T7a  CANCELLED webhook on flight PENDING (no partner cancel) → alert, no refund
 *   T7b  partner cancel then CANCELLED webhook → no Supplier Cancelled alert
 *   T8   FAILED webhook twice on flight PENDING → one full refund
 *   T9   parallel FAILED webhooks on cab PENDING → one refund
 */
import fs from 'fs';
import path from 'path';
import { authenticate, clearSession } from '../../shared/lib/authService.js';
import { config } from '../../shared/config/env.js';
import { sleep } from '../../shared/lib/testUtils.js';
import { createRequestId } from '../../shared/lib/signature.js';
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

const BASE = (process.env.BASE_URL || 'https://theta-api.travelvip.ai').replace(/\/$/, '');
const OUT = path.join('travel-apis', 'reports', `eng936-webhooks${process.env.REPORT_SUFFIX || '-2026-11-26'}.json`);
const MD = OUT.replace(/\.json$/, '.md');
const CALLBACK_PID = process.env.CALLBACK_PID || 'smt';
const CALLBACK_KEY = process.env.CALLBACK_KEY || process.env.SMT_KEY || 'palsgcvgscvvs';

function brief(d, n = 400) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}
function pickBr(product, data) {
  if (product === 'cab') return data?.bookingRefId || data?.bookingReference || null;
  return data?.bookingReference || data?.bookingReferenceId || data?.bookingRefId || null;
}
function uniqLast(tag) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let stamp = '';
  let n = Date.now();
  while (stamp.length < 5) {
    stamp += alphabet[n % 26];
    n = Math.floor(n / 26);
  }
  return `Qa${String(tag || 'W').replace(/[^A-Za-z]/g, '').slice(0, 4)}${stamp}`;
}

async function walletFeed(accessToken) {
  const res = await fetch(`${BASE}/v1/wallet/activity?page=1`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Request-Id': `wa-${Date.now()}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  return {
    status: res.status,
    available: data?.summary?.available ?? data?.summary?.cashBalance ?? null,
    summary: data?.summary || null,
  };
}

async function prepareFlight(flight, tag) {
  const body = buildOneWaySearchBody(30, {
    origin: process.env.FLIGHT_ORIGIN || 'DEL',
    destination: process.env.FLIGHT_DEST || 'PNQ',
    maxStops: null,
    fareType: 'NORMAL',
  });
  if (process.env.FLIGHT_DATE) body.itinerary[0].date = process.env.FLIGHT_DATE;
  const search = await flight.searchUntilComplete(body);
  if (!search.searchId) throw new Error('flight search empty');
  const pricing = await flight.getPricing([search.searchId], 'ONE_WAY');
  if (!pricing.data?.priceId || !pricing.data?.bookingContext) throw new Error('pricing missing');
  const lastName = uniqLast(tag);
  const payload = buildIssueTicketPayload({
    bookingContext: pricing.data.bookingContext,
    priceId: pricing.data.priceId,
    searchIds: [search.searchId],
    journeyType: 'ONE_WAY',
    passengerProfile: {
      title: 'Mr', firstName: 'Rohan', lastName, gender: 'Male', dob: '1992-11-18',
    },
  });
  return {
    payload,
    amount: pricing.data?.pricing?.totalAmount ?? pricing.data?.totalAmount,
  };
}

async function issueFlight(client, payload, simHeader) {
  return client.request({
    method: 'POST',
    path: '/api/v2/flights/booking/issue-ticket',
    query: {
      ...config.flight.issueTicketQuery,
      pid: process.env.FLIGHT_ISSUE_PID || 'vgm',
      ...FLIGHT_QUERY,
      count: 10, page: 0, perpage: 20,
    },
    body: payload,
    correlation: true,
    partnerKey: client.partnerKey,
    extraHeaders: simHeader ? { 'X-Simulate-Failure': simHeader } : {},
  });
}

async function prepareHotel(hotel, tag) {
  const searchBody = buildSearchBody({
    entityId: '39627872',
    checkinDays: 40 + Math.floor(Math.random() * 15),
    nights: 1,
    rooms: [{ adults: 1, children: 0, childrenAges: [] }],
  });
  await hotel.search(searchBody);
  const details = await hotel.getDetails(searchBody);
  const requestId = extractRequestId(details.data);
  const room = (details.data?.results?.[0]?.rooms || []).find((r) => r.bookingCode);
  if (!room?.bookingCode || !requestId) throw new Error('no hotel room');
  const prebook = await hotel.prebook({ bookingCode: room.bookingCode, requestId });
  const bookingContext = extractBookingContext(prebook.data);
  if (!bookingContext) throw new Error('hotel prebook failed');
  const guests = [{ title: 'Mr', firstName: 'Rohan', lastName: 'Bhagat', type: 'Adult', isLead: true }];
  const body = buildFinalizeBody({
    bookingContext, bookingCode: room.bookingCode, requestId,
    checkin: searchBody.checkin, checkout: searchBody.checkout, guests,
  });
  body.rooms = [{ guests }];
  body.contact.panCardNumber = 'EUIPB1672M';
  body.contact.panCardName = 'Rohan Bhagat';
  body.contact.email = `theta.wh.${tag}.${Date.now()}@travelvip.ai`;
  body.contact.phone = `9${String(Date.now()).slice(-9)}`;
  return { body, amount: room?.price?.totalAmount };
}

async function finalizeHotel(client, body, simHeader) {
  return client.request({
    method: 'POST',
    path: process.env.HOTEL_FINALIZE_PATH || '/v1/hotels/finalize-booking',
    query: { lang: 'en', currency: 'INR' },
    body,
    correlation: true,
    partnerKey: client.partnerKey,
    extraHeaders: simHeader ? { 'X-Simulate-Failure': simHeader } : {},
  });
}

async function prepareCab(cab, tag) {
  const body = buildAirportSearchBody();
  const d = new Date(body.pickupDatetime);
  d.setUTCMinutes(d.getUTCMinutes() + Math.floor(Math.random() * 50));
  body.pickupDatetime = d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const search = await cab.search(body);
  const selected = pickCab(search.data?.cabs);
  if (!selected?.searchId) throw new Error('cab search empty');
  const fare = await cab.fare(selected.searchId);
  if (!fare.data?.priceId || !fare.data?.bookingReference) throw new Error('cab fare missing');
  const finBody = buildCabFinalize({
    bookingReference: fare.data.bookingReference,
    priceId: fare.data.priceId,
  });
  finBody.passengers[0].profile.lastName = uniqLast(tag);
  return {
    body: finBody,
    amount: fare.data?.priceDetail?.totalAmount || fare.data?.totalAmount,
  };
}

async function finalizeCab(client, body, simHeader) {
  return client.request({
    method: 'POST',
    path: '/v1/airportServices/cabs/finalize-booking',
    query: { lang: 'en', currency: 'INR' },
    body,
    correlation: true,
    partnerKey: client.partnerKey,
    extraHeaders: simHeader ? { 'X-Simulate-Failure': simHeader } : {},
  });
}

async function bookPending(product, services, sim = 'provider_no_response', tag = 'wh') {
  const { flight, hotel, cab, client } = services;
  if (product === 'flight') {
    const prep = await prepareFlight(flight, tag);
    const res = await issueFlight(client, prep.payload, sim);
    return { prep, res, br: pickBr('flight', res.data), amount: prep.amount };
  }
  if (product === 'hotel') {
    const prep = await prepareHotel(hotel, tag);
    const res = await finalizeHotel(client, prep.body, sim);
    return { prep, res, br: pickBr('hotel', res.data), amount: prep.amount };
  }
  const prep = await prepareCab(cab, tag);
  const res = await finalizeCab(client, prep.body, sim);
  return { prep, res, br: pickBr('cab', res.data), amount: prep.amount };
}

async function flightWebhook(client, br, status, extraHeaders = {}) {
  // Try partner-auth path used on staging ops samples
  return client.request({
    method: 'POST',
    path: '/v1/flight/updateBooking',
    query: { ...FLIGHT_QUERY },
    body: {
      bookingRefId: br,
      status,
      pnr: extraHeaders.pnr || `SIM${Date.now().toString().slice(-6)}`,
      onwardPNR: extraHeaders.pnr || `SIM${Date.now().toString().slice(-6)}`,
      bookingId: br,
    },
    correlation: true,
    partnerKey: client.partnerKey,
    extraHeaders,
  });
}

async function hotelWebhook(br, status) {
  const q = new URLSearchParams({
    bookingId: String(br),
    pid: CALLBACK_PID,
    key: CALLBACK_KEY,
  });
  const r = await fetch(`${BASE}/api/v1/hotels/updateHotelBooking?${q}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Request-Id': createRequestId?.() || `req-${Date.now()}`,
    },
    body: JSON.stringify({
      status,
      ClientReferenceId: `TEST${Date.now()}`,
      ConfirmationNumber: status === 'FAILED' ? '' : `CNF${Date.now()}`,
      message: `ENG936 simulated ${status}`,
    }),
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, data };
}

async function cabWebhook(client, br, status) {
  // Supplier-style update-booking; shape varies — try FAILED/CANCELLED status fields
  return client.request({
    method: 'POST',
    path: '/v1/airportServices/cabs/update-booking',
    query: { lang: 'en', currency: 'INR' },
    body: {
      bookingRefId: br,
      bookingId: br,
      status,
      bookingStatus: status,
      message: `ENG936 simulated ${status}`,
    },
    correlation: true,
    partnerKey: client.partnerKey,
  });
}

async function statusOf(product, services, br) {
  const { flight, hotel, cab } = services;
  if (product === 'flight') return flight.getBookingStatus(br);
  if (product === 'hotel') return hotel.getBookingStatus(br);
  return cab.getBookingStatus(br);
}

async function cancelFlight(client, flight, br) {
  const detail = await flight.getBookingDetail(br);
  const pnr = detail.data?.bookingResponse?.itinerary?.[0]?.pnr
    || detail.data?.pnr
    || detail.data?.bookingResponse?.pnr;
  return client.request({
    method: 'POST',
    path: '/api/v2/flight/cancel',
    query: FLIGHT_QUERY,
    body: {
      bookingId: br,
      action: 'CANCEL',
      pnr: pnr || undefined,
      cancelledBy: 'USER',
    },
    correlation: true,
    partnerKey: client.partnerKey,
  });
}

function score(name, ok, actual) {
  return { name, status: ok ? 'PASS' : 'BUG', actual };
}

async function main() {
  process.env.BASE_URL = BASE;
  clearSession();
  console.log('BASE', BASE);
  const { client, accessToken } = await authenticate(true);
  const services = {
    flight: new FlightService(client),
    hotel: new HotelService(client),
    cab: new CabService(client),
    client,
  };

  const rows = [];

  // ---- T3b: FAILED webhook refunds PENDING (flight + hotel + cab) ----
  for (const product of ['flight', 'hotel', 'cab']) {
    console.log(`\n=== T3b ${product} FAILED webhook ===`);
    const wa0 = await walletFeed(accessToken);
    let book;
    try {
      book = await bookPending(product, services, 'provider_no_response', `t3${product[0]}`);
    } catch (e) {
      rows.push({ caseId: `T3b-${product}`, verdict: 'NOT TESTED', error: e.message });
      console.log('  book fail', e.message);
      continue;
    }
    console.log('  book', book.res.status, 'br', book.br, 'status', book.res.data?.status, 'amount', book.amount);
    await sleep(2000);
    const wa1 = await walletFeed(accessToken);
    let wh;
    if (product === 'flight') wh = await flightWebhook(client, book.br, 'FAILED');
    else if (product === 'hotel') wh = await hotelWebhook(book.br, 'FAILED');
    else wh = await cabWebhook(client, book.br, 'FAILED');
    console.log('  webhook', wh.status, brief(wh.data, 200));
    await sleep(3000);
    const st = await statusOf(product, services, book.br);
    const wa2 = await walletFeed(accessToken);
    const charged = wa0.available != null && wa1.available != null
      ? Number(wa1.available) - Number(wa0.available) < -0.01 : null;
    const restored = wa0.available != null && wa2.available != null
      ? Math.abs(Number(wa2.available) - Number(wa0.available)) <= 5 : null;
    const failed = /FAIL/i.test(String(st.data?.status || ''));
    const checks = [
      score('Booked PENDING/charged path', Boolean(book.br), `br=${book.br} http=${book.res.status}`),
      score('Webhook accepted (not 5xx)', wh.status < 500, `http=${wh.status}`),
      score('Status FAILED after webhook', failed, `status=${st.data?.status}`),
      score('Wallet restored (±5)', restored === true, `before=${wa0.available} mid=${wa1.available} after=${wa2.available}`),
    ];
    if (charged === false) checks.push(score('Was charged before webhook', false, `delta mid=${wa1.available - wa0.available}`));
    const verdict = checks.some((c) => c.status === 'BUG') ? 'BUG' : 'PASS';
    rows.push({
      caseId: `T3b-${product}`, br: book.br, verdict, checks,
      bookHttp: book.res.status, webhookHttp: wh.status, statusAfter: st.data?.status,
      wallet: { before: wa0.available, mid: wa1.available, after: wa2.available },
      webhookSnippet: brief(wh.data, 300),
    });
    console.log('  >>', verdict, 'status', st.data?.status, 'wallet', wa0.available, '->', wa2.available);
  }

  // ---- T7a: flight CANCELLED webhook, no partner cancel ----
  console.log('\n=== T7a flight CANCELLED webhook (no partner cancel) ===');
  {
    const wa0 = await walletFeed(accessToken);
    let book;
    try {
      book = await bookPending('flight', services, 'provider_no_response', 't7a');
    } catch (e) {
      rows.push({ caseId: 'T7a', verdict: 'NOT TESTED', error: e.message });
      book = null;
    }
    if (book?.br) {
      console.log('  book', book.br, book.res.data?.status);
      await sleep(2000);
      const wa1 = await walletFeed(accessToken);
      const wh = await flightWebhook(client, book.br, 'CANCELLED');
      console.log('  webhook', wh.status, brief(wh.data, 200));
      await sleep(3000);
      const st = await statusOf('flight', services, book.br);
      const wa2 = await walletFeed(accessToken);
      const noAutoRefund = wa1.available != null && wa2.available != null
        && Math.abs(Number(wa2.available) - Number(wa1.available)) <= 5;
      const checks = [
        score('Webhook not 5xx', wh.status < 500, `http=${wh.status}`),
        score('No automatic wallet credit', noAutoRefund, `mid=${wa1.available} after=${wa2.available}`),
        { name: 'Mattermost Supplier Cancelled No Refund', status: 'NOT TESTED', actual: 'check critical-partner-alerts-dev' },
      ];
      const verdict = checks.some((c) => c.status === 'BUG') ? 'BUG' : 'PASS';
      rows.push({
        caseId: 'T7a', br: book.br, verdict, checks,
        statusAfter: st.data?.status,
        wallet: { before: wa0.available, mid: wa1.available, after: wa2.available },
        webhookSnippet: brief(wh.data, 300),
      });
      console.log('  >>', verdict, 'status', st.data?.status);
    }
  }

  // ---- T7b: partner cancel then CANCELLED webhook ----
  console.log('\n=== T7b flight partner cancel then CANCELLED webhook ===');
  {
    let book;
    try {
      book = await bookPending('flight', services, 'provider_no_response', 't7b');
    } catch (e) {
      rows.push({ caseId: 'T7b', verdict: 'NOT TESTED', error: e.message });
      book = null;
    }
    if (book?.br) {
      await sleep(2000);
      // May stay Pending — try cancel anyway; if not cancellable, note it
      const can = await cancelFlight(client, services.flight, book.br);
      console.log('  partner cancel', can.status, brief(can.data, 180));
      await sleep(2500);
      const wa1 = await walletFeed(accessToken);
      const wh = await flightWebhook(client, book.br, 'CANCELLED');
      console.log('  webhook', wh.status, brief(wh.data, 180));
      await sleep(2500);
      const wa2 = await walletFeed(accessToken);
      const checks = [
        score('Partner cancel attempted', can.status < 500, `http=${can.status}`),
        score('Webhook not 5xx', wh.status < 500, `http=${wh.status}`),
        { name: 'No Supplier Cancelled No Refund alert', status: 'NOT TESTED', actual: 'check Mattermost — should NOT fire' },
        score('No second wallet credit on webhook', Math.abs(Number(wa2.available) - Number(wa1.available)) <= 5,
          `mid=${wa1.available} after=${wa2.available}`),
      ];
      const verdict = checks.some((c) => c.status === 'BUG') ? 'BUG' : 'PASS';
      rows.push({
        caseId: 'T7b', br: book.br, verdict, checks,
        cancelSnippet: brief(can.data, 250),
        webhookSnippet: brief(wh.data, 250),
        wallet: { mid: wa1.available, after: wa2.available },
      });
      console.log('  >>', verdict);
    }
  }

  // ---- T8: FAILED webhook twice — one refund ----
  console.log('\n=== T8 flight FAILED webhook x2 ===');
  {
    const wa0 = await walletFeed(accessToken);
    let book;
    try {
      book = await bookPending('flight', services, 'provider_no_response', 't8');
    } catch (e) {
      rows.push({ caseId: 'T8', verdict: 'NOT TESTED', error: e.message });
      book = null;
    }
    if (book?.br) {
      await sleep(2000);
      const wa1 = await walletFeed(accessToken);
      const wh1 = await flightWebhook(client, book.br, 'FAILED');
      await sleep(2000);
      const wh2 = await flightWebhook(client, book.br, 'FAILED');
      await sleep(3000);
      const wa2 = await walletFeed(accessToken);
      const st = await statusOf('flight', services, book.br);
      const restored = wa0.available != null && wa2.available != null
        && Math.abs(Number(wa2.available) - Number(wa0.available)) <= 5;
      const checks = [
        score('First FAILED webhook ok', wh1.status < 500, `http=${wh1.status}`),
        score('Second FAILED webhook ok (no double credit)', wh2.status < 500, `http=${wh2.status}`),
        score('Status FAILED', /FAIL/i.test(String(st.data?.status || '')), `status=${st.data?.status}`),
        score('Wallet restored once (±5)', restored, `before=${wa0.available} mid=${wa1.available} after=${wa2.available}`),
        { name: 'DB Q7 refunds=1', status: 'NOT TESTED', actual: `run Q7 for ${book.br}` },
      ];
      const verdict = checks.some((c) => c.status === 'BUG') ? 'BUG' : 'PASS';
      rows.push({
        caseId: 'T8', br: book.br, verdict, checks, amount: book.amount,
        wallet: { before: wa0.available, mid: wa1.available, after: wa2.available },
        webhook1: brief(wh1.data, 200),
        webhook2: brief(wh2.data, 200),
        statusAfter: st.data?.status,
      });
      console.log('  >>', verdict, book.br);
    }
  }

  // ---- T9: parallel FAILED webhooks on cab ----
  console.log('\n=== T9 cab parallel FAILED webhooks ===');
  {
    const wa0 = await walletFeed(accessToken);
    let book;
    try {
      book = await bookPending('cab', services, 'provider_no_response', 't9');
    } catch (e) {
      rows.push({ caseId: 'T9', verdict: 'NOT TESTED', error: e.message });
      book = null;
    }
    if (book?.br) {
      await sleep(2000);
      const wa1 = await walletFeed(accessToken);
      const [wh1, wh2] = await Promise.all([
        cabWebhook(client, book.br, 'FAILED'),
        cabWebhook(client, book.br, 'FAILED'),
      ]);
      await sleep(3500);
      const wa2 = await walletFeed(accessToken);
      const st = await statusOf('cab', services, book.br);
      const restored = wa0.available != null && wa2.available != null
        && Math.abs(Number(wa2.available) - Number(wa0.available)) <= 5;
      const checks = [
        score('Parallel webhooks not 5xx', wh1.status < 500 && wh2.status < 500, `h1=${wh1.status} h2=${wh2.status}`),
        score('Wallet restored once (±5)', restored, `before=${wa0.available} mid=${wa1.available} after=${wa2.available}`),
        { name: 'DB Q7 refunds=1', status: 'NOT TESTED', actual: `run Q7 for ${book.br}` },
      ];
      const verdict = checks.some((c) => c.status === 'BUG') ? 'BUG' : 'PASS';
      rows.push({
        caseId: 'T9', br: book.br, verdict, checks,
        wallet: { before: wa0.available, mid: wa1.available, after: wa2.available },
        statusAfter: st.data?.status,
        webhook1: brief(wh1.data, 200),
        webhook2: brief(wh2.data, 200),
      });
      console.log('  >>', verdict, book.br, 'status', st.data?.status);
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
    summary,
    rows,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  const md = [
    '# ENG-936 webhook cases',
    '',
    `- Ran: ${report.ranAt}`,
    `- Summary: PASS ${summary.PASS} · BUG ${summary.BUG} · NT ${summary.NOT_TESTED}`,
    '',
    '| Case | BR | Verdict | Notes |',
    '|------|----|---------|-------|',
    ...rows.map((r) => `| ${r.caseId} | ${r.br || '—'} | **${r.verdict}** | ${String(r.statusAfter || r.error || '').slice(0, 60)} |`),
    '',
  ];
  fs.writeFileSync(MD, md.join('\n'));
  console.log('\n=== SUMMARY ===', summary);
  console.log('Wrote', OUT);
  process.exitCode = summary.BUG ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
