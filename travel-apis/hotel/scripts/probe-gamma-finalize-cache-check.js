/**
 * Quick check: does gamma finalize 500 after first book go away
 * when each attempt uses a different hotel/date?
 *
 *   $env:BASE_URL='https://gamma-api.travelvip.ai'
 *   node travel-apis/hotel/scripts/probe-gamma-finalize-cache-check.js
 */
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { HotelService } from '../src/service.js';
import {
  buildSearchBody,
  extractBookingContext,
  extractRequestId,
  isPrebookSuccess,
} from '../src/helpers.js';
import { sleep } from '../../../shared/lib/testUtils.js';

const BASE = (process.env.BASE_URL || 'https://gamma-api.travelvip.ai').replace(/\/$/, '');

const combos = [
  { entityId: '39627872', checkinDays: 22, nights: 1, label: 'Hilltop +22' },
  { entityId: '39627872', checkinDays: 37, nights: 2, label: 'Hilltop +37' },
  { entityId: '2869073', checkinDays: 29, nights: 1, label: 'other +29' },
  { entityId: '39657625', checkinDays: 44, nights: 1, label: 'Rotana +44' },
  { entityId: '39627872', checkinDays: 51, nights: 1, label: 'Hilltop +51' },
  { entityId: '2869073', checkinDays: 60, nights: 2, label: 'other +60' },
];

function bodyFrom(found, tag) {
  return {
    bookingContext: extractBookingContext(found.prebook.data) || extractBookingContext(found.details.data),
    bookingCode: found.bookingCode,
    requestId: found.requestId,
    checkin: found.searchBody.checkin,
    checkout: found.searchBody.checkout,
    rooms: [{
      guests: [{
        title: 'Mr',
        firstName: 'Rohan',
        lastName: 'Bhagat',
        type: 'Adult',
        isLead: true,
      }],
    }],
    contact: {
      email: `gamma.cache.${Date.now()}.${tag}@travelvip.ai`,
      countryCode: '+91',
      mobile: config.hotel.contactMobile || '9921862715',
      panCardNumber: 'EUIPB1672M',
      panCardName: 'Rohan Bhagat',
    },
  };
}

async function findOne(hotel, combo) {
  const searchBody = buildSearchBody({
    entityId: combo.entityId,
    checkinDays: combo.checkinDays,
    nights: combo.nights,
    rooms: [{ adults: 1, children: 0, childrenAges: [] }],
  });
  const search = await hotel.search(searchBody);
  if (!search.ok) return { err: `search ${search.status}` };
  const details = await hotel.getDetails(searchBody);
  if (!details.ok) return { err: `details ${details.status}` };
  const requestId = extractRequestId(details.data) || extractRequestId(search.data);
  const rooms = (details.data?.results?.[0]?.rooms || []).filter((r) => r?.bookingCode);
  for (const room of rooms.slice(0, 6)) {
    const prebook = await hotel.prebook({ bookingCode: room.bookingCode, requestId });
    if (!isPrebookSuccess(prebook)) continue;
    return {
      label: combo.label,
      entityId: combo.entityId,
      checkin: searchBody.checkin,
      checkout: searchBody.checkout,
      searchBody,
      details,
      prebook,
      bookingCode: room.bookingCode,
      requestId: extractRequestId(prebook.data) || requestId,
    };
  }
  return { err: 'no prebook', label: combo.label };
}

async function main() {
  console.log('Base:', BASE);
  process.env.BASE_URL = BASE;
  clearSession();
  const { client } = await authenticate(true);
  const hotel = new HotelService(client);

  console.log('Sequential finalize with DIFFERENT search/date each attempt\n');
  const rows = [];
  for (let i = 0; i < combos.length; i += 1) {
    const combo = combos[i];
    console.log(`--- attempt ${i + 1} ${combo.label} ---`);
    const found = await findOne(hotel, combo);
    if (found.err) {
      console.log('SKIP', found.err);
      rows.push({ attempt: i + 1, label: combo.label, status: 'SKIP', note: found.err });
      continue;
    }
    console.log('dates', found.checkin, '->', found.checkout, 'entity', found.entityId);
    const fin = await hotel.finalizeBooking(bodyFrom(found, String(i)));
    const br = fin.data?.bookingRefId || fin.data?.bookingReferenceId || null;
    const snippet = JSON.stringify(fin.data).slice(0, 220);
    console.log('finalize HTTP', fin.status, 'BR', br, 'status', fin.data?.status || null);
    console.log('body', snippet);
    rows.push({
      attempt: i + 1,
      label: combo.label,
      dates: `${found.checkin}→${found.checkout}`,
      entityId: found.entityId,
      http: fin.status,
      br,
      bookingStatus: fin.data?.status || null,
      err: fin.status >= 400 ? snippet : null,
    });
    await sleep(2500);
  }

  console.log('\n========== CACHE-CHECK SUMMARY ==========');
  for (const r of rows) {
    console.log(
      `${r.attempt}\t${r.label}\tHTTP ${r.http ?? '-'}\t${r.br || r.status || '-'}\t${r.err || r.bookingStatus || r.note || ''}`,
    );
  }
  const fives = rows.filter((r) => r.http === 500).length;
  const oks = rows.filter((r) => r.br).length;
  console.log(`booked=${oks} http500=${fives}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
