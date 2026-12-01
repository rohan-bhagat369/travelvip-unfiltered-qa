/**
 * TravelVIP shared regression harness.
 *
 * Suites and layers should import from `#shared/regression` (or this file).
 * Product case logic stays under travel-apis/{hotel,flight,cab}.
 */

export {
  tally,
  row,
  errCode,
  brief,
  printTables,
  writeJson,
} from './report.js';

export {
  enrichReport,
  toMarkdown,
  toHtml,
  writeExcel,
  writeRegressionReports,
} from './writeReports.js';

export {
  spawnNode,
  mergeRowsFromReport,
} from './spawnProbe.js';

export {
  parseTags,
  want,
  envLabel,
  ensureSuiteEnv,
  hasFailFast,
} from './suiteArgs.js';

export {
  openProductSession,
  noteCallBase,
} from './session.js';

export { createSuiteRunner } from './suite.js';

export { runAuth } from './layers/auth.js';
export { scoreCorrelation } from './layers/corr.js';
