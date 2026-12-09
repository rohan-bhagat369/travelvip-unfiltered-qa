/**
 * ENG-1108 — one live create-book per product on zenith for phpApiUrl webhook checks.
 *
 *   $env:BASE_URL='https://zenith-api.travelvip.ai'
 *   node other/zenith/scripts/probe-eng1108-phpapiurl-bookings.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { HotelService } from '../../../travel-apis/hotel/src/service.js';
import { isPrebookSuccess } from '../../../travel-apis/hotel/src/helpers.js';
import {
  hilltopSearchDetails,
  prebookRoom,
  buildFinalizeBodyFromStay,
  waitTerminal,
  uniqueEmail,
} from '../../../travel-apis/hotel/src/regression/session.js';
import { PAN_ROHAN } from '../../../travel-apis/hotel/src/regression/fixtures.js';
import { FlightService } from '../../../travel-apis/flight/src/service.js';
import { CabService } from '../../../travel-apis/cab/src/service.js';
import {
  buildAirportSearchBody,
  buildFinalizeBody as buildCabFinalize,
  pickCab,
} from '../../../travel-apis/cab/src/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'reports');
const OUT = path.join(OUT_DIR, 'eng1108-phpapiurl-bookings.json');
const Q = { lang: 'en', currency: 'INR' };
const BASE = (process.env.BASE_URL || 'https://zenith-api.travelvip.ai').replace(/\/$/, '');

const rows = [];

function addDays(n) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function brOf(d) {
  return d?.bookingRefId || d?.bookingReferenceId || d?.bookingReference || null;
}
function brief(d, n = 220) {
  try {
    return JSON.stringify(d ?? null).slice(0, n);
  } catch {
    return String(d).slice(0, n);
  }
}
function record(service, status, extra = {}) {
  const row = { service, status, ...extra };
  rows.push(row);
  console.log(
    `=> ${service.padEnd(12)} ${status}${extra.br ? ` ${extra.br}` : ''}${extra.finalStatus ? ` [${extra.finalStatus}]` : ''}${extra.note ? ` | ${String(extra.note).slice(0, 140)}` : ''}`,
  );
  return row;
}

const contact = () => ({
  email: 'sharayu@scandid.in',
  countryCode: '+91',
  mobile: '7410015224',
});
const leadPax = () => ({
  paxType: 'ADT',
  isLead: true,
  profile: {
    title: 'Ms',
    firstName: 'Sharayu',
    lastName: 'Meghare',
    gender: 'FEMALE',
    dob: '2003-05-01',
    nationality: 'IN',
  },
});

async function poll(client, pathTpl, br, { max = 12, intervalMs = 3000 } = {}) {
  let last = null;
  let status = null;
  for (let i = 0; i < max; i += 1) {
    last = await client.request({
      method: 'GET',
      path: pathTpl.replace('{br}', br),
      query: Q,
      correlation: true,
    });
    status = last.data?.status || last.data?.bookingStatus || status;
    if (/Confirm|Fail|Cancel|Refund/i.test(String(status || ''))) break;
    await sleep(intervalMs);
  }
  return { status, last };
}

async function bookFastTrack(client) {
  const seeds = [{ airportId: 3110 }];
  for (const q of ['hak', 'dxb']) {
    const s = await client.request({
      method: 'GET',
      path: '/v1/fasttracks/airports/search',
      query: { ...Q, page: 0, perpage: 5, q },
      correlation: true,
    });
    for (const a of s.data?.results || []) if (a.airportId) seeds.push({ airportId: a.airportId });
  }
  const seen = new Set();
  for (const a of seeds) {
    if (seen.has(a.airportId)) continue;
    seen.add(a.airportId);
    for (const terminal of ['Terminal 1', 'Terminal 2']) {
      const list = await client.request({
        method: 'GET',
        path: '/v1/fasttracks',
        query: { ...Q, page: 0, perpage: 5, airportId: a.airportId, terminal, terminalSide: 'Departure' },
        correlation: true,
      });
      for (const ft of list.data?.results || []) {
        const productId = ft.productId;
        const optionId = ft.options?.[0]?.optionId || ft.availableOptions?.[0]?.optionId;
        if (!productId || !optionId) continue;
        const detail = await client.request({
          method: 'GET',
          path: `/v1/fasttracks/${productId}`,
          query: { ...Q, optionId },
          correlation: true,
        });
        let bookingContext = null;
        for (const item of detail.data?.results || []) {
          for (const o of item.options || item.availableOptions || []) {
            bookingContext = o.bookingContext || o.bookingReference;
            if (bookingContext) break;
          }
          if (bookingContext) break;
        }
        if (!bookingContext) continue;
        const fin = await client.request({
          method: 'POST',
          path: '/v1/airportServices/fasttracks/finalize-booking',
          query: Q,
          body: {
            bookingContext,
            travelDate: addDays(23),
            travelTime: '07:20',
            passengers: [leadPax()],
            contact: contact(),
          },
          correlation: true,
        });
        const br = brOf(fin.data);
        if (!br) {
          record('FastTrack', 'FAIL', { note: brief(fin.data) });
          return;
        }
        const polled = await poll(client, '/v1/airportServices/fasttrack/{br}/status', br);
        record('FastTrack', 'BOOKED', { br, finalStatus: polled.status, expectedPath: '/api/airportServices/updateAirportServiceBooking or /v1/airportServices/fasttrack/updateBooking' });
        return;
      }
    }
  }
  record('FastTrack', 'NOT TESTED', { note: 'no inventory' });
}

async function bookLounge(client) {
  const search = await client.request({
    method: 'GET',
    path: '/v1/airports/search',
    query: { ...Q, page: 0, perpage: 20, q: 'bom' },
    correlation: true,
  });
  for (const a of search.data?.results || []) {
    const airportId = a.airportId || a.id;
    for (const terminal of ['Terminal 2', 'Terminal 1', 'Terminal 3']) {
      const list = await client.request({
        method: 'GET',
        path: '/v1/lounges',
        query: { ...Q, page: 0, perpage: 5, airportId, terminal },
        correlation: true,
      });
      for (const lounge of list.data?.results || []) {
        const productId = lounge.productId;
        const optionId = lounge.availableOptions?.[0]?.optionId || lounge.options?.[0]?.optionId;
        if (!productId || !optionId) continue;
        const detail = await client.request({
          method: 'GET',
          path: `/v1/lounges/${productId}`,
          query: { ...Q, optionId },
          correlation: true,
        });
        let bookingContext = null;
        for (const item of detail.data?.results || []) {
          for (const o of item.options || item.availableOptions || []) {
            bookingContext = o.bookingContext || o.bookingReference;
            if (bookingContext) break;
          }
          if (bookingContext) break;
        }
        if (!bookingContext) continue;
        const fin = await client.request({
          method: 'POST',
          path: '/v1/airportServices/lounges/finalize-booking',
          query: Q,
          body: {
            bookingContext,
            travelDate: addDays(10),
            travelTime: '10:00',
            timezone: 'Asia/Kolkata',
            passengers: [leadPax()],
            contact: contact(),
          },
          correlation: true,
        });
        const br = brOf(fin.data);
        if (!br) {
          record('Lounge', 'FAIL', { note: brief(fin.data) });
          return;
        }
        const polled = await poll(client, '/v1/airportServices/lounge/{br}/status', br, { max: 8, intervalMs: 2500 });
        record('Lounge', 'BOOKED', {
          br,
          finalStatus: polled.status,
          expectedPath: '/v1/airportServices/lounges/update-booking or /api/airportServices/updateAirportServiceBooking',
          note: brief(fin.data?.errors || fin.data?.error || null),
        });
        return;
      }
    }
  }
  record('Lounge', 'NOT TESTED', { note: 'no inventory' });
}

async function bookEsim(client) {
  const search = await client.request({
    method: 'GET',
    path: '/v1/esim/search',
    query: { ...Q, page: 1, perpage: 20, q: 'singapore' },
    correlation: true,
  });
  const country = (search.data?.results || [])[0];
  if (!country) {
    record('eSIM', 'NOT TESTED', { note: 'search empty' });
    return;
  }
  const entityId = country.entityId || country.id || country.productId;
  const listing = await client.request({
    method: 'GET',
    path: `/v1/esims/${entityId}`,
    query: Q,
    correlation: true,
  });
  let pick = null;
  for (const plan of listing.data?.results || []) {
    for (const opt of plan.options || plan.availableOptions || []) {
      for (const variant of opt.variants || []) {
        const bookingContext = variant.bookingContext || variant.bookingReference;
        if (!bookingContext) continue;
        const amount = Number(variant.pricing?.totalAmount ?? variant.totalAmount ?? 999999);
        if (!pick || amount < pick.amount) {
          pick = { bookingContext, amount };
        }
      }
    }
  }
  if (!pick) {
    record('eSIM', 'NOT TESTED', { note: 'no variant' });
    return;
  }
  const fin = await client.request({
    method: 'POST',
    path: '/v1/esims/finalize-booking',
    query: Q,
    body: {
      bookingContext: pick.bookingContext,
      passengers: [{ paxType: 'ADT', profile: leadPax().profile }],
      contact: contact(),
    },
    correlation: true,
  });
  const br = brOf(fin.data);
  if (!br) {
    record('eSIM', 'FAIL', { note: brief(fin.data) });
    return;
  }
  const polled = await poll(client, '/v1/esim/{br}/status', br);
  record('eSIM', 'BOOKED', { br, finalStatus: polled.status, expectedPath: '/v1/esims/update-booking' });
}

async function bookAttractions(client) {
  const search = await client.request({
    method: 'GET',
    path: '/v1/attractions/search',
    query: { ...Q, page: 0, perpage: 20, q: 'paris' },
    correlation: true,
  });
  const candidates = (search.data?.results || [])
    .map((r) => ({ cityId: r?.cityId || r?.entityId || r?.id, title: r?.title }))
    .filter((x) => x.cityId);
  for (const c of candidates) {
    const list = await client.request({
      method: 'GET',
      path: '/v1/attractions',
      query: { ...Q, page: 0, perpage: 10, cityId: c.cityId },
      correlation: true,
    });
    const resultsArr = Array.isArray(list.data?.results)
      ? list.data.results
      : Object.values(list.data?.results || {});
    const productId = resultsArr[0]?.productId;
    if (!productId) continue;
    const detail = await client.request({
      method: 'GET',
      path: `/v1/attractions/${productId}`,
      query: Q,
      correlation: true,
    });
    const productDetailsArr = Array.isArray(detail.data?.results)
      ? detail.data.results
      : Object.values(detail.data?.results || {});
    const firstProduct = productDetailsArr[0];
    const optionId = firstProduct?.options?.[0]?.optionId;
    const variantId = firstProduct?.options?.[0]?.variants?.[0]?.variantId;
    if (!optionId || !variantId) continue;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const dateFrom = addDays(4 + attempt);
      const availability = await client.request({
        method: 'POST',
        path: '/v1/attractions/availability',
        query: { ...Q, optionId },
        body: {
          dateFrom,
          dateTo: dateFrom,
          productId,
          variants: [{ variantId, quantity: 1 }],
        },
        correlation: true,
      });
      const bookingReference = availability.data?.bookingReference || availability.data?.bookingRef;
      const slots = availability.data?.slots || [];
      if (!bookingReference || !slots.length) continue;
      const fin = await client.request({
        method: 'POST',
        path: '/v1/airportServices/attractions/finalize-booking',
        query: { ...Q, optionId },
        body: {
          productId,
          optionId,
          bookingReference,
          variants: [{
            variantId,
            quantity: 1,
            visitDate: dateFrom,
            questionList: [],
            slot: [slots[0]],
          }],
          contact: {
            fullName: 'Sharayu Meghare',
            ...contact(),
          },
        },
        correlation: true,
      });
      const br = brOf(fin.data);
      if (!br) continue;
      const polled = await poll(client, '/v1/airportServices/attractions/{br}/status', br);
      record('Attractions', 'BOOKED', {
        br,
        finalStatus: polled.status,
        expectedPath: '/v1/airportServices/attractions/update-booking',
      });
      return;
    }
  }
  record('Attractions', 'NOT TESTED', { note: 'no bookable slot' });
}

async function bookHotel(client) {
  const hotel = new HotelService(client);
  let stay;
  let room;
  let pre;
  for (const days of [28, 35, 21]) {
    stay = await hilltopSearchDetails(hotel, { checkinDays: days, nights: 1 });
    room = stay.rooms?.[0];
    if (!stay.details?.ok || !room || !stay.requestId) continue;
    pre = await prebookRoom(hotel, stay, room);
    if (isPrebookSuccess(pre)) break;
    pre = null;
  }
  if (!room || !isPrebookSuccess(pre)) {
    record('Hotel', 'NOT TESTED', { note: 'no Hilltop prebook' });
    return;
  }
  const body = buildFinalizeBodyFromStay({
    stay,
    room,
    requestId: stay.requestId,
    prebook: pre,
    firstName: 'Sharayu',
    lastName: 'Meghare',
    pan: PAN_ROHAN,
    email: uniqueEmail('eng1108.hotel'),
  });
  body.contact.email = contact().email;
  body.contact.mobile = contact().mobile;
  body.contact.countryCode = contact().countryCode;
  const fin = await hotel.finalizeBooking(body);
  const br = brOf(fin.data);
  if (!br) {
    record('Hotel', 'FAIL', { note: brief(fin.data) });
    return;
  }
  const statusRes = await waitTerminal(hotel, br, { max: 16, intervalMs: 4000 });
  record('Hotel', 'BOOKED', {
    br,
    finalStatus: statusRes.data?.status,
    expectedPath: '/api/v1/hotels/updateHotelBooking',
  });
}

async function bookFlight(client) {
  const flight = new FlightService(client);
  const routes = [
    { origin: 'DEL', destination: 'BOM', days: 22 },
    { origin: 'BOM', destination: 'DEL', days: 24 },
    { origin: 'DEL', destination: 'GOI', days: 26 },
  ];
  let searchId = null;
  let lastSearch = null;
  for (const route of routes) {
    const searchBody = {
      journeyType: 'ONE_WAY',
      itineraries: [{ origin: route.origin, destination: route.destination, departDate: addDays(route.days) }],
      travellers: { adults: 1, children: 0, infants: 0 },
      cabinClass: 'ECONOMY',
      fareType: 'NORMAL',
    };
    for (let i = 0; i < 10; i += 1) {
      lastSearch = await flight.search(searchBody);
      const opt = (lastSearch.data?.options || [])[0];
      searchId = opt?.searchId || opt?.fares?.[0]?.searchId || null;
      if (searchId) break;
      if (String(lastSearch.data?.progress?.state || '').toUpperCase() === 'COMPLETE') break;
      await sleep(2500);
    }
    if (searchId) break;
  }
  if (!searchId) {
    record('Flight', 'NOT TESTED', { note: `no search options ${brief(lastSearch?.data)}` });
    return;
  }
  const details = await client.request({
    method: 'POST',
    path: '/v1/flights/details',
    query: Q,
    body: { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [searchId] } },
    correlation: true,
  });
  const pricing = await client.request({
    method: 'POST',
    path: '/v1/flights/pricing',
    query: Q,
    body: { journeyType: 'ONE_WAY', selection: { selectedSearchIds: [searchId] } },
    correlation: true,
  });
  const priceId = pricing.data?.priceId;
  const bookingContext = pricing.data?.bookingContext || details.data?.bookingContext;
  if (!priceId) {
    record('Flight', 'FAIL', { note: `no priceId ${brief(pricing.data)}` });
    return;
  }
  const issueBody = {
    type: 'FLIGHT',
    currency: 'INR',
    language: 'en',
    timezone: 'Asia/Kolkata',
    journeyType: 'ONE_WAY',
    searchIds: [searchId],
    data: {
      priceId,
      passportType: 'NONE',
      includeGst: false,
    },
    contact: contact(),
    passengers: [{
      paxId: 'PAX1',
      type: 'ADT',
      isLead: true,
      profile: {
        title: 'Ms',
        firstName: 'Sharayu',
        lastName: `Meghare${Date.now().toString().slice(-4)}`,
        gender: 'FEMALE',
        dob: '2003-05-01',
        nationality: 'IN',
      },
    }],
  };
  if (bookingContext) issueBody.bookingContext = bookingContext;
  const issue = await flight.issueTicketV2(issueBody);
  const br = brOf(issue.data) || issue.data?.bookingId;
  if (!br) {
    record('Flight', 'FAIL', { note: brief(issue.data) });
    return;
  }
  let status = issue.data?.status;
  for (let i = 0; i < 16; i += 1) {
    const st = await flight.getBookingStatus(br);
    status = st.data?.status || status;
    if (/Confirm|Fail|Cancel|Inprogress/i.test(String(status || ''))) break;
    await sleep(4000);
  }
  record('Flight', 'BOOKED', {
    br,
    finalStatus: status,
    expectedPath: '/v1/flight/updateBooking',
  });
}

async function bookCab(client) {
  const cab = new CabService(client);
  const search = await cab.search(buildAirportSearchBody());
  const selected = pickCab(search.data?.cabs || search.data?.results || []);
  if (!selected?.searchId) {
    record('Cab', 'NOT TESTED', { note: `search empty ${brief(search.data)}` });
    return;
  }
  const fare = await cab.fare(selected.searchId);
  const bookingReference = fare.data?.bookingReference;
  const priceId = fare.data?.priceId;
  if (!bookingReference || !priceId) {
    record('Cab', 'FAIL', { note: brief(fare.data) });
    return;
  }
  const fin = await cab.finalizeBooking(buildCabFinalize({ bookingReference, priceId }));
  const br = brOf(fin.data);
  if (!br) {
    record('Cab', 'FAIL', { note: brief(fin.data) });
    return;
  }
  let status = fin.data?.status;
  for (let i = 0; i < 10; i += 1) {
    const st = await cab.getBookingStatus(br);
    status = st.data?.status || status;
    if (/Confirm|Fail|Cancel/i.test(String(status || ''))) break;
    await sleep(3000);
  }
  record('Cab', 'BOOKED', {
    br,
    finalStatus: status,
    expectedPath: '/v1/airportServices/cabs/update-booking',
  });
}

async function bookPorter(client) {
  // Probe known list endpoints; if no finalize contract, mark NOT TESTED.
  const tries = [
    { method: 'GET', path: '/v1/airportServices/porters', query: { ...Q, page: 0, perpage: 5, q: 'bom' } },
    { method: 'GET', path: '/api/airportServices/getAirportList', query: { ...Q, type: 'porter', servicetype: 'porter', airport: 'bom', page: 0, perpage: 5 } },
  ];
  for (const t of tries) {
    const res = await client.request({ ...t, correlation: true });
    if (res.ok || (res.status >= 200 && res.status < 300)) {
      record('Porter', 'NOT TESTED', {
        note: `list HTTP ${res.status} but no finalize path in QA pack; expectedPath=/v1/airportServices/porters/update-booking`,
        expectedPath: '/v1/airportServices/porters/update-booking',
      });
      return;
    }
  }
  record('Porter', 'NOT TESTED', { note: 'no porter inventory/finalize API in pack', expectedPath: '/v1/airportServices/porters/update-booking' });
}

async function main() {
  process.env.BASE_URL = BASE;
  console.log(JSON.stringify({ at: new Date().toISOString(), base: BASE, task: 'ENG-1108' }));
  clearSession();
  const session = await authenticate(true);
  const client = session.client;
  if (session.accessToken) client.setPartnerKey(session.accessToken);

  const only = new Set(
    String(process.env.ONLY || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const jobs = [
    ['FastTrack', bookFastTrack],
    ['Lounge', bookLounge],
    ['eSIM', bookEsim],
    ['Attractions', bookAttractions],
    ['Hotel', bookHotel],
    ['Flight', bookFlight],
    ['Cab', bookCab],
    ['Porter', bookPorter],
  ];
  for (const [name, fn] of jobs) {
    if (only.size && !only.has(name)) continue;
    try {
      await fn(client);
    } catch (e) {
      record(name, 'FAIL', { note: String(e?.message || e).slice(0, 200) });
    }
  }

  const report = {
    at: new Date().toISOString(),
    base: BASE,
    task: 'ENG-1108',
    rows,
    brs: Object.fromEntries(rows.filter((r) => r.br).map((r) => [r.service, r.br])),
  };
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

  console.log('\n======== BR LIST (share logs for these) ========');
  for (const r of rows) {
    console.log(`${r.service}\t${r.br || '-'}\t${r.finalStatus || r.status}\t${r.expectedPath || ''}`);
  }
  console.log('\nWrote', OUT);
  console.log('\nOn zenith:');
  console.log('grep "Booking update webhook hit" var/logs/prod/airport_service/airport_service_booking-$(date +%F).log');
  console.log('Also check hotel/flight/esim logs if webhook goes to other channels:');
  console.log('grep -r "Booking update webhook hit" var/logs/prod --include="*.log"');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
