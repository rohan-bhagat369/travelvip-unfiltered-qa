/**
 * One-shot B2B hotel book — rate with isPANMandatory=false only.
 * Fail-fast. Exactly one finalize. No room/date retry loop.
 *
 *   $env:BASE_URL='https://theta-api.travelvip.ai'
 *   node travel-apis/hotel/scripts/book-hotel-no-pan-once.js
 */
import fs from 'fs';
import path from 'path';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { HotelService } from '../src/service.js';
import {
  buildSearchBody,
  extractBookingContext,
  extractRequestId,
  isPrebookSuccess,
  isTerminalHotelStatus,
} from '../src/helpers.js';
import { sleep } from '../../../shared/lib/testUtils.js';

process.env.BASE_URL = (process.env.BASE_URL || 'https://theta-api.travelvip.ai').replace(/\/$/, '');
const OUT = path.join('travel-apis', 'hotel', 'reports', `book-hotel-no-pan-once-${new Date().toISOString().slice(0, 10)}.json`);

function brief(d, n = 400) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d).slice(0, n); } }

async function findNoPanRate(hotel) {
  // Search-only scan across a few hotels/dates until we find one no-PAN room — still only one finalize later.
  const entityIds = String(process.env.HOTEL_ENTITY_IDS || '2869073,39644515,25921,39627872')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const checkinDays = Number(process.env.HOTEL_CHECKIN_DAYS || 30);
  for (const entityId of entityIds) {
    const searchBody = buildSearchBody({
      entityId,
      checkinDays,
      nights: 1,
      rooms: [{ adults: 1, children: 0, childrenAges: [] }],
    });
    console.log('search', entityId, searchBody.checkin);
    const search = await hotel.search(searchBody);
    if (!search.ok) {
      console.log('  search fail', search.status);
      continue;
    }
    const details = await hotel.getDetails(searchBody);
    if (!details.ok) {
      console.log('  details fail', details.status);
      continue;
    }
    const hotelName = details.data?.results?.[0]?.name;
    const rooms = (details.data?.results?.[0]?.rooms || [])
      .filter((r) => r?.bookingCode && r.available !== false && r.isPANMandatory !== true);
    console.log(`  hotel=${hotelName} rooms=${(details.data?.results?.[0]?.rooms || []).length} noPan=${rooms.length}`);
    if (!rooms.length) continue;
    rooms.sort((a, b) => (a.price?.totalAmount ?? 1e12) - (b.price?.totalAmount ?? 1e12));
    return {
      searchBody,
      details,
      hotelName,
      room: rooms[0],
      requestId: extractRequestId(details.data),
    };
  }
  return null;
}

async function main() {
  clearSession();
  console.log('Base:', process.env.BASE_URL, '| one finalize, no-PAN only');
  const { client } = await authenticate(true);
  const hotel = new HotelService(client);

  const found = await findNoPanRate(hotel);
  if (!found) {
    const report = { ok: false, error: 'No isPANMandatory=false room found in scan', at: new Date().toISOString() };
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
    console.error('STOP: no no-PAN rate');
    process.exit(2);
  }

  console.log('picked', found.hotelName, 'amount', found.room?.price?.totalAmount, 'panMandatory', found.room?.isPANMandatory);

  const pre = await hotel.prebook({ bookingCode: found.room.bookingCode, requestId: found.requestId });
  if (!isPrebookSuccess(pre)) {
    fs.writeFileSync(OUT, JSON.stringify({ ok: false, step: 'prebook', data: pre.data }, null, 2));
    console.error('STOP: prebook fail', brief(pre.data));
    process.exit(1);
  }

  const body = {
    bookingContext: extractBookingContext(pre.data),
    bookingCode: found.room.bookingCode,
    requestId: found.requestId,
    checkin: found.searchBody.checkin,
    checkout: found.searchBody.checkout,
    rooms: [{
      guests: [{
        title: 'Mr',
        firstName: config.hotel.guestFirstName || 'Rohan',
        lastName: config.hotel.guestLastName || 'Bhagat',
        type: 'Adult',
        isLead: true,
      }],
    }],
    contact: {
      email: `hotel.nopan.${Date.now()}@travelvip.ai`,
      countryCode: '+91',
      mobile: config.hotel.contactMobile || '9921862715',
    },
  };
  // intentionally omit PAN

  console.log('finalize ONCE (no PAN in payload)');
  const finalize = await hotel.finalizeBooking(body);
  const br = finalize.data?.bookingRefId || finalize.data?.bookingReferenceId || null;
  console.log('finalize', finalize.status, 'br', br, 'status', finalize.data?.status, brief(finalize.data, 220));
  if (!finalize.ok || !br) {
    fs.writeFileSync(OUT, JSON.stringify({ ok: false, step: 'finalize', data: finalize.data }, null, 2));
    process.exit(1);
  }

  let last = finalize.data?.status || 'Pending';
  let statusRes = null;
  for (let i = 0; i < 30; i += 1) {
    statusRes = await hotel.getBookingStatus(br);
    last = statusRes.data?.status || last;
    console.log(`status poll ${i + 1}: ${last}`, statusRes.data?.message || '');
    if (isTerminalHotelStatus(last)) break;
    await sleep(4000);
  }

  const report = {
    ok: /confirm/i.test(String(last)),
    baseUrl: process.env.BASE_URL,
    br,
    hotelName: found.hotelName,
    amount: found.room?.price?.totalAmount,
    isPANMandatory: found.room?.isPANMandatory === true,
    panSent: false,
    finalStatus: last,
    message: statusRes?.data?.message || null,
    at: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log('\nRESULT', report.ok ? 'Confirmed' : last, br, report.message || '');
  console.log('Wrote', OUT);
  process.exit(report.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
