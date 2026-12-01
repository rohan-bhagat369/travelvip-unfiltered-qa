import { FlightService } from '../service.js';
import { openProductSession, noteCallBase } from '../../../../shared/regression/session.js';

export async function openFlightSession() {
  const base = await openProductSession({ ensurePartnerPid: 'vgm' });
  return {
    ...base,
    flight: new FlightService(base.client),
  };
}

export function findRiyaHits(data, root = '$') {
  const hits = [];
  const walk = (node, p) => {
    if (node == null) return;
    if (typeof node === 'string') {
      if (/riya/i.test(node)) hits.push(p);
      return;
    }
    if (typeof node === 'number' || typeof node === 'boolean') return;
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${p}[${i}]`));
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (/riya/i.test(k)) hits.push(`${p}.${k}`);
        walk(v, `${p}.${k}`);
      }
    }
  };
  walk(data, root);
  return hits;
}

export function noteCall(ctx, step, path, res) {
  const rec = noteCallBase(ctx, step, path, res);
  const riya = findRiyaHits(res?.data, `$.${step}`);
  if (riya.length) {
    rec.riyaHits = riya.slice(0, 8);
    ctx.riyaHits = ctx.riyaHits || [];
    ctx.riyaHits.push({ step, path, hits: rec.riyaHits });
  }
  return rec;
}

export function scoreRiyaLeak(ctx) {
  const hits = ctx.riyaHits || [];
  const sample = hits.slice(0, 6).map((h) => `${h.step}:${h.hits.slice(0, 2).join('|')}`).join('; ');
  return {
    tag: 'E2E',
    section: 'vendor',
    id: 2,
    rule: 'No Riya in any API response',
    how: 'scan every captured flight response body (fareRules, search, issue, status, cancel, …)',
    expected: 'no "riya" in keys or string values',
    actual: hits.length ? sample : 'none',
    status: hits.length ? 'BUG' : 'PASS',
  };
}

export function uniqueEmail(prefix = 'flight.reg') {
  return `${prefix}.${Date.now()}@travelvip.ai`;
}
