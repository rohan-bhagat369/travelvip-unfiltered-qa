/**
 * Nova flight book with unique pax + dates (avoid same-passenger collision).
 * Prior stuck: BR1795760792486772 used Rohan Bhagat DEL-BOM 2026-12-17
 * (Canary confirmed same pax/route moments earlier).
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

const TAG = String(Date.now()).slice(-6);
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const uniqSuffix = Array.from({ length: 5 }, (_, i) => LETTERS[(Number(TAG) + i * 7) % LETTERS.length]).join('');
const FIRST = 'Kabir';
const LAST = `Mehta${uniqSuffix}`; // letters only — API rejects digits in lastName

function sign(body, ts) {
  return crypto.createHmac('sha256', SIGNING_KEY).update(`${body || ''}${ts}`).digest('hex');
}
function rid() {
  return `uniq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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

console.log('Pax', FIRST, LAST, 'base', BASE);

const tok = await call('POST', '/auth/partner/token', { partner_id: PARTNER_ID, partner_secret: PARTNER_SECRET }, null, null, false);
const partnerKey = tok.data.access_token;
const ses = await call('POST', '/v1/auth/session', { tierId: TIER_ID }, partnerKey, partnerKey);
const auth = ses.data.auth_token;
console.log('AUTH', ses.status);

// Different routes/dates than stuck BR (DEL-BOM 2026-12-17) and prior retry (BOM-DEL 2026-12-25)
const routes = [
  ['BLR', 'HYD'],
  ['PNQ', 'GOI'],
  ['BOM', 'BLR'],
  ['DEL', 'GOI'],
];
const dates = [32, 38, 45];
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
    contact: {
      email: `nova.uniq.${TAG}@travelvip.ai`,
      mobile: '98111' + TAG.slice(0, 5).padStart(5, '0'),
      countryCode: '+91',
    },
    passengers: [
      {
        paxId: 'PAX1',
        type: 'adult',
        isLead: true,
        profile: {
          title: 'Mr',
          firstName: FIRST,
          lastName: LAST,
          gender: 'Male',
          dob: '1991-03-14',
          nationality: 'IN',
        },
        city: { cityCode: 'BLR', cityName: 'Bangalore' },
        passport: { number: null, expiry: null, issuedDate: null, issuedCountryCode: null },
        ssr: { baggage: [], meals: [], seats: [] },
      },
    ],
  },
};

const issue = await call('POST', '/v1/flights/booking/issue-ticket?lang=en&currency=INR', issueBody, auth, partnerKey);
const br = issue.data?.bookingReference || issue.data?.bookingRefId || issue.data?.bookingReferenceId || null;
console.log('issue', issue.status, 'br', br, JSON.stringify(issue.data).slice(0, 400));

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

// also recheck stuck BR
const stuck = await call('GET', '/v1/flights/booking/BR1795760792486772/status?lang=en&currency=INR', null, auth, partnerKey);
console.log('stuck BR1795760792486772', stuck.data?.status);

const out = {
  when: new Date().toISOString(),
  base: BASE,
  stuckBr: 'BR1795760792486772',
  stuckStatus: stuck.data?.status,
  stuckNote: 'Used Rohan Bhagat DEL-BOM 2026-12-17; Canary confirmed same pax/route first',
  retryBr: br,
  finalStatus,
  route: searchBody?.itinerary?.[0],
  passenger: `${FIRST} ${LAST}`,
};
fs.writeFileSync(path.join(__dirname, 'nova-flight-retry-unique.json'), JSON.stringify(out, null, 2));
console.log('Wrote nova-flight-retry-unique.json', out);
