import { TravelVipClient } from '../../../shared/lib/TravelVipClient.js';
import { config } from '../../../shared/config/env.js';
import { createRequestId } from '../../../shared/lib/signature.js';

const BASE = 'https://gamma-api.travelvip.ai';

async function authGamma() {
  const raw = new TravelVipClient({ baseUrl: BASE, signingKey: config.signingKey });
  const tok = await raw.request({
    method: 'POST',
    path: '/auth/partner/token',
    body: { partner_id: config.partnerId, partner_secret: config.partnerSecret },
    signed: false,
    auth: false,
    extraHeaders: { 'X-Request-Id': createRequestId() },
  });
  console.log('gamma partner token', tok.status, JSON.stringify(tok.data).slice(0, 200));
  if (!tok.ok) return null;

  const sess = await raw.request({
    method: 'POST',
    path: '/v1/auth/session',
    body: { tierId: config.tierId },
    signed: false,
    auth: false,
    partnerKey: tok.data.access_token,
    extraHeaders: { 'X-Request-Id': createRequestId() },
  });
  console.log('gamma session', sess.status, JSON.stringify(sess.data).slice(0, 200));
  if (!sess.ok) return null;

  return new TravelVipClient({
    baseUrl: BASE,
    authToken: sess.data.auth_token,
    partnerKey: tok.data.access_token,
    signingKey: config.signingKey,
  });
}

const client = await authGamma();
if (!client) process.exit(1);

const list = await client.request({
  method: 'GET',
  path: '/v1/porters',
  query: { airportId: '12', terminal: 'Terminal 1', terminalSide: 'DEPARTURE' },
});
console.log('gamma porters', list.status, JSON.stringify(list.data).slice(0, 220));

const create = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/create-booking',
  body: { ping: true },
});
console.log('gamma create-booking probe', create.status, JSON.stringify(create.data).slice(0, 180));

for (const br of ['BR1797226416795653', 'BR1797227466714112']) {
  const r = await client.request({ method: 'GET', path: `/v1/airportServices/porter/booking/${br}` });
  console.log('gamma get', br, r.status, JSON.stringify(r.data).slice(0, 160));
}

const submit = await client.request({
  method: 'POST',
  path: '/v1/airportServices/porters/submit-request',
  body: {
    bookingReference: 'test',
    travelDate: '2099-01-01',
    travelTime: '14:00',
    terminal: 'Terminal 1',
    terminalSide: 'DEPARTURE',
    flightNo: 'AI001',
    noOfBags: 1,
    passengers: [{ paxType: 'ADT', isLead: true, profile: { title: 'Mr', firstName: 'T', lastName: 'Est' } }],
    contact: { email: 't@t.com', countryCode: '+91', mobile: '9999999999' },
  },
});
console.log('gamma submit badref', submit.status, JSON.stringify(submit.data).slice(0, 200));
