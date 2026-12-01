/**
 * ENG-936 T7b retest — partner cancel then supplier CANCELLED → no extra "Supplier Cancelled, No Refund" alert
 *
 * Default path (yesterday’s setup): book with provider_no_response → Pending, no PNR →
 * partner cancel (may be PNR_NOT_FOUND) → CANCELLED webhook → check Mattermost.
 *
 *   $env:BASE_URL='https://theta-api.travelvip.ai'
 *   node travel-apis/scripts/probe-theta-eng936-t7b-retest.js
 *
 * Optional: $env:BR='BRxxxx' to hit an existing Pending booking instead of creating one.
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

const BASE = (process.env.BASE_URL || 'https://theta-api.travelvip.ai').replace(/\/$/, '');
const OUT = path.join(
  'travel-apis',
  'reports',
  `eng936-t7b-retest-${new Date().toISOString().slice(0, 10)}.json`,
);

function brief(d, n = 400) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}

function uniqLast(tag) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let stamp = '';
  let n = Date.now();
  while (stamp.length < 5) {
    stamp += alphabet[n % 26];
    n = Math.floor(n / 26);
  }
  return `Qa${String(tag || 'T7b').replace(/[^A-Za-z]/g, '').slice(0, 4)}${stamp}`;
}

function pickBr(data) {
  return data?.bookingReference || data?.bookingReferenceId || data?.bookingRefId || null;
}

async function bookPendingNoPnr(flight, client) {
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
  const payload = buildIssueTicketPayload({
    bookingContext: pricing.data.bookingContext,
    priceId: pricing.data.priceId,
    searchIds: [search.searchId],
    journeyType: 'ONE_WAY',
    passengerProfile: {
      title: 'Mr', firstName: 'Rohan', lastName: uniqLast('t7b'), gender: 'Male', dob: '1992-11-18',
    },
  });
  const res = await client.request({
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
    extraHeaders: { 'X-Simulate-Failure': 'provider_no_response' },
  });
  const br = pickBr(res.data);
  return {
    http: res.status,
    br,
    status: res.data?.status || null,
    amount: pricing.data?.pricing?.totalAmount ?? pricing.data?.totalAmount,
    data: res.data,
  };
}

async function cancelFlight(client, flight, br) {
  const detail = await flight.getBookingDetail(br);
  const pnr = detail.data?.bookingResponse?.itinerary?.[0]?.pnr
    || detail.data?.pnr
    || detail.data?.bookingResponse?.pnr
    || null;
  console.log('  detail status', detail.data?.status, 'pnr', pnr || '(none)');
  return {
    pnr,
    detailStatus: detail.data?.status,
    res: await client.request({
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
    }),
  };
}

async function flightWebhook(client, br, status, pnr) {
  const simPnr = pnr || `SIM${Date.now().toString().slice(-6)}`;
  return client.request({
    method: 'POST',
    path: '/v1/flight/updateBooking',
    query: { ...FLIGHT_QUERY },
    body: {
      bookingRefId: br,
      status,
      pnr: simPnr,
      onwardPNR: simPnr,
      bookingId: br,
    },
    correlation: true,
    partnerKey: client.partnerKey,
  });
}

async function main() {
  process.env.BASE_URL = BASE;
  process.env.FLIGHT_ISSUE_PID = process.env.FLIGHT_ISSUE_PID || 'vgm';
  clearSession();
  console.log('BASE', BASE);

  const session = await authenticate(true);
  const client = session.client;
  client.setPartnerKey(session.accessToken);
  const flight = new FlightService(client);

  const report = {
    ranAt: new Date().toISOString(),
    baseUrl: BASE,
    caseId: 'T7b',
    mode: 'pending-no-pnr',
    expect: 'After partner cancel attempt + CANCELLED webhook → NO Supplier Cancelled, No Refund alert (fix for extra alert)',
  };

  let br = process.env.BR || null;

  if (!br) {
    console.log('\n=== Book Pending via provider_no_response (no PNR) ===');
    const book = await bookPendingNoPnr(flight, client);
    report.book = {
      http: book.http,
      br: book.br,
      status: book.status,
      amount: book.amount,
      snippet: brief(book.data, 300),
    };
    console.log('  book', book.http, 'br', book.br, 'status', book.status, 'amount', book.amount);
    if (!book.br) {
      report.verdict = 'NOT TESTED';
      report.reason = 'No BR from provider_no_response book';
      fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
      console.log('Wrote', OUT);
      process.exit(2);
    }
    br = book.br;
    await sleep(2000);
  } else {
    console.log('\n=== Using existing BR', br, '===');
    report.book = { br, reused: true };
  }

  report.br = br;

  console.log('\n=== Partner cancel (expect possible PNR_NOT_FOUND) ===');
  const can = await cancelFlight(client, flight, br);
  report.cancel = {
    http: can.res.status,
    pnr: can.pnr,
    detailStatusBefore: can.detailStatus,
    body: can.res.data,
    snippet: brief(can.res.data, 300),
  };
  console.log('  cancel', can.res.status, brief(can.res.data, 250));

  await sleep(2500);

  console.log('\n=== Supplier CANCELLED webhook ===');
  const whStarted = new Date().toISOString();
  const wh = await flightWebhook(client, br, 'CANCELLED', can.pnr);
  report.webhook = {
    startedAt: whStarted,
    http: wh.status,
    body: wh.data,
    snippet: brief(wh.data, 300),
  };
  console.log('  webhook', wh.status, brief(wh.data, 250));

  await sleep(4000);
  const st = await flight.getBookingStatus(br);
  report.statusAfter = st.data?.status || null;
  report.alertCheck = {
    channel: 'critical-partner-alerts-dev',
    lookFor: 'Supplier Cancelled, No Refund',
    event: 'wallet.supplier_cancelled_no_request',
    br,
    after: whStarted,
    passIf: 'NO matching Mattermost post for this BR after webhook (extra alert fixed)',
  };
  report.verdict = 'CHECK_MATTERMOST';
  report.checks = [
    { name: 'Pending book (no/empty PNR path)', status: 'PASS', actual: `${br} detailPnr=${can.pnr || 'none'}` },
    { name: 'Partner cancel called', status: can.res.status < 500 ? 'PASS' : 'BUG', actual: `http=${can.res.status}` },
    { name: 'CANCELLED webhook accepted', status: wh.status < 500 ? 'PASS' : 'BUG', actual: `http=${wh.status}` },
    { name: 'No Supplier Cancelled No Refund alert', status: 'NOT TESTED', actual: 'check Mattermost' },
  ];

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log('\nWrote', OUT);
  console.log('BR', br, '| webhook at', whStarted);
  console.log('Check critical-partner-alerts-dev — expect NO Supplier Cancelled, No Refund for this BR.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
