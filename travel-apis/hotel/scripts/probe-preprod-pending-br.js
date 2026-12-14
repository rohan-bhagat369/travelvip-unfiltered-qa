/**
 * Preprod-edge Pending BR — ENG-902 A1.5 then A1.1
 *   BASE_URL=https://preprod-edge-api.travelvip.ai
 *   PARTNER_ID=vgm PARTNER_SECRET=... TIER_ID=19597201 SIGNING_KEY=...
 *   BR=BR... node travel-apis/hotel/scripts/probe-preprod-pending-br.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { HotelService } from '../src/service.js';
import { createRequestId } from '../../../shared/lib/signature.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.BASE_URL || 'https://preprod-edge-api.travelvip.ai').replace(/\/$/, '');
const BR = process.env.BR || 'BR1796974470775460';
const CALLBACK_PID = process.env.CALLBACK_PID || 'smt';
const CALLBACK_KEY = process.env.CALLBACK_KEY || 'palsgcvgscvvs';
const OUT_DIR = path.join(__dirname, '..', 'reports', 'preprod-edge-eng902');
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const brief = (d, n = 280) => {
  try {
    return JSON.stringify(d).slice(0, n);
  } catch {
    return String(d);
  }
};

async function sendCallback(bookingId, status, extra = {}) {
  const q = new URLSearchParams({ bookingId: String(bookingId), pid: CALLBACK_PID, key: CALLBACK_KEY });
  const body = {
    status,
    ClientReferenceId: extra.ClientReferenceId || `TEST${Date.now()}`,
    ConfirmationNumber: extra.ConfirmationNumber || `CNF${Date.now()}`,
    message: extra.message || 'test',
    ...extra.body,
  };
  if (status === '' || status == null) delete body.status;
  const r = await fetch(`${BASE}/api/v1/hotels/updateHotelBooking?${q}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Request-Id': createRequestId() },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return { http: r.status, data, msg: data?.message || data?.msg || brief(data, 160) };
}

async function walletFeed(accessToken) {
  const r = await fetch(`${BASE}/v1/wallet/activity?page=1`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Request-Id': createRequestId(),
    },
  });
  const data = await r.json().catch(() => ({}));
  return {
    http: r.status,
    available: data?.summary?.available ?? null,
    summary: data?.summary || null,
  };
}

async function findWalletRows(accessToken, br) {
  const hits = [];
  for (let p = 1; p <= 4; p += 1) {
    const r = await fetch(`${BASE}/v1/wallet/activity?page=${p}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
        'X-Request-Id': createRequestId(),
      },
    });
    const data = await r.json().catch(() => ({}));
    for (const a of data.activity || []) {
      const s = JSON.stringify(a);
      if (s.includes(br)) {
        hits.push({
          id: a.id,
          category: a.category,
          amount: a.amount,
          ref: a.reference || a.bookingReference || a.bookingId,
        });
      }
    }
    if (!(data.activity || []).length) break;
  }
  return hits;
}

function statusOf(res) {
  return res?.data?.status || res?.data?.bookingStatus || null;
}

function scoreA15(r, baselineStatus) {
  const ignored = /no change made/i.test(r.callbackMsg || '') || r.unchanged;
  if (ignored && r.after === baselineStatus) return 'PASS';
  if (r.after === baselineStatus) return 'PASS';
  return 'BUG';
}

async function main() {
  clearSession();
  const session = await authenticate(true);
  const hotel = new HotelService(session.client);
  const access = session.accessToken;
  const results = { at: new Date().toISOString(), baseUrl: BASE, br: BR, partner: 'vgm' };

  const st0 = await hotel.getBookingStatus(BR);
  const d0 = st0.data || {};
  results.baseline = {
    http: st0.status,
    status: statusOf(st0),
    confirmationNumber: d0.confirmationNumber || d0.ConfirmationNumber || null,
    hotelName: d0.hotelName || d0.hotel?.name || null,
    raw: brief(d0, 400),
  };
  console.log('baseline', results.baseline.status, brief(d0, 220));

  if (results.baseline.status !== 'Pending') {
    console.log('WARN: expected Pending, got', results.baseline.status);
  }

  const bal0 = await walletFeed(access);
  results.walletBefore = bal0;
  console.log('wallet before', bal0.http, bal0.available);

  const cbEmpty = await sendCallback(BR, '');
  await sleep(1500);
  const stEmpty = await hotel.getBookingStatus(BR);
  results.A1_5_empty = {
    callbackHttp: cbEmpty.http,
    callbackMsg: cbEmpty.msg,
    after: statusOf(stEmpty),
    unchanged: statusOf(stEmpty) === results.baseline.status,
  };
  results.A1_5_empty.status = scoreA15(results.A1_5_empty, results.baseline.status);
  console.log('A1.5 empty', results.A1_5_empty);

  const cbIp = await sendCallback(BR, 'IN_PROGRESS');
  await sleep(1500);
  const stIp = await hotel.getBookingStatus(BR);
  const balIp = await walletFeed(access);
  results.A1_5_IN_PROGRESS = {
    callbackHttp: cbIp.http,
    callbackMsg: cbIp.msg,
    after: statusOf(stIp),
    walletAfter: balIp.available,
    walletDelta:
      bal0.available != null && balIp.available != null
        ? Number((balIp.available - bal0.available).toFixed(2))
        : null,
    unchanged: statusOf(stIp) === results.baseline.status,
  };
  results.A1_5_IN_PROGRESS.status = scoreA15(results.A1_5_IN_PROGRESS, results.baseline.status);
  console.log('A1.5 IN_PROGRESS', results.A1_5_IN_PROGRESS);

  const cnf = `TNHAPI${Date.now().toString().slice(-8)}`;
  const cbConf = await sendCallback(BR, 'CONFIRMED', { ConfirmationNumber: cnf });
  await sleep(2500);
  const stConf = await hotel.getBookingStatus(BR);
  const bal1 = await walletFeed(access);
  const walletRows = await findWalletRows(access, BR);
  results.A1_1 = {
    callbackHttp: cbConf.http,
    callbackMsg: cbConf.msg,
    confirmationSent: cnf,
    after: statusOf(stConf),
    confirmationNumber: stConf.data?.confirmationNumber || stConf.data?.ConfirmationNumber || null,
    walletAfter: bal1.available,
    walletDelta:
      bal0.available != null && bal1.available != null
        ? Number((bal1.available - bal0.available).toFixed(2))
        : null,
    walletRows,
  };
  const a11ok =
    /updated successfully|no change made/i.test(results.A1_1.callbackMsg || '') &&
    results.A1_1.after === 'Confirmed';
  results.A1_1.status = a11ok ? 'PASS' : 'BUG';
  console.log('A1.1', results.A1_1);

  const md = `# Preprod-edge ENG-902 Pending BR — ${BR}

**Base:** ${BASE}  
**Partner:** VGM · tier 19597201  
**BR:** ${BR}  
**At:** ${new Date().toISOString().slice(0, 10)}

| TC | Result | Evidence |
|---|---|---|
| Baseline | INFO | status **${results.baseline.status}** · ${results.baseline.hotelName || ''} |
| A1.5 empty status | **${results.A1_5_empty.status}** | ${results.A1_5_empty.callbackMsg} · after **${results.A1_5_empty.after}** |
| A1.5 IN_PROGRESS | **${results.A1_5_IN_PROGRESS.status}** | ${results.A1_5_IN_PROGRESS.callbackMsg} · after **${results.A1_5_IN_PROGRESS.after}** · walletΔ ${results.A1_5_IN_PROGRESS.walletDelta} |
| A1.1 Pending → CONFIRMED | **${results.A1_1.status}** | ${results.A1_1.callbackMsg} · after **${results.A1_1.after}** · cnf ${results.A1_1.confirmationNumber || results.A1_1.confirmationSent} · walletΔ ${results.A1_1.walletDelta} |

Wallet before available: **${bal0.available}**

Note: A1.2 / A1.3 / A1.4 not run on this BR (A1.1 consumed Pending).

Raw: \`${BR}.json\`
`;

  fs.writeFileSync(path.join(OUT_DIR, `${BR}.json`), JSON.stringify(results, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, `${BR}-REPORT.md`), md);
  console.log('WROTE', path.join(OUT_DIR, `${BR}-REPORT.md`));
  console.log(
    JSON.stringify(
      {
        A15e: results.A1_5_empty.status,
        A15i: results.A1_5_IN_PROGRESS.status,
        A11: results.A1_1.status,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
