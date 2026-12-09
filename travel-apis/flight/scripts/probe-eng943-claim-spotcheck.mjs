/**
 * ENG-943 — quick retest of Shubham's claimed fixes (2026-12-08).
 *   node travel-apis/flight/scripts/probe-eng943-claim-spotcheck.mjs
 */
import fs from 'fs';
import path from 'path';
import {
  ENVS, PARTNERS, guestAuth, rawGet, search, codeOf, codes, topStr,
} from './lib-eng943-compare.mjs';

const OUT = path.join('travel-apis', 'flight', 'reports', `eng943-claim-spotcheck-2026-12-08.json`);
const rows = [];
const add = (row) => { rows.push(row); console.log(`${row.id.padEnd(28)} ${row.status.padEnd(10)} ${row.detail}`); };

async function crawl(env, partner, svc, { perpage = 500, maxPages = 40 } = {}) {
  const set = new Set();
  let apiTotal = null;
  for (let p = 0; p < maxPages; p += 1) {
    const r = await search(env, partner, svc, '', p, perpage);
    if (apiTotal == null && r.total != null) apiTotal = Number(r.total);
    if (!r.hits.length) break;
    let fresh = 0;
    for (const h of r.hits) {
      const c = codeOf(h);
      if (!c || set.has(c)) continue;
      set.add(c);
      fresh += 1;
    }
    if (fresh === 0) break;
    if (r.hits.length < perpage && apiTotal != null && set.size >= apiTotal) break;
  }
  return { n: set.size, apiTotal, codes: set };
}

async function crawlCustom(env, partnerName, pathName, queryBase, { perpage = 500, maxPages = 40, page0 = true } = {}) {
  const auth = await guestAuth(env, partnerName);
  const set = new Set();
  let apiTotal = null;
  for (let p = 0; p < maxPages; p += 1) {
    const page = page0 ? p : p + 1;
    const pageKey = queryBase.size !== undefined ? 'size' : 'perpage';
    const r = await rawGet(auth, pathName, { ...queryBase, page, [pageKey]: perpage, airport: queryBase.airport ?? '', q: queryBase.q ?? '' });
    if (apiTotal == null && r.total != null) apiTotal = Number(r.total);
    if (!r.hits.length) break;
    let fresh = 0;
    for (const h of r.hits) {
      const c = codeOf(h);
      if (!c || set.has(c)) continue;
      set.add(c);
      fresh += 1;
    }
    if (fresh === 0) break;
  }
  return { n: set.size, apiTotal, codes: set };
}

async function main() {
  console.log('ENVS', ENVS);
  await guestAuth('canary', 'smt');
  await guestAuth('canary', 'tvs');
  await guestAuth('beta', 'smt');
  await guestAuth('beta', 'tvs');

  // BC-01 Parking counts
  for (const partner of ['smt', 'tvs']) {
    const [b, c] = await Promise.all([crawl('beta', partner, 'parking'), crawl('canary', partner, 'parking')]);
    const expect = partner === 'smt' ? 283 : 278;
    const pass = Math.abs(c.n - expect) <= 5 && Math.abs(c.n - b.n) <= 5;
    add({
      id: `BC-01 parking ${partner}`,
      status: pass ? 'PASS' : 'FAIL',
      detail: `beta=${b.n} canary=${c.n} expect~${expect}`,
      beta: b.n, canary: c.n, expect,
    });
  }

  // BC-02 JSP flexi_cancel SMT India-only (~170 = 154+16)
  {
    const [b, c] = await Promise.all([crawl('beta', 'smt', 'jsp'), crawl('canary', 'smt', 'jsp')]);
    const pass = c.n >= 154 && c.n <= 200 && c.n < 1000;
    const hasNmi = c.codes.has('NMI');
    const hasDxn = c.codes.has('DXN');
    add({
      id: 'BC-02 jsp smt',
      status: pass ? 'PASS' : 'FAIL',
      detail: `beta=${b.n} canary=${c.n} NMI=${hasNmi} DXN=${hasDxn} (claim ~170)`,
      beta: b.n, canary: c.n, hasNmi, hasDxn,
    });
  }
  {
    const [b, c] = await Promise.all([crawl('beta', 'tvs', 'jsp'), crawl('canary', 'tvs', 'jsp')]);
    add({
      id: 'BC-02 jsp tvs',
      status: 'INFO',
      detail: `beta=${b.n} canary=${c.n}`,
      beta: b.n, canary: c.n,
    });
  }

  // abu dhabi ranking — AUH first on flights
  for (const partner of ['smt', 'tvs']) {
    const r = await search('canary', partner, 'flights', 'abu dhabi', 0, 10);
    const top = codes(r.hits)[0];
    add({
      id: `abu dhabi flights ${partner}`,
      status: top === 'AUH' ? 'PASS' : 'FAIL',
      detail: `top=${top} list=${topStr(r.hits, 5)}`,
      top,
    });
  }

  // Partner scoping pickers
  const pickerClaims = [
    { id: 'meetngreet', svc: 'meetngreet', claim: 799 },
    { id: 'porter', svc: 'porter', claimSmt: 414, claimTvs: 413 },
  ];
  for (const p of pickerClaims) {
    for (const partner of ['smt', 'tvs']) {
      const [b, c] = await Promise.all([crawl('beta', partner, p.svc), crawl('canary', partner, p.svc)]);
      const claim = p.claim ?? (partner === 'smt' ? p.claimSmt : p.claimTvs);
      const pass = Math.abs(c.n - claim) <= 5;
      add({
        id: `scope ${p.id} ${partner}`,
        status: pass ? 'PASS' : 'FAIL',
        detail: `beta=${b.n} canary=${c.n} claim~${claim}`,
        beta: b.n, canary: c.n, claim,
      });
    }
  }

  // Porter: TVS should NOT see DEL; SMT may not either per claim
  for (const partner of ['smt', 'tvs']) {
    const r = await search('canary', partner, 'porter', 'DEL', 0, 20);
    const hasDel = codes(r.hits).includes('DEL');
    const expectNo = partner === 'tvs'; // claim: TVS no longer sees DEL in Porter
    add({
      id: `porter DEL ${partner}`,
      status: expectNo ? (hasDel ? 'FAIL' : 'PASS') : 'INFO',
      detail: `hasDEL=${hasDel} top=${topStr(r.hits, 5)}`,
      hasDel,
    });
  }

  // Meet & Greet: LED gone
  for (const partner of ['smt', 'tvs']) {
    const r = await search('canary', partner, 'meetngreet', 'LED', 0, 20);
    const hasLed = codes(r.hits).includes('LED');
    add({
      id: `mng LED ${partner}`,
      status: hasLed ? 'FAIL' : 'PASS',
      detail: `hasLED=${hasLed} top=${topStr(r.hits, 5)}`,
      hasLed,
    });
  }

  // Duty Free / Companion custom (not in SERVICES)
  for (const partner of ['smt', 'tvs']) {
    const df = await crawlCustom('canary', partner, '/api/airportServices/getAirportList', { type: 'dutyfree', servicetype: 'dutyfree' });
    const ac = await crawlCustom('canary', partner, '/api/airportServices/getAirportList', { type: 'airportcompanion', servicetype: 'airportcompanion' });
    add({
      id: `dutyfree ${partner}`,
      status: Math.abs(df.n - 170) <= 10 ? 'PASS' : 'FAIL',
      detail: `canary=${df.n} claim~170`,
      canary: df.n,
    });
    add({
      id: `companion ${partner}`,
      status: Math.abs(ac.n - 423) <= 10 ? 'PASS' : 'FAIL',
      detail: `canary=${ac.n} claim~423`,
      canary: ac.n,
    });
  }

  // Invalid type → no data (not full list)
  for (const partner of ['smt', 'tvs']) {
    const auth = await guestAuth('canary', partner);
    const r = await rawGet(auth, '/api/airportServices/getAirportList', {
      type: 'garbage', servicetype: 'garbage', airport: 'del', page: 0, perpage: 20,
    });
    const n = r.hits.length;
    const noData = n === 0 || /no data|data not found|not found/i.test(String(r.info || r.error || r.text || ''));
    add({
      id: `invalid type ${partner}`,
      status: noData && n < 50 ? 'PASS' : 'FAIL',
      detail: `n=${n} http=${r.http} info=${String(r.info || '').slice(0, 60)} msg=${String(r.error?.message || '').slice(0, 60)}`,
      n, http: r.http,
    });
  }

  // Hidden SY/IL/LB still intentional on flights
  for (const partner of ['smt', 'tvs']) {
    const r = await search('canary', partner, 'flights', 'TLV', 0, 10);
    add({
      id: `hidden TLV flights ${partner}`,
      status: codes(r.hits).includes('TLV') ? 'FAIL' : 'PASS',
      detail: `top=${topStr(r.hits, 5)}`,
    });
  }

  const pass = rows.filter((r) => r.status === 'PASS').length;
  const fail = rows.filter((r) => r.status === 'FAIL').length;
  const info = rows.filter((r) => r.status === 'INFO').length;
  const summary = { ranAt: new Date().toISOString(), envs: ENVS, pass, fail, info, rows };
  fs.writeFileSync(OUT, JSON.stringify(summary, null, 2));
  console.log(`\nPASS=${pass} FAIL=${fail} INFO=${info} → ${OUT}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
