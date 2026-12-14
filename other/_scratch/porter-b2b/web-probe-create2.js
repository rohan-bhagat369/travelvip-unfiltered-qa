import { authenticate } from '../../../shared/lib/authService.js';
import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import fs from 'fs';

const detail = JSON.parse(fs.readFileSync('other/_scratch/porter-b2b/web/03-detail.json', 'utf8'));
const bookingReference = (JSON.stringify(detail.data || {}).match(/"bookingReference"\s*:\s*"([^"]+)"/) || [])[1];
const b2b = await authenticate();
const client = new TravelVipClient({
  baseUrl: 'https://api-staging.travelvip.ai',
  authToken: b2b.authToken,
  partnerKey: b2b.partnerKey,
  signingKey: config.signingKey,
});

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
  productId: 'hsjxkz0wujq5ob',
  optionId: '980fdeeb-682f-418b-b658-26b5dfb9ece6',
};

const tries = [
  { method: 'POST', path: '/v1/porters/create-booking' },
  { method: 'PUT', path: '/v1/porters/create-booking' },
  { method: 'GET', path: '/v1/porters/create-booking' },
  { method: 'POST', path: '/v1/porters/booking' },
  { method: 'POST', path: '/v1/porters/book' },
  { method: 'POST', path: '/v1/airportServices/porters/book' },
  { method: 'POST', path: '/v1/airportServices/porters/createBooking' },
  { method: 'POST', path: '/v1/airportServices/porters/create_booking' },
  { method: 'POST', path: '/v1/airportServices/porters/payment' },
  { method: 'POST', path: '/v1/airportServices/porters/initiate-payment' },
  { method: 'POST', path: '/v1/airportServices/porters/initiate-booking' },
  { method: 'POST', path: '/v2/airportServices/porters/create-booking' },
  { method: 'POST', path: '/v1/porters/hsjxkz0wujq5ob/book' },
  { method: 'POST', path: '/v1/porters/hsjxkz0wujq5ob/booking' },
];

for (const t of tries) {
  const r = await client.request({
    method: t.method,
    path: t.path,
    query: { lang: 'en', currency: 'INR' },
    body: t.method === 'GET' ? undefined : body,
  });
  console.log(t.method, t.path, r.status, JSON.stringify(r.data).slice(0, 140));
}

// Extract Dec create-booking success body fields from Apidog
const apidog = fs.readFileSync(
  'c:/Users/Rohan Bhagat/.cursor/projects/d-Travel-VIP-API-Automation/attachments/906361b4-cc71-475c-b0c3-11052d04b50f/porter_web.apidog.json',
  'utf8',
);
const idx = apidog.indexOf('paymentIntentId');
console.log('\nApidog paymentIntentId context:', apidog.slice(Math.max(0, idx - 80), idx + 200));
