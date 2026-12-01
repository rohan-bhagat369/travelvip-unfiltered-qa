# ENG-822 — Combined pass report (Nova API + DB + beta-shop)

**Date:** 2026-11-27  
**Nova:** `https://dev-nova-api.travelvip.ai` · partner `vgm` / `10546901`  
**beta-shop:** `https://beta-shop.travelvip.ai` · partner `smt` / `11001202` · DB `travelx`  
**Task:** [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822)

## Verdict

**No major blocker for Nova B2B API.** Cab + Flight E2E Confirmed + DB OK. Hotel API path OK; Confirmed hotel blocked by **supplier agent balance** (env). beta-shop lounge/eSIM/FT Confirmed; flight/attractions fail+refund OK. Porter SR paid-stuck is the only open product issue from UI DB (not a Nova API blocker).

---

## Single report table

| # | Source | Area | Case / ref | Result | Notes |
|---|--------|------|------------|--------|-------|
| 1 | Nova API | Auth | partner token + session | **PASS** | staging `.env` |
| 2 | Nova API | Flight meta | airports / airlines / citySearch | **PASS** | sanity + payload |
| 3 | Nova API | Flight chain | search → details → fareRules → pricing → SSR | **PASS** | when inventory present |
| 4 | Nova API | Flight book | issue-ticket → status · `BR1795761481385115` | **PASS** | Confirmed · PNR `9DRIPG` |
| 5 | Nova API | Flight book | unique-pax retry · `BR1795760892269697` | **PASS** | Confirmed BOM–DEL |
| 6 | Nova API | Hotel browse | autocomplete / search / details / prebook | **PASS** | |
| 7 | Nova API | Hotel book | finalize → status · `BR1795760694447913` | **PASS** (API) | finalize 200; status Failed = agent balance |
| 8 | Nova API | Hotel history | bookings history / status / detail | **PASS** | prior 500 fixed |
| 9 | Nova API | Cab browse | locations / search / fare | **PASS** | |
| 10 | Nova API | Cab book | finalize → status · `BR1795760721521021` | **PASS** | Confirmed · provider `TVIPWE…` |
| 11 | Nova API | Route pack | 43-endpoint Node vs Canary | **PASS** | 36 PASS / 1 WARN / 2 DIFF / 4 SKIP |
| 12 | Nova API | Closed bugs | HTL-01 finalize 500 · HTL-02 history 500 | **PASS** | still closed |
| 13 | Nova DB | Hotel | `BR1795760694447913` | **PASS** | Failed · wallet refunded |
| 14 | Nova DB | Cab | `BR1795760721521021` | **PASS** | Confirmed · wallet captured |
| 15 | Nova DB | Flight | `BR1795761481385115` | **PASS** | Confirmed · captured · PNR `9DRIPG` |
| 16 | beta-shop UI+DB | Lounge | `BR1795770438815203` | **PASS** | Confirmed · Stripe AUTH |
| 17 | beta-shop UI+DB | eSIM | `BR1795771986566264` | **PASS** | Confirmed · Stripe AUTH |
| 18 | beta-shop UI+DB | Fast track | `BR1795772146338395` | **PASS** | Confirmed · Stripe AUTH |
| 19 | beta-shop UI+DB | Flight fail | `BR1795770745199822` | **PASS** | Failed `REBOOK` · refund |
| 20 | beta-shop UI+DB | Attractions fail | `BR1795771893715543` | **PASS** | Failed · refund |
| 21 | beta-shop UI | FB confirmation id | `FB1795770611576504` | **PASS** (expected) | UI-only id · not a bug |

---

## Open / not blockers (for awareness)

| ID | Severity | What | Blocker? |
|----|----------|------|----------|
| Hotel agent balance | Env / High for hotel Confirmed signoff | Confirmed hotel E2E needs top-up | **No** for Cab/Flight API; **yes** only if hotel Confirmed required |
| NOVA-FLT-01 / same-pax Pending | Medium | Duplicate passenger → Pending + captured; unique pax works | **No** — workaround = unique pax |
| NOVA-HTL-03 request-action 401 vs 404 | Low | Ops key path | **No** |
| NOVA-DB-01 header `booking.status=pending` | wontfix | Same on Canary | **No** |
| beta-shop porter SR | Medium | `SR179577180…` / `SR179577203…` payment_success, statuses pending, no `v2_booking_id` | **No** for Nova API; **yes** for porter product |

---

## One-liner

Nova API Cab + Flight **green**; Hotel API **green** (Confirmed needs balance); beta-shop lounge/eSIM/FT **green**; fail-paths refund **green**; **no major Nova API blocker**.
