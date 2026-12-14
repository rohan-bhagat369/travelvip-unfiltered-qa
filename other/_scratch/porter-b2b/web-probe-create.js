import { authenticate } from '../../../shared/lib/authService.js';
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import fs from 'fs';

const detail = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/03-detail.json', 'utf8'));
const s = JSON.stringify(detail.data || {});
const bookingReference = (s.match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
const productId = 'hsjxkz0wujq5ob';
const optionId = '980fdeeb-682f-418b-b658-26b5dfb9ece6';
console.log('bookingReference', bookingReference);

const b2b = await authenticate();
const body = {
  bookingReference,
  travelDate: new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10),
  travelTime: '14:59',
  terminal: 'Terminal 1',
  terminalSide: 'DEPARTURE',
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
    mobile: '9921862715',
  },
  redirectUrl: 'https://partner.example.com/porter/return',
  productId,
  optionId,
};

const paths = [
  '/v1/airportServices/porters/create-booking',
  '/v1/porters/create-booking',
  '/v1/airportServices/porter/create-booking',
  '/v1/airport-services/porters/create-booking',
  '/api/v1/airportServices/porters/create-booking',
  '/v1/airportServices/porters/submit-request',
];

for (const base of ['https://api-staging.travelvip.ai', 'https://delta-api.travelvip.ai']) {
  const client = new TravelVipClient({
    baseUrl: base,
    authToken: b2b.authToken,
    partnerKey: b2b.partnerKey,
    signingKey: config.signingKey,
  });
  for (const path of paths) {
    const r = await client.request({
      method: 'POST',
      path,
      query: { lang: 'en', currency: 'INR' },
      body,
    });
    console.log(base.replace('https://', ''), path, r.status, JSON.stringify(r.data).slice(0, 160));
  }
}

// Also B2B submit-request path known to work
{
  const client = new TravelVipClient({
    baseUrl: 'https://api-staging.travelvip.ai',
    authToken: b2b.authToken,
    partnerKey: b2b.partnerKey,
    signingKey: config.signingKey,
  });
  const r = await client.request({
    method: 'POST',
    path: '/v1/airportServices/porters/submit-request',
    body: {
      ...body,
      paymentMode: 'WALLET',
    },
  });
  console.log('submit-request', r.status, JSON.stringify(r.data).slice(0, 220));
}
