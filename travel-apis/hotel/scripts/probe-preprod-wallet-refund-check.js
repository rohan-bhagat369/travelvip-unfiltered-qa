/**
 * Preprod-edge VGM — check if today's hotel BRs are refunded in wallet.
 */
import { authenticate, clearSession } from '../../../shared/lib/authService.js';
import { HotelService } from '../src/service.js';
import { createRequestId } from '../../../shared/lib/signature.js';

const BASE = (process.env.BASE_URL || 'https://preprod-edge-api.travelvip.ai').replace(/\/$/, '');
const BRS = (process.env.BRS || [
  'BR1796971554862868',
  'BR1796974470775460',
  'BR1796974444522696',
  'BR1796974569975213',
].join(',')).split(',').map((s) => s.trim()).filter(Boolean);

async function partnerAccess() {
  const r = await fetch(`${BASE}/auth/partner/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Request-Id': createRequestId() },
    body: JSON.stringify({
      partner_id: process.env.PARTNER_ID || 'vgm',
      partner_secret: process.env.PARTNER_SECRET,
    }),
  });
  const data = await r.json();
  if (!data.access_token) throw new Error(`token failed ${r.status} ${JSON.stringify(data)}`);
  return data.access_token;
}

async function walletPages(access, pages = 8) {
  const all = [];
  let summary = null;
  for (let p = 1; p <= pages; p += 1) {
    const r = await fetch(`${BASE}/v1/wallet/activity?page=${p}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${access}`,
        'X-Request-Id': createRequestId(),
      },
    });
    const data = await r.json();
    if (p === 1) summary = data.summary;
    const rows = data.activity || [];
    if (!rows.length) break;
    all.push(...rows);
  }
  return { summary, all };
}

async function main() {
  const access = await partnerAccess();
  const { summary, all } = await walletPages(access);

  clearSession();
  const session = await authenticate(true);
  const hotel = new HotelService(session.client);

  const todayPays = all.filter((a) => a.category === 'booking_payment' && String(a.reference || '').startsWith('BR179697'));
  const todayRefunds = all.filter((a) => {
    const d = String(a.date || a.createdAt || '');
    return a.category === 'refund' && d.startsWith('2026-12-11');
  });

  console.log('WALLET', JSON.stringify(summary));
  console.log('Today booking_payment (BR179697*):', todayPays.map((a) => `${a.reference}=${a.amount}`).join(', '));
  console.log('Today refunds:', todayRefunds.map((a) => `${a.reference}:${a.amount}:${a.status || 'n/a'}`).join(', '));

  const usedRefundIds = new Set();
  const rows = [];

  for (const br of BRS) {
    const st = await hotel.getBookingStatus(br);
    const d = st.data || {};
    const status = d.status || d.bookingStatus || 'UNKNOWN';
    const pay = all.find((a) => a.category === 'booking_payment' && String(a.reference) === br);
    const amount = pay ? Number(pay.amount) : null;

    let refund = null;
    if (amount != null) {
      refund = todayRefunds.find((a) => !usedRefundIds.has(a.id) && Number(a.amount) === amount)
        || all.find((a) => a.category === 'refund' && !usedRefundIds.has(a.id) && Number(a.amount) === amount && String(a.reference) === br);
    }
    if (refund) usedRefundIds.add(refund.id);

    const cancelled = /cancel/i.test(String(status));
    const confirmed = /confirm/i.test(String(status));
    const pending = /pending/i.test(String(status));
    let verdict;
    if (cancelled) {
      verdict = refund && Number(refund.amount) === amount ? 'REFUNDED OK' : 'CANCELLED — REFUND MISSING';
    } else if (confirmed || pending) {
      verdict = refund ? 'UNEXPECTED REFUND' : 'OPEN — no refund expected';
    } else {
      verdict = refund ? `REFUNDED (${status})` : `NO REFUND (${status})`;
    }

    rows.push({
      br,
      status,
      hotel: d.hotelDetails?.name || d.hotelName || null,
      payment: amount,
      refund: refund ? { amount: refund.amount, ref: refund.reference, id: refund.id, status: refund.status || 'COMPLETED' } : null,
      verdict,
    });
  }

  // also report any other BR179697 payments not in list
  for (const pay of todayPays) {
    if (BRS.includes(String(pay.reference))) continue;
    const br = String(pay.reference);
    const st = await hotel.getBookingStatus(br);
    const status = st.data?.status || st.data?.bookingStatus;
    const amount = Number(pay.amount);
    const refund = todayRefunds.find((a) => !usedRefundIds.has(a.id) && Number(a.amount) === amount);
    if (refund) usedRefundIds.add(refund.id);
    rows.push({
      br,
      status,
      hotel: st.data?.hotelDetails?.name || null,
      payment: amount,
      refund: refund ? { amount: refund.amount, ref: refund.reference, id: refund.id } : null,
      verdict: /cancel/i.test(String(status))
        ? (refund ? 'REFUNDED OK' : 'CANCELLED — REFUND MISSING')
        : (refund ? 'UNEXPECTED REFUND' : 'OPEN — no refund expected'),
      note: 'extra BR found in wallet',
    });
  }

  console.log(JSON.stringify(rows, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
