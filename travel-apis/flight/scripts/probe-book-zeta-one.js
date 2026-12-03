/**
 * One live flight on zeta-api with api-staging partner creds (.env).
 * Zeta sim inventory is PNQ-DEL / PNQ-DXB (DEL-BOM returns upstream empty).
 *
 *   $env:BASE_URL='https://zeta-api.travelvip.ai'
 *   node travel-apis/flight/scripts/probe-book-zeta-one.js
 *
 * Inprogress/Failed: one retry with new names + dates, then stop.
 * INSUFFICIENT_BALANCE: stop.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { futureDate, sleep } from '../../../shared/lib/testUtils.js';
import { FlightService } from '../src/service.js';
import { buildIssueTicketPayload, extractFirstSearchId } from '../src/helpers.js';
import { buildPassengers } from '../src/passengerBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'reports', 'book-zeta-one-2026-12-02.json');

function classify(raw) {
  const s = String(raw || '');
  if (/confirm/i.test(s)) return 'Confirmed';
  if (/inprogress|in.?progress/i.test(s)) return 'Inprogress';
  if (/fail/i.test(s)) return 'Failed';
  if (/cancel/i.test(s)) return 'Cancelled';
  return s || 'Unknown';
}

function searchBody(origin, destination, days) {
  return {
    itinerary: [{ origin, destination, date: futureDate(days) }],
    travellers: { adults: 1, children: 0, infants: 0 },
    cabinClass: 'ECONOMY',
    journeyType: 'ONE_WAY',
    currency: 'INR',
    language: 'en',
    preferences: { airlines: [], maxStops: null, refundableOnly: false },
    appliedFilters: {},
    selection: { selectedSearchIds: [] },
  };
}

async function searchOnceReady(flight, { origin, destination, days }) {
  const body = searchBody(origin, destination, days);
  let last = null;
  for (let i = 1; i <= 8; i += 1) {
    last = await flight.search(body);
    const state = last.data?.progress?.state || last.data?.error?.code || String(last.status);
    const searchId = extractFirstSearchId(last.data);
    console.log(`  search ${origin}-${destination} ${body.itinerary[0].date} #${i}: ${state} id=${searchId || '-'}`);
    if (searchId) {
      return {
        response: last,
        searchId,
        date: body.itinerary[0].date,
        origin,
        destination,
      };
    }
    await sleep(last.data?.progress?.pollAfterMs || 4000);
  }
  return {
    response: last,
    searchId: null,
    date: body.itinerary[0].date,
    origin,
    destination,
  };
}

function firstMeal(ssrData) {
  for (const seg of ssrData?.meal?.segments || []) {
    for (const m of seg.Meals || seg.meals || []) {
      const pref = m.priceReference || m.pricing?.priceReference;
      if (pref) return m;
    }
  }
  return null;
}

async function attachMeal(flight, pricingData, payload) {
  const ssr = await flight.getSsr(pricingData.priceId);
  const meal = firstMeal(ssr.data);
  if (!meal) {
    console.log('  no meal in SSR');
    return payload;
  }
  const seg0 = pricingData?.itinerary?.[0]?.segments?.[0] || {};
  payload.data.passengers[0].ssr.meals = [{
    ssrId: String(meal.ssrId || meal.mealId || ''),
    mealId: String(meal.ssrId || meal.mealId || ''),
    direction: 'ONWARD',
    segmentId: seg0.segmentId || 'SEG_1',
    paxType: 'ADT',
    code: meal.code,
    title: meal.title || 'Meal',
    description: meal.description || meal.title || 'Meal',
    priceReference: meal.priceReference || meal.pricing?.priceReference,
    origin: seg0.departure?.airportCode || 'PNQ',
    destination: seg0.arrival?.airportCode || 'DEL',
  }];
  console.log(`  meal ${meal.code || meal.title}`);
  return payload;
}

async function pollStatus(flight, br) {
  let last = null;
  for (let i = 0; i < 16; i += 1) {
    const st = await flight.getBookingStatus(br);
    const raw = String(st.data?.status || '');
    last = { http: st.status, raw, classified: classify(raw), code: st.data?.error?.code || null };
    console.log(`  status ${i + 1}: ${last.classified}`);
    if (['Confirmed', 'Inprogress', 'Failed', 'Cancelled'].includes(last.classified)) return last;
    await sleep(3000);
  }
  return last;
}

async function attempt(flight, { origin, destination, days, nameIndex }) {
  console.log(`Attempt ${origin}-${destination} days=+${days} nameIndex=${nameIndex}`);
  const searched = await searchOnceReady(flight, { origin, destination, days });
  if (!searched.searchId) {
    return {
      date: searched.date,
      stage: 'search',
      http: searched.response?.status,
      code: searched.response?.data?.error?.code || null,
      message: searched.response?.data?.error?.message || null,
    };
  }

  const pricing = await flight.getPricing([searched.searchId], 'ONE_WAY');
  const priceId = pricing.data?.priceId;
  const bookingContext = pricing.data?.bookingContext;
  console.log(`  pricing ${pricing.status} priceId=${priceId || pricing.data?.error?.code || 'none'}`);
  if (!priceId || !bookingContext) {
    return {
      date: searched.date,
      searchId: searched.searchId,
      stage: 'pricing',
      http: pricing.status,
      code: pricing.data?.error?.code || null,
      message: pricing.data?.error?.message || null,
    };
  }

  const intl = destination !== 'DEL' && destination !== 'BOM' && destination !== 'GOI';
  const passengers = buildPassengers({
    adults: 1,
    uniqueNames: true,
    nameIndex,
    withPassport: intl,
  });
  const payload = buildIssueTicketPayload({
    bookingContext,
    priceId,
    searchIds: [searched.searchId],
    journeyType: 'ONE_WAY',
  });
  payload.data.passengers = passengers;
  payload.data.contact.email = `zeta.book.${Date.now()}@travelvip.ai`;
  if (intl) payload.data.passportType = 'MINI';
  await attachMeal(flight, pricing.data, payload);

  const issue = await flight.issueTicketV2(payload);
  const br = issue.data?.bookingReference || issue.data?.bookingReferenceId || null;
  const code = issue.data?.error?.code || null;
  console.log(`  issue ${issue.status} br=${br || '-'} code=${code || '-'}`);
  const row = {
    route: `${searched.origin}-${searched.destination}`,
    date: searched.date,
    searchId: searched.searchId,
    priceId,
    passenger: `${passengers[0].profile.firstName} ${passengers[0].profile.lastName}`,
    issueHttp: issue.status,
    code,
    message: issue.data?.error?.message || null,
    br,
  };
  if (code === 'INSUFFICIENT_BALANCE') {
    row.stop = 'INSUFFICIENT_BALANCE';
    return row;
  }
  if (!br) return row;
  row.status = await pollStatus(flight, br);
  const detail = await flight.getBookingDetail(br);
  row.detailHttp = detail.status;
  row.detailStatus = detail.data?.status || null;
  row.pnr = detail.data?.pnr || detail.data?.itinerary?.[0]?.pnr || null;
  return row;
}

async function main() {
  if (!String(config.baseUrl).includes('zeta-api')) {
    throw new Error(`Refusing to book: BASE_URL is ${config.baseUrl}`);
  }
  console.log('base', config.baseUrl, 'partner', config.partnerId, 'tier', config.tierId);
  const session = await authenticate(true);
  const flight = new FlightService(session.client);

  const plans = [
    { origin: 'PNQ', destination: 'DEL', days: 14, nameIndex: 0 },
    { origin: 'PNQ', destination: 'DXB', days: 14, nameIndex: 2 },
    { origin: 'PNQ', destination: 'DEL', days: 21, nameIndex: 4 },
  ];
  const attempts = [];
  let booked = null;
  for (const plan of plans) {
    const row = await attempt(flight, plan);
    attempts.push(row);
    if (row.stop === 'INSUFFICIENT_BALANCE') break;
    if (row.br) {
      booked = row;
      break;
    }
  }
  const settled = booked?.status?.classified;
  if (booked && !booked.stop && settled && settled !== 'Confirmed') {
    console.log(`Retry once after ${settled}`);
    const retry = await attempt(flight, {
      origin: 'PNQ',
      destination: booked.route?.endsWith('DXB') ? 'DXB' : 'DEL',
      days: 28,
      nameIndex: 7,
    });
    attempts.push(retry);
  }

  const report = {
    ranAt: new Date().toISOString(),
    baseUrl: config.baseUrl,
    partner: config.partnerId,
    creds: 'api-staging .env (vgm)',
    route: 'ONE_WAY 1ADT (PNQ-DEL, else PNQ-DXB)',
    attempts,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log('wrote', OUT);
  console.log(JSON.stringify(attempts.map((a) => ({
    br: a.br || null,
    status: a.status?.classified || a.stage || a.code || null,
    date: a.date,
    pnr: a.pnr || null,
    passenger: a.passenger || null,
  })), null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
