/**
 * Re-seed Nexus Flow BRs on gamma-api (clean passenger names).
 */
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'gamma');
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
console.log('product', productId, 'hasRef', !!bookingReference);

const seeds = [];
const cases = [
  ['flow1-confirm', 'Confirm', 'AI811'],
  ['flow1b-lower', 'Lower', 'AI812'],
  ['flow2-higher', 'Higher', 'AI813'],
  ['flow3-reject', 'Reject', 'AI814'],
  ['flow4-canceldesk', 'Canceldesk', 'AI815'],
  ['flow5-markfailed', 'Markfail', 'AI816'],
];

for (const [purpose, last, flightNo] of cases) {
  const body = {
    bookingReference,
    productId,
    optionId,
    travelDate: dayOffset(5),
    travelTime: '15:00',
    flightTime: '15:00',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    flightNo,
    noOfBags: 1,
    passengers: [{
      paxType: 'ADT',
      isLead: true,
      profile: { title: 'Mr', firstName: 'Nexus', lastName: last },
    }],
    contact: {
      email: 'chaitanya@scandid.in',
      countryCode: '+91',
      mobile: '9921862715',
    },
  };
  const res = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    body,
  });
  const br = res.data?.bookingRefId;
  console.log(purpose, br || JSON.stringify(res.data).slice(0, 160));
  if (br) seeds.push({ br, purpose: `nexus-${purpose}` });
}

fs.writeFileSync(path.join(OUT, 'SEEDS-NEXUS.json'), JSON.stringify(seeds, null, 2));
console.log(JSON.stringify(seeds, null, 2));
