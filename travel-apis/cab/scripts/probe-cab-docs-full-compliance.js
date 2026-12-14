/**
 * Full Cabs docs compliance check vs api-docs (#tag/Cabs) on api-staging.
 *
 *   BASE_URL=https://api-staging.travelvip.ai node travel-apis/cab/scripts/probe-cab-docs-full-compliance.js
 *
 * Covers: workflow endpoints, journey-type rules, lead times, rental packages,
 * search validations, response contract (priceDetail / cancel refund), tracking path.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { CabService } from '../src/service.js';
import {
  CAB_QUERY,
  buildAirportSearchBody,
  buildOutstationSearchBody,
  buildRentalSearchBody,
  buildFinalizeBody,
  futurePickupDatetime,
  pickCab,
} from '../src/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE_URL || 'https://api-staging.travelvip.ai';
const OUT = path.join(__dirname, '..', 'reports', `cab-docs-full-compliance-${new Date().toISOString().slice(0, 10)}.json`);
const SETTLE_MS = Number(process.env.CANCEL_SETTLE_MS || 6000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rows = [];
const books = [];

function add(row) {
  rows.push({ ...row, status: row.status || 'NOT TESTED' });
}

function codeOf(res) {
  return res?.data?.error?.code || null;
}

function expect4xx(res) {
  return res.status >= 400 && res.status < 500;
}

function pickupIn(hoursFromNow) {
  const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function punePoint(name, lat, lng) {
  return { name, city: 'Pune', latitude: lat, longitude: lng };
}

function mumbaiPoint() {
  return { name: 'Andheri East, Mumbai', city: 'Mumbai', latitude: 19.1136, longitude: 72.8697 };
}

clearSession();
process.env.BASE_URL = BASE;
const { client } = await authenticate(true);
const cab = new CabService(client);

console.log('Docs full compliance @', BASE);

// ---------------------------------------------------------------------------
// 1. Locations (doc step 1)
// ---------------------------------------------------------------------------
{
  const byQuery = await client.request({
    method: 'GET',
    path: '/v1/airportServices/cabs/locations',
    query: { ...CAB_QUERY, query: 'DEL' },
    correlation: true,
  });
  const list = Array.isArray(byQuery.data)
    ? byQuery.data
    : byQuery.data?.locations || byQuery.data?.data || [];
  add({
    id: 'DOC.LOC.query',
    rule: 'GET locations?query=DEL → 200 + airport items',
    how: 'GET /v1/airportServices/cabs/locations',
    actual: `HTTP ${byQuery.status} n=${list.length} sample=${list[0]?.airportCode || list[0]?.name || '-'}`,
    status: byQuery.status === 200 && list.length > 0 ? 'PASS' : 'BUG',
  });
  if (list[0]) {
    const need = ['name', 'city', 'latitude', 'longitude'];
    const miss = need.filter((k) => list[0][k] == null);
    add({
      id: 'DOC.LOC.shape',
      rule: 'locations item has name/city/latitude/longitude',
      how: 'doc Cab Airports Locations',
      actual: miss.length ? `missing ${miss.join(',')}` : 'ok',
      status: miss.length ? 'BUG' : 'PASS',
    });
  }

  const byLatLng = await client.request({
    method: 'GET',
    path: '/v1/airportServices/cabs/locations',
    query: { ...CAB_QUERY, latitude: 28.5562, longitude: 77.1000 },
    correlation: true,
  });
  const list2 = Array.isArray(byLatLng.data)
    ? byLatLng.data
    : byLatLng.data?.locations || byLatLng.data?.data || [];
  add({
    id: 'DOC.LOC.latlng',
    rule: 'GET locations?latitude&longitude → 200 + items',
    how: 'doc Lookup Modes (lat/lng)',
    actual: `HTTP ${byLatLng.status} n=${list2.length}`,
    status: byLatLng.status === 200 && list2.length > 0 ? 'PASS' : 'BUG',
  });
}

// ---------------------------------------------------------------------------
// 2. Search validations (journey types / airportCode / rental / lead time)
// ---------------------------------------------------------------------------
{
  const airportBase = buildAirportSearchBody(futurePickupDatetime(10));
  const rentalBase = buildRentalSearchBody(futurePickupDatetime(11));
  const outBase = buildOutstationSearchBody(futurePickupDatetime(12));

  const cases = [
    {
      id: 'DOC.SR.badJourney',
      rule: 'invalid journeyType rejected',
      body: { ...airportBase, journeyType: 'BUS' },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.badTravel',
      rule: 'invalid travelType rejected',
      body: { ...airportBase, travelType: 'SIDEWAYS' },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.airportNoCode',
      rule: 'AIRPORT without airportCode rejected',
      body: (() => {
        const b = { ...airportBase };
        delete b.airportCode;
        return b;
      })(),
      expect: '4xx',
    },
    {
      id: 'DOC.SR.pastPickup',
      rule: 'past pickupDatetime rejected',
      body: { ...airportBase, pickupDatetime: '2020-01-01T10:00:00Z' },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.badCoords',
      rule: 'invalid latitude rejected',
      body: { ...airportBase, pickup: { ...airportBase.pickup, latitude: 999 } },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.rentalDiffDrop',
      rule: 'RENTAL drop ≠ pickup rejected (doc: identical)',
      body: {
        ...rentalBase,
        drop: punePoint('Viman Nagar, Pune', 18.5679, 73.9143),
      },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.rentalBadPackage',
      rule: 'RENTAL non-package distance/duration rejected',
      body: { ...rentalBase, distanceKm: 25, durationMin: 90 },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.rentalOkPackage40',
      rule: 'RENTAL package 4h/40km accepted',
      body: { ...rentalBase, distanceKm: 40, durationMin: 240 },
      expect: '200+cabs',
    },
    {
      id: 'DOC.SR.outSameCity',
      rule: 'OUTSTATION same-city (doc says different city) — observe',
      body: outBase, // helpers use same-city Pune
      expect: 'observe',
    },
    {
      id: 'DOC.SR.outDiffCity',
      rule: 'OUTSTATION different city (Pune→Mumbai) accepted',
      body: {
        ...outBase,
        pickup: punePoint('Keshav Nagar, Pune', 18.5518, 73.9467),
        drop: mumbaiPoint(),
        distanceKm: 150,
        durationMin: 180,
      },
      expect: '200+cabs',
    },
    {
      id: 'DOC.SR.leadAirportDep',
      rule: 'AIRPORT DEPARTURE < 2h lead rejected',
      body: { ...buildAirportSearchBody(pickupIn(1)), travelType: 'DEPARTURE' },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.leadAirportArr',
      rule: 'AIRPORT ARRIVAL < 20min lead rejected',
      body: {
        ...buildAirportSearchBody(pickupIn(0.1)),
        travelType: 'ARRIVAL',
        pickup: {
          name: 'IGI Airport-T1',
          city: 'Delhi',
          latitude: 28.5588,
          longitude: 77.0814,
        },
        drop: {
          name: 'Vasant Kunj, Delhi',
          city: 'Delhi',
          latitude: 28.5201,
          longitude: 77.1591,
        },
      },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.leadOutstation',
      rule: 'OUTSTATION < 2h lead rejected',
      body: {
        ...buildOutstationSearchBody(pickupIn(1)),
        pickup: punePoint('Keshav Nagar, Pune', 18.5518, 73.9467),
        drop: mumbaiPoint(),
        distanceKm: 150,
        durationMin: 180,
      },
      expect: '4xx',
    },
    {
      id: 'DOC.SR.leadRental',
      rule: 'RENTAL < 2h lead rejected',
      body: buildRentalSearchBody(pickupIn(1)),
      expect: '4xx',
    },
  ];

  for (const c of cases) {
    const res = await cab.search(c.body);
    const n = res.data?.cabs?.length || 0;
    const actual = `HTTP ${res.status} code=${codeOf(res) || 'none'} cabs=${n}`;
    let status = 'NOT TESTED';
    if (c.expect === '4xx') {
      status = expect4xx(res) ? 'PASS' : 'BUG';
    } else if (c.expect === '200+cabs') {
      status = res.status === 200 && n > 0 ? 'PASS' : 'BUG';
    } else if (c.expect === 'observe') {
      // Doc says different city; same-city behaviour is informational
      status = res.status === 200 && n > 0 ? 'NOTE' : expect4xx(res) ? 'NOTE' : 'BUG';
    }
    add({
      id: c.id,
      rule: c.rule,
      how: 'POST /v1/airportServices/cabs/search',
      actual,
      status,
      error: res.data?.error || null,
    });
    console.log(c.id, status, actual);
  }
}

// ---------------------------------------------------------------------------
// 3. Full workflow per journey type (doc steps 3–9)
// ---------------------------------------------------------------------------
async function runFlow(label, searchBody, { expectAirportCode } = {}) {
  const out = { label, steps: {} };
  console.log('\n=== FLOW', label);

  const search = await cab.search(searchBody);
  out.steps.search = { http: search.status, cabs: search.data?.cabs?.length || 0 };
  add({
    id: `${label}.search`,
    rule: `${label} search → 200 + cabs[]`,
    how: 'POST search',
    actual: `HTTP ${search.status} cabs=${out.steps.search.cabs}`,
    status: search.status === 200 && out.steps.search.cabs > 0 ? 'PASS' : 'BUG',
  });
  if (!out.steps.search.cabs) {
    books.push(out);
    return out;
  }

  const selected = pickCab(search.data.cabs);
  // priceDetail contract (docs/Postman — not `price`)
  const hasPriceDetail =
    selected?.priceDetail?.totalAmount != null && selected?.priceDetail?.currency;
  const hasLegacyPrice = selected?.price != null && selected?.priceDetail == null;
  add({
    id: `${label}.priceDetail`,
    rule: 'search cab uses priceDetail (not legacy price alone)',
    how: 'doc / Postman search response',
    actual: hasPriceDetail
      ? `priceDetail.total=${selected.priceDetail.totalAmount}`
      : hasLegacyPrice
        ? 'legacy price only'
        : 'missing priceDetail',
    status: hasPriceDetail ? 'PASS' : 'BUG',
  });

  const fare = await cab.fare(selected.searchId);
  out.steps.fare = {
    http: fare.status,
    bookingReference: !!fare.data?.bookingReference,
    priceId: !!fare.data?.priceId,
  };
  add({
    id: `${label}.fare`,
    rule: `${label} fare → bookingReference + priceId + priceDetail`,
    how: 'POST /fare',
    actual: `HTTP ${fare.status} br=${!!fare.data?.bookingReference} priceId=${!!fare.data?.priceId} pd=${!!fare.data?.priceDetail}`,
    status:
      fare.status === 200 && fare.data?.bookingReference && fare.data?.priceId && fare.data?.priceDetail
        ? 'PASS'
        : 'BUG',
  });

  const book = await cab.finalizeBooking(
    buildFinalizeBody({
      bookingReference: fare.data.bookingReference,
      priceId: fare.data.priceId,
    }),
  );
  const br = book.data?.bookingRefId || book.data?.bookingReferenceId;
  out.steps.finalize = { http: book.status, br, status: book.data?.status };
  add({
    id: `${label}.finalize`,
    rule: `${label} finalize → BR prefix + Pending/Confirmed`,
    how: 'POST finalize-booking',
    actual: `HTTP ${book.status} br=${br || 'none'} status=${book.data?.status}`,
    status: book.status === 200 && /^BR/.test(String(br || '')) ? 'PASS' : 'BUG',
  });
  if (!br) {
    books.push(out);
    return out;
  }

  let st = await cab.getBookingStatus(br);
  for (let i = 0; i < 16 && !/confirm|fail|cancel/i.test(String(st.data?.status || '')); i++) {
    await sleep(2000);
    st = await cab.getBookingStatus(br);
  }
  out.steps.status = { http: st.status, status: st.data?.status };
  add({
    id: `${label}.status`,
    rule: `${label} status reaches Confirmed`,
    how: 'GET …/{BR}/status',
    actual: `HTTP ${st.status} status=${st.data?.status}`,
    status: /confirm/i.test(String(st.data?.status || '')) ? 'PASS' : 'BUG',
  });

  const d = st.data?.details || {};
  const ac = d.airportCode;
  if (expectAirportCode === true) {
    add({
      id: `${label}.airportCode`,
      rule: 'AIRPORT status.details.airportCode present',
      how: 'doc status sample',
      actual: String(ac ?? 'null'),
      status: ac ? 'PASS' : 'BUG',
    });
  } else if (expectAirportCode === false) {
    add({
      id: `${label}.airportCode`,
      rule: 'NON-AIRPORT status.details.airportCode null/empty (doc: no airport leg)',
      how: 'doc Journey types',
      actual: ac === undefined ? 'undefined' : ac === null ? 'null' : String(ac),
      status: !ac ? 'PASS' : 'BUG',
    });
  }

  const det = await client.request({
    method: 'GET',
    path: `/v1/airportServices/cabs/booking/${br}`,
    query: CAB_QUERY,
    correlation: true,
  });
  out.steps.details = { http: det.status };
  add({
    id: `${label}.details`,
    rule: `${label} GET booking details → 200`,
    how: 'GET /booking/{BR}',
    actual: `HTTP ${det.status} hasDetails=${!!det.data?.details}`,
    status: det.status === 200 && det.data?.details ? 'PASS' : 'BUG',
  });

  // Doc step 7: singular /cab/tracking/ ; AGENTS notes live often /cabs/
  const trackPlural = await client.request({
    method: 'GET',
    path: `/v1/airportServices/cabs/tracking/${br}/location`,
    query: CAB_QUERY,
    correlation: true,
  });
  const trackSingular = await client.request({
    method: 'GET',
    path: `/v1/airportServices/cab/tracking/${br}/location`,
    query: CAB_QUERY,
    correlation: true,
  });
  out.steps.tracking = { plural: trackPlural.status, singular: trackSingular.status };
  add({
    id: `${label}.tracking.plural`,
    rule: 'tracking via /cabs/tracking/ (live path)',
    how: 'GET /cabs/tracking/{BR}/location',
    actual: `HTTP ${trackPlural.status}`,
    status: trackPlural.status === 200 ? 'PASS' : 'BUG',
  });
  add({
    id: `${label}.tracking.singular`,
    rule: 'tracking via /cab/tracking/ (doc path)',
    how: 'GET /cab/tracking/{BR}/location',
    actual: `HTTP ${trackSingular.status} code=${codeOf(trackSingular) || 'none'}`,
    status: trackSingular.status === 200 ? 'PASS' : trackSingular.status === 404 ? 'BUG' : 'NOTE',
  });

  const hist = await client.request({
    method: 'GET',
    path: '/v1/airportServices/cabs/booking/history',
    query: { ...CAB_QUERY, page: 0, perPage: 10 },
    correlation: true,
  });
  out.steps.history = { http: hist.status };
  add({
    id: `${label}.history`,
    rule: `${label} booking history → 200`,
    how: 'GET /booking/history',
    actual: `HTTP ${hist.status} bookings=${hist.data?.bookings?.length ?? 0}`,
    status: hist.status === 200 ? 'PASS' : 'BUG',
  });

  if (/confirm/i.test(String(st.data?.status || ''))) {
    await sleep(SETTLE_MS);
    const cancel = await client.request({
      method: 'POST',
      path: `/v1/airportServices/cabs/bookings/${br}/cancel`,
      query: CAB_QUERY,
      partnerKey: client.partnerKey,
      body: {
        cancelledBy: 'USER',
        cancellationReason: 'Docs compliance retest — cancel',
      },
    });
    await sleep(1500);
    const after = await cab.getBookingStatus(br);
    const result = cancel.data?.result || {};
    const cancelled =
      /cancel/i.test(String(after.data?.status || '')) ||
      /cancel/i.test(String(result.bookingStatus || ''));
    out.steps.cancel = {
      http: cancel.status,
      cancelled,
      statusAfter: after.data?.status,
      penaltyAmount: result.penaltyAmount,
      refundAmount: result.refundAmount,
      totalPrice: result.totalPrice,
    };
    add({
      id: `${label}.cancel`,
      rule: `${label} POST cancel → CANCELLED`,
      how: 'POST /bookings/{BR}/cancel',
      actual: cancelled
        ? `CANCELLED http=${cancel.status}`
        : `http=${cancel.status} code=${codeOf(cancel)} after=${after.data?.status}`,
      status: cancelled ? 'PASS' : 'BUG',
    });
    if (cancelled && result.totalPrice != null) {
      const expected = Number(result.totalPrice) - Number(result.penaltyAmount || 0);
      const refund = Number(result.refundAmount);
      add({
        id: `${label}.cancel.math`,
        rule: 'refundAmount = totalPrice − penaltyAmount (doc)',
        how: 'cancel result',
        actual: `total=${result.totalPrice} penalty=${result.penaltyAmount} refund=${result.refundAmount} expected=${expected}`,
        status: Math.abs(expected - refund) <= 0.05 ? 'PASS' : 'BUG',
      });
    }
  }

  books.push(out);
  console.log(label, 'done', out.steps);
  return out;
}

const ONLY = (process.env.CAB_ONLY || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function safeFlow(label, body, opts) {
  if (ONLY.length && !ONLY.includes(label)) {
    console.log('skip', label);
    return;
  }
  try {
    await runFlow(label, body, opts);
  } catch (e) {
    add({
      id: `${label}.EX`,
      rule: `${label} flow threw`,
      how: 'E2E',
      actual: String(e?.cause?.code || e?.message || e),
      status: 'BUG',
    });
    console.error(label, 'threw', e?.message || e);
  }
}

await safeFlow('AIRPORT_DEP', buildAirportSearchBody(futurePickupDatetime(13)), {
  expectAirportCode: true,
});
await safeFlow(
  'AIRPORT_ARR',
  {
    ...buildAirportSearchBody(futurePickupDatetime(14)),
    travelType: 'ARRIVAL',
    pickup: {
      name: 'IGI Airport-T1',
      city: 'Delhi',
      latitude: 28.5588,
      longitude: 77.0814,
    },
    drop: {
      name: 'Vasant Kunj, Delhi',
      city: 'Delhi',
      latitude: 28.5201,
      longitude: 77.1591,
    },
  },
  { expectAirportCode: true },
);
await safeFlow(
  'OUTSTATION',
  {
    ...buildOutstationSearchBody(futurePickupDatetime(15)),
    pickup: punePoint('Keshav Nagar, Pune', 18.5518, 73.9467),
    drop: mumbaiPoint(),
    distanceKm: 150,
    durationMin: 180,
  },
  { expectAirportCode: false },
);
await safeFlow('RENTAL', buildRentalSearchBody(futurePickupDatetime(16)), {
  expectAirportCode: false,
});

// Fare / finalize negatives
{
  const emptyFare = await cab.fare('');
  add({
    id: 'DOC.FR.empty',
    rule: 'fare empty searchId → 4xx',
    how: 'POST /fare',
    actual: `HTTP ${emptyFare.status} code=${codeOf(emptyFare) || 'none'}`,
    status: expect4xx(emptyFare) ? 'PASS' : 'BUG',
  });
  const badFin = await cab.finalizeBooking({ bookingReference: 'bad', priceId: 'bad' });
  add({
    id: 'DOC.FB.bad',
    rule: 'finalize bad refs → 4xx (no BR)',
    how: 'POST finalize-booking',
    actual: `HTTP ${badFin.status} code=${codeOf(badFin) || 'none'} br=${badFin.data?.bookingRefId || 'none'}`,
    status: expect4xx(badFin) && !badFin.data?.bookingRefId ? 'PASS' : 'BUG',
  });
}

const summary = {
  PASS: rows.filter((r) => r.status === 'PASS').length,
  BUG: rows.filter((r) => r.status === 'BUG').length,
  NOTE: rows.filter((r) => r.status === 'NOTE').length,
  'NOT TESTED': rows.filter((r) => r.status === 'NOT TESTED').length,
};

const report = {
  ranAt: new Date().toISOString(),
  baseUrl: BASE,
  doc: 'https://api-docs.travelvip.ai/#tag/Cabs',
  summary,
  bugs: rows.filter((r) => r.status === 'BUG'),
  notes: rows.filter((r) => r.status === 'NOTE'),
  books,
  rows,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log('\n=== SUMMARY ===', summary);
console.log('BUGS', report.bugs.map((b) => `${b.id}: ${b.actual}`).join('\n') || '(none)');
console.log('Wrote', OUT);
process.exitCode = summary.BUG > 0 ? 1 : 0;
