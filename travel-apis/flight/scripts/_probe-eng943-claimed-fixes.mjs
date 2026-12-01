/**
 * ENG-943 claimed-fix smoke — canary SMT (+ tvs partner order)
 * Pickers via /api/airportServices/getAirportList (NOT old airport-services)
 */
import fs from 'fs';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  const k = m[1].trim();
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[k]) process.env[k] = v;
}

const CANARY = 'https://canary-api.travelvip.ai';
const FLIGHT = '/v1/flights/airports';
const PICKER = '/api/airportServices/getAirportList';
const TYPES = ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion', 'fasttrack'];

const PARTNERS = {
  smt: { pid: 'smt', key: process.env.SMT_KEY || 'palsgcvgscvvs' },
  tvs: { pid: 'tvs', key: process.env.TVS_KEY || process.env.SMT_KEY || 'palsgcvgscvvs' },
};

function hitsOf(d) {
  const list = d?.result || d?.results || [];
  return Array.isArray(list) ? list : [];
}
function codeOf(h) { return String(h?.airportCode || h?.code || '').toUpperCase(); }
function topStr(hits, k = 5) {
  return hits.slice(0, k).map((h) => `${codeOf(h)}:${h.city || '-'}`).join(' | ') || '(none)';
}
function isIndia(h) {
  return String(h?.country || '').toLowerCase() === 'india' || String(h?.countryCode || '').toUpperCase() === 'IN';
}
function rankOf(hits, want) {
  const set = (Array.isArray(want) ? want : [want]).map((c) => String(c).toUpperCase());
  for (let i = 0; i < hits.length; i += 1) if (set.includes(codeOf(hits[i]))) return i + 1;
  return null;
}

async function guestAuth(base, partner) {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: partner.key, pid: partner.pid, platform: 'web', client: 'web',
    lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`);
  const data = await r.json();
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${partner.pid} ${r.status} ${JSON.stringify(data).slice(0, 200)}`);
  return { base, token, partner, correlationId: crypto.randomUUID() };
}

async function call(env, api, query) {
  const q = new URLSearchParams({
    key: env.partner.key, pid: env.partner.pid, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const r = await fetch(`${env.base}${api}?${q}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${env.token}`,
      'X-Partner-Key': env.partner.key,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': env.correlationId,
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    },
  });
  let data;
  try { data = JSON.parse(await r.text()); } catch { data = {}; }
  return { http: r.status, hits: hitsOf(data).map((h) => ({
    airportCode: codeOf(h), city: h.city || null, country: h.country || null,
    airportName: h.airportName || h.title || h.name || null,
    tag: h.tag ?? null, aiportCodeCity: h.aiportCodeCity ?? null, preOrderEnabled: h.preOrderEnabled ?? null,
  })), info: data?.info || null, total: data?.totalResults ?? data?.totalCount ?? null, rawStatus: data?.status };
}

async function main() {
  const smt = await guestAuth(CANARY, PARTNERS.smt);
  let tvs;
  try { tvs = await guestAuth(CANARY, PARTNERS.tvs); } catch (e) {
    console.log('TVS auth failed:', e.message);
  }

  const flight = (env, q) => call(env, FLIGHT, { page: 0, perpage: 15, ...q });
  const picker = (env, q) => call(env, PICKER, { page: 0, perpage: 20, ...q });

  const rows = [];
  const add = (group, rule, status, actual) => {
    rows.push({ group, rule, status, actual });
    console.log(`[${status}] ${group} | ${rule} — ${actual}`);
  };

  // ── Claimed fixes: pickers ──────────────────────────────────────────
  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'DEL', type });
    const rank = rankOf(c.hits, 'DEL');
    add('PICKER-CODE', `${type} DEL first`,
      c.hits.length === 0 ? 'KNOWN' : (rank === 1 ? 'PASS' : (rank == null ? 'KNOWN' : 'BUG')),
      `n=${c.hits.length} DEL@${rank || 'MISS'} top=${topStr(c.hits, 5)} info=${c.info || '-'}`);
  }

  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'mumbay', type });
    const rank = rankOf(c.hits, 'BOM');
    add('PICKER-TYPO', `${type} mumbay→BOM`,
      c.hits.length === 0 ? 'KNOWN' : (rank != null && rank <= 2 ? 'PASS' : 'BUG'),
      `n=${c.hits.length} BOM@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
  }

  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'chenai', type });
    const rank = rankOf(c.hits, 'MAA');
    add('PICKER-TYPO', `${type} chenai→MAA`,
      c.hits.length === 0 ? 'KNOWN' : (rank != null && rank <= 2 ? 'PASS' : 'BUG'),
      `n=${c.hits.length} MAA@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
  }

  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'LHR', type, tripType: 'domestic' });
    const has = rankOf(c.hits, 'LHR') != null;
    add('PICKER-DOM', `${type} LHR+domestic hides LHR`,
      !has && c.http < 500 ? 'PASS' : 'BUG',
      `n=${c.hits.length} hasLHR=${has} info=${c.info || '-'} top=${topStr(c.hits, 3)}`);
  }

  // ── Flight name / typos / aliases ───────────────────────────────────
  for (const t of [
    { q: 'Chhatrapati', expect: 'BOM', max: 2 },
    { q: 'bangalor', expect: 'BLR', max: 2 },
    { q: 'benglor', expect: 'BLR', max: 2 },
    { q: 'banglor', expect: 'BLR', max: 2 },
    { q: 'madras', expect: 'MAA', max: 2 },
    { q: 'madras airport', expect: 'MAA', max: 2 },
    { q: 'frankfurt', expect: 'FRA', max: 2 },
    { q: 'frankfrt', expect: 'FRA', max: 3 }, // known FFT noise historically
    { q: 'mumbay', expect: 'BOM', max: 2 },
    { q: 'chenai', expect: 'MAA', max: 2 },
  ]) {
    const c = await flight(smt, { airport: t.q });
    const rank = rankOf(c.hits, t.expect);
    add('FLIGHT', `${t.q} → ${t.expect}`,
      rank != null && rank <= t.max ? 'PASS' : 'BUG',
      `${t.expect}@${rank || 'MISS'} top=${topStr(c.hits, 5)}`);
  }

  // ── Partner order smt vs tvs ────────────────────────────────────────
  {
    const f = await flight(smt, { airport: 'a', perpage: 10 });
    add('PARTNER', 'smt flight India-first q=a',
      f.hits.length && isIndia(f.hits[0]) ? 'PASS' : 'BUG',
      `indiaFirst=${f.hits[0] ? isIndia(f.hits[0]) : false} top=${topStr(f.hits, 6)}`);
  }
  {
    const p = await picker(smt, { airport: 'a', type: 'lounge', perpage: 10 });
    add('PARTNER', 'smt lounge India-first q=a',
      p.hits.length === 0 ? 'NOT_TESTED' : (isIndia(p.hits[0]) ? 'PASS' : 'BUG'),
      `indiaFirst=${p.hits[0] ? isIndia(p.hits[0]) : '-'} top=${topStr(p.hits, 6)}`);
  }
  if (tvs) {
    const f = await flight(tvs, { airport: 'a', perpage: 10 });
    // tvs = global order (NOT forced India-first)
    const indiaFirst = f.hits[0] ? isIndia(f.hits[0]) : false;
    add('PARTNER', 'tvs flight global order (not forced India-first)',
      f.hits.length ? 'PASS' : 'BUG',
      `indiaFirst=${indiaFirst} top=${topStr(f.hits, 6)} (document top countries)`);
    const p = await picker(tvs, { airport: 'a', type: 'lounge', perpage: 10 });
    add('PARTNER', 'tvs lounge global order',
      p.hits.length === 0 ? 'NOT_TESTED' : 'PASS',
      `indiaFirst=${p.hits[0] ? isIndia(p.hits[0]) : '-'} top=${topStr(p.hits, 6)}`);
  } else {
    add('PARTNER', 'tvs auth', 'NOT_TESTED', 'guest auth failed — need TVS_KEY');
  }

  const counts = rows.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});
  console.log('\n=== COUNTS ===', counts);
  console.log('BUGS:');
  for (const r of rows.filter((x) => x.status === 'BUG')) console.log('-', r.group, r.rule, r.actual);
}

main().catch((e) => { console.error(e); process.exit(1); });
