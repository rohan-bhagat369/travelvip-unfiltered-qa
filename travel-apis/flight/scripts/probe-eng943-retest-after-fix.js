/**
 * ENG-943 retest after Shubham PHP deploy — canary SMT
 * Focus: bugs 1,2,4,6,7,8,9 claimed fixed; verify 3,5,10-13 explanations.
 *
 *   node travel-apis/flight/scripts/probe-eng943-retest-after-fix.js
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
const PID = 'smt';
const KEY = process.env.SMT_KEY || 'palsgcvgscvvs';
const SIGNING_KEY = process.env.SIGNING_KEY;
const FLIGHT = '/v1/flights/airports';
const PICKER = '/v1/airports/search';
const OUT_JSON = path.join('travel-apis', 'flight', 'reports', 'eng943-retest-after-fix-2026-11-27.json');
const OUT_MD = OUT_JSON.replace(/\.json$/, '.md');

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
    airportName: h.airportName || h.name || null,
    city: h.city || null,
    country: h.country || null,
    tag: h.tag ?? null,
    address: h.address ?? null,
    preOrderEnabled: h.preOrderEnabled ?? null,
    aiportCodeCity: h.aiportCodeCity ?? null,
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
function add(id, section, rule, expected, status, actual, extra = {}) {
  n += 1;
  rows.push({ n, bugId: id, section, rule, expected, status, actual, ...extra });
  counts[status] = (counts[status] || 0) + 1;
  console.log(`[${status}] #${id} ${rule} — ${String(actual).slice(0, 220)}`);
}

async function guestAuth(base) {
  const hash = Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': createRequestId(), 'X-Correlation-ID': uuid() },
  });
  const data = await r.json();
  const token = data?.token || data?.auth_token;
  if (!token) throw new Error(`guest auth failed ${base} ${r.status}`);
  return { base, token, correlationId: uuid() };
}

async function call(env, api, query) {
  const q = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const r = await fetch(`${env.base}${api}?${q}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${env.token}`,
      'X-Partner-Key': KEY,
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': env.correlationId,
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, SIGNING_KEY),
    },
  });
  let data;
  try { data = JSON.parse(await r.text()); } catch { data = {}; }
  return { http: r.status, hits: hitsOf(data).map(brief), total: data?.totalResults ?? data?.totalCount ?? null, info: data?.info || null };
}

async function main() {
  console.log('=== ENG-943 retest after fix ===');
  const canary = await guestAuth(CANARY);
  const ak = await guestAuth(AK);
  const flight = (env, q) => call(env, FLIGHT, { page: 0, perpage: 15, ...q });
  const picker = (env, q) => call(env, PICKER, { page: 0, perpage: 20, ...q });

  // ── #1 tripType domestic hides foreign ───────────────────────────────
  for (const code of ['LHR', 'DXB', 'SIN', 'CDG', 'JFK']) {
    const c = await flight(canary, { airport: code, tripType: 'domestic' });
    const has = rankOf(c.hits, code) != null;
    const allIndia = c.hits.every(isIndia);
    const pass = c.http < 500 && !has && (c.hits.length === 0 || allIndia);
    add(1, 'TRIPTYPE', `domestic hides ${code}`, 'no foreign / India-only or empty', pass ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} has${code}=${has} allIndia=${allIndia} top=${topStr(c.hits, 4)}`,
      { hits: c.hits.slice(0, 8) });
  }

  // ── #2 domestic BOM/DEL India-only no leak ───────────────────────────
  for (const code of ['BOM', 'DEL']) {
    const c = await flight(canary, { airport: code, tripType: 'domestic' });
    const nonIndia = c.hits.filter((h) => !isIndia(h));
    const pass = c.http === 200 && c.hits.length > 0 && nonIndia.length === 0 && rankOf(c.hits, code) === 1;
    add(2, 'TRIPTYPE', `domestic ${code} India-only`, 'India-only + code first', pass ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} nonIndia=${nonIndia.map((h) => codeOf(h)).join(',') || '0'} top=${topStr(c.hits, 6)}`,
      { nonIndia, hits: c.hits });
  }

  // ── #3 invalid tripType — by design falls back to international ──────
  for (const tripType of ['<script>', '!@#$', 'GARBAGE', 'true', 'domestic,']) {
    const c = await flight(canary, { airport: 'del', tripType });
    const a = await flight(ak, { airport: 'del', tripType });
    // Dev: unknown falls back to international — PASS if never 500 and returns results (or 4xx both OK)
    const pass = c.http < 500;
    add(3, 'TRIPTYPE', `invalid tripType=${tripType} (by design → international)`, 'never 500; fallback OK', pass ? 'KNOWN' : 'BUG',
      `canary HTTP ${c.http} n=${c.hits.length} top=${topStr(c.hits, 3)} | ak HTTP ${a.http} n=${a.hits.length}`,
      { canary: codes(c.hits).slice(0, 5), ak: codes(a.hits).slice(0, 5) });
  }

  // ── #4 picker + domestic hides foreign ───────────────────────────────
  for (const type of ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion']) {
    const c = await picker(canary, { q: 'LHR', type, tripType: 'domestic' });
    const has = rankOf(c.hits, 'LHR') != null;
    const pass = c.http < 500 && !has;
    add(4, 'PICKER', `${type} LHR+domestic hides LHR`, 'no LHR', pass ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} hasLHR=${has} top=${topStr(c.hits, 4)}`);
  }
  // Fast Track domestic empty expected (no Indian FT in dev)
  {
    const c = await picker(canary, { q: 'BOM', type: 'fasttrack', tripType: 'domestic' });
    add(4, 'PICKER', 'fasttrack domestic BOM (dev: no Indian FT → empty OK)', 'empty or India-only',
      c.http < 500 && (c.hits.length === 0 || c.hits.every(isIndia)) ? 'KNOWN' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} top=${topStr(c.hits, 4)}`);
  }

  // ── #5 DEL first in pickers that have DEL inventory ──────────────────
  for (const type of ['lounge', 'fasttrack', 'dutyfree', 'meetngreet', 'porter', 'airportcompanion']) {
    const c = await picker(canary, { q: 'DEL', type });
    const rank = rankOf(c.hits, 'DEL');
    // Dev: lounge (and maybe others) may lack DEL products — then NOT expect first
    if (type === 'lounge' && (c.hits.length === 0 || rank == null)) {
      add(5, 'PICKER', `lounge DEL first (dev: no lounge products for DEL)`, 'may be absent', 'KNOWN',
        `HTTP ${c.http} n=${c.hits.length} DEL@${rank || 'MISS'} top=${topStr(c.hits, 5)}`);
      continue;
    }
    const pass = c.http === 200 && rank === 1;
    add(5, 'PICKER', `${type} code DEL first`, 'DEL rank 1 when in inventory', pass ? 'PASS' : (rank == null ? 'KNOWN' : 'BUG'),
      `HTTP ${c.http} n=${c.hits.length} DEL@${rank || 'MISS'} top=${topStr(c.hits, 5)}`);
  }
  // BOM should still be first in lounge
  {
    const c = await picker(canary, { q: 'BOM', type: 'lounge' });
    add(5, 'PICKER', 'lounge code BOM first (control)', 'BOM rank 1', rankOf(c.hits, 'BOM') === 1 ? 'PASS' : 'BUG',
      `BOM@${rankOf(c.hits, 'BOM') || 'MISS'} top=${topStr(c.hits, 4)}`);
  }

  // ── #6 mumbay in pickers ─────────────────────────────────────────────
  for (const type of ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion', 'fasttrack']) {
    const c = await picker(canary, { q: 'mumbay', type });
    const rank = rankOf(c.hits, 'BOM');
    const pass = c.http === 200 && rank != null && rank <= 2;
    add(6, 'PICKER', `${type} typo mumbay → BOM`, 'BOM near top', pass ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} BOM@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
  }

  // ── #7 chenai in pickers ─────────────────────────────────────────────
  for (const type of ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion', 'fasttrack']) {
    const c = await picker(canary, { q: 'chenai', type });
    const rank = rankOf(c.hits, 'MAA');
    // MAA may lack products in some pickers
    if (c.hits.length === 0) {
      add(7, 'PICKER', `${type} typo chenai → MAA`, 'MAA near top or inventory empty', 'KNOWN',
        `HTTP ${c.http} n=0 (no inventory for query/type?)`);
      continue;
    }
    const pass = c.http === 200 && rank != null && rank <= 2;
    add(7, 'PICKER', `${type} typo chenai → MAA`, 'MAA near top', pass ? 'PASS' : 'BUG',
      `HTTP ${c.http} n=${c.hits.length} MAA@${rank || 'MISS'} top=${topStr(c.hits, 4)}`);
  }

  // ── #8 SMT India-first on pickers (except Fast Track) ────────────────
  for (const type of ['lounge', 'porter', 'meetngreet', 'dutyfree', 'airportcompanion']) {
    const c = await picker(canary, { q: 'a', type, perpage: 15 });
    const indiaFirst = c.hits.length > 0 && isIndia(c.hits[0]);
    add(8, 'PICKER', `SMT India-first type=${type} q=a`, 'India first',
      c.hits.length === 0 ? 'NOT_TESTED' : (indiaFirst ? 'PASS' : 'BUG'),
      `indiaFirst=${indiaFirst} top=${topStr(c.hits, 6)} countries=${c.hits.slice(0, 6).map((h) => h.country).join('|')}`);
  }
  {
    const c = await picker(canary, { q: 'a', type: 'fasttrack', perpage: 15 });
    add(8, 'PICKER', 'Fast Track q=a global order (no India-first required)', 'global OK / may be empty domestic',
      c.http < 500 ? 'KNOWN' : 'BUG',
      `n=${c.hits.length} top=${topStr(c.hits, 5)} indiaFirst=${c.hits[0] ? isIndia(c.hits[0]) : '-'}`);
  }
  // flight browse India-first
  {
    const c = await flight(canary, { airport: 'a', perpage: 15 });
    add(8, 'FLIGHT', 'SMT India-first flight airport=a', 'India first',
      c.hits.length && isIndia(c.hits[0]) ? 'PASS' : 'BUG',
      `indiaFirst=${c.hits[0] ? isIndia(c.hits[0]) : false} top=${topStr(c.hits, 6)}`);
  }

  // ── #9 Chhatrapati → BOM ─────────────────────────────────────────────
  {
    const c = await flight(canary, { airport: 'Chhatrapati' });
    const a = await flight(ak, { airport: 'Chhatrapati' });
    const rank = rankOf(c.hits, 'BOM');
    add(9, 'FLIGHT', 'name Chhatrapati → BOM', 'BOM near top (≤2)',
      c.http === 200 && rank != null && rank <= 2 ? 'PASS' : 'BUG',
      `canary BOM@${rank || 'MISS'} top=${topStr(c.hits, 5)} | ak BOM@${rankOf(a.hits, 'BOM') || 'MISS'} top=${topStr(a.hits, 5)}`);
  }

  // ── #10 bangalor — still being looked into ───────────────────────────
  {
    const c = await flight(canary, { airport: 'bangalor' });
    const a = await flight(ak, { airport: 'bangalor' });
    const rank = rankOf(c.hits, 'BLR');
    const top = codeOf(c.hits[0]);
    add(10, 'FLIGHT', 'typo bangalor → BLR (dev: being looked into)', 'BLR near top',
      rank != null && rank <= 2 ? 'PASS' : 'BUG',
      `top=${top} BLR@${rank || 'MISS'} | ak top=${codeOf(a.hits[0])} BLR@${rankOf(a.hits, 'BLR') || 'MISS'} top=${topStr(c.hits, 5)}`);
  }

  // ── #11 madras → Chennai — being checked ─────────────────────────────
  {
    const c = await flight(canary, { airport: 'madras' });
    const a = await flight(ak, { airport: 'madras' });
    const rank = rankOf(c.hits, 'MAA');
    add(11, 'FLIGHT', 'synonym madras → MAA (dev: alias not picked up yet)', 'MAA near top',
      rank != null && rank <= 2 ? 'PASS' : 'BUG',
      `MAA@${rank || 'MISS'} top=${topStr(c.hits, 5)} | ak MAA@${rankOf(a.hits, 'MAA') || 'MISS'} top=${topStr(a.hits, 5)}`);
  }

  // ── #12 Local Offers — only DXB/AUH in data ──────────────────────────
  for (const code of ['DXB', 'AUH', 'BOM', 'DEL']) {
    const c = await flight(canary, { airport: code });
    const hit = c.hits.find((h) => codeOf(h) === code) || c.hits[0];
    const tag = hit?.tag;
    const expectTag = code === 'DXB' || code === 'AUH';
    const pass = expectTag ? (tag != null && String(tag).length > 0) : (tag == null || tag === '');
    add(12, 'DETAILS', `Local Offers tag ${code} (data: only DXB/AUH)`, expectTag ? 'tag present' : 'tag absent',
      codeOf(hit) === code && pass ? 'PASS' : 'BUG',
      `tag=${tag} label=${hit?.aiportCodeCity} pre=${hit?.preOrderEnabled}`);
  }

  // ── #13 after nearby = name matches, not nearby ──────────────────────
  {
    const c = await flight(canary, { airport: 'DEL', perpage: 12 });
    // Document: top should be DEL, next few nearby-ish, later may be name matches
    const top = codeOf(c.hits[0]);
    const after = c.hits.slice(1, 8).map((h) => `${codeOf(h)}:${h.city}:${h.airportName?.slice(0, 40)}`);
    add(13, 'NEARBY', 'DEL after-top rows (dev: name matches not nearby)', 'DEL first; later rows may be name matches',
      top === 'DEL' ? 'KNOWN' : 'BUG',
      `top=${top} after=${after.join(' | ')}`);
  }

  // Extra smoke: mumbai airport normalize + dubaii + london still good
  for (const t of [
    { q: 'london', expect: ['LHR', 'LGW', 'LON'], max: 2 },
    { q: 'dubaii', expect: ['DXB'], max: 2 },
    { q: 'new york', expect: ['JFK', 'LGA', 'EWR', 'NYC'], max: 2 },
  ]) {
    const c = await flight(canary, { airport: t.q });
    const rank = rankOf(c.hits, t.expect);
    add('SMOKE', 'FLIGHT', `smoke "${t.q}"`, `${t.expect.join('|')} top ${t.max}`,
      c.http === 200 && rank != null && rank <= t.max ? 'PASS' : 'BUG',
      `rank=${rank || 'MISS'} top=${topStr(c.hits, 5)}`);
  }

  const report = {
    task: 'ENG-943',
    ranAt: new Date().toISOString(),
    canary: CANARY,
    ak: AK,
    partner: PID,
    note: 'Retest after Shubham PHP deploy. #3/#5/#12/#13 per product explanation. #10/#11 still open per dev.',
    counts,
    bugs: rows.filter((r) => r.status === 'BUG'),
    rows,
  };
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));

  const byBug = {};
  for (const r of rows) {
    const k = String(r.bugId);
    byBug[k] = byBug[k] || { PASS: 0, BUG: 0, KNOWN: 0, NOT_TESTED: 0, DIFF: 0 };
    byBug[k][r.status] = (byBug[k][r.status] || 0) + 1;
  }

  const md = [
    `# ENG-943 retest after fix (SMT · canary)`,
    '',
    `**Ran:** ${report.ranAt}`,
    `**Canary:** ${CANARY} · **AK:** ${AK} · partner SMT`,
    '',
    `## Score`,
    '',
    `| PASS | BUG | KNOWN | NOT_TESTED |`,
    `|-----:|----:|------:|-----------:|`,
    `| ${counts.PASS} | ${counts.BUG} | ${counts.KNOWN} | ${counts.NOT_TESTED} |`,
    '',
    `## By original bug id`,
    '',
    `| Bug# | PASS | BUG | KNOWN | NT | Verdict |`,
    `|------|-----:|----:|------:|---:|---------|`,
    ...Object.entries(byBug).map(([id, v]) => {
      const verdict = v.BUG > 0 ? '**FAIL**' : v.PASS > 0 ? 'PASS' : 'KNOWN/NT';
      return `| ${id} | ${v.PASS || 0} | ${v.BUG || 0} | ${v.KNOWN || 0} | ${v.NOT_TESTED || 0} | ${verdict} |`;
    }),
    '',
    `## Failures`,
    '',
    ...(report.bugs.length ? report.bugs.map((b) => `- **#${b.bugId}** ${b.rule} — ${b.actual}`) : ['- none']),
    '',
    `## Full`,
    '',
    `| # | Bug | Rule | Status | Actual |`,
    `|---|-----|------|--------|--------|`,
    ...rows.map((r) => `| ${r.n} | ${r.bugId} | ${String(r.rule).replace(/\|/g, '\\|')} | **${r.status}** | ${String(r.actual).replace(/\|/g, '\\|').slice(0, 160)} |`),
  ].join('\n');
  fs.writeFileSync(OUT_MD, md);

  console.log('\n=== COUNTS ===', counts);
  console.log('BY BUG', byBug);
  console.log('FAILURES', report.bugs.length);
  console.log('Report', OUT_MD);
  if (counts.BUG > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
