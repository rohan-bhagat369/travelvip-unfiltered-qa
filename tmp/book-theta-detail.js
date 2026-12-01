import { authenticate, clearSession } from './shared/lib/authService.js';
import { FlightService } from './travel-apis/flight/src/service.js';
clearSession();
const s = await authenticate(true);
s.client.setPartnerKey(s.accessToken);
const flight = new FlightService(s.client);
const br = 'BR1795705129921510';
const d = await flight.getBookingDetail(br);
const it = d.data?.bookingResponse?.itinerary || [];
const sum = d.data?.bookingResponse?.summary || {};
const segs = it.flatMap((l) => (l.segments || []).map((seg) => ({
  flight: `${seg.airline?.code || ''} ${seg.flightNumber || ''}`.trim(),
  from: seg.departure?.airportCode,
  to: seg.arrival?.airportCode,
  dep: seg.departure?.time || seg.departure?.dateTime,
  arr: seg.arrival?.time || seg.arrival?.dateTime,
})));
console.log(JSON.stringify({
  base: 'https://theta-api.travelvip.ai',
  bookingReference: br,
  status: d.data?.status,
  pnr: it.find((x) => x.pnr)?.pnr || null,
  tripType: sum.tripType,
  bookingDate: sum.bookingDate,
  flights: segs,
  passengerCount: sum.totalPassengers,
  pricing: d.data?.bookingResponse?.pricing || d.data?.bookingResponse?.fare || null,
}, null, 2));
