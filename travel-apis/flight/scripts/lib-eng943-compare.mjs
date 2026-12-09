/**
 * ENG-943 canary-shop (new) vs beta-shop (current) airport search compare — shared client.
 *
 * Endpoint map taken from the shop bundles (beta-shop.travelvip.ai vs canary-shop.travelvip.ai):
 *   beta   legacy   GET /api/getAirportList?servicetype=<x>&page=1&perpage=N&airport=Q
 *   beta   lounge/FT GET /api/airportServices/airport-services?type=<x>&page=0&size=N&q=Q
 *   canary new      GET /api/airportServices/getAirportList?servicetype=<x>[&type=<x>]&page=0&perpage=N&airport=Q
 */
import fs from 'fs';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[m[1].trim()]) process.env[m[1].trim()] = v;
}

export const ENVS = {
  beta: (process.env.BETA_BASE || 'https://beta-api.travelvip.ai').replace(/\/$/, ''),
  canary: (process.env.CANARY_BASE || 'https://canary-api.travelvip.ai').replace(/\/$/, ''),
};

// beta-shop default partner = smt, canary-shop default partner = tvs. Both run on both envs.
export const PARTNERS = {
  smt: { pid: 'smt', key: process.env.SMT_KEY || 'palsgcvgscvvs', userType: 'guest' },
  tvs: { pid: 'tvs', key: process.env.TVS_KEY || 'kvtrwspnfhxqm', userType: 'bfl-non-prime' },
};

/**
 * Service -> how each side is called.
 * q = search text. page is 0-based for `page0`, 1-based for legacy.
 */
export const SERVICES = {
  parking: {
    label: 'Parking',
    beta: (q, p, n) => ({ path: '/api/getAirportList', query: { servicetype: 'airport_parking', airport: q, page: p + 1, perpage: n } }),
    // 2026-12-08: canary filters on type=airport_parking (servicetype alone still returns full catalog)
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { type: 'airport_parking', airport: q, page: p, perpage: n } }),
  },
  porter: {
    label: 'Porter',
    beta: (q, p, n) => ({ path: '/api/getAirportList', query: { servicetype: 'porter', airport: q, page: p + 1, perpage: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { servicetype: 'porter', type: 'porter', airport: q, page: p, perpage: n } }),
  },
  meetngreet: {
    label: 'Meet & Greet',
    beta: (q, p, n) => ({ path: '/api/getAirportList', query: { servicetype: 'meetngreet', airport: q, page: p + 1, perpage: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { servicetype: 'meetngreet', type: 'meetngreet', airport: q, page: p, perpage: n } }),
  },
  lounge: {
    label: 'Lounge',
    beta: (q, p, n) => ({ path: '/api/airportServices/airport-services', query: { type: 'lounge', q, page: p, size: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { type: 'lounge', airport: q, page: p, perpage: n } }),
  },
  fasttrack: {
    label: 'Fast Track',
    beta: (q, p, n) => ({ path: '/api/airportServices/airport-services', query: { type: 'fasttrack', q, page: p, size: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { type: 'fasttrack', airport: q, page: p, perpage: n } }),
  },
  flights: {
    label: 'Flights search',
    beta: (q, p, n) => ({ path: '/api/getAirportList', query: { servicetype: 'flightbooking', airport: q, page: p + 1, perpage: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { servicetype: 'flightbooking', airport: q, page: p, perpage: n } }),
  },
  flightsV2: {
    label: 'Flights v2 search',
    beta: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { airport: q, page: p, perpage: n } }),
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { airport: q, page: p, perpage: n } }),
  },
  jsp: {
    label: 'JSP flights search',
    beta: (q, p, n) => ({ path: '/api/getAirportList', query: { servicetype: 'flightbooking', fareType: 'flexi_cancel', airport: q, page: p + 1, perpage: n } }),
    // 2026-12-08: India-only needs tripType=domestic + fareType=flexi_cancel (fareType alone still full catalog)
    canary: (q, p, n) => ({ path: '/api/airportServices/getAirportList', query: { servicetype: 'flightbooking', fareType: 'flexi_cancel', tripType: 'domestic', airport: q, page: p, perpage: n } }),
  },
};

const authCache = new Map();

export async function guestAuth(env, partnerName) {
  const k = `${env}:${partnerName}`;
  if (authCache.has(k)) return authCache.get(k);
  const base = ENVS[env];
  const partner = PARTNERS[partnerName];
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: partner.key, pid: partner.pid, platform: 'web', client: 'web',
    lang: 'en', currency: 'INR', hash, user_type: partner.userType,
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': crypto.randomUUID() },
  });
  const data = await r.json().catch(() => ({}));
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${partnerName}@${env} ${r.status}`);
  const a = { env, base, token, partner, correlationId: crypto.randomUUID() };
  authCache.set(k, a);
  return a;
}

/** Raw GET against one env. Extra `override` lets negative tests drop/alter default params and headers. */
export async function rawGet(auth, path, query, { dropAuth = false, dropKey = false, extraHeaders = {}, defaults = {} } = {}) {
  const base = {
    key: auth.partner.key, pid: auth.partner.pid, platform: 'web', client: 'web', lang: 'en', currency: 'INR', ...defaults,
  };
  if (dropKey) { delete base.key; }
  const merged = { ...base, ...query };
  const qs = new URLSearchParams(
    Object.entries(merged).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)]),
  );
  const ts = createTimestamp();
  const headers = {
    Accept: 'application/json',
    'X-Request-Id': createRequestId(),
    'X-Correlation-ID': auth.correlationId,
    'X-Timestamp': ts,
    'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
    ...(dropKey ? {} : { 'X-Partner-Key': auth.partner.key }),
    ...(dropAuth ? {} : { Authorization: `Bearer ${auth.token}` }),
    ...extraHeaders,
  };
  const t0 = Date.now();
  let r;
  let text = '';
  try {
    r = await fetch(`${auth.base}${path}?${qs}`, { method: 'GET', headers });
    text = await r.text();
  } catch (e) {
    return { http: 0, ms: Date.now() - t0, error: String(e), data: {}, text: '', hits: [], total: null, info: null };
  }
  let data = {};
  try { data = JSON.parse(text); } catch { /* not json */ }
  const list = data?.result || data?.results || [];
  return {
    http: r.status,
    ms: Date.now() - t0,
    data,
    text,
    hits: Array.isArray(list) ? list : [],
    total: data?.totalResults ?? data?.totalCount ?? data?.total ?? null,
    info: data?.info || null,
    status: data?.status,
    error: data?.error || null,
  };
}

export async function search(env, partnerName, service, q, page = 0, perpage = 20, opts = {}) {
  const auth = await guestAuth(env, partnerName);
  const spec = SERVICES[service][env](q, page, perpage);
  return rawGet(auth, spec.path, spec.query, opts);
}

/* ------------ normalisers ------------ */
export function codeOf(h) { return String(h?.airportCode || h?.code || h?.iata || '').toUpperCase(); }
export function nameOf(h) { return h?.airportName || h?.title || h?.name || ''; }
export function cityOf(h) { return h?.city || ''; }
export function countryOf(h) { return h?.country || ''; }
export function codes(hits) { return hits.map(codeOf).filter(Boolean); }
export function topStr(hits, k = 5) {
  return hits.slice(0, k).map((h) => `${codeOf(h)}:${cityOf(h) || '-'}`).join(' | ') || '(none)';
}
export function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/** Run async fn over items with limited concurrency. */
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: limit }, async () => {
    for (;;) {
      const idx = i++;
      if (idx >= items.length) return;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}
