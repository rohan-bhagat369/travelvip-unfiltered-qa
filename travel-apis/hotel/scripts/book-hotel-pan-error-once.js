/**
 * One finalize only — reproduce vendor PAN mismatch with correct PAN payload.
 * Pins a fresh X-Correlation-ID for vendor raise.
 *
 *   $env:BASE_URL='https://theta-api.travelvip.ai'
 *   node travel-apis/hotel/scripts/book-hotel-pan-error-once.js
 */
import { randomUUID } from 'crypto';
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
const CID = process.env.CORRELATION_ID || randomUUID();
process.env.CORRELATION_ID = CID;

const OUT = path.join('travel-apis', 'hotel', 'reports', `hotel-pan-error-once-${new Date().toISOString().slice(0, 10)}.json`);
const ENTITY = process.env.HOTEL_ENTITY_ID || '39627872'; // Hiltop Mumbai
const PAN = {
  panCardNumber: process.env.HOTEL_PAN || 'EUIPB1672M',
  panCardName: process.env.HOTEL_PAN_NAME || 'Rohan Bhagat',
};

function brief(d, n = 500) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d).slice(0, n); }
}

clearSession();
console.log('Base', process.env.BASE_URL);
console.log('Fresh CID', CID);
console.log('PAN', PAN.panCardNumber, '/', PAN.panCardName);

const { client } = await authenticate(true);
client.setCorrelationId(CID);
const hotel = new HotelService(client);

const searchBody = buildSearchBody({
  entityId: ENTITY,
  checkinDays: Number(process.env.HOTEL_CHECKIN_DAYS || 28),
  nights: 1,
  rooms: [{ adults: 1, children: 0, childrenAges: [] }],
});
const search = await hotel.search(searchBody);
const details = await hotel.getDetails(searchBody);
const result = details.data?.results?.[0];
const room = (result?.rooms || [])
  .filter((r) => r?.bookingCode && r.available !== false)
  .sort((a, b) => (a.price?.totalAmount ?? 1e12) - (b.price?.totalAmount ?? 1e12))[0];

if (!search.ok || !details.ok || !room) {
  console.error('STOP: no room', brief(details.data));
  process.exit(2);
}

const requestId = extractRequestId(details.data);
const pre = await hotel.prebook({ bookingCode: room.bookingCode, requestId });
if (!isPrebookSuccess(pre)) {
  console.error('STOP: prebook', brief(pre.data));
  process.exit(1);
}

const [first, ...rest] = PAN.panCardName.trim().split(/\s+/);
const body = {
  bookingContext: extractBookingContext(pre.data),
  bookingCode: room.bookingCode,
  requestId,
  checkin: searchBody.checkin,
  checkout: searchBody.checkout,
  rooms: [{
    guests: [{
      title: 'Mr',
      firstName: first,
      lastName: rest.join(' ') || first,
      type: 'Adult',
      isLead: true,
    }],
  }],
  contact: {
    email: `hotel.panraise.${Date.now()}@travelvip.ai`,
    countryCode: '+91',
    mobile: config.hotel.contactMobile || '9921862715',
    panCardNumber: PAN.panCardNumber,
    panCardName: PAN.panCardName,
  },
};

console.log('hotel', result?.name, 'amount', room.price?.totalAmount);
console.log('lead', body.rooms[0].guests[0].firstName, body.rooms[0].guests[0].lastName);
console.log('finalize ONCE');
const fin = await hotel.finalizeBooking(body);
const br = fin.data?.bookingRefId || fin.data?.bookingReferenceId || null;
console.log('finalize', fin.status, 'br', br, 'metaCID', fin.data?._meta?.correlation_id || fin.sentCorrelationId || CID);

if (!br) {
  const report = { ok: false, cid: CID, step: 'finalize', data: fin.data };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  process.exit(1);
}

let status = fin.data?.status || 'Pending';
let message = null;
let statusRes = null;
for (let i = 0; i < 20; i += 1) {
  statusRes = await hotel.getBookingStatus(br);
  status = statusRes.data?.status || status;
  message = statusRes.data?.message || message;
  console.log(`poll ${i + 1}: ${status}`, message || '');
  if (isTerminalHotelStatus(status)) break;
  await sleep(3000);
}

const report = {
  purpose: 'vendor raise — PAN name mismatch with matching lead + PAN',
  baseUrl: process.env.BASE_URL,
  correlationId: CID,
  responseCorrelationId: fin.data?._meta?.correlation_id || statusRes?.data?._meta?.correlation_id || null,
  br,
  hotelName: result?.name,
  entityId: ENTITY,
  checkin: searchBody.checkin,
  checkout: searchBody.checkout,
  amount: room.price?.totalAmount,
  guest: body.rooms[0].guests[0],
  pan: PAN,
  finalStatus: status,
  vendorMessage: message,
  at: new Date().toISOString(),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

console.log('\n=== VENDOR RAISE ===');
console.log('X-Correlation-ID:', CID);
console.log('BR:', br);
console.log('Status:', status);
console.log('Vendor:', message);
console.log('Wrote', OUT);
process.exit(/pan/i.test(String(message || '')) ? 0 : 1);
