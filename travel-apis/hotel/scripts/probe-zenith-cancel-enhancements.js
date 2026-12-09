/**
 * Zenith hotel cancel enhancements (2026-12-08)
 * 1) After check-in: cancel + penalty → BOOKING_NOT_CANCELLABLE
 * 2) Supplier refuse cancel → Cancellation Requested (not Failed)
 *
 *   $env:BASE_URL='https://zenith-api.travelvip.ai'
 *   $env:ALLOW_BOOK='true'
 *   node travel-apis/hotel/scripts/probe-zenith-cancel-enhancements.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { config } from '../../../shared/config/env.js';
import { HotelService } from '../src/service.js';
import {
  buildSearchBody,
  extractBookingContext,
  extractRequestId,
  isPrebookSuccess,
} from '../src/helpers.js';
import { createRequestId } from '../../../shared/lib/signature.js';
import { sleep } from '../../../shared/lib/testUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.BASE_URL || 'https://zenith-api.travelvip.ai').replace(/\/$/, '');
const OUT = path.join(__dirname, '..', 'reports', 'zenith-cancel-enhancements');
fs.mkdirSync(OUT, { recursive: true });

const CALLBACK_PID = process.env.CALLBACK_PID || 'smt';
const CALLBACK_KEY = process.env.CALLBACK_KEY || 'palsgcvgscvvs';
const VALID_PAN = { panCardNumber: 'EUIPB1672M', panCardName: 'Rohan Bhagat' };

function brief(d, n = 500) {
  try { return JSON.stringify(d).slice(0, n); } catch { return String(d).slice(0, n); }
}

async function sendCallback(bookingId, status) {
  const q = new URLSearchParams({
    bookingId: String(bookingId),
    pid: CALLBACK_PID,
    key: CALLBACK_KEY,
  });
  const body = {
    status,
    ClientReferenceId: `TEST${Date.now()}`,
    ConfirmationNumber: `CNF${Date.now()}`,
    message: 'test',
  };
  const r = await fetch(`${BASE}/api/v1/hotels/updateHotelBooking?${q}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Request-Id': createRequestId() },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data, message: data?.message || brief(data, 120) };
}

async function walletAvailable(accessToken) {
  const res = await fetch(`${BASE}/v1/wallet/activity?page=1`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  return data?.summary?.available ?? data?.summary?.cashBalance ?? null;
}

function buildFinalizeBody({ prebook, details, searchBody, bookingCode, requestId, tag }) {
  return {
    bookingContext: extractBookingContext(prebook.data) || extractBookingContext(details.data),
    bookingCode,
    requestId,
    checkin: searchBody.checkin,
    checkout: searchBody.checkout,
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
      email: `zenith.cancel.${Date.now()}.${tag}@travelvip.ai`,
      countryCode: '+91',
      mobile: config.hotel.contactMobile || '9921862715',
      panCardNumber: VALID_PAN.panCardNumber,
      panCardName: VALID_PAN.panCardName,
    },
  };
}

async function findAndBook(hotel, {
  preferNonRefundable = false,
  preferFreeCancel = false,
  checkinDays = 21,
  nights = 1,
  entityIds = ['39627872', '39657625', '2869073'],
  tag = 'x',
} = {}) {
  for (const entityId of entityIds) {
    for (const d of [checkinDays, checkinDays + 1, checkinDays + 3, checkinDays + 7]) {
      for (const n of [nights, nights === 1 ? 2 : 1]) {
        const searchBody = buildSearchBody({
          entityId,
          checkinDays: d,
          nights: n,
          rooms: [{ adults: 1, children: 0, childrenAges: [] }],
        });
        const search = await hotel.search(searchBody);
        if (!search.ok) continue;
        const details = await hotel.getDetails(searchBody);
        if (!details.ok) continue;
        const requestId = extractRequestId(details.data) || extractRequestId(search.data);
        let rooms = (details.data?.results?.[0]?.rooms || []).filter((r) => r?.bookingCode);
        if (!requestId || !rooms.length) continue;

        const rank = (room) => {
          const text = JSON.stringify(room).toLowerCase();
          const free = room?.isFreeCancellation === true
            || /free cancellation|fully refundable/.test(text)
            || Number(room?.cancellationCharge ?? 1) === 0;
          const nonRef = room?.isFreeCancellation === false
            || /non[- ]?refundable/.test(text);
          if (preferNonRefundable) return nonRef ? 0 : 1;
          if (preferFreeCancel) return free ? 0 : 1;
          return 0;
        };
        rooms = [...rooms].sort((a, b) => rank(a) - rank(b));

        for (const room of rooms.slice(0, 8)) {
          const prebook = await hotel.prebook({ bookingCode: room.bookingCode, requestId });
          if (!isPrebookSuccess(prebook)) continue;
          const body = buildFinalizeBody({
            prebook,
            details,
            searchBody,
            bookingCode: room.bookingCode,
            requestId: extractRequestId(prebook.data) || requestId,
            tag,
          });
          const finalize = await hotel.finalizeBooking(body);
          const br = finalize.data?.bookingRefId || finalize.data?.bookingReferenceId || null;
          if (!br) {
            console.log('  finalize fail', finalize.status, brief(finalize.data, 180));
            continue;
          }
          return {
            br,
            status: finalize.data?.status,
            checkin: searchBody.checkin,
            checkout: searchBody.checkout,
            entityId,
            room,
            hotelName: prebook.data?.results?.[0]?.name || details.data?.results?.[0]?.name,
            finalize,
          };
        }
      }
    }
  }
  return null;
}

async function confirmViaCallback(hotel, br) {
  let st = await hotel.getBookingStatus(br);
  if (/Confirmed/i.test(String(st.data?.status || ''))) return st.data;
  const cb = await sendCallback(br, 'CONFIRMED');
  console.log('  callback', cb.status, cb.message);
  for (let i = 0; i < 12; i += 1) {
    st = await hotel.getBookingStatus(br);
    console.log(`  poll ${i + 1}: ${st.data?.status}`);
    if (/Confirmed|Failed|Cancelled/i.test(String(st.data?.status || ''))) return st.data;
    await sleep(2500);
  }
  return st.data;
}

async function cancelGetAndPost(hotel, br) {
  const getRes = await hotel.cancelBooking(br);
  // Spec note says POST — also probe POST in case method changed.
  let postRes = null;
  try {
    postRes = await hotel.client.request({
      method: 'POST',
      path: `/v1/hotels/bookings/${br}/cancel`,
      query: { pid: 'vgm', clientCode: 'default-smt', platform: 'web', lang: 'en', currency: 'INR' },
      correlation: true,
      partnerKey: hotel.client.partnerKey,
      body: {},
    });
  } catch (e) {
    postRes = { status: 0, data: { error: String(e.message || e) } };
  }
  return { getRes, postRes };
}

function cancellationRequestOf(data) {
  return data?.cancellationRequest
    || data?.data?.cancellationRequest
    || data?.result?.cancellationRequest
    || null;
}

function scoreAfterCheckin(res, label) {
  const code = res?.data?.error?.code;
  const msg = String(res?.data?.error?.message || '');
  const details = res?.data?.error?.details;
  const hasCurrent = /currentStatus/i.test(brief(res?.data));
  const hasCheckin = /checkinAt/i.test(brief(res?.data));
  const okHttp = res?.status === 400;
  const okCode = code === 'BOOKING_NOT_CANCELLABLE';
  const okMsg = /cannot be cancelled after check-in/i.test(msg);
  return {
    label,
    status: okHttp && okCode ? 'PASS' : (res?.status >= 500 ? 'BUG' : 'BUG'),
    http: res?.status,
    code,
    message: msg,
    hasCurrentStatus: hasCurrent,
    hasCheckinAt: hasCheckin,
    details,
    body: brief(res?.data, 600),
    note: !(okHttp && okCode)
      ? `expected HTTP 400 BOOKING_NOT_CANCELLABLE; got HTTP ${res?.status} ${code || ''}`
      : (!okMsg || !hasCurrent || !hasCheckin
        ? 'code OK; check message/currentStatus/checkinAt fields'
        : 'ok'),
  };
}

async function findPastCheckinConfirmed(hotel) {
  const hist = await hotel.bookingHistory(0, 50);
  const rows = hist.data?.results || hist.data?.data || hist.data?.bookings || [];
  const today = new Date().toISOString().slice(0, 10);
  const hits = [];
  for (const row of rows) {
    const br = row.bookingRefId || row.bookingReferenceId || row.bookingId;
    const status = row.status || row.bookingStatus;
    const checkin = String(row.checkin || row.checkIn || row.checkinDate || '').slice(0, 10);
    if (!br || !/Confirmed/i.test(String(status || ''))) continue;
    if (checkin && checkin <= today) {
      hits.push({ br, status, checkin, source: 'history' });
    }
  }
  return hits;
}

async function main() {
  console.log('Base:', BASE);
  process.env.BASE_URL = BASE;
  clearSession();
  const { client, accessToken } = await authenticate(true);
  const hotel = new HotelService(client);
  const results = {};
  const bal0 = await walletAvailable(accessToken);

  // ---------- Enhancement 1: after check-in blocked ----------
  console.log('\n======== E1 after check-in: cancel + penalty blocked ========');
  {
    let fixture = null;
    const past = await findPastCheckinConfirmed(hotel);
    console.log('history past/today Confirmed hits:', past.length);
    if (past[0]) {
      fixture = past[0];
      console.log('using history BR', fixture.br, fixture.checkin);
    }

    // Prefer a booking we create with check-in = today (after typical check-in time).
    if (!fixture) {
      console.log('booking check-in=today (+0)...');
      const booked = await findAndBook(hotel, {
        checkinDays: 0,
        nights: 1,
        preferFreeCancel: true,
        tag: 'e1today',
      });
      if (booked?.br) {
        const conf = await confirmViaCallback(hotel, booked.br);
        fixture = {
          br: booked.br,
          status: conf?.status,
          checkin: booked.checkin,
          source: 'created-today',
          hotelName: booked.hotelName,
        };
      }
    }

    // Fallback: check-in yesterday if API allows finalize (often rejected).
    if (!fixture || !/Confirmed/i.test(String(fixture.status || ''))) {
      console.log('trying check-in = yesterday via forced past date search (may fail)...');
      // If today book stayed Pending/Failed, still try cancel if Confirmed from history.
    }

    if (!fixture?.br) {
      results.E1_CANCEL = { status: 'NOT TESTED', note: 'no Confirmed past/today check-in BR' };
      results.E1_PENALTY = { status: 'NOT TESTED', note: 'no fixture' };
      results.E1_STATUS = { status: 'NOT TESTED', note: 'no fixture' };
    } else {
      // Ensure Confirmed
      if (!/Confirmed/i.test(String(fixture.status || ''))) {
        const conf = await confirmViaCallback(hotel, fixture.br);
        fixture.status = conf?.status;
      }
      console.log('fixture', fixture);

      const before = await hotel.getBookingDetail(fixture.br);
      const balBefore = await walletAvailable(accessToken);
      const penalty = await hotel.penaltyCheck(fixture.br);
      console.log('penalty', penalty.status, brief(penalty.data, 280));
      results.E1_PENALTY = scoreAfterCheckin(penalty, 'penalty-check');
      if (penalty.status === 200 && !penalty.data?.error?.code) {
        results.E1_PENALTY.status = 'BUG';
        results.E1_PENALTY.note = 'penalty accepted after check-in (expected BOOKING_NOT_CANCELLABLE)';
      }

      const { getRes, postRes } = await cancelGetAndPost(hotel, fixture.br);
      console.log('cancel GET', getRes.status, brief(getRes.data, 280));
      console.log('cancel POST', postRes?.status, brief(postRes?.data, 200));
      results.E1_CANCEL_GET = scoreAfterCheckin(getRes, 'cancel-GET');
      // POST: pass if same contract, or NOT TESTED if method not supported (404/405)
      if ([404, 405].includes(postRes?.status)) {
        results.E1_CANCEL_POST = {
          status: 'NOT TESTED',
          note: `POST cancel HTTP ${postRes.status} (hotel cancel is GET on this host)`,
          http: postRes.status,
          body: brief(postRes.data, 200),
        };
      } else {
        results.E1_CANCEL_POST = scoreAfterCheckin(postRes, 'cancel-POST');
      }

      await sleep(2000);
      const after = await hotel.getBookingDetail(fixture.br);
      const balAfter = await walletAvailable(accessToken);
      const cr = cancellationRequestOf(after.data);
      const stillConfirmed = /Confirmed/i.test(String(after.data?.status || ''));
      const noCr = !cr || /none|null/i.test(String(cr?.status || 'none'));
      const noRefund = balBefore == null || balAfter == null || Math.abs(Number(balAfter) - Number(balBefore)) < 1;
      results.E1_STATUS = {
        status: stillConfirmed && noRefund ? 'PASS' : 'BUG',
        br: fixture.br,
        checkin: fixture.checkin || before.data?.checkin || before.data?.checkIn,
        beforeStatus: before.data?.status,
        afterStatus: after.data?.status,
        cancellationRequest: cr,
        walletBefore: balBefore,
        walletAfter: balAfter,
        stillConfirmed,
        noRefund,
        note: stillConfirmed
          ? (noRefund ? 'stays Confirmed, no wallet refund' : 'Confirmed but wallet moved')
          : `expected Confirmed, got ${after.data?.status}`,
        detailSnippet: brief(after.data, 400),
      };

      // Prefer GET as the primary cancel assertion for the enhancement row
      results.E1_CANCEL = results.E1_CANCEL_GET;
    }
  }

  // ---------- Enhancement 2: supplier refuse → Cancellation Requested ----------
  console.log('\n======== E2 non-refundable cancel → Cancellation Requested ========');
  {
    const booked = await findAndBook(hotel, {
      preferNonRefundable: true,
      checkinDays: 30,
      nights: 1,
      tag: 'e2nonref',
    });
    if (!booked?.br) {
      results.E2 = { status: 'NOT TESTED', note: 'could not book non-refundable future stay' };
    } else {
      console.log('booked', booked.br, booked.checkin, booked.hotelName);
      const conf = await confirmViaCallback(hotel, booked.br);
      if (!/Confirmed/i.test(String(conf?.status || ''))) {
        results.E2 = {
          status: 'NOT TESTED',
          note: `could not confirm BR (status=${conf?.status})`,
          br: booked.br,
        };
      } else {
        const balBefore = await walletAvailable(accessToken);
        const penalty = await hotel.penaltyCheck(booked.br);
        console.log('penalty', penalty.status, brief(penalty.data, 280));
        const { getRes, postRes } = await cancelGetAndPost(hotel, booked.br);
        console.log('cancel GET', getRes.status, brief(getRes.data, 400));
        console.log('cancel POST', postRes?.status, brief(postRes?.data, 200));

        await sleep(3000);
        const after = await hotel.getBookingDetail(booked.br);
        const balAfter = await walletAvailable(accessToken);
        const cr = cancellationRequestOf(getRes.data)
          || cancellationRequestOf(after.data);
        const crStatus = String(cr?.status || cr?.cancellationStatus || '');
        const refundStatus = String(cr?.refundStatus || after.data?.refundStatus || '');
        const bookingStatus = String(after.data?.status || '');
        const isRequested = /Cancellation Requested/i.test(crStatus)
          || /Cancellation Requested/i.test(brief(getRes.data));
        const isFailed = /Cancellation Failed/i.test(crStatus)
          || /Cancellation Failed/i.test(brief(getRes.data))
          || /FAILED/i.test(refundStatus);
        const stillConfirmed = /Confirmed/i.test(bookingStatus);
        const noRefund = balBefore == null || balAfter == null
          || Math.abs(Number(balAfter) - Number(balBefore)) < 1;

        let status = 'BUG';
        let note = '';
        if (!getRes.ok && getRes.status >= 400) {
          // If supplier path not hit because of early reject, classify carefully
          if (getRes.data?.error?.code === 'BOOKING_NOT_CANCELLABLE') {
            status = 'NOT TESTED';
            note = 'got BOOKING_NOT_CANCELLABLE — check-in/time blocked this fixture';
          } else {
            status = 'BUG';
            note = `cancel HTTP ${getRes.status} ${getRes.data?.error?.code || ''}; expected success + Cancellation Requested`;
          }
        } else if (isRequested && stillConfirmed && !isFailed && noRefund) {
          status = 'PASS';
          note = 'Cancellation Requested; booking Confirmed; no refund';
        } else if (isFailed) {
          status = 'BUG';
          note = `still Cancellation Failed / refundStatus=${refundStatus}`;
        } else {
          status = 'BUG';
          note = `got crStatus=${crStatus || 'n/a'} booking=${bookingStatus}; expected Cancellation Requested`;
        }

        results.E2 = {
          status,
          br: booked.br,
          checkin: booked.checkin,
          hotel: booked.hotelName,
          cancelHttp: getRes.status,
          cancelBody: brief(getRes.data, 500),
          postCancelHttp: postRes?.status,
          penaltyHttp: penalty.status,
          penaltyBody: brief(penalty.data, 240),
          bookingStatus,
          cancellationRequest: cr,
          crStatus,
          refundStatus,
          walletBefore: balBefore,
          walletAfter: balAfter,
          note,
        };
        results.E2_POST = [404, 405].includes(postRes?.status)
          ? { status: 'NOT TESTED', note: `POST cancel HTTP ${postRes.status}` }
          : { status: 'CHECK', http: postRes?.status, body: brief(postRes?.data, 240) };
      }
    }
  }

  const flat = { ...results };
  const counts = { PASS: 0, BUG: 0, CHECK: 0, 'NOT TESTED': 0 };
  for (const [k, v] of Object.entries(flat)) {
    if (!v?.status) continue;
    counts[v.status] = (counts[v.status] || 0) + 1;
  }

  const report = {
    at: new Date().toISOString(),
    baseUrl: BASE,
    walletStart: bal0,
    results,
    counts,
  };
  fs.writeFileSync(path.join(OUT, 'latest.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT, `run-${Date.now()}.json`), JSON.stringify(report, null, 2));

  let md = '# Zenith hotel cancel enhancements\n\n';
  md += `**Base:** \`${BASE}\`  \n**At:** ${report.at}\n\n`;
  md += `## Counts\n\n| PASS | BUG | CHECK | NOT TESTED |\n|---:|---:|---:|---:|\n| ${counts.PASS || 0} | ${counts.BUG || 0} | ${counts.CHECK || 0} | ${counts['NOT TESTED'] || 0} |\n\n`;
  md += '| Rule | How tested | Status | Evidence |\n|---|---|---|---|\n';
  for (const [k, v] of Object.entries(results)) {
    md += `| ${k} | zenith live | **${v.status}** | ${(v.note || v.br || '').toString().replace(/\|/g, '/').slice(0, 120)} |\n`;
  }
  md += '\n### Raw\n\nSee `latest.json` for full bodies.\n';
  fs.writeFileSync(path.join(OUT, 'REPORT.md'), md);

  console.log('\n========== SUMMARY ==========');
  for (const [k, v] of Object.entries(results)) {
    console.log(`${k}\t${v.status}\t${v.br || '-'}\t${(v.note || v.code || '').toString().slice(0, 100)}`);
  }
  console.log('Counts', counts);
  console.log('Report', path.join(OUT, 'REPORT.md'));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
