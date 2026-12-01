import { randomUUID } from 'crypto';
import { authenticate, clearSession } from '../lib/authService.js';

/**
 * Shared auth hop for regression packs: clear → authenticate → pin corr + partner key.
 * Product suites wrap this to attach HotelService / FlightService.
 */
export async function openProductSession({
  tierId = '10546901',
  ensurePartnerPid,
} = {}) {
  if (!process.env.TIER_ID || String(process.env.TIER_ID).trim() === '') {
    process.env.TIER_ID = tierId;
  }
  if (!process.env.CORRELATION_ID) process.env.CORRELATION_ID = randomUUID();
  if (ensurePartnerPid) {
    process.env.FLIGHT_ISSUE_PID = process.env.FLIGHT_ISSUE_PID || ensurePartnerPid;
  }

  clearSession();
  const session = await authenticate(true);
  session.client.setCorrelationId(process.env.CORRELATION_ID);
  if (session.accessToken) session.client.setPartnerKey(session.accessToken);

  return {
    client: session.client,
    corrId: process.env.CORRELATION_ID,
    accessToken: session.accessToken,
    calls: [],
  };
}

/** Base hop recorder (no Riya scan). Flight session adds Riya on top. */
export function noteCallBase(ctx, step, path, res) {
  const rec = {
    step,
    path,
    http: res?.status ?? null,
    ok: Boolean(res?.ok),
    sentCorrelationId: res?.sentCorrelationId || ctx.corrId,
    responseCorrelationId: res?.data?._meta?.correlation_id || null,
  };
  rec.sentPinned = rec.sentCorrelationId === ctx.corrId;
  rec.responseMatchesPinned = rec.responseCorrelationId
    ? rec.responseCorrelationId === ctx.corrId
    : null;
  rec.errorCode = res?.data?.error?.code || res?.data?.code || null;
  ctx.calls.push(rec);
  return rec;
}
