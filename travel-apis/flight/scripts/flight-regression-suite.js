/**
 * Flight B2B pre-deploy regression — no reschedule.
 *
 *   $env:BASE_URL='https://api-staging.travelvip.ai'
 *   $env:TIER_ID='10546901'
 *   npm run flight:regression
 *
 * Tags: SMOKE,SEARCH,AUTH,VALIDATE,CORR,E2E,PRICE,CANCEL
 */
import {
  parseTags,
  want,
  ensureSuiteEnv,
  hasFailFast,
  createSuiteRunner,
  runAuth,
  scoreCorrelation,
  row,
} from '#shared/regression';
import { openFlightSession, scoreRiyaLeak } from '../src/regression/session.js';
import { runSmoke } from '../src/regression/layers/smoke.js';
import { runSearch } from '../src/regression/layers/search.js';
import { runValidate } from '../src/regression/layers/validate.js';
import { runE2e } from '../src/regression/layers/e2ePrice.js';
import { runProductAuth } from '../src/regression/layers/productAuth.js';
import { runCancel } from '../src/regression/layers/cancel.js';

const CWD = process.cwd();
const DEFAULT_TAGS = ['SMOKE', 'SEARCH', 'AUTH', 'VALIDATE', 'CORR', 'E2E', 'PRICE', 'CANCEL'];

async function main() {
  ensureSuiteEnv({ partnerPid: 'vgm' });
  process.env.SKIP_RESCHEDULE = process.env.SKIP_RESCHEDULE || '1';

  const tags = parseTags({ envKey: 'FLIGHT_REGRESSION_TAGS', defaults: DEFAULT_TAGS });
  const failFast = hasFailFast();
  if (want(tags, 'PRICE', 'CANCEL') && !tags.has('E2E')) tags.add('E2E');
  if (want(tags, 'VALIDATE')) tags.add('AUTH');
  if (tags.has('CORR') && !want(tags, 'SMOKE', 'SEARCH', 'E2E', 'CANCEL')) tags.add('SMOKE');

  const runner = createSuiteRunner({
    title: 'Flight regression',
    suite: 'Flight B2B regression',
    reportSlug: 'flight-regression',
    tags,
    failFast,
    buildExtras: (ctx) => ({ e2eBooks: ctx.e2eBooks || [] }),
  });
  runner.printBanner();

  if (want(tags, 'AUTH')) {
    await runner.runLayer('AUTH token / refresh / user session', 'AUTH', () => runAuth(CWD));
  }
  if (want(tags, 'VALIDATE')) {
    await runner.runLayer('VALIDATE issue-ticket', 'VALIDATE', () => runValidate(CWD));
  }

  const needLive = want(tags, 'SMOKE', 'SEARCH', 'CORR', 'E2E', 'PRICE', 'CANCEL', 'AUTH');
  if (needLive) runner.setCtx(await openFlightSession());

  if (want(tags, 'AUTH') && runner.getCtx().client) {
    await runner.runLayer('AUTH product APIs', 'AUTH', () => runProductAuth(runner.getCtx()));
  }
  if (want(tags, 'SMOKE')) {
    await runner.runLayer('SMOKE', 'SMOKE', () => runSmoke(runner.getCtx()));
  }
  if (want(tags, 'SEARCH')) {
    await runner.runLayer('SEARCH / dates / RT O&D', 'SEARCH', () => runSearch(runner.getCtx(), CWD));
  }
  if (want(tags, 'E2E', 'PRICE', 'CANCEL')) {
    await runner.runLayer('E2E / PRICE', 'E2E', () => runE2e(runner.getCtx(), {
      cancel: tags.has('CANCEL'),
      checkPrice: tags.has('PRICE') || tags.has('E2E'),
    }));
  }
  if (want(tags, 'CANCEL')) {
    await runner.runLayer('CANCEL', 'CANCEL', () => runCancel(runner.getCtx()));
  }

  if (needLive) {
    const leak = scoreRiyaLeak(runner.getCtx());
    runner.rows.push(row(leak.tag, leak.section, leak.id, leak.rule, leak.how, leak.expected, leak.actual, leak.status));
  }

  if (want(tags, 'CORR')) {
    runner.rows.push(...scoreCorrelation(runner.getCtx(), { product: 'flight' }));
  }

  runner.finish();
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exitCode = 1;
});
