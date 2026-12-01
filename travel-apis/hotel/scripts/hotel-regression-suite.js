/**
 * Hotel B2B pre-deploy regression — same repo (Travel VIP API Automation).
 *
 *   $env:BASE_URL='https://api-staging.travelvip.ai'
 *   $env:TIER_ID='10546901'
 *   npm run hotel:regression
 *
 * Tags (comma): SMOKE,LISTING,STARBOOK,UNAVAIL,STARSRP,CHAINBRAND,CHAINBRANDVAL,NEGPRICE,AUTH,VALIDATE,ENCRYPT,CORR,E2E,PRICE,PAN,GST,CANCEL,TWONAME,RIYA
 * Default = SMOKE through CANCEL including UNAVAIL/STARSRP/CHAINBRAND/NEGPRICE (no book for those tags).
 * Reschedule is permanently out of this pack (hotel and flight).
 *
 *   npm run hotel:regression:smoke
 *   node travel-apis/hotel/scripts/hotel-regression-suite.js --tags LISTING,VALIDATE
 */
import {
  parseTags,
  want,
  ensureSuiteEnv,
  hasFailFast,
  createSuiteRunner,
  runAuth,
  scoreCorrelation,
} from '#shared/regression';
import { openHotelSession } from '../src/regression/session.js';
import { runSmoke } from '../src/regression/layers/smoke.js';
import { runListing } from '../src/regression/layers/listing.js';
import { runStarBook } from '../src/regression/layers/starBook.js';
import { runUnavail } from '../src/regression/layers/unavail.js';
import { runStarSrp } from '../src/regression/layers/starSrp.js';
import { runChainBrand, runChainBrandValue } from '../src/regression/layers/chainBrand.js';
import { runNegPrice } from '../src/regression/layers/negPrice.js';
import { runValidate } from '../src/regression/layers/validate.js';
import { runEncrypt } from '../src/regression/layers/encrypt.js';
import { runPanGst } from '../src/regression/layers/panGst.js';
import { runE2e } from '../src/regression/layers/e2ePrice.js';

const CWD = process.cwd();

const DEFAULT_TAGS = [
  'SMOKE', 'LISTING', 'STARBOOK', 'UNAVAIL', 'STARSRP', 'CHAINBRAND', 'NEGPRICE',
  'AUTH', 'VALIDATE', 'ENCRYPT', 'CORR',
  'PAN', 'GST', 'E2E', 'PRICE', 'CANCEL',
];

async function main() {
  ensureSuiteEnv({ partnerPid: 'vgm' });

  const tags = parseTags({ envKey: 'HOTEL_REGRESSION_TAGS', defaults: DEFAULT_TAGS });
  const failFast = hasFailFast();
  if (failFast) process.env.CATALOG_FAIL_FAST = '1';
  if (want(tags, 'PRICE', 'CANCEL') && !tags.has('E2E')) tags.add('E2E');
  if (want(tags, 'GST') && !tags.has('PAN')) tags.add('PAN');
  if (want(tags, 'VALIDATE')) tags.add('AUTH');
  if (tags.has('CORR') && !want(tags, 'SMOKE', 'ENCRYPT', 'PAN', 'E2E', 'TWONAME', 'RIYA')) {
    tags.add('SMOKE');
  }

  const runner = createSuiteRunner({
    title: 'Hotel regression',
    suite: 'Hotel B2B regression',
    reportSlug: 'hotel-regression',
    tags,
    failFast,
  });
  runner.printBanner();

  if (want(tags, 'LISTING')) {
    await runner.runLayer('LISTING pack', 'LISTING', () => runListing(CWD));
  }
  if (want(tags, 'STARBOOK')) {
    await runner.runLayer('STARBOOK filter/sort', 'STARBOOK', () => runStarBook(CWD));
  }
  if (want(tags, 'UNAVAIL')) {
    await runner.runLayer('UNAVAIL no-availability SRP + details', 'UNAVAIL', () => runUnavail(CWD));
  }
  if (want(tags, 'STARSRP')) {
    await runner.runLayer('STARSRP star filter vs details', 'STARSRP', () => runStarSrp(CWD));
  }
  if (want(tags, 'CHAINBRAND')) {
    await runner.runLayer('CHAINBRAND Chain/Brand filters + regression', 'CHAINBRAND', () => runChainBrand(CWD));
  }
  if (want(tags, 'CHAINBRANDVAL')) {
    await runner.runLayer('CHAINBRANDVAL Chain/Brand name spot-checks', 'CHAINBRANDVAL', () => runChainBrandValue(CWD));
  }
  if (want(tags, 'NEGPRICE')) {
    await runner.runLayer('NEGPRICE no negative baseFare / breakup', 'NEGPRICE', () => runNegPrice(CWD));
  }
  if (want(tags, 'AUTH')) {
    await runner.runLayer('AUTH token / refresh / user session', 'AUTH', () => runAuth(CWD));
  }
  if (want(tags, 'VALIDATE')) {
    await runner.runLayer('VALIDATE payload', 'VALIDATE', () => runValidate(CWD));
  }

  const needLive = want(tags, 'SMOKE', 'ENCRYPT', 'CORR', 'PAN', 'GST', 'E2E', 'PRICE', 'CANCEL', 'TWONAME', 'RIYA');
  if (needLive) runner.setCtx(await openHotelSession());

  if (want(tags, 'SMOKE')) {
    await runner.runLayer('SMOKE', 'SMOKE', () => runSmoke(runner.getCtx()));
  }
  if (want(tags, 'ENCRYPT')) {
    await runner.runLayer('ENCRYPT', 'ENCRYPT', () => runEncrypt(runner.getCtx(), { scanAllRiya: tags.has('RIYA') }));
  }
  if (want(tags, 'PAN', 'GST', 'TWONAME')) {
    await runner.runLayer('PAN / GST', 'PAN', () => runPanGst(runner.getCtx(), { twoName: tags.has('TWONAME') }));
  }
  if (want(tags, 'E2E', 'PRICE', 'CANCEL')) {
    await runner.runLayer('E2E / PRICE / CANCEL', 'E2E', () => runE2e(runner.getCtx(), {
      cancel: tags.has('CANCEL'),
      checkPrice: tags.has('PRICE') || tags.has('E2E'),
    }));
  }

  if (want(tags, 'CORR')) {
    runner.rows.push(...scoreCorrelation(runner.getCtx(), { product: 'hotel' }));
  }

  runner.finish();
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exitCode = 1;
});
