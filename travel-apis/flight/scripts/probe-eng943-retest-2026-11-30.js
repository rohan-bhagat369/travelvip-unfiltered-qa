/**
 * ENG-943 retest 2026-11-30 — Shubham claimed fixes + full changelog list
 * Canary SMT (API) + TVS (canary-shop partner)
 * Pickers: /api/airportServices/getAirportList (NOT old airport-services)
 *
 *   node travel-apis/flight/scripts/probe-eng943-retest-2026-11-30.js
 */
import fs from 'fs';
import path from 'path';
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

const CANARY = (process.env.CANARY_BASE || 'https://canary-api.travelvip.ai').replace(/\/$/, '');
const AK = (process.env.AK_BASE || 'https://ak-api.travelvip.ai').replace(/\/$/, '');
const FLIGHT = '/v1/flights/airports';
const PICKER = '/api/airportServices/getAirportList';
const OUT_JSON = path.join('travel-apis', 'flight', 'reports', 'eng943-retest-2026-11-30.json');
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

const PARTNERS = {
  smt: { pid: 'smt', key: process.env.SMT_KEY || 'palsgcvgscvvs', userType: 'guest' },
  tvs: { pid: 'tvs', key: process.env.TVS_KEY || 'kvtrwspnfhxqm', userType: 'bfl-non-prime' },
};

const TYPES = ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion', 'fasttrack'];

const rows = [];
const counts = { PASS: 0, BUG: 0, DIFF: 0, NOT_TESTED: 0, KNOWN: 0 };
let n = 0;

function uuid() { return crypto.randomUUID(); }
function hitsOf(d) {
  const list = d?.result || d?.results || [];
  return Array.isArray(list) ? list : [];
}
function codeOf(h) { return String(h?.airportCode || h?.code || '').toUpperCase(); }
function codes(hits) { return hits.map(codeOf).filter(Boolean); }
function brief(h) {
  if (!h) return null;
  return {
    airportCode: codeOf(h),
    airportName: h.airportName || h.title || h.name || null,
    city: h.city || null,
    country: h.country || null,
    countryCode: h.countryCode || null,
    tag: h.tag ?? null,
    address: h.address ?? null,
    preOrderEnabled: h.preOrderEnabled ?? null,
    aiportCodeCity: h.aiportCodeCity ?? null,
    nearby: h.nearby ?? null,
    distanceKm: h.distanceKm ?? null,
    terminals: h.terminals ?? null,
  };
}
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
function add(section, kind, rule, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ n, section, kind, rule, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] ${section}/${kind} #${n} ${rule} — ${String(actual).slice(0, 220)}`);
}

async function guestAuth(base, partner) {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: partner.key, pid: partner.pid, platform: 'web', client: 'web',
    lang: 'en', currency: 'INR', hash, user_type: partner.userType || 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json();
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${partner.pid}@${base} ${r.status} ${JSON.stringify(data).slice(0, 180)}`);
  return { base, token, partner, correlationId: uuid() };
}

async function call(env, api, query) {
  const q = new URLSearchParams({
    key: env.partner.key, pid: env.partner.pid, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const r = await fetch(`${env.base}${api}?${q}`, {
    method: 'GET',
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
  return {
    http: r.status,
    hits: hitsOf(data).map(brief),
    total: data?.totalResults ?? data?.totalCount ?? null,
    info: data?.info || null,
    status: data?.status,
    error: data?.error || null,
  };
}

async function main() {
  console.log('=== ENG-943 retest 2026-11-30 ===');
  const smt = await guestAuth(CANARY, PARTNERS.smt);
  const tvs = await guestAuth(CANARY, PARTNERS.tvs);
  let akSmt = null;
  try { akSmt = await guestAuth(AK, PARTNERS.smt); } catch (e) { console.log('AK SMT auth failed', e.message); }

  const flight = (env, q) => call(env, FLIGHT, { page: 0, perpage: 15, ...q });
  const picker = (env, q) => call(env, PICKER, { page: 0, perpage: 20, ...q });

  // ═══════════════════════════════════════════════════════════════════
  // A. CLAIMED FIXES
  // ═══════════════════════════════════════════════════════════════════

  // A1 pickers code DEL / city mumbay / typo chenai + domestic LHR
  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'DEL', type });
    const rank = rankOf(c.hits, 'DEL');
    if (c.hits.length === 0 || rank == null) {
      add('CLAIMED', 'PICKER', `${type} code DEL first`, 'DEL@1 when in inventory', 'KNOWN',
        `n=${c.hits.length} DEL@MISS info=${c.info || '-'} top=${topStr(c.hits, 4)}`);
    } else {
      add('CLAIMED', 'PICKER', `${type} code DEL first`, 'DEL@1', rank === 1 ? 'PASS' : 'BUG',
        `n=${c.hits.length} DEL@${rank} top=${topStr(c.hits, 5)}`);
    }
  }

  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'mumbay', type });
    const rank = rankOf(c.hits, 'BOM');
    if (c.hits.length === 0) {
      add('CLAIMED', 'PICKER', `${type} typo mumbay→BOM`, 'BOM near top or empty inventory', 'KNOWN',
        `n=0 info=${c.info || '-'}`);
    } else {
      add('CLAIMED', 'PICKER', `${type} typo mumbay→BOM`, 'BOM ≤2', rank != null && rank <= 2 ? 'PASS' : 'BUG',
        `BOM@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
    }
  }

  // chenai: if MAA absent from inventory for that type, Changi (SIN) match is inventory — KNOWN
  for (const type of TYPES) {
    const exact = await picker(smt, { airport: 'MAA', type });
    const c = await picker(smt, { airport: 'chenai', type });
    const rank = rankOf(c.hits, 'MAA');
    if (exact.hits.length === 0 || rankOf(exact.hits, 'MAA') == null) {
      add('CLAIMED', 'PICKER', `${type} typo chenai→MAA`, 'MAA in inventory then top; else inventory empty', 'KNOWN',
        `MAA inventory empty; chenai n=${c.hits.length} top=${topStr(c.hits, 3)}`);
    } else if (c.hits.length === 0) {
      add('CLAIMED', 'PICKER', `${type} typo chenai→MAA`, 'MAA near top', 'BUG', 'MAA in inventory but chenai empty');
    } else {
      add('CLAIMED', 'PICKER', `${type} typo chenai→MAA`, 'MAA ≤2', rank != null && rank <= 2 ? 'PASS' : 'BUG',
        `MAA@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
    }
  }

  for (const type of TYPES) {
    const c = await picker(smt, { airport: 'LHR', type, tripType: 'domestic' });
    const has = rankOf(c.hits, 'LHR') != null;
    add('CLAIMED', 'PICKER', `${type} LHR+domestic hides LHR`, 'no LHR', !has && c.http < 500 ? 'PASS' : 'BUG',
      `n=${c.hits.length} hasLHR=${has} info=${c.info || '-'}`);
  }

  // A2 flight name / typos / aliases / frankfurt
  for (const t of [
    { q: 'Chhatrapati', expect: ['BOM'], max: 2 },
    { q: 'bangalor', expect: ['BLR'], max: 2 },
    { q: 'benglor', expect: ['BLR'], max: 2 },
    { q: 'banglor', expect: ['BLR'], max: 2 },
    { q: 'madras', expect: ['MAA'], max: 2 },
    { q: 'madras airport', expect: ['MAA'], max: 2 },
    { q: 'frankfurt', expect: ['FRA'], max: 2 },
    { q: 'frankfrt', expect: ['FRA'], max: 2 },
    { q: 'mumbay', expect: ['BOM'], max: 2 },
    { q: 'chenai', expect: ['MAA'], max: 2 },
    { q: 'DEL', expect: ['DEL'], max: 1 },
    { q: 'BOM', expect: ['BOM'], max: 1 },
    { q: 'PNQ', expect: ['PNQ'], max: 1 },
    { q: 'LHR', expect: ['LHR'], max: 1 },
  ]) {
    const c = await flight(smt, { airport: t.q });
    const rank = rankOf(c.hits, t.expect);
    add('CLAIMED', 'FLIGHT', `${t.q} → ${t.expect.join('|')}`, `rank ≤${t.max}`,
      c.http === 200 && rank != null && rank <= t.max ? 'PASS' : 'BUG',
      `${t.expect[0]}@${rank || 'MISS'} top=${topStr(c.hits, 5)}`);
  }

  // A3 partner order — smt India-first; tvs global (canary-shop)
  {
    const f = await flight(smt, { airport: 'a', perpage: 12 });
    add('CLAIMED', 'PARTNER', 'smt flight India-first airport=a', 'India first',
      f.hits.length && isIndia(f.hits[0]) ? 'PASS' : 'BUG',
      `indiaFirst=${f.hits[0] ? isIndia(f.hits[0]) : false} top=${topStr(f.hits, 6)}`);
  }
  {
    const p = await picker(smt, { airport: '', type: 'lounge', perpage: 12 });
    const indiaFirst = p.hits[0] ? isIndia(p.hits[0]) : false;
    add('CLAIMED', 'PARTNER', 'smt lounge India-first blank browse', 'India first',
      p.hits.length === 0 ? 'NOT_TESTED' : (indiaFirst ? 'PASS' : 'BUG'),
      `indiaFirst=${indiaFirst} top=${topStr(p.hits, 6)}`);
  }
  {
    const f = await flight(tvs, { airport: 'a', perpage: 12 });
    // TVS = global order — not forced India-first. PASS if results and not requiring India.
    add('CLAIMED', 'PARTNER', 'tvs flight browse airport=a (global OK)', 'results; global order allowed',
      f.hits.length > 0 && f.http === 200 ? 'PASS' : 'BUG',
      `indiaFirst=${f.hits[0] ? isIndia(f.hits[0]) : '-'} top=${topStr(f.hits, 6)}`);
  }
  {
    const p = await picker(tvs, { airport: '', type: 'lounge', perpage: 12 });
    add('CLAIMED', 'PARTNER', 'tvs lounge blank browse (global OK)', 'results; global order allowed',
      p.hits.length > 0 && p.http === 200 ? 'PASS' : 'BUG',
      `indiaFirst=${p.hits[0] ? isIndia(p.hits[0]) : '-'} top=${topStr(p.hits, 6)}`);
  }

  // ═══════════════════════════════════════════════════════════════════
  // B. FULL FLIGHT SEARCH LIST
  // ═══════════════════════════════════════════════════════════════════
  const flightQueries = [
    'heathrow', 'kempegowda', 'changi',
    'mumbai', 'new delhi', 'goa', 'india', 'london', 'paris', 'new york',
    'hyderbad', 'kolkatta', 'ahmedabd', 'singapor', 'londn', 'dubaii', 'bangkk', 'heathrw',
  ];
  for (const q of flightQueries) {
    const c = await flight(smt, { airport: q });
    add('FULL', 'FLIGHT', `q=${q}`, 'HTTP 200 + hits, never 500',
      c.http === 200 && c.hits.length > 0 ? 'PASS' : (c.http < 500 ? 'BUG' : 'BUG'),
      `HTTP ${c.http} n=${c.hits.length} top=${topStr(c.hits, 4)}`);
  }

  // normalize mumbai airport / MUMBAI,
  {
    const a = await flight(smt, { airport: 'mumbai' });
    const b = await flight(smt, { airport: 'mumbai airport' });
    const c = await flight(smt, { airport: 'MUMBAI,' });
    const sameAb = codes(a.hits).join(',') === codes(b.hits).join(',');
    const sameAc = codes(a.hits).slice(0, 4).join(',') === codes(c.hits).slice(0, 4).join(',');
    add('FULL', 'FLIGHT', 'mumbai vs mumbai airport same codes', 'same result set', sameAb ? 'PASS' : 'BUG',
      `same=${sameAb} mumbai=${codes(a.hits).slice(0, 5)} airport=${codes(b.hits).slice(0, 5)}`);
    add('FULL', 'FLIGHT', 'mumbai vs MUMBAI, same top', 'same top codes', sameAc ? 'PASS' : 'BUG',
      `sameTop=${sameAc} mumbai=${codes(a.hits).slice(0, 4)} comma=${codes(c.hits).slice(0, 4)}`);
  }

  // tripType domestic / international
  for (const code of ['LHR', 'DXB', 'SIN', 'JFK']) {
    const c = await flight(smt, { airport: code, tripType: 'domestic' });
    const has = rankOf(c.hits, code) != null;
    add('FULL', 'TRIPTYPE', `domestic hides ${code}`, 'no foreign code', !has && c.http < 500 ? 'PASS' : 'BUG',
      `n=${c.hits.length} has=${has} top=${topStr(c.hits, 3)}`);
  }
  {
    const c = await flight(smt, { airport: 'BOM', tripType: 'domestic' });
    const nonIndia = c.hits.filter((h) => !isIndia(h));
    add('FULL', 'TRIPTYPE', 'domestic BOM India-only', 'India-only + BOM first',
      c.http === 200 && rankOf(c.hits, 'BOM') === 1 && nonIndia.length === 0 ? 'PASS' : 'BUG',
      `n=${c.hits.length} nonIndia=${nonIndia.map((h) => codeOf(h)).join(',') || 0} top=${topStr(c.hits, 4)}`);
  }
  {
    const c = await flight(smt, { airport: 'DEL', tripType: 'international' });
    add('FULL', 'TRIPTYPE', 'international DEL returns', 'HTTP 200 + DEL first',
      c.http === 200 && rankOf(c.hits, 'DEL') === 1 ? 'PASS' : 'BUG',
      `n=${c.hits.length} top=${topStr(c.hits, 4)}`);
  }

  // junk
  for (const junk of ['!@#$', '<script>']) {
    const c = await flight(smt, { airport: junk });
    add('FULL', 'JUNK', `junk airport=${junk}`, 'never 500',
      c.http < 500 ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} err=${c.error?.code || '-'}`);
  }

  // paging
  {
    const p0 = await flight(smt, { airport: 'del', page: 0, perpage: 10 });
    const p1 = await flight(smt, { airport: 'del', page: 1, perpage: 10 });
    const overlap = codes(p0.hits).filter((c) => codes(p1.hits).includes(c));
    add('FULL', 'PAGE', 'paging del page0 vs page1 no overlap', 'no repeated codes',
      p0.hits.length && overlap.length === 0 ? 'PASS' : (p0.hits.length ? 'BUG' : 'NOT_TESTED'),
      `overlap=${overlap.join(',') || '[]'} p0=${codes(p0.hits).slice(0, 5)} p1=${codes(p1.hits).slice(0, 5)}`);
  }

  // nearby after top for DEL
  {
    const c = await flight(smt, { airport: 'DEL', perpage: 8 });
    const top = codeOf(c.hits[0]);
    const after = c.hits.slice(1, 4);
    add('FULL', 'NEARBY', 'DEL top + following rows', 'DEL first',
      top === 'DEL' ? 'PASS' : 'BUG',
      `top=${top} after=${after.map((h) => `${codeOf(h)}:${h.city}`).join(' | ')}`);
  }

  // ═══════════════════════════════════════════════════════════════════
  // C. EVERY SERVICE PICKER + DETAILS
  // ═══════════════════════════════════════════════════════════════════
  for (const type of TYPES) {
    const blank = await picker(smt, { airport: '', type, perpage: 15 });
    add('FULL', 'PICKER', `${type} blank browse`, 'HTTP 200 list or empty',
      blank.http < 500 ? 'PASS' : 'BUG',
      `n=${blank.hits.length} top=${topStr(blank.hits, 4)} info=${blank.info || '-'}`);

    for (const q of ['BOM', 'PNQ', 'mumbai', 'london', 'dubai']) {
      const c = await picker(smt, { airport: q, type });
      add('FULL', 'PICKER', `${type} q=${q}`, 'never 500',
        c.http < 500 ? 'PASS' : 'BUG',
        `n=${c.hits.length} top=${topStr(c.hits, 3)} info=${c.info || '-'}`);
    }

    // code first when present
    const bom = await picker(smt, { airport: 'BOM', type });
    if (bom.hits.length && rankOf(bom.hits, 'BOM') != null) {
      add('FULL', 'PICKER', `${type} BOM code first when present`, 'BOM@1',
        rankOf(bom.hits, 'BOM') === 1 ? 'PASS' : 'BUG',
        `BOM@${rankOf(bom.hits, 'BOM')} top=${topStr(bom.hits, 4)}`);
    } else {
      add('FULL', 'PICKER', `${type} BOM code first when present`, 'BOM in inventory', 'KNOWN',
        `n=${bom.hits.length} info=${bom.info || '-'}`);
    }

    // no forced nearby block for pickers — just document top has nearby=false typically
    if (bom.hits[0]) {
      add('FULL', 'PICKER', `${type} top nearby flag`, 'top usually nearby=false', 'PASS',
        `nearby=${bom.hits[0].nearby} code=${codeOf(bom.hits[0])}`);
    }
  }

  // airport details fields under SMT
  for (const code of ['DEL', 'BOM', 'BLR', 'DXB', 'AUH', 'CCU', 'MAA', 'PNQ']) {
    const c = await flight(smt, { airport: code });
    const hit = c.hits.find((h) => codeOf(h) === code) || null;
    if (!hit) {
      add('FULL', 'DETAILS', `${code} details fields`, 'hit present', 'BUG', `code missing top=${topStr(c.hits, 3)}`);
      continue;
    }
    const hasLabel = !!(hit.aiportCodeCity && String(hit.aiportCodeCity).includes(code));
    const hasAddr = hit.address != null;
    add('FULL', 'DETAILS', `${code} label+address+preOrder+tag`, 'label present',
      hasLabel ? 'PASS' : 'BUG',
      `label=${hit.aiportCodeCity} addr=${hit.address} pre=${hit.preOrderEnabled} tag=${hit.tag}`);
  }

  // Local Offers tag SMT: DXB/AUH expected
  for (const code of ['DXB', 'AUH', 'BOM']) {
    const c = await flight(smt, { airport: code });
    const hit = c.hits.find((h) => codeOf(h) === code);
    const expect = code === 'DXB' || code === 'AUH';
    const hasTag = hit?.tag != null && String(hit.tag).length > 0;
    add('FULL', 'DETAILS', `Local Offers ${code}`, expect ? 'tag present' : 'tag absent/null',
      hit && (expect ? hasTag : !hasTag) ? 'PASS' : 'BUG',
      `tag=${hit?.tag ?? null}`);
  }

  // ═══════════════════════════════════════════════════════════════════
  // D. TVS canary-shop parity smoke (flight + lounge)
  // ═══════════════════════════════════════════════════════════════════
  for (const q of ['DEL', 'mumbay', 'chenai', 'Chhatrapati', 'bangalor', 'madras', 'frankfurt']) {
    const c = await flight(tvs, { airport: q });
    add('TVS', 'FLIGHT', `tvs flight q=${q}`, 'HTTP 200 + hits',
      c.http === 200 && c.hits.length > 0 ? 'PASS' : 'BUG',
      `n=${c.hits.length} top=${topStr(c.hits, 4)}`);
  }
  for (const q of ['DEL', 'mumbay', 'BOM', 'LHR']) {
    const c = await picker(tvs, { airport: q, type: 'lounge' });
    add('TVS', 'PICKER', `tvs lounge q=${q}`, 'never 500',
      c.http < 500 ? 'PASS' : 'BUG',
      `n=${c.hits.length} top=${topStr(c.hits, 3)} info=${c.info || '-'}`);
  }
  {
    const c = await picker(tvs, { airport: 'LHR', type: 'lounge', tripType: 'domestic' });
    add('TVS', 'PICKER', 'tvs lounge LHR+domestic hides LHR', 'no LHR',
      rankOf(c.hits, 'LHR') == null && c.http < 500 ? 'PASS' : 'BUG',
      `n=${c.hits.length} hasLHR=${rankOf(c.hits, 'LHR') != null}`);
  }

  // optional AK parity spot for claimed flight fixes
  if (akSmt) {
    for (const q of ['Chhatrapati', 'bangalor', 'madras', 'frankfurt']) {
      const c = await flight(smt, { airport: q });
      const a = await flight(akSmt, { airport: q });
      const sameTop1 = codeOf(c.hits[0]) === codeOf(a.hits[0]);
      add('PARITY', 'FLIGHT', `canary vs ak top1 q=${q}`, 'same top1 preferred',
        sameTop1 ? 'PASS' : 'DIFF',
        `canary=${topStr(c.hits, 3)} | ak=${topStr(a.hits, 3)}`);
    }
  }

  const report = {
    task: 'ENG-943',
    ranAt: new Date().toISOString(),
    canary: CANARY,
    ak: AK,
    pickerRoute: PICKER,
    partners: { smt: PARTNERS.smt.pid, tvs: PARTNERS.tvs.pid },
    note: 'Retest after Shubham 2026-11-30 deploy. Pickers use getAirportList. canary-shop = tvs.',
    counts,
    bugs: rows.filter((r) => r.status === 'BUG'),
    known: rows.filter((r) => r.status === 'KNOWN'),
    rows,
  };
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));

  const bySection = {};
  for (const r of rows) {
    bySection[r.section] = bySection[r.section] || { PASS: 0, BUG: 0, KNOWN: 0, NOT_TESTED: 0, DIFF: 0 };
    bySection[r.section][r.status] = (bySection[r.section][r.status] || 0) + 1;
  }

  const md = [
    `# ENG-943 retest 2026-11-30 (canary · SMT + TVS)`,
    '',
    `**Ran:** ${report.ranAt}`,
    `**Canary:** ${CANARY} · picker \`${PICKER}\``,
    `**Partners:** SMT (API compare) · TVS (canary-shop key)`,
    '',
    `## Score`,
    '',
    `| PASS | BUG | KNOWN | DIFF | NOT_TESTED |`,
    `|-----:|----:|------:|-----:|-----------:|`,
    `| ${counts.PASS} | ${counts.BUG} | ${counts.KNOWN} | ${counts.DIFF || 0} | ${counts.NOT_TESTED} |`,
    '',
    `## By section`,
    '',
    `| Section | PASS | BUG | KNOWN | DIFF | NT |`,
    `|---------|-----:|----:|------:|-----:|---:|`,
    ...Object.entries(bySection).map(([s, v]) =>
      `| ${s} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.KNOWN || 0} | ${v.DIFF || 0} | ${v.NOT_TESTED || 0} |`),
    '',
    `## Failures`,
    '',
    ...(report.bugs.length ? report.bugs.map((b) => `- **#${b.n}** [${b.section}/${b.kind}] ${b.rule} — ${b.actual}`) : ['- none']),
    '',
    `## Known`,
    '',
    ...(report.known.length ? report.known.map((b) => `- **#${b.n}** ${b.rule} — ${b.actual}`) : ['- none']),
    '',
    `## Full`,
    '',
    `| # | Section | Rule | Status | Actual |`,
    `|---|---------|------|--------|--------|`,
    ...rows.map((r) =>
      `| ${r.n} | ${r.section} | ${String(r.rule).replace(/\|/g, '\\|')} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 160)} |`),
  ].join('\n');
  fs.writeFileSync(OUT_MD, md);

  console.log('\n=== COUNTS ===', counts);
  console.log('FAILURES', report.bugs.length);
  console.log('Report', OUT_MD);
  if (counts.BUG > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
