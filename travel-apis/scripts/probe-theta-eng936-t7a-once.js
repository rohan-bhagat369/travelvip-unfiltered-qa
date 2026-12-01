/**
 * ENG-936 T7a once — CANCELLED webhook, no partner cancel → expect Supplier Cancelled alert
 *
 *   $env:BASE_URL='https://theta-api.travelvip.ai'
 *   node travel-apis/scripts/probe-theta-eng936-t7a-once.js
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
const OUT = path.join('travel-apis', 'reports', `eng936-t7a-once-${new Date().toISOString().slice(0, 10)}.json`);

function brief(d, n = 300) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d); }
}
function uniqLast() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let stamp = '';
  let n = Date.now();
  while (stamp.length < 5) {
    stamp += alphabet[n % 26];
    n = Math.floor(n / 26);
  }
  return `QaT7a${stamp}`;
}

async function main() {
  process.env.BASE_URL = BASE;
  process.env.FLIGHT_ISSUE_PID = process.env.FLIGHT_ISSUE_PID || 'vgm';
  clearSession();
  console.log('BASE', BASE, '| T7a once — no partner cancel');

  const session = await authenticate(true);
  const client = session.client;
  client.setPartnerKey(session.accessToken);
  const flight = new FlightService(client);

  const body = buildOneWaySearchBody(30, {
    origin: process.env.FLIGHT_ORIGIN || 'DEL',
    destination: process.env.FLIGHT_DEST || 'PNQ',
    maxStops: null,
    fareType: 'NORMAL',
  });
  const search = await flight.searchUntilComplete(body);
  const pricing = await flight.getPricing([search.searchId], 'ONE_WAY');
  const payload = buildIssueTicketPayload({
    bookingContext: pricing.data.bookingContext,
    priceId: pricing.data.priceId,
    searchIds: [search.searchId],
    journeyType: 'ONE_WAY',
    passengerProfile: {
      title: 'Mr', firstName: 'Rohan', lastName: uniqLast(), gender: 'Male', dob: '1992-11-18',
    },
  });
  const book = await client.request({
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
  const br = book.data?.bookingReference || book.data?.bookingReferenceId || null;
  console.log('book', book.status, br, book.data?.status);
  if (!br) {
    fs.writeFileSync(OUT, JSON.stringify({ ok: false, step: 'book', data: book.data }, null, 2));
    process.exit(2);
  }

  await sleep(2500);
  const whStarted = new Date().toISOString();
  const simPnr = `SIM${Date.now().toString().slice(-6)}`;
  const wh = await client.request({
    method: 'POST',
    path: '/v1/flight/updateBooking',
    query: { ...FLIGHT_QUERY },
    body: {
      bookingRefId: br,
      status: 'CANCELLED',
      pnr: simPnr,
      onwardPNR: simPnr,
      bookingId: br,
    },
    correlation: true,
    partnerKey: client.partnerKey,
  });
  console.log('webhook', wh.status, brief(wh.data));
  await sleep(5000);
  const st = await flight.getBookingStatus(br);
  console.log('statusAfter', st.data?.status);

  const report = {
    caseId: 'T7a',
    expect: 'Supplier Cancelled, No Refund on critical-partner-alerts-dev',
    baseUrl: BASE,
    br,
    bookStatus: book.data?.status,
    webhookAt: whStarted,
    webhookHttp: wh.status,
    statusAfter: st.data?.status,
    channel: 'critical-partner-alerts-dev',
    lookFor: 'Supplier Cancelled, No Refund / wallet.supplier_cancelled_no_request',
    at: new Date().toISOString(),
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log('\nBR', br);
  console.log('Webhook at', whStarted);
  console.log('Check Mattermost critical-partner-alerts-dev for Supplier Cancelled on this BR');
  console.log('Wrote', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
