/**
 * ENG-822 flight Inprogress retry on Nova — different names + dates (once).
 */
import dotenv from 'dotenv';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(ROOT, '.env') });

const BASE = process.env.NODE_BASE || 'https://dev-nova-api.travelvip.ai';
const PARTNER_ID = process.env.PARTNER_ID || 'vgm';
const PARTNER_SECRET = process.env.PARTNER_SECRET;
const SIGNING_KEY = process.env.SIGNING_KEY;
const TIER_ID = Number(process.env.TIER_ID || 10546901);

function sign(body, ts) {
  return crypto.createHmac('sha256', SIGNING_KEY).update(`${body || ''}${ts}`).digest('hex');
}
function rid() {
  return `flt-retry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function futureDate(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function call(method, p, body, authToken, partnerKey, signed = true) {
  const bodyStr = body == null ? '' : JSON.stringify(body);
  const ts = Math.floor(Date.now() / 1000).toString();
  const headers = {
    'Content-Type': 'application/json',
    'X-Request-Id': rid(),
    'X-Correlation-ID': rid(),
  };
  if (signed) {
    headers['X-Timestamp'] = ts;
    headers['X-Signature'] = sign(bodyStr, ts);
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (partnerKey) headers['X-Partner-Key'] = partnerKey;
  const res = await fetch(`${BASE}${p}`, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : bodyStr || undefined,
    signal: AbortSignal.timeout(180000),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { _raw: text?.slice(0, 400) };
  }
  return { status: res.status, data };
}

const tok = await call('POST', '/auth/partner/token', { partner_id: PARTNER_ID, partner_secret: PARTNER_SECRET }, null, null, false);
const partnerKey = tok.data.access_token;
const ses = await call('POST', '/v1/auth/session', { tierId: TIER_ID }, partnerKey, partnerKey);
const auth = ses.data.auth_token;
console.log('AUTH', ses.status, 'base', BASE);

const routes = [
  ['BOM', 'DEL'],
  ['BLR', 'HYD'],
  ['DEL', 'GOI'],
];
const dates = [28, 35, 42];
let searchId = null;
let searchBody = null;

outer: for (const [o, d] of routes) {
  for (const day of dates) {
    searchBody = {
      itinerary: [{ origin: o, destination: d, date: futureDate(day) }],
      travellers: { adults: 1, children: 0, infants: 0 },
      cabinClass: 'ECONOMY',
      journeyType: 'ONE_WAY',
      currency: 'INR',
      language: 'en',
      preferences: { airlines: [], maxStops: 2, refundableOnly: false },
      appliedFilters: {},
      selection: { selectedSearchIds: [] },
    };
    let searchRes = await call(
      'POST',
      '/v1/flights/search?lang=en&currency=INR&page=0&perpage=10',
      searchBody,
      auth,
      partnerKey,
    );
    for (let p = 0; p < 4 && searchRes.data?.progress?.state === 'INPROGRESS'; p++) {
      await sleep(searchRes.data.progress.pollAfterMs || 3000);
      searchRes = await call(
        'POST',
        '/v1/flights/search?lang=en&currency=INR&page=0&perpage=10',
        { ...searchBody, selection: { selectedSearchIds: searchRes.data?.selection?.selectedSearchIds || [] } },
        auth,
        partnerKey,
      );
    }
    searchId = searchRes.data?.results?.[0]?.options?.[0]?.searchId || null;
    console.log(
      `search ${o}-${d} ${searchBody.itinerary[0].date}: ${searchRes.status} ${searchRes.data?.error?.code || searchRes.data?.progress?.state} sid=${!!searchId}`,
    );
    if (searchId) break outer;
  }
}

if (!searchId) {
  console.log('NO_SEARCH');
  process.exit(0);
}

const sel = { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [searchId] } };
const details = await call('POST', '/v1/flights/details?lang=en&currency=INR', sel, auth, partnerKey);
const pricing = await call('POST', '/v1/flights/pricing?lang=en&currency=INR', sel, auth, partnerKey);
const bookingContext =
  pricing.data?.bookingReference ||
  pricing.data?.bookingContext ||
  pricing.data?.encryptedBookingReference ||
  details.data?.bookingReference ||
  details.data?.bookingContext ||
  null;
const priceId = pricing.data?.priceId || pricing.data?.pricing?.priceId || details.data?.pricing?.priceId || null;
console.log('pricing', pricing.status, 'ctx', !!bookingContext, 'priceId', !!priceId);

const issueBody = {
  type: 'ticket',
  currency: 'INR',
  language: 'en',
  bookingReference: bookingContext,
  searchIds: [searchId],
  journeyType: 'ONE_WAY',
  timezone: 'Asia/Calcutta',
  data: {
    priceId: priceId || undefined,
    passportType: 'NONE',
    includeGst: false,
    gstDetails: null,
    contact: { email: `nova.retry.${Date.now()}@travelvip.ai`, mobile: '9876501234', countryCode: '+91' },
    passengers: [
      {
        paxId: 'PAX1',
        type: 'adult',
        isLead: true,
        profile: {
          title: 'Ms',
          firstName: 'Aisha',
          lastName: 'Verma',
          gender: 'Female',
          dob: '1994-08-22',
          nationality: 'IN',
        },
        city: { cityCode: 'BOM', cityName: 'Mumbai' },
        passport: { number: null, expiry: null, issuedDate: null, issuedCountryCode: null },
        ssr: { baggage: [], meals: [], seats: [] },
      },
    ],
  },
};

const issue = await call('POST', '/v1/flights/booking/issue-ticket?lang=en&currency=INR', issueBody, auth, partnerKey);
const br = issue.data?.bookingReference || issue.data?.bookingRefId || issue.data?.bookingReferenceId || null;
console.log('issue', issue.status, 'br', br, JSON.stringify(issue.data).slice(0, 300));

let finalStatus = null;
if (br) {
  for (let i = 0; i < 20; i++) {
    await sleep(5000);
    const st = await call('GET', `/v1/flights/booking/${br}/status?lang=en&currency=INR`, null, auth, partnerKey);
    finalStatus = st.data?.status || st.data?.bookingResponse?.status || null;
    console.log(`poll ${i + 1}: ${st.status} ${finalStatus}`);
    if (['Confirmed', 'Failed', 'Cancelled', 'FAILED', 'CONFIRMED'].includes(String(finalStatus))) break;
  }
}

const out = {
  when: new Date().toISOString(),
  base: BASE,
  priorPendingBr: 'BR1795694209673660',
  retryBr: br,
  finalStatus,
  route: searchBody?.itinerary?.[0],
  passenger: 'Aisha Verma',
};
fs.writeFileSync(path.join(__dirname, 'nova-flight-retry.json'), JSON.stringify(out, null, 2));
console.log('Wrote nova-flight-retry.json', out);
