/**
 * Seed one BR for Approve → Already booked → Confirm one-step.
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';

const BASE = 'https://gamma-api.travelvip.ai';
function dayOffset(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const raw = new TravelVipClient({ baseUrl: BASE, signingKey: config.signingKey });
const tok = await raw.request({
  method: 'POST',
  path: '/auth/partner/token',
  body: { partner_id: config.partnerId, partner_secret: config.partnerSecret },
  signed: false,
  auth: false,
  extraHeaders: { 'X-Request-Id': createRequestId() },
});
const sess = await raw.request({
  method: 'POST',
  path: '/v1/auth/session',
  body: { tierId: config.tierId },
  signed: false,
  auth: false,
  partnerKey: tok.data.access_token,
  extraHeaders: { 'X-Request-Id': createRequestId() },
});
const client = new TravelVipClient({
  baseUrl: BASE,
  authToken: sess.data.auth_token,
  partnerKey: tok.data.access_token,
  signingKey: config.signingKey,
});

const list = await client.request({
  method: 'GET',
  path: '/v1/porters',
  query: { airportId: '12', terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
});
const productId = list.data?.results?.[0]?.productId;
const detail = await client.request({ method: 'GET', path: `/v1/porters/${productId}` });
const s = JSON.stringify(detail.data || {});
const bookingReference = (s.match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
const optionId = (s.match(/"optionId"\s*:\s*"([^"]+)"/) || [])[1];

const res = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/submit-request',
  body: {
    bookingReference,
    productId,
    optionId,
    travelDate: dayOffset(5),
    travelTime: '16:00',
    flightTime: '16:00',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    flightNo: 'AI820',
    noOfBags: 1,
    passengers: [{
      paxType: 'ADT',
      isLead: true,
      profile: { title: 'Mr', firstName: 'Nexus', lastName: 'OneStep' },
    }],
    contact: {
      email: 'chaitanya@scandid.in',
      countryCode: '+91',
      mobile: '9921862715',
    },
  },
});
console.log(JSON.stringify({ br: res.data?.bookingRefId, data: res.data }, null, 2));

for (const br of ['BR1797235366851789', 'BR1797235203535914']) {
  const g = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
  const d = g.data || {};
  console.log(JSON.stringify({
    br,
    status: d.status,
    refundSummary: d.refundSummary,
    lifecycle: d.lifecycle,
    salesSummary: d.salesSummary,
  }));
}
