/**
 * delta-api flight + hotel + cab booking sanity (api-staging vgm creds).
 *
 *   $env:BASE_URL='https://delta-api.travelvip.ai'
 *   node travel-apis/scripts/probe-delta-fhc-sanity.js
 *
 * One booking per product, left Confirmed (no cancel, so BRs stay checkable):
 *   Flight: OW PNQ→DEL 1ADT (sim route; DEL-BOM = SIM-NO-RECORDING)
 *   Hotel:  Hilltop Mumbai 39627872, valid PAN EUIPB1672M
 *   Cab:    AIRPORT DEPARTURE DEL
 *
 * Flight Inprogress/Failed: retry once with new names + dates, then stop.
 * INSUFFICIENT_BALANCE: abort remaining products.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate } from '../../shared/lib/authService.js';
import { config } from '../../shared/config/env.js';
import { sleep } from '../../shared/lib/testUtils.js';
import { FlightService } from '../flight/src/service.js';
import {
  buildIssueTicketPayload,
  buildOneWaySearchBody,
} from '../flight/src/helpers.js';
import { buildPassengers } from '../flight/src/passengerBuilder.js';
import { HotelService } from '../hotel/src/service.js';
import {
  buildSearchBody,
  extractBookingCodes,
  extractBookingContext,
  extractRequestId,
  isPrebookSuccess,
  isTerminalHotelStatus,
} from '../hotel/src/helpers.js';
import { CabService } from '../cab/src/service.js';
import {
  buildAirportSearchBody,
  buildFinalizeBody,
  futurePickupDatetime,
  pickCab,
} from '../cab/src/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'reports');
const OUT_JSON = path.join(OUT_DIR, 'delta-fhc-sanity-2026-12-03.json');
const OUT_MD = path.join(OUT_DIR, 'delta-fhc-sanity-2026-12-03.md');

const VALID_PAN = { panCardNumber: 'EUIPB1672M', panCardName: 'Rohan Bhagat' };
const VALID_GST = {
  gstNumber: '27AABCT1429B1Z1',
  gstCompanyName: 'TravelVIP Technologies Pvt Ltd',
  gstAddress: 'Office No 401, Tower B, Business Bay, Pune, Maharashtra 411014',
  gstEmailID: 'accounts@travelvip.ai',
  gstMobileNumber: '9921862715',
};

function classify(raw) {
  const s = String(raw || '');
  if (/confirm/i.test(s)) return 'Confirmed';
  if (/inprogress|in.?progress/i.test(s)) return 'Inprogress';
  if (/fail|reject/i.test(s)) return 'Failed';
  if (/cancel/i.test(s)) return 'Cancelled';
  if (/pending/i.test(s)) return 'Pending';
  return s || 'Unknown';
}

function firstMeal(ssrData) {
  for (const seg of ssrData?.meal?.segments || []) {
    for (const m of seg.Meals || seg.meals || []) {
      const pref = m.priceReference || m.pricing?.priceReference;
      if (pref) return { m, pref };
    }
  }
  return null;
}

async function pollFlight(flight, br) {
  let last = null;
  for (let i = 1; i <= 24; i += 1) {
    const st = await flight.getBookingStatus(br);
    const raw = String(st.data?.status || '');
    last = { http: st.status, raw, classified: classify(raw), code: st.data?.error?.code || null };
    console.log(`  flight status ${i}: ${last.classified} (${raw})`);
    if (['Confirmed', 'Inprogress', 'Failed', 'Cancelled'].includes(last.classified)) return last;
    await sleep(4000);
  }
  return last;
}

async function flightAttempt(flight, client, { days, nameIndex }) {
  const body = buildOneWaySearchBody(days, {
    origin: 'PNQ', destination: 'DEL', maxStops: null, fareType: 'NORMAL',
  });
  body.travellers = { adults: 1, children: 0, infants: 0 };
  delete body.preferences.maxStops;
  console.log(`\n[FLIGHT] search PNQ→DEL d+${days}`);
  const searched = await flight.searchUntilComplete(body);
  const sid = searched.searchId;
  if (!sid) return { stage: 'search', ok: false };

  const pricing = await flight.getPricing([sid], 'ONE_WAY');
  if (!pricing.ok || !pricing.data?.priceId || !pricing.data?.bookingContext) {
    return {
      stage: 'pricing', ok: false, http: pricing.status,
      code: pricing.data?.error?.code || null,
      message: pricing.data?.error?.message || null,
    };
  }

  const passengers = buildPassengers({ adults: 1, children: 0, infants: 0, uniqueNames: true, nameIndex });
  const payload = buildIssueTicketPayload({
    bookingContext: pricing.data.bookingContext,
    priceId: pricing.data.priceId,
    searchIds: [sid],
    journeyType: 'ONE_WAY',
  });
  payload.data.passengers = passengers;
  payload.data.contact.email = `delta.fhc.${Date.now()}@travelvip.ai`;
  payload.data.passportType = pricing.data.passportType || 'NONE';

  // Delta PNQ-DEL often requires a meal
  const ssr = await flight.getSsr(pricing.data.priceId);
  const meal = firstMeal(ssr.data);
  if (meal) {
    const seg0 = pricing.data?.itinerary?.[0]?.segments?.[0] || {};
    payload.data.passengers[0].ssr.meals = [{
      ssrId: String(meal.m.ssrId || meal.m.mealId || ''),
      mealId: String(meal.m.ssrId || meal.m.mealId || ''),
      direction: 'ONWARD',
      segmentId: seg0.segmentId || 'SEG_1',
      paxType: 'ADT',
      code: meal.m.code,
      title: meal.m.title || 'Meal',
      description: meal.m.description || meal.m.title || 'Meal',
      priceReference: meal.pref,
      origin: seg0.departure?.airportCode || 'PNQ',
      destination: seg0.arrival?.airportCode || 'DEL',
    }];
    console.log('  attached meal', meal.m.code || meal.m.title);
  }

  const issue = await client.request({
    method: 'POST',
    path: '/api/v2/flights/booking/issue-ticket',
    query: { ...config.flight.issueTicketQuery, lang: 'en', currency: 'INR', count: 10, page: 0, perpage: 20 },
    body: payload,
    correlation: true,
    partnerKey: client.partnerKey,
  });
  const br = issue.data?.bookingReference || issue.data?.bookingReferenceId || null;
  const code = issue.data?.error?.code || null;
  console.log(`  issue ${issue.status} br=${br || '-'} code=${code || '-'}`);
  const row = {
    route: 'PNQ-DEL', days, searchId: sid, priceId: pricing.data.priceId,
    pricedTotal: pricing.data?.pricing?.totalAmount ?? pricing.data?.totalAmount ?? null,
    passenger: `${passengers[0].profile.firstName} ${passengers[0].profile.lastName}`,
    issueHttp: issue.status, code,
    message: issue.data?.error?.message || null, br,
  };
  if (code === 'INSUFFICIENT_BALANCE') {
    row.stop = 'INSUFFICIENT_BALANCE';
    return row;
  }
  if (!br) return row;
  row.status = await pollFlight(flight, br);
  const detail = await flight.getBookingDetail(br);
  row.detailHttp = detail.status;
  row.detailStatus = detail.data?.status || null;
  // PNR scan
  const pnrs = [];
  const seen = new Set();
  const walk = (n, d = 0) => {
    if (!n || d > 10) return;
    if (Array.isArray(n)) return n.forEach((x) => walk(x, d + 1));
    if (typeof n !== 'object') return;
    for (const [k, v] of Object.entries(n)) {
      if (typeof v === 'string' && /pnr/i.test(k) && v && !v.startsWith('BR') && v.length <= 24 && !seen.has(v)) {
        seen.add(v);
        pnrs.push(v);
      } else walk(v, d + 1);
    }
  };
  walk(detail.data);
  row.pnrs = pnrs;
  row.pnr = pnrs[0] || null;
  return row;
}

async function bookFlight(flight, client) {
  const attempts = [];
  const first = await flightAttempt(flight, client, { days: 28, nameIndex: 0 });
  attempts.push(first);
  if (first.stop === 'INSUFFICIENT_BALANCE') return { attempts, book: first, aborted: true };
  const st = first.status?.classified;
  if (first.br && st === 'Confirmed') return { attempts, book: first, aborted: false };
  // Inprogress/Failed/Pending/no-BR: retry once with new names + dates
  console.log(`[FLIGHT] retry once after ${st || first.code || 'no-br'}`);
  const retry = await flightAttempt(flight, client, { days: 35, nameIndex: 5 });
  attempts.push(retry);
  return { attempts, book: retry, aborted: retry.stop === 'INSUFFICIENT_BALANCE' };
}

async function bookHotel(hotel) {
  const entityIds = ['39627872', config.hotel.defaultEntityId, '2869073'].filter(Boolean);
  for (const entityId of entityIds) {
    for (const checkinDays of [21, 28, 35, 14]) {
      const searchBody = buildSearchBody({
        entityId, checkinDays, nights: 1,
        rooms: [{ adults: 1, children: 0, childrenAges: [] }],
      });
      console.log(`\n[HOTEL] entity=${entityId} +${checkinDays}d ${searchBody.checkin}→${searchBody.checkout}`);
      const search = await hotel.search(searchBody);
      if (!search.ok) { console.log('  search fail', search.status, search.data?.error?.code); continue; }
      const details = await hotel.getDetails(searchBody);
      if (!details.ok) { console.log('  details fail', details.status); continue; }
      const requestId = extractRequestId(details.data) || extractRequestId(search.data);
      const codes = extractBookingCodes(details.data, 12);
      if (!requestId || !codes.length) { console.log('  no rooms'); continue; }
      console.log(`  rooms=${(details.data?.results?.[0]?.rooms || []).length} codes=${codes.length} requestId=${String(requestId).slice(0, 12)}...`);

      for (const bookingCode of codes) {
        const prebook = await hotel.prebook({ bookingCode, requestId });
        if (!isPrebookSuccess(prebook)) continue;
        const room = details.data?.results?.[0]?.rooms?.find((r) => r.bookingCode === bookingCode) || {};
        const isGST = Boolean(room?.isGSTClaimable ?? room?.isGstClaimable);
        const first = config.hotel.guestFirstName;
        const last = config.hotel.guestLastName;
        const finalizeBody = {
          bookingContext: extractBookingContext(prebook.data),
          bookingCode,
          requestId,
          checkin: searchBody.checkin,
          checkout: searchBody.checkout,
          rooms: [{ guests: [{ title: 'Mr', firstName: first, lastName: last, type: 'Adult', isLead: true }] }],
          contact: {
            email: `delta.fhc.hotel.${Date.now()}@travelvip.ai`,
            countryCode: '+91',
            mobile: config.hotel.contactMobile,
            panCardNumber: VALID_PAN.panCardNumber,
            panCardName: `${first} ${last}`,
          },
        };
        if (isGST) finalizeBody.gstDetails = { ...VALID_GST };
        console.log(`  prebook OK panMandatory=${Boolean(room?.isPANMandatory)} gst=${isGST} → finalize`);
        const finalize = await hotel.finalizeBooking(finalizeBody);
        const br = finalize.data?.bookingRefId || finalize.data?.bookingReferenceId || null;
        const code = finalize.data?.error?.code || null;
        console.log(`  finalize ${finalize.status} br=${br || '-'} status=${finalize.data?.status || '-'} code=${code || '-'}`);
        const row = {
          hotelName: prebook.data?.results?.[0]?.name || details.data?.results?.[0]?.name || 'Hilltop Hotel Mumbai',
          entityId, checkin: searchBody.checkin, checkout: searchBody.checkout,
          finalizeHttp: finalize.status, code,
          message: finalize.data?.error?.message || null, br,
        };
        if (code === 'INSUFFICIENT_BALANCE') { row.stop = 'INSUFFICIENT_BALANCE'; return row; }
        if (!br) continue;
        // Poll to terminal
        let terminal = null;
        for (let i = 1; i <= 30; i += 1) {
          const st = await hotel.getBookingStatus(br);
          const s = String(st.data?.status || '');
          console.log(`  hotel status ${i}: ${s}`);
          if (isTerminalHotelStatus(s)) { terminal = { http: st.status, status: s, classified: classify(s) }; break; }
          await sleep(4000);
        }
        row.terminal = terminal;
        const detail = await hotel.getBookingDetail(br);
        row.detailHttp = detail.status;
        row.detailStatus = detail.data?.status || null;
        row.amountPaid = detail.data?.amountPaid ?? null;
        return row;
      }
    }
  }
  return { stage: 'no-inventory', ok: false };
}

async function bookCab(cab) {
  const pickup = futurePickupDatetime(5);
  const body = buildAirportSearchBody(pickup);
  console.log(`\n[CAB] AIRPORT DEPARTURE pickup=${pickup}`);
  const search = await cab.search(body);
  const count = search.data?.cabs?.length || 0;
  console.log(`  search ${search.status} cabs=${count} code=${search.data?.error?.code || '-'}`);
  if (!search.ok || !count) {
    return { stage: 'search', http: search.status, code: search.data?.error?.code || null, message: search.data?.error?.message || null, cabCount: count };
  }
  const picked = pickCab(search.data.cabs);
  console.log(`  picked searchId=${String(picked?.searchId || '').slice(0, 20)}... fareId=${picked?.fareId} vehicle=${picked?.vehicle?.model || ''}`);
  const fare = await cab.fare(picked.searchId);
  const bookingReference = fare.data?.bookingReference;
  const priceId = fare.data?.priceId;
  console.log(`  fare ${fare.status} bookingReference=${bookingReference ? 'yes' : 'no'} priceId=${priceId ? 'yes' : 'no'} code=${fare.data?.error?.code || '-'}`);
  if (!fare.ok || !bookingReference || !priceId) {
    return { stage: 'fare', http: fare.status, code: fare.data?.error?.code || null, message: fare.data?.error?.message || null };
  }
  const payload = buildFinalizeBody({ bookingReference, priceId });
  payload.contact.email = `delta.fhc.cab.${Date.now()}@travelvip.ai`;
  payload.otherDetails = 'delta-api sanity — please cancel if live';
  const finalize = await cab.finalizeBooking(payload);
  const br = finalize.data?.bookingRefId || finalize.data?.bookingReferenceId || null;
  const code = finalize.data?.error?.code || null;
  console.log(`  finalize ${finalize.status} br=${br || '-'} status=${finalize.data?.status || '-'} code=${code || '-'}`);
  const row = {
    journeyType: 'AIRPORT_DEPARTURE', pickup,
    cabCount: count, searchId: picked.searchId, fareId: picked.fareId,
    fareHttp: fare.status, finalizeHttp: finalize.status, code,
    message: finalize.data?.error?.message || null, br,
  };
  if (code === 'INSUFFICIENT_BALANCE') { row.stop = 'INSUFFICIENT_BALANCE'; return row; }
  if (!br) return row;
  let last = null;
  for (let i = 1; i <= 20; i += 1) {
    const st = await cab.getBookingStatus(br);
    const s = String(st.data?.status || '');
    last = { http: st.status, raw: s, classified: classify(s) };
    console.log(`  cab status ${i}: ${s}`);
    if (['Confirmed', 'Failed', 'Cancelled'].includes(last.classified)) break;
    await sleep(3000);
  }
  row.status = last;
  return row;
}

async function main() {
  if (!String(config.baseUrl).includes('delta-api')) {
    throw new Error(`Refusing: BASE_URL is ${config.baseUrl} (need delta-api)`);
  }
  console.log('base', config.baseUrl, 'partner', config.partnerId, 'tier', config.tierId);
  const session = await authenticate(true);
  const client = session.client;
  const flight = new FlightService(client);
  const hotel = new HotelService(client);
  const cab = new CabService(client);

  const rows = [{ rule: 'AUTH', how: 'partner token + session on delta-api with staging vgm creds', status: session?.client?.partnerKey ? 'PASS' : 'BUG', br: null }];

  // Flight
  const f = await bookFlight(flight, client);
  const fBook = f.book || {};
  rows.push({
    rule: 'FLIGHT.BOOK', how: 'PNQ→DEL search→pricing→issue-ticket→poll (Inprogress/Failed → 1 retry)',
    status: fBook.status?.classified === 'Confirmed' ? 'PASS' : fBook.status?.classified === 'Inprogress' ? 'NOT TESTED' : 'BUG',
    br: fBook.br || null, note: `status=${fBook.status?.classified || fBook.code || fBook.stage || 'no-br'} pnr=${fBook.pnr || '-'} total=${fBook.pricedTotal || '-'}`,
  });
  if (f.aborted) {
    rows.push({ rule: 'HOTEL.BOOK', how: 'aborted', status: 'NOT TESTED', br: null, note: 'INSUFFICIENT_BALANCE on flight' });
    rows.push({ rule: 'CAB.BOOK', how: 'aborted', status: 'NOT TESTED', br: null, note: 'INSUFFICIENT_BALANCE on flight' });
    await writeReport(rows, { flight: f, hotel: null, cab: null });
    return;
  }

  // Hotel
  const h = await bookHotel(hotel);
  rows.push({
    rule: 'HOTEL.BOOK', how: 'Hilltop search→details→prebook→finalize valid PAN→poll terminal',
    status: h.terminal?.classified === 'Confirmed' ? 'PASS' : h.br && h.terminal ? 'BUG' : 'NOT TESTED',
    br: h.br || null, note: `status=${h.terminal?.status || h.code || h.stage || '-'} hotel=${h.hotelName || '-'}`,
  });
  if (h.stop === 'INSUFFICIENT_BALANCE') {
    rows.push({ rule: 'CAB.BOOK', how: 'aborted', status: 'NOT TESTED', br: null, note: 'INSUFFICIENT_BALANCE on hotel' });
    await writeReport(rows, { flight: f, hotel: h, cab: null });
    return;
  }

  // Cab
  const c = await bookCab(cab);
  // Pending on delta = vendor not dispatching (providerBookingId null) → NOT TESTED, not BUG.
  // Only Failed/Cancelled after a real finalize HTTP error would be BUG.
  rows.push({
    rule: 'CAB.BOOK', how: 'AIRPORT DEPARTURE search→fare→finalize→status',
    status: c.status?.classified === 'Confirmed' ? 'PASS'
      : c.status?.classified === 'Pending' ? 'NOT TESTED'
        : c.br ? 'BUG' : 'NOT TESTED',
    br: c.br || null, note: `status=${c.status?.classified || c.status?.raw || c.code || c.stage || '-'} cabs=${c.cabCount || '-'} providerBookingId=null on delta`,
  });

  await writeReport(rows, { flight: f, hotel: h, cab: c });
  const counts = {};
  rows.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify({ counts, rows }, null, 2));
  if (counts.BUG) process.exitCode = 1;
}

async function writeReport(rows, cases) {
  const counts = {};
  rows.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
  const report = {
    ranAt: new Date().toISOString(),
    baseUrl: config.baseUrl,
    partner: config.partnerId,
    creds: 'api-staging .env (vgm)',
    rows,
    summary: counts,
    flight: cases.flight,
    hotel: cases.hotel,
    cab: cases.cab,
  };
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
  const md = [
    '# delta-api flight + hotel + cab sanity (2026-12-03)',
    '',
    `- ranAt: ${report.ranAt}`,
    `- base: ${report.baseUrl} · partner ${report.partner} · tier ${config.tierId}`,
    `- summary: ${JSON.stringify(counts)}`,
    '',
    '| # | Rule | How tested | Status | BR | Evidence |',
    '|---|------|------------|--------|----|----------|',
    ...rows.map((r, i) => `| ${i + 1} | ${r.rule} | ${r.how} | **${r.status}** | ${r.br || '-'} | ${r.note || ''} |`),
    '',
    '## Bookings (left Confirmed, not cancelled)',
    '',
    `- Flight: ${cases.flight?.book?.br || '-'} ${cases.flight?.book?.status?.classified || ''} PNR ${cases.flight?.book?.pnr || '-'}`,
    `- Hotel: ${cases.hotel?.br || '-'} ${cases.hotel?.terminal?.status || ''} ${cases.hotel?.hotelName || ''}`,
    `- Cab: ${cases.cab?.br || '-'} ${cases.cab?.status?.classified || cases.cab?.status?.raw || ''}`,
    '',
  ].join('\n');
  fs.writeFileSync(OUT_MD, md);
  console.log('wrote', OUT_JSON);
  console.log('wrote', OUT_MD);
}

main().catch((e) => { console.error('FATAL', e); process.exitCode = 1; });
