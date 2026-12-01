# Shared platform

Cross-cutting auth, HTTP client, signing, config, CLI, validators, and the **B2B regression harness**.

Product case logic stays under `travel-apis/{hotel,flight,cab}`. Do not put product-specific probes here.

## Layout

```text
shared/
  config/env.js          # BASE_URL, partner, hotel defaults
  lib/                   # authService, TravelVipClient, signature, testUtils
  cli/                   # tvip runner helpers
  validators/            # Jest-oriented validators
  regression/            # B2B pack harness (hotel + flight)
    index.js             # barrel — import from #shared/regression
    suite.js             # createSuiteRunner (banner / fail-fast / reports)
    suiteArgs.js         # parseTags, want, ensureSuiteEnv
    session.js           # openProductSession, noteCallBase
    report.js            # row / tally / printTables
    writeReports.js      # JSON + MD + HTML + Excel
    spawnProbe.js        # spawnNode + mergeRowsFromReport
    layers/auth.js       # shared AUTH spawn
    layers/corr.js       # shared CORR scoring
```

## Import style

`package.json` maps `#shared/*` to this tree:

```js
import {
  parseTags,
  want,
  ensureSuiteEnv,
  createSuiteRunner,
  runAuth,
  scoreCorrelation,
  row,
} from '#shared/regression';

import { authenticate } from '#shared/lib/authService.js';
import { config } from '#shared/config/env.js';
import { deepClone, futureDate } from '#shared/lib/testUtils.js';
```

## Regression flow

```text
suite entry (hotel/flight)
  → createSuiteRunner + ensureSuiteEnv
  → product layers (smoke / validate / e2e / …)
  → shared AUTH / CORR when tagged
  → writeRegressionReports → reports/<slug>-<env>-<date>.*
```

PASS / BUG / NOT TESTED scoring and ALLOW_BOOK behavior stay in product layers and probes.
