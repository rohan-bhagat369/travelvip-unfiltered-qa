/**
 * Retest hotel finalize on Nova with staging .env creds.
 * Usage: node other/_scratch/nova-hotel-book-retest.mjs
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(ROOT, '.env') });

const PARTNER_ID = process.env.PARTNER_ID || 'vgm';
const PARTNER_SECRET = process.env.PARTNER_SECRET;
const SIGNING_KEY = process.env.SIGNING_KEY;
const TIER_ID = Number(process.env.TIER_ID || 10546901);
const NODE = process.env.BASE_URL || 'https://dev-nova-api.travelvip.ai';

if (!PARTNER_SECRET || !SIGNING_KEY) {
  console.error('Missing PARTNER_SECRET / SIGNING_KEY in .env');
  process.exit(1);
}

const PAN = { panCardNumber: 'EUIPB1672M', panCardName: 'Rohan Bhagat' };
const GST = {
  gstNumber: '27AABCT1429B1Z1',
  gstCompanyName: 'TravelVIP Technologies Pvt Ltd',
  gstAddress: 'Office No 401, Tower B, Business Bay, Pune, Maharashtra 411014',
  gstEmailID: 'accounts@travelvip.ai',
  gstMobileNumber: '9921862715',
};

function sign(body, ts) {
  return crypto.createHmac('sha256', SIGNING_KEY).update(`${body || ''}${ts}`).digest('hex');
}
function rid() {
  return `retest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function futureDate(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function brief(d, n = 600) {
  try {
    return JSON.stringify(d).slice(0, n);
  } catch {
    return String(d).slice(0, n);
  }
}

async function call(base, { method = 'GET', path: p, body, authToken, partnerKey, signed = true }) {
  const bodyStr = body == null ? '' : JSON.stringify(body);
  const ts = Math.floor(Date.now() / 1000).toString();
  const headers = {
    'Content-Type': 'application/json',
    'X-Request-Id': rid(),
    'X-Correlation-ID': rid(),
  };
  if (signed) {
    headers['X-Timestamp'] = ts;
    headers['X-Signature'] = sign(bodyStr, ts);
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (partnerKey) headers['X-Partner-Key'] = partnerKey;
  const started = Date.now();
  try {
    const res = await fetch(`${base}${p}`, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : bodyStr || undefined,
      signal: AbortSignal.timeout(180000),
    });
    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { _raw: text.slice(0, 400) };
    }
    return { status: res.status, ms: Date.now() - started, data, ok: res.status >= 200 && res.status < 300 };
  } catch (e) {
    return { status: 0, ms: Date.now() - started, data: { error: { code: 'CLIENT_ERROR', message: String(e.message || e) } }, ok: false };
  }
}

async function authHop(base) {
  const tokenRes = await call(base, {
    method: 'POST',
    path: '/auth/partner/token',
    body: { partner_id: PARTNER_ID, partner_secret: PARTNER_SECRET },
    signed: false,
  });
  const access = tokenRes.data?.access_token;
  const sessionRes = await call(base, {
    method: 'POST',
    path: '/v1/auth/session',
    body: { tierId: TIER_ID },
    partnerKey: access,
    signed: false,
  });
  return {
    ok: sessionRes.ok && !!sessionRes.data?.auth_token,
    access,
    authToken: sessionRes.data?.auth_token,
    tokenStatus: tokenRes.status,
    sessionStatus: sessionRes.status,
    sessionBody: brief(sessionRes.data, 300),
  };
}

function pickBr(data) {
  return (
    data?.bookingRefId ||
    data?.bookingReferenceId ||
    data?.bookingReference ||
    data?.bookingId ||
    data?.data?.bookingRefId ||
    data?.error?.details?.bookingReference ||
    null
  );
}

async function main() {
  console.log('Base:', NODE);
  console.log('Partner:', PARTNER_ID, 'tier:', TIER_ID);
  const auth = await authHop(NODE);
  console.log('Auth:', { tokenStatus: auth.tokenStatus, sessionStatus: auth.sessionStatus, ok: auth.ok });
  if (!auth.ok) {
    console.error('Auth failed:', auth.sessionBody);
    process.exit(1);
  }

  const entityIds = ['357389:IN', '39627872', '2869073', '1288867', '1000002843'];
  let found = null;
  const steps = [];

  for (const entityId of entityIds) {
    for (const days of [25, 32, 40, 18, 50]) {
      const checkin = futureDate(days);
      const checkout = futureDate(days + 1);
      const searchBody = {
        checkin,
        checkout,
        entityId,
        nationality: 'IN',
        type: entityId.includes(':') ? 'CITY' : 'HOTEL',
        rooms: [{ adults: 1, children: 0, childrenAges: [] }],
      };
      const search = await call(NODE, {
        method: 'POST',
        path: '/v1/hotels/search?currency=INR&page=0&perpage=10&lang=en',
        body: searchBody,
        authToken: auth.authToken,
        partnerKey: auth.access,
      });
      steps.push({ step: 'search', entityId, checkin, status: search.status, total: search.data?.totalResults });
      console.log(`search ${entityId} ${checkin} http=${search.status} total=${search.data?.totalResults ?? '-'}`);
      if (!search.ok || !(search.data?.results?.length > 0)) continue;

      const hotels = search.data.results.slice(0, 8);
      for (const h of hotels) {
        const detailsBody = {
          checkin,
          checkout,
          entityId: String(h.id),
          nationality: 'IN',
          rooms: [{ adults: 1, children: 0, childrenAges: [] }],
        };
        const details = await call(NODE, {
          method: 'POST',
          path: '/v1/hotels/details?lang=en&currency=INR&page=0&perpage=20',
          body: detailsBody,
          authToken: auth.authToken,
          partnerKey: auth.access,
        });
        const requestId = details.data?.requestId || search.data?.requestId;
        const rooms = details.data?.results?.[0]?.rooms || [];
        const codes = rooms
          .filter((r) => r?.bookingCode && r.available !== false)
          .sort(
            (a, b) =>
              (String(a.bookingCode).includes('rh-test') ? 0 : 1) -
              (String(b.bookingCode).includes('rh-test') ? 0 : 1),
          );
        if (!requestId || !codes.length) continue;

        for (const room of codes.slice(0, 5)) {
          const prebook = await call(NODE, {
            method: 'POST',
            path: '/v1/hotels/prebook?lang=en&currency=INR',
            body: { bookingCode: room.bookingCode, requestId },
            authToken: auth.authToken,
            partnerKey: auth.access,
          });
          const bookingContext = prebook.data?.bookingContext;
          console.log(
            `  prebook ${h.name || h.id} http=${prebook.status} ctx=${!!bookingContext} err=${prebook.data?.error?.code || '-'}`,
          );
          if (!(prebook.ok && bookingContext)) continue;
          found = {
            searchBody,
            hotelName: h.name || details.data?.results?.[0]?.name,
            bookingCode: room.bookingCode,
            requestId,
            bookingContext,
            room,
          };
          break;
        }
        if (found) break;
      }
      if (found) break;
    }
    if (found) break;
  }

  if (!found) {
    const out = { at: new Date().toISOString(), base: NODE, ok: false, error: 'NO_INVENTORY', steps };
    fs.writeFileSync(path.join(__dirname, 'nova-hotel-book-retest.json'), JSON.stringify(out, null, 2));
    console.error('NO_INVENTORY');
    process.exit(2);
  }

  console.log(`\nInventory: ${found.hotelName} ${found.searchBody.checkin}`);
  const finalizeBody = {
    bookingContext: found.bookingContext,
    bookingCode: found.bookingCode,
    requestId: found.requestId,
    checkin: found.searchBody.checkin,
    checkout: found.searchBody.checkout,
    rooms: [
      {
        guests: [
          {
            title: 'Mr',
            firstName: 'Rohan',
            lastName: 'Bhagat',
            type: 'Adult',
            isLead: true,
          },
        ],
      },
    ],
    contact: {
      email: `nova.hotel.retest.${Date.now()}@travelvip.ai`,
      countryCode: '+91',
      mobile: '9921862715',
      panCardNumber: PAN.panCardNumber,
      panCardName: PAN.panCardName,
    },
  };
  if (found.room?.isGSTClaimable || found.room?.isGstClaimable) finalizeBody.gstDetails = { ...GST };

  const finalize = await call(NODE, {
    method: 'POST',
    path: '/v1/hotels/finalize-booking?lang=en&currency=INR&page=0&perpage=20',
    body: finalizeBody,
    authToken: auth.authToken,
    partnerKey: auth.access,
  });
  const br = pickBr(finalize.data);
  console.log(`\nFinalize: http=${finalize.status} br=${br || '-'}`);
  console.log(brief(finalize.data, 800));

  let statusRes = null;
  if (br) {
    for (let i = 0; i < 12; i++) {
      statusRes = await call(NODE, {
        method: 'GET',
        path: `/v1/hotels/bookings/${br}/status?currency=INR&lang=en`,
        authToken: auth.authToken,
        partnerKey: auth.access,
      });
      const st = String(statusRes.data?.status || '');
      console.log(`  poll ${i + 1}: http=${statusRes.status} status=${st || '-'}`);
      if (/confirmed|cancelled|failed|rejected|booked|success/i.test(st)) break;
      await sleep(3000);
    }
  }

  // Also spot-check history (was 500 yesterday)
  const history = await call(NODE, {
    method: 'GET',
    path: '/v1/hotels/bookings/history?page=0&perPage=5&lang=en&currency=INR',
    authToken: auth.authToken,
    partnerKey: auth.access,
  });
  console.log(`\nHistory spot-check: http=${history.status} err=${history.data?.error?.code || history.data?.info || '-'}`);

  const still500 = finalize.status === 500;
  const report = {
    at: new Date().toISOString(),
    base: NODE,
    partner: PARTNER_ID,
    tierId: TIER_ID,
    hotelName: found.hotelName,
    checkin: found.searchBody.checkin,
    finalizeHttp: finalize.status,
    br,
    finalStatus: statusRes?.data?.status || finalize.data?.status || null,
    errorCode: finalize.data?.error?.code || null,
    finalizeSample: brief(finalize.data, 800),
    historyHttp: history.status,
    historySample: brief(history.data, 400),
    verdict: still500
      ? 'STILL_FAILING_500'
      : br
        ? 'BOOK_ACCEPTED'
        : finalize.ok
          ? 'OK_NO_BR'
          : 'FAIL_OTHER',
  };

  const outJson = path.join(__dirname, 'nova-hotel-book-retest.json');
  const outMd = path.join(__dirname, 'NOVA-HOTEL-BOOK-RETEST.md');
  fs.writeFileSync(outJson, JSON.stringify(report, null, 2));
  fs.writeFileSync(
    outMd,
    [
      '# Nova hotel book retest',
      '',
      `**When:** ${report.at}`,
      `**Base:** ${NODE}`,
      `**Creds:** staging partner \`${PARTNER_ID}\` / tier \`${TIER_ID}\``,
      '',
      `| Check | Result |`,
      `|-------|--------|`,
      `| Finalize HTTP | ${report.finalizeHttp} |`,
      `| BR | ${report.br || '-'} |`,
      `| Booking status | ${report.finalStatus || '-'} |`,
      `| History HTTP | ${report.historyHttp} |`,
      `| Verdict | **${report.verdict}** |`,
      '',
      '## Finalize sample',
      '```json',
      report.finalizeSample,
      '```',
      '',
    ].join('\n'),
  );

  console.log('\n==== VERDICT ====', report.verdict);
  console.log('Wrote', outJson);
  console.log('Wrote', outMd);
  process.exit(still500 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
