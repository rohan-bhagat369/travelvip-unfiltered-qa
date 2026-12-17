# Rohan’s daily work log

One file for all days. **Newest date at the top.**  
Any agent: append under today’s `## YYYY-MM-DD` (create that heading if missing). Prefer task id; if none, short summary.

---

## 2026-12-17

**Summary:** Nexus bundle 2026-12-07 — PL-01 blocked; LB lounge pack Partial; ENG-1415 assigned to Saurabh; LB-10/11 blocked.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| bundle-2026-12-07 | Other (Nexus) | PL-01 look for Balance due booking | Blocked | Search `due` = 0; checked BRs paid in full · `PL-01-no-balance-due.md` |
| bundle-2026-12-07 | Other (Nexus) | Check given claim/booking IDs + LB lounge pack | Partial | Withdrawn DC261217A97892DA; cash DC26121768B087C0; lounge claim DC26121792BAF667 / BR1797502645805281 settled. LB-03/04/08 Fail · `LB-given-ids-check.md` |
| ENG-1415 | Other (Nexus) | File Claim Details missing Lounge QR; assign Saurabh Chawda | Fail | DC26121792BAF667 Benefit issued; Lounge Voucher card, no QR/details · `DC26121792BAF667-claim-details-no-qr.md` · https://tracker.travelvip.ai/tasks/ENG-1415 |
| bundle-2026-12-07 | Other (Nexus) | LB-10 Link lounge + LB-11 permission deny | Blocked | Only awaiting claim CLM-DC-261204-89B66C; lounge BR1797500441377953 still Pending · `LB-10-11-blocked.md` |

---

## 2026-12-16

**Summary:** Atul daily Mattermost → WhatsApp alert report (12–4 PM IST); Nexus U-01 Account P.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| bundle-2026-12-07 | Other (Nexus) | U-01 Users list partner-scoped as Account P | Pass | Travel VIP; 3 users; vouchagram search empty · `U-01-users-partner-scoped.md` |
| bundle-2026-12-07 | Other (Nexus) | U-02 Add user roles partner-scoped | Pass | Manual QA — Partner A roles only; no superadmin/CS Team/Partner field |
| bundle-2026-12-07 | Other (Nexus) | U-03…08 Users pack as Account P | Partial | U-03/04/05/08 Pass; U-06/07 N/A; S login fail · `U-users-roles-results.md` |
| bundle-2026-12-07 | Other (Nexus) | UI-01…08 laptop layout pack | Partial | UI-01/02/03/07/08 Pass; UI-04/05/06 Blocked (need booking F) · `UI-layout-results.md` |
| bundle-2026-12-07 | Other (Nexus) | U-10 Move X Partner A↔B as S | Pass | Manual QA — both saves OK; X back on Partner B |
| bundle-2026-12-07 | Other (Nexus) | U-09/11/12 as Superadmin | Partial | U-12 Pass; U-09 Partial (no CS Team); U-11 Blocked · `U-users-roles-results.md` |
| bundle-2026-12-07 | Other (Nexus) | UI-04/05/06 booking layout | Pass | BR1797414199814344; seat/meal None caveat · `UI-04-06-booking-layout.md` |
| bundle-2026-12-07 | Other (Nexus) | UI-04/05/06 recheck BR1796812687545856 | Pass | Layout OK; “None bought” SSR · `UI-04-06-BR1796812687545856.md` |
| bundle-2026-12-07 | Other (Nexus) | UI-04/05/06 BR1797426741371867 | Pass | Meal + 8kg bag; layout OK · `UI-04-06-BR1797426741371867.md` |
| Mattermost RO | Other | Atul Ugale (@atul_ugale) WhatsApp report from fixed PROD alert channels | Done | 1 post: Critical Developer → Price failed (@mayur); flights missing / other groups 0 |

---

## 2026-12-14

**Summary:** Porter request-flow E2E from Apidog B2B+web collections; Nexus ops deferred. Hotel+room mapping QA task opened (domain blocker).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| NEXUS-2026-12-07 | Other (Nexus) | Ran Akshay Nexus bundle on `dev-nexus` using existing smt booking | Partial | UI 8/8 Pass; PL due UI Fail (known); Claims 404; Users need Account P · `mcp/reports/nexus-bundle-2026-12-14/RESULTS.md` |
| [ENG-1369](https://tracker.travelvip.ai/tasks/ENG-1369) | Hotel | Tracker: hotel+room mapping QA (smt / 7678252, 5 cities, no book); Pratik CC; domain blocker noted | Blocked | In Progress; waiting preprod API domain from dev; plan `hotel-room-mapping-qa-test-plan.md` |
| PORTER-E2E | Other | B2B vgm submit + validations + cancel/web probes; Nexus later | Partial | `other/_scratch/porter-b2b/PORTER-E2E-REPORT-2026-12-14.md`; bugs PORTER-01..07 |
| PORTER-E2E | Other | Web OTP 4343 on delta-api PASS; create-booking 404; Porter UI membership gate | Partial | `web/RESULTS-web.md`; PORTER-08/09; alpha-web login OK |
| PORTER-E2E | Other | Retest on gamma-api: submit+create-booking+Nexus visible | Pass | `BR1797234337624608` on gamma-nexus; create-booking PI OK; `<24h` BOOKING_TOO_LATE |
| PORTER-E2E | Other | Full gamma pack + Nexus Approve same-price | Pass | `gamma/RESULTS-gamma-pack.md`; cancel PASS; Stripe book PASS; Flow1 approve `BR1797234337624608` |
| PORTER-E2E | Other | Full gamma-api cases + Nexus Confirm/Reject/higher | Partial | `gamma/FINAL-GAMMA-REPORT.md`; Confirm@150→300 PASS; stuck@160 after Approve; PORTER-10..13 |
| PORTER-E2E | Other | Remaining: lower / cancel-desk / mark-fail / MM | Partial | lower blocked; cancel→450 PASS settle BUG PORTER-14; markfail no UI PORTER-16; MM cancel alerts PASS |
| PORTER-E2E | Other | Optional: one-step Approve+Confirm + refuse cancel | Fail | BR…4221566798 stuck 160 PORTER-17; refuse #501 same PORTER-14; cancel@150 refund API PASS |
| [ENG-1360](https://tracker.travelvip.ai/tasks/ENG-1360) | Other | Tracker: Porter gamma bugs + AC; Rohan assignee, Chaitanya CC | Done | In Progress; comment with issue table @Chaitanya |
| Mattermost RO | Other | Atul Ugale PROD alert WhatsApp digest (fixed channel list) | Done | 0 Atul posts today; flights_missing/price_failed still shown as 0 |

---

## 2026-12-11

**Summary:** Preprod-edge VGM hotel callback cases; ENG-943 preprod results posted to Tracker. Also: ENG-1095 three-surface no-book retest + ENG-1097 cancel pnr.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Tracker comment: preprod PASS matrix (11 areas) + @Shubham | Pass | All 11 PASS; mention Shubham Rajurpalle |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Preprod-edge Pending `BR1796974470775460` A1.5+A1.1 | Pass | A1.5 empty/IN_PROGRESS PASS; A1.1 → Confirmed `TNHAPI74544976`; `BR1796974470775460-REPORT.md` |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Preprod-edge VGM `BR1796971554862868` callback+cancel | Pass | A2.1/A3.1/A3.2/A4.2 PASS; Cancelled + refund ₹277.44; `BR1796971554862868-REPORT.md` |
| [ENG-1095](https://tracker.travelvip.ai/tasks/ENG-1095) | Flight | Logged-in changelog on flights / flexicancel / jsp (no book) | Partial | 1096/1099 Pass all 3; 1098 NT; OTP UI Fail **ENG1095-PREPROD-02**; JSP→flexicancel SRP; `ENG-1095-three-surfaces-nobook-2026-12-11.md` |
| [ENG-1095](https://tracker.travelvip.ai/tasks/ENG-1095) | Flight | ENG-1097 cancel w/ pnr on existing BR1796305798586925 (no book) | Pass | `pnr:S1EHMR` · 200 duplicate already cancelled · `ENG-1097-cancel-BR1796305798586925.json` |

---

## 2026-12-10

**Summary:** ENG-943 preprod SMT booking-page finish (no book); DF Whoops; Lounge+FT OK; Flights shells OK. Also: ENG-1095 no-book retest on preprod-next-shop (signature headers + past dates).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | PP-14 OTP + PP-16 DF marked out of scope | Pass | wontfix; no open ENG-943 bugs for Shubham |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | JSP marked PASS; PP-17 Whoops left non-major | Pass | tripType+results PASS; review Whoops wontfix; `eng943-preprod-ui-book-2026-12-10.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Flights V1/V2/JSP → traveller; PP-13 tripType retest | Partial | V1+V2 traveller PASS; PP-13 closed; JSP review Whoops PP-17; `eng943-preprod-ui-book-2026-12-10.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Preprod booking page: Lounge/FT/DF/Flights (no book); Companion left | Partial | Lounge+FT form PASS; DF Whoops PP-16; V1/V2/JSP shell PASS; `eng943-preprod-ui-book-2026-12-10.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Preprod SMT UI login + geo + booking page | Partial | PP-01..12 wontfix; login OTP PP-14; M&G+Porter booking PASS; Parking→travelx PP-15; `eng943-preprod-ui-book-2026-12-10.md` |
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Preprod SMT getAirportList Steps 1–4 (API); UI deferred | Partial | Counts match brief; PP-01..13 later clarified; `eng943-preprod-smt-2026-12-10.md` |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Gamma A4.1 + B3 focused; A4.2 CHECK | Partial | A4.1 **PASS** `BR1796887821648691`; B3 **PASS** `BR1796887817615245`; A4.2 CHECK free-cancel→Cancellation Requested; `A4-B3-FOCUSED-2026-12-10.md` |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Gamma Stripe webhook recheck | Pass | B2 **PASS** `BR1796887415575502` webhook booked; B8/B9 PASS; `ENG-902-GAMMA-RECHECK-2026-12-10.md` |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Gamma retest callback+Stripe+cancel (webhook) | Partial | A* PASS; cancel E1/E2 PASS; B9 PASS `/api/updatePaymentStatus`; B2 stuck Payment in progress; B8 signature mismatch; `ENG-902-RETEST-GAMMA-2026-12-10.md` |
| [ENG-1095](https://tracker.travelvip.ai/tasks/ENG-1095) | Flight | Same changelog on https://preprod-next-shop.travelvip.ai — no book | Partial | 1096/1099 Pass (flights+flexicancel); 1097/1098 NOT TESTED; stale guest JWT → MISSING_TOKEN_PID (**ENG1095-PREPROD-01**); `mcp/reports/eng-1095-preprod/ENG-1095-preprod-next-shop-nobook-2026-12-10.md` |

---

## 2026-12-09

**Summary:** Alpha-api flight sanity (staging vgm) — OW book Confirmed; RT path broken. Also Release 2026-12-07 wallet WAL-03 PASS. Zenith ENG-902 hotel callback/Stripe Partial; flight wallet left Pending. DF session: Release 2026-12-07 — merged main REC/WAL/TIER/CAN/BOB Pass + Atul DF session (WA/customs/i18n).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel | Zenith cancel enhancements (after check-in + Cancellation Requested) | Pass | E1 `BR1796715745628226` BOOKING_NOT_CANCELLABLE; E2 `BR1796826262562842` Cancellation Requested; `zenith-cancel-enhancements/REPORT.md` |
| [ENG-902](https://tracker.travelvip.ai/tasks/ENG-902) | Hotel / Flight | Zenith retest callback+Stripe + 1 flight wallet book | Partial | Hotel 16P/0B/2CHECK/4NT; flight **BR1796825650449894** Pending; no sim; `ENG-902-RETEST-ZENITH-2026-12-09.md` |
| ENG-1114 | Other | HAK lounge book + MM routing | Pass | HAK T1 First Class Lounge **BR1796826848439231** Confirmed → new DEV OPS Request+Confirmed + Instance; not on old channel |
| ENG-1114 | Other | Alpha-shop API live books: flight + lounge + FT + eSIM | Partial | Host `alpha-api.travelvip.ai`; FT **BR1796826183475464** + eSIM **BR1796826181970547** → new DEV OPS + Instance; lounge **BR1796826181309536** Pending no MM yet; flight **BR1796825972362624** InProgress on new OPS; webhook still old channel |
| ENG-1114 | Other | Read-only Mattermost recheck after cutover | Partial | ~14:00Z: new DEV OPS/CRITICAL/CS get alerts + Instance `gtx-dev:8383`; old main channels quiet; webhook still on old `stage-critical-webhook-alerts`; no PROD/PREPROD leak |
| ENG-1114 | Other | Read-only Mattermost check: alpha → new DEV \| … channels, Instance footer, no PROD/PREPROD leak | Fail | Earlier check — partial cutover; superseded by recheck Partial |
| ENG-1221 | Cab | Staging booking flow all journey types (Airport Dep/Arr, Outstation, Rental) | Partial | All 4 modes Confirmed+cancel UP; bugs CAB-ST5-AIRPORTCODE, CAB-VAL-RENTAL-DROP; `cab-flow-all-types-audit-2026-12-09.json` · https://tracker.travelvip.ai/tasks/ENG-1221 |
| ENG-1220 | Flight | Tracker task for alpha flight sanity + results @Saurabh | Done | https://tracker.travelvip.ai/tasks/ENG-1220 · assigned Rohan · comment with 7 Confirmed BRs |
| ENG-290 | Flight | Alpha sim mandatory-meal books | Partial | OW+meal **BR1796812022732712** Confirmed; RT PNQ-DEL **FLT-ALPHA-SIM-MEAL-01**; RT PNQ-DXB **BR1796812023354406**; `alpha-sim-meal-books-2026-12-09.md` |
| ENG-290 / QA-24 | Flight | Alpha sim booking DEL↔PNQ | Partial | OW **BR1796811646766773** Confirmed SIM-OOCTD4; RT DEL-PNQ **BR1796811656853833**; RT PNQ-DEL meal block; `alpha-sim-del-pnq-2026-12-09.md` |
| ENG-290 / QA-24 | Flight | Alpha `alpha-api.travelvip.ai` flight booking sanity w/ staging creds | Partial | OW **BR1796808100963625** Confirmed; **FLT-ALPHA-RT-01**; `alpha-flight-sanity-2026-12-09.md` |
| REL-2026-12-07 | Other (Wallet) | WAL-03 low-balance alert on Mattermost Critical Partner Alerts (smt PROD) | Pass | Post `be813rqegffb5dma6rgz53juar`; `WAL-03-mattermost-smt-low-balance.md` |
| REL-2026-12-07 | Other (Wallet) | WAL-04 Nexus Wallet alerts section visible with all filters | Pass | Assisted booking → `/wallets/alerts`; wallet pack complete (WAL-01…05 PASS) |
| REL-2026-12-07 | Other (Tier) | TIER-03 benefits → agent ledger | Not tested | No Benefits UI on flight BR1796652917847659; User ledger Dec filter empty / only old rows |
| REL-2026-12-07 | Other (Tier) | TIER-07 share/booking links not empty | Pass | Link `https://shop.travelvip.ai/shared-options/aQ1vns6Q5Gaq7VqLhTBhJQ` (Arvind #14061) |
| REL-2026-12-07 | Other (Nexus) | My bookings Timeline empty | Fail | **REL1207-TIMELINE-01** on **BR1796652917847659**; detail page has Timeline (4) |
| REL-2026-12-07 | Other (Tier) | TIER-04 create customer from assign | Pass | Yajat Galba #63457 Travel VIP Lite; BR1796652917847659 assigned; booking tier still Lite · `TIER-04-yajat-galba-lite-membership.jpg` |
| REL-2026-12-07 | Other (Tier) | TIER-05 default-tier sub failure | Not tested | Unable to reproduce — cannot force default-tier subscription create failure from Nexus UI |
| REL-2026-12-07 | Flight (SSR) | SSR-02 Add services after ticketing | Not tested | BR1796652917847659 Add services opens; error “supplier did not return a catalogue” |
| REL-2026-12-07 | Flight (Cancel) | CAN-01 cancel + refund on BR1796652917847659 | Pass | Full cancel #82 · refund ₹2,869 wallet / fee ₹350 · `CAN-01-cancel-refund-BR1796652917847659.md` |
| REL-2026-12-07 | Other (vip-desktop) | BOB-01…06 checkout prefill from customer | Pass | QA mark Pass — desktop prefill pack |
| REL-2026-12-07 | Other (Nexus REC) | REC-02/03/08/11 mark Pass (non-DF partials) | Pass | DF-24/27/28 stay Partial; Timeline bug kept open REL1207-TIMELINE-01 |
| REL-2026-12-07 | Other (Nexus REC) | REC-12 cross-partner / expired session | Pass | 403 INVALID_PARTNER_KEY; pid=vgm empty no smt leak · `REC-12-cross-partner.md` |
| ENG-1222 | Other | Tracker task: Release 2026-12-07 QA status review | In progress | Assignees Rohan + Atul; full matrix in description; QA status comment |
| REL-2026-12-07 | Other (DF) | DF-07 WA race both Confirmed+Cancelled | Pass | Accepted as expected; DF-07-WA-RACE wontfix |
| REL-2026-12-07 | Other (Delay Care) | DC-01…04 Delay Care claims | Pending | After release; BR1796812687545856 Claim submitted noted only |
| REL-2026-12-07 | Other (DF) | DF-01 WA Doctrine migrations | Blocked | Migration test — needs PHP + migrate/DB access (ops/eng); not App/Nexus QA |
| REL-2026-12-07 | Other (DF) | DF-25 auto-proceed after validate | Pass | Validate → ~3s → checkout passenger details |
| REL-2026-12-07 | Other (DF) | DF-26 checkout fail/resubmit | Not tested | Unable to reproduce — cart always validated; Nexus has no Failed status (DF-27) |
| REL-2026-12-07 | Other (DF) | DF-02/03/05/06/08/23/24/27 Pass; DF-07 Fail (both WA); DF-29 Fail (AR keys); DF-09/10 Blocked | Partial | Bugs DF-07-WA-RACE + DF-29-I18N; DF-23 closed; `CHANGELOG-QA-REPORT.md` |

---

## 2026-12-08

**Summary:** Continued Release 2026-12-07 pending (no prod book) — REC ACL/options, GL guest/tier/lounge, FLT-10.

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| Release 2026-12-07 | Other / App / Nexus | FLT-01…04/08 PASS; DF-11-COPY closed; TIER-02 PASS; DF-23 waiting BE | Partial | Open bug DF-23-CUSTOMS only; `mcp/reports/release-2026-12-07/CHANGELOG-QA-REPORT.md` |

---

## 2026-12-07

**Summary:** Prod release 2026-12-07 changelog — test plan + no-agent-book guidance; QA manual Nexus rec flight BR1796652917847659; agent Nexus/App verify blocked (login).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| Release 2026-12-07 | Other / Nexus / App | Manual changelog matrix; Nexus rec flight + App/DF/wallet checks | Partial | 21 PASS; FAIL DF-11-STATUS + DF-23-CUSTOMS; BR1796652917847659 PNR K8TWGV; `mcp/reports/release-2026-12-07/CHANGELOG-QA-REPORT.md` |

---

## 2026-12-03

**Summary:** delta-api (staging vgm creds) flight + hotel + cab sanity — flight/hotel Confirmed PASS, cab booking created but stuck Pending (vendor not dispatching).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| Delta sanity | Flight / Hotel / Cab | Booked 1 each on delta-api with api-staging vgm creds: OW PNQ–DEL, Hilltop hotel, AIRPORT cab DEL | Partial | Flight `BR1796280424452435` Confirmed PNR 7DY3LZ, Hotel `BR1796280494639692` Confirmed SNHAPI00011923, Cab `BR1796280515445508` Pending null provider (3 BRs); `travel-apis/reports/delta-fhc-sanity-2026-12-03.md` + script `travel-apis/scripts/probe-delta-fhc-sanity.js` |
| Cab retest | Cab | Same AIRPORT cab flow on api-staging to compare delta | Pass | `BR1796281214290090` Confirmed provider `TVIPWE031226123015JTKO` in ~10s then Cancelled; `travel-apis/cab/reports/cab-staging-sanity-2026-12-03.json` |
| [ENG-533](https://tracker.travelvip.ai/tasks/ENG-533) | Other / WebMCP | Pending cases AI-05/06/07 + SR link opens (7) + NF rate limit (30/min) via Playwright Chrome `document.modelContext` | Partial | AI-05 SG252 BOM-DEL ₹3273 PASS, AI-06 refuse PASS, AI-07 price match PASS, SR links 200 PASS, NF throttled 23rd call PASS; BK-14/VL-14/AN/RG/SC-10 Blocked; `other/reports/webmcp-cursor-2026-12-03.md` |
| Benepik BR check | Flight | `BR1796289864514262` on dev-benepik + stage-nexus desk: 2 cancels + wallet capture/refund ledger | Fail | RT DEL-PNQ 16 Dec + PNQ-DEL 19 Dec; Partially cancelled; #818/#819 Completed (₹5,379.98+₹5,779.98 vs paid ₹25,119.91). Wallet #4503 correct, but benepik #4504 AUTH-only refunded again (net **−₹11,159.96**) → **BPK-01 Critical**; stale price lines → **BPK-02 Medium**; DB `refund_transaction` NOT TESTED; `travel-apis/reports/BR1796289864514262-benepik-check-2026-12-03.md` |
| Mattermost RO | Other | Checked which PROD alert channels Atul Ugale posted in today | Done | 6 posts in 5 channels: Zabbix (2) + Backend (1) + Booking & Cancellation (1) + dutyfree (2); no Critical Vendor / Vendor / Developer Alerts today |

---

## 2026-12-02

**Summary:** ENG-943 airport search: canary vs beta, 8 services, SMT+TVS (booking flow deferred).

| Task | Product | What I did | Result | Evidence / notes |
|------|---------|------------|--------|------------------|
| [ENG-943](https://tracker.travelvip.ai/tasks/ENG-943) | Other / Flight | Compared airport count, ~100 queries, missing airports and 54 negative cases per service, beta vs canary | Partial | 6 bugs (ENG943-BC-01..06): parking and JSP filters ignored, 798 railway stations, Lounge BEY, catalog data, bad-token 500. Booking flow NOT TESTED. `travel-apis/flight/reports/eng943-beta-vs-canary-2026-12-02.md` |
| Mattermost RO | Other | Checked which PROD alert channels Atul Ugale posted in today | Done | 5 posts in 3 channels: Critical Vendor (2) + Vendor (1) + Zabbix (2); no Developer Alerts today |
| Flight book | Flight | One OW on zeta-api with api-staging vgm creds — PNQ–DEL 16 Dec, 1 ADT | Pass | `BR1796208363970499` Confirmed AI 2404; `book-zeta-one-2026-12-02.json` |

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
| Mattermost RO | Other | Checked which PROD alert channels Atul Ugale posted in today | Done | Critical Vendor + Developer + Zabbix Critical Alerts |
| Postman share | Other | Refreshed B2B staging share pack for juniors (Flights+Hotels+Cabs + staging env + zip) | Done | `postman/share/TravelVIP-B2B-Postman-Staging-Share.zip` |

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
