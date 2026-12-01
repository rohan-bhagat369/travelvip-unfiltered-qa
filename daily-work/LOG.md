# Rohan’s daily work log

One file for all days. **Newest date at the top.**  
Any agent: append under today’s `## YYYY-MM-DD` (create that heading if missing). Prefer task id; if none, short summary.

---

## 2026-12-01

**Summary:** Safe cleanup + shared regression harness; ENG-944 Nexus Pass; Byufuel ENG-997 earlier.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| Framework | Other | Reframed regression harness: `#shared/regression` barrel, `createSuiteRunner`, product CORR labels, shared README | Pass | Hotel/flight smoke OK via new suite shell |
| Cleanup | Other | Removed remaining temp: `_unsorted` (134), dump/once/monkey scripts, `other/_scratch`, byufuel `_tmp` + `.tmp-pw` | Pass | No `_tmp`/`_unsorted`/`_scratch` left |
| Cleanup | Other | Removed byufuel report screenshots + videos (~251 MB; left APK extract assets) | Pass | `disagree-retest` / `parity-growexponential` media gone |
| Cleanup | Other | Safe junk purge + shared regression harness (`shared/regression`); suiteArgs/session/deepClone; package.json drift | Pass (wiring) | Hotel/flight smoke ran via new harness; staging SMOKE search/airports BUGs pre-existing; `reports/*-regression-staging-2026-12-01.*` |
| [ENG-944](https://tracker.travelvip.ai/tasks/ENG-944) | Other (Nexus) | Prod read-only dashboard recheck — list/filters, Atul Booked detail, My bookings PNR + WA draft | Pass | BR1796108023357284 PNR LCTN4G; `PROD-READONLY-2026-12-01.md` |
| [ENG-997](https://tracker.travelvip.ai/tasks/ENG-997) | Byufuel | Filed ByuFuel triage: driver History reports show in Azure app, missing in Credible after itinerary complete; assigned Rohan + Mayur | Logged | ByuFuel project · Triage · High; canceled wrong Byufuel-partner ENG-12 |

---

## 2026-11-30

**Summary:** ENG-944 prod Nexus read-only Partial; PREPROD alert channels / ENG-943 / ENG-936 earlier.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-944](https://tracker.travelvip.ai/tasks/ENG-944) | Other (Nexus) | Prod Nexus read-only — recommendations detail/filters/search/badge + My bookings empty + Book for customer page | Partial | Phone 7219784663 Customer selected + Not opened; no Book this/Assign/WA; `PROD-READONLY-2026-11-30.md` |
| PREPROD alert channels | Other | Retest Dev URL sheet by slug after deploy; live alerts on backend + flight; monitor rest | Partial | Critical display/slug OK; backend RateHawk + SMT book/cancel firing; critical/vendor/provider still quiet — monitor next days; `preprod-alert-channels-retest-2026-11-30.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Retest Shubham fixes on canary + canary-shop (getAirportList); booking left manual | Partial | 130P/2B then partner-order clarified |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Partner order: SMT=global, TVS=India-first (not a bug) | Pass | `APT-ENG943-01` wontfix; `eng943-retest-2026-11-30.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Manual books on canary-shop — 6/7 services | Partial | Lounge/FT/MG/Porter/DF/Flight; missing Airport Companion; `eng943-manual-books-2026-11-30.md` |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight | T7a Supplier Cancelled alert recheck — still missing | Fail | `BR1796033567426491` Cancelled; Timeout yes; no Supplier Cancelled; `eng936-t7a-once-2026-11-30.md` |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight / Hotel / Cab | Sim re-enabled retest — T2/T5/T6 + Timeout alerts PASS; T7a Supplier Cancelled still missing | Partial | `eng936-sim-on-retest-2026-11-30.md`; T7a `BR1796032928627738` |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight / Hotel / Cab / Lounge / FT / eSIM | Full retest Tests 1–6 + webhooks T3b/T7/T8/T9 + inventory | Partial | T1/T3 PASS; T2/T5/T6 sim BUG; webhooks API 7/7; T7a Mattermost Supplier Cancelled missing; Attractions/B/Stripe blocked; `eng936-theta-2026-11-30.md` |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight | T7b Pending no-PNR → cancel `PNR_NOT_FOUND` → CANCELLED — check extra Supplier Cancelled alert | Pass | `BR1796030042218154`; no `wallet.supplier_cancelled_no_request`; TrackStatus Confirmed race PNR `X468TB`; `eng936-t7b-pending-nopnr-retest-2026-11-30.md` |

---

## 2026-11-29

**Summary:** ENG-944 assisted booking WhatsApp options quick flow PASS on gamma.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-944](https://tracker.travelvip.ai/tasks/ENG-944) | Other (Nexus/Shop) | Quick flow: send options → customer pick → Book this → Confirmed → Assign owner → WA confirm dialog | Pass | `BR1795952858383151` PNR SIM-VN2AUN; +91 7219784663; `mcp/reports/eng944-recommendations/QUICK-FLOW-2026-11-29.md` |
| [ENG-944](https://tracker.travelvip.ai/tasks/ENG-944) | Other (Nexus/Shop) | Full checklist vs dashboard — assign/filters/rec statuses OK; RT booking verified; Booked / Customer selected / Not opened states checked | Partial | ENG944-PNR1; OW `BR1795952858383151` + RT `BR1795955245105464`; My bookings `PNR / conf.` still blank and WhatsApp confirm still omits PNR; customer My options needs login; E6/E7/E8 blocked by alpha-web Search failed; `FULL-CHECKLIST-2026-11-29.md` |

---

## 2026-11-27

**Summary:** ENG-936 T7b extra-alert fix retest PASS; ByuFuel triage earlier.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight | T7b Pending no-PNR + CANCELLED (same as BR1795699539636345) — alert still fires | Fail | `BR1795774355501595` · Supplier Cancelled @ 15:42:40 IST; `eng936-t7b-pending-nopnr-retest-2026-11-27.md` |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight | T7b retest — partner cancel then CANCELLED; no Supplier Cancelled alert | Pass | `BR1795773791491952` PNR W51F9L; Pending no-PNR still alerts as expected; `eng936-t7b-retest-2026-11-27.md` |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Hotel / Flight / Cab / Other | Posted QA Passed comment @Amaan + status → QA Passed (Nova API + DB + beta-shop) | Pass | Activity comment; combined report `NOVA-COMBINED-PASS-REPORT-2026-11-27.md` |
| [ENG-935](https://tracker.travelvip.ai/tasks/ENG-935) | Hotel | Retest agent-balance fail with fresh X-Correlation-ID on theta (vendor suggestion) | Fail — still agent balance | BR1795760719755070 · BR1795760761259020 · CIDs d79e2ff6 / bbd21f3f |
| [ENG-939](https://tracker.travelvip.ai/tasks/ENG-939) | Byufuel | Created triage issue — Payment details misaligned / text overlapping; assigned Rohan + Mayur | Done | ByuFuel project · Triage · High |
| [ENG-893](https://tracker.travelvip.ai/tasks/ENG-893) | Flight | Posted retest comment to Sharayu — 4 fixes verified, B1–B19 still open | Done | Comment + `ENG-893-QA Results-2026-11-27.md` |
| [ENG-893](https://tracker.travelvip.ai/tasks/ENG-893) | Flight | Smoke test of Sharayu's B1–B19 fixes on preprod, no book, fresh date 2027-02-16 | Partial — B15/B16/B17/B10 live; B18 still accepted; TBO absent from all searches (state COMPLETE); TBO checks blocked | `travel-apis/flight/reports/aggregation-tbo-riya-preprod/SMOKE-NOBOOK-RESULTS-2027-02-16.json`; qa:log |
| [ENG-893](https://tracker.travelvip.ai/tasks/ENG-893) | Flight | Final retest after Sharayu's fixes, no book: full suite (13 scenarios, 0 booking calls) + extended smoke; found the tier follows the last created session (earlier "TBO missing" runs were our session order); withdrew B3 | Partial — full suite 451 PASS / 27 BUG; fixed B4, B10, B15, B16, B17; open B1, B2, B5, B7, B8, B11, B12, B13, B18, B19 (SSR) | `travel-apis/flight/reports/aggregation-tbo-riya-preprod/ENG-893-FINAL-RETEST-2026-11-27.md`; qa:log |
| [ENG-942](https://tracker.travelvip.ai/tasks/ENG-942) | Byufuel | Created triage — Manage Request Supplier dropdown shows empty entries; assigned Rohan + Mayur | Done | ByuFuel project · Triage · High |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Created task from Shubham airport-search changelog — canary-shop vs ak-shop test list | Done | In QA · Travel VIP · assigned Rohan · CC Shubham |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Deep SMT airport-search canary vs ak (297 cases) — diffs found; tracker not updated yet | Partial | `eng943-airport-search-smt-deep-2026-11-27.md` · 173P/35B/87D |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other (Shop) | Retest after Shubham fix — #1/#2 PASS; pickers #4/#6/#8/#9 still FAIL on canary-api | Partial | `eng943-retest-after-fix-2026-11-27.md` |

---

## 2026-11-27

**Summary:** ENG-822 Nova changelog retest (sanity + 43 payload + live books); Cab Confirmed; Flight stuck Pending reproduced + retry Confirmed; Hotel Failed agent balance.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Other (DB) | Elevated `booking.status` stays pending while item Confirmed/Failed → **NOVA-DB-01 High**; Tracker @Amaan | Fail | Cab/flight Confirmed + hotel Failed all header `pending`; API status OK |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Hotel / Flight / Cab | DB checks on today’s 4 Nova BRs | Partial | Hotel Failed+refunded PASS; Cab Confirmed PASS; unique flight Confirmed PNR `9DRIPG` PASS; stuck flight captured/no PNR CHECK — `NOVA-DB-CHECKS-2026-11-27.md` |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Flight | Pending `BR1795760792486772` = Mattermost same-passenger (Riya PNR BX27HK0004 / Rohan Bhagat); unique pax retry Confirmed | Pass | `critical-vendor-alerts-dev`; Confirmed `BR1795761481385115` Kabir MehtaEMUBJ BLR–HYD; `nova-flight-retry-unique.json` |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Hotel / Flight / Cab | Full B2B API retest on Nova with staging creds; Tracker @Amaan | Partial (Hotel/Flight) · Cab Pass | `other/_scratch/NOVA-FULL-RETEST-2026-11-27.md`; NOVA-FLT-01 reproduced `BR1795760792486772`; retry Confirmed `BR1795760892269697`; cab `BR1795760721521021` |

---

## 2026-11-26

**Summary:** theta-api one OW flight Confirmed (staging vgm); ENG-822 Nova retest earlier (Cab+Flight Confirmed, Hotel Failed agent balance); ENG-826 / TravelX / ENG-935–936 earlier.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-290](https://tracker.travelvip.ai/tasks/ENG-290) | Flight | One live OW book on **theta-api** with api-staging vgm creds (BOM–DEL, 1 ADT) | Pass | Confirmed `BR1795704953891779` PNR `ICY3VD` SG602; left Pending then retry; `travel-apis/flight/reports/theta-one-book-2026-11-26.json` |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Hotel / Flight / Cab | Full retest on Nova with **api-staging** `.env` creds; sanity + 43-route payload (`ALLOW_BOOK=1`) + live books; flight retry Confirmed; Tracker @Amaan | Partial (Hotel/Flight) · Cab Pass | `other/_scratch/NOVA-FULL-RETEST-2026-11-26.md`; qa:log NOVA-FLT-01 / NOVA-HTL-03; BR cab Confirmed · flight Confirmed BR1795694347587583 |
| [ENG-936](https://tracker.travelvip.ai/tasks/ENG-936) | Flight / Hotel / Cab / Lounge / FT / eSIM | Tests 1–6 + webhooks + inventory; DB Test 6 PASS all 6 products (captured / refund_rows=0); Attractions+Stripe Test11+Case B still BLOCKED | Partial | `travel-apis/reports/eng936-theta-2026-11-26.md`; `eng936-inventory-remaining-2026-11-26.*` |
| [ENG-935](https://tracker.travelvip.ai/tasks/ENG-935) | Flight / Hotel / Cab | A–J done earlier; Case B+K attempted — both BLOCKED (wallet too high / create-booking 404 on theta) | Partial | `travel-apis/reports/eng935-theta-wallet-charge-first-2026-11-26.md`; qa:log; HTL-ENG935-01 |
| [ENG-933](https://tracker.travelvip.ai/open-task/ENG-933?partner=travelvip) | Flight (TravelX UI + PHP) | Manual QA — currency fix for offers / pricing / fare rules / SSR / createBooking; verified UI + server logs | Pass | Tracker comment @Akash Tayade — working as expected |
| [ENG-923](https://tracker.travelvip.ai/open-task/ENG-923?partner=travelvip) | Flight (TravelX UI) | Manual QA on zeta-shop — flight search background banner via getCarousels (v1 + v2); compared vs production | Pass | Tracker comment @Akash Tayade — working as expected |
| [ENG-924](https://tracker.travelvip.ai/open-task/ENG-924?partner=travelvip) | Bus (TravelX UI) | Manual QA on zeta-shop bus search (Pune→Mumbai 2026-12-09) — strike price only when maxTotalPrice > payable; compared vs production | Pass | Tracker comment @Akash Tayade — working as expected |
| [ENG-926](https://tracker.travelvip.ai/open-task/ENG-926?partner=travelvip) | Flight (TravelX UI) | Manual QA on zeta-shop — duplicate pricing/search API calls after cheapest filter + passenger details nav; compared vs production | Pass | Tracker comment @Akash Tayade — working as expected |
| [ENG-893](https://tracker.travelvip.ai/tasks/ENG-893) | Flight (TBO+Riya aggregation) | Retested Sharayu's fixes on preprod, fresh dates 2027-01-19/26, no book; 13 searches (look-to-book ok), 0 booking calls | Fail: 412 PASS / 38 BUG; filter counts, logo, fareCategory, pax-sum fixed; tier routing still broken | `travel-apis/flight/reports/aggregation-tbo-riya-preprod/FULL-NOBOOK-RESULTS-2027-01-19.md`; qa:log AGG-01..10 |
| [ENG-893](https://tracker.travelvip.ai/tasks/ENG-893) | Flight (TBO+Riya aggregation) | Retest 2, no book: 10 extra routes (E-tie/M-N1/M-N2/RT filter panel), cross-tier session matrix x2 dates, fare-category + corporate merge | Fail: AGG-11 cross-tier accepted 14/16, AGG-12 COMPLETE with Riya absent, AGG-13 TBO corporate = retail, AGG-14 card price; M-N1/M-N2/RT FIL-panel PASS; E-tie no data | `.../aggregation-tbo-riya-preprod/AGG-RETEST-2-2027-02-02.md`; qa:log AGG-11..14 |
| [ENG-826](https://tracker.travelvip.ai/tasks/ENG-826) | Inventory (Lounge / FT / eSIM) | Retested catalog_v1 on **gamma-api** (Apidog B2B_Dev_vgm + Web_Dev_smt); full matrix, remaining chase, W7 wallet-off → `WALLET_UNAVAILABLE`; DB checks query-by-query; PASS table + @Chaitanya on Tracker | Pass (0 BUG API+DB); open: BR1795610894418515 Cancel→Confirmed; NT: W3/W8/C12/C13/V8/L3 | `inventory/reports/gamma-catalog-v1/`; qa:log |
| [ENG-639](https://tracker.travelvip.ai/tasks/ENG-639) | Byufuel | Credited **Mayur** on standup (Grow web+APK vs Azure); no new test run | In progress (Dev) | Standup only |
| [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) | Hotel | Retested Nova hotel finalize on `dev-nova-api` with staging vgm creds | Partial — 500 fixed; BR Failed on agent balance | `other/_scratch/NOVA-HOTEL-BOOK-RETEST.md` BR1795679263513032; qa:log NOVA-HTL-01/02 closed |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Standup status — callback/Stripe + cancel UX with Dev | Blocked / waiting Dev | — |
| [ENG-336](https://tracker.travelvip.ai/tasks/ENG-336) | Hotel | Carried as Done on Dev on standup | Done on Dev | Prior testing |
| *(no id)* | Other | Created `standup/` + `daily-work/` (this log) | Done | `standup/`, `daily-work/` |

**Other:** eSIM pick nesting fix in remaining-chase probe; DB column notes for Chaitanya.

**Carry:** Confirm Cancel→Confirmed BR; retest ENG-822 / ENG-902 / ENG-294 / ENG-639 when Dev lands fixes.

---

<!-- Next day: copy the block below to the TOP (under the intro), replace the date, fill rows.

## YYYY-MM-DD

**Summary:** …

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| ENG-… or short summary | | | | |

**Other:** …

**Carry:** …

---
-->
