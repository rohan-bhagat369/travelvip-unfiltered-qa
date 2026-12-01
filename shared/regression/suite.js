import path from 'path';
import { config } from '../config/env.js';
import { tally, printTables } from './report.js';
import { writeRegressionReports } from './writeReports.js';
import { envLabel } from './suiteArgs.js';

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Shared regression suite shell: banner, rows, fail-fast, HTML/MD/JSON/Excel writers.
 * Product packs keep layer order; this only owns the finish/reporting contract.
 */
export function createSuiteRunner({
  title,
  suite,
  reportSlug,
  tags,
  failFast = false,
  baseUrl = config.baseUrl,
  buildExtras = () => ({}),
} = {}) {
  const rows = [];
  const started = Date.now();
  let ctx = { calls: [], corrId: process.env.CORRELATION_ID };

  const out = path.join(
    'reports',
    `${reportSlug}-${envLabel(baseUrl)}-${stamp()}.json`,
  );

  const getCtx = () => ctx;
  const setCtx = (next) => {
    ctx = next;
    return ctx;
  };

  const printBanner = () => {
    console.log(title);
    console.log('Base:', baseUrl);
    console.log('Tier:', process.env.TIER_ID);
    console.log('Corr:', process.env.CORRELATION_ID);
    console.log('Tags:', [...tags].join(','));
  };

  const finish = (stoppedOn = null) => {
    const score = tally(rows);
    const report = {
      suite,
      ranAt: new Date().toISOString(),
      elapsedMs: Date.now() - started,
      baseUrl,
      tags: [...tags],
      correlationId: process.env.CORRELATION_ID,
      bookingRefId: ctx.bookingRefId || null,
      bookingStatus: ctx.bookingStatus || null,
      stoppedOn,
      score,
      hops: ctx.calls || [],
      rows,
      ...buildExtras(ctx),
    };
    const paths = writeRegressionReports(report, out, { latestFolder: reportSlug });
    printTables(rows);
    console.log('\n========== SCORE ==========');
    console.log(score);
    console.log('JSON:  ', paths.jsonPath);
    console.log('MD:    ', paths.mdPath);
    console.log('HTML:  ', paths.htmlPath);
    console.log('Excel: ', paths.xlsxPath);
    console.log('Latest:', paths.latest.md);
    if (score.BUG > 0) process.exitCode = 1;
    return score;
  };

  const stopIfFailFast = (layer) => {
    if (failFast && tally(rows).BUG > 0) {
      finish(layer);
      process.exit(1);
    }
  };

  const runLayer = async (label, tagOrTags, fn) => {
    const names = Array.isArray(tagOrTags) ? tagOrTags : [tagOrTags];
    console.log(`\n----- ${label} -----`);
    const extra = await fn();
    if (Array.isArray(extra) && extra.length) rows.push(...extra);
    stopIfFailFast(names[0]);
  };

  return {
    rows,
    getCtx,
    setCtx,
    out,
    printBanner,
    finish,
    stopIfFailFast,
    runLayer,
  };
}
