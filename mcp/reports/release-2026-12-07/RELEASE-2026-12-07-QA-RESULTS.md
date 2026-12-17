# Release 2026-12-07 — QA results (share with devs)

**Date:** 2026-12-09  
**Test plan:** https://tracker.travelvip.ai/tasks/documents/04e85b67-7729-428c-8b6f-f2655fb9be9b  
**Living report / evidence:** `mcp/reports/release-2026-12-07/CHANGELOG-QA-REPORT.md`  
**Constraint:** No agent prod books; manual QA where noted  
**Release sign-off:** **No**

### Summary

| Result | Count / IDs |
|--------|-------------|
| **PASS** | Most matrix — REC-01…12 · FLT-01…14 · GL/HIS · TIER-01/02/04/06/07 · WAL-01…05 · SSR-01 · CAN-01 · BOB-01…06 · DF-02…08/11/20–25/27 |
| **FAIL** | DF-29-I18N · REL1207-TIMELINE-01 (soft / non-blocking) |
| **BLOCKED** | DF-01 · DF-09 · DF-10 |
| **PARTIAL** | DF-28 |
| **PENDING** | DC-01…04 |
| **N/A** | GL-06 |
| **NOT TESTED / UTR** | DF-26 · TIER-03 · TIER-05 · SSR-02…05 · DUE-01/02 · ops smoke — **not missed**; see reasons below |
| **Closed / wontfix** | DF-11-STATUS · DF-11-COPY · DF-23-CUSTOMS · DF-07-WA-RACE |

**Key BR:** `BR1796652917847659` (Nexus rec book → later CAN-01 cancel+refund #82 · wallet refund ₹2,869 / fee ₹350)  
**Delay Care note BR:** `BR1796812687545856` (Nexus DelayCare Claim submitted — pack still PENDING after release)

### High-level status (channel view)

#### 1) PASS

| Area | Cases | Status |
|------|--------|--------|
| Nexus recommendations | REC-01…12 | PASS |
| DutyFree (core) | DF-02…08, DF-11, DF-20…25, DF-27 | PASS |
| Tier (happy path) | TIER-01/02/04/06/07 | PASS |
| Wallet | WAL-01…05 | PASS |
| SSR view | SSR-01 | PASS |
| Cancel + refund | CAN-01 (BR1796652917847659) | PASS |
| Flight offers | FLT-01…14 | PASS |
| Book-on-behalf desktop | BOB-01…06 | PASS |
| Guest login + history | GL-01…05, GL-07…11, HIS-01/02 | PASS (GL-06 N/A) |

#### 2) ISSUES

| Bug | What | Status |
|-----|------|--------|
| REL1207-TIMELINE-01 | Nexus My bookings → Timeline dialog empty; detail Timeline has events | OPEN (Medium, soft) |
| DF-29-I18N | DutyFree Arabic shows raw i18n keys | OPEN (Medium) |
| DF-23-CUSTOMS | DutyFree liquor customs qty (L) wrong | FIXED — retest PASS; closed |

#### 3) BLOCKED / PENDING / NOT TESTED

See table below — **not missed**; QA attempted or deferred with reason.

### Why NOT TESTED / BLOCKED / PENDING (attempted — not skipped)

| ID | Status | Why not Pass (QA did look at it) |
|----|--------|----------------------------------|
| **DF-01** | BLOCKED | Migration test — needs PHP env + `doctrine:migrations:migrate` / DB access (ops/eng). Not runnable from App/Nexus QA |
| **DF-09** | BLOCKED | Needs eng console `app:whatsapp:retry-failed` + a failed WA log row |
| **DF-10** | BLOCKED | No QA access to `whatsapp_config.yml` kill switches |
| **DF-26** | NOT TESTED (UTR) | Fail/resubmit path **unable to reproduce** — cart is validated every time before checkout; Nexus has **no Failed** status (removed). Happy-path place order not forced under no-prod-book |
| **DF-28** | PARTIAL | PWA verified; **native app** recheck deferred to **after release** |
| **TIER-03** | NOT TESTED | Checked BR1796652917847659 — **no Benefits UI** on booking detail; User ledger Dec filter empty / BR not listed. Cannot verify agent vs customer benefit charge |
| **TIER-05** | NOT TESTED (UTR) | **Unable to reproduce** — cannot force default-tier subscription create failure from Nexus UI (happy path covered by TIER-04) |
| **SSR-02** | NOT TESTED | Add services opens on BR, but supplier error: *“Couldn't get prices / did not return a catalogue”* — Review purchase disabled |
| **SSR-03…05** | NOT TESTED | **Blocked on SSR-02** catalogue (need pending purchase / airline change / failed resolve) |
| **DUE-01/02** | NOT TESTED | No amount-due / stuck-settlement booking available on this pass (Needs action settle path not exercised) |
| **DC-01…04** | PENDING | Delay Care pack **deferred to after release** (BR1796812687545856 Claim submitted noted for follow-up) |
| **Ops smoke** | NOT TESTED | Deploy order, hotel/bus/lounge/eSIM book, non-DF WA/order edit, Route seeder roles, six brands — ops / out of this manual pass scope |

---

## Results by test case

### 1) Nexus offline recommendations (REC-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| REC-01 | P1 | PASS | Role ACL — superadmin / agent assisted / no assisted |
| REC-02 | P1 | PASS | Book for a customer UI |
| REC-03 | P1 | PASS | Create/share rec → book-from-rec path |
| REC-04 | P2 | PASS | Filters, Booked + Customer selected, history |
| REC-05 | P1 | PASS | Booking hand-off from recommendation |
| REC-06 | P1 | PASS | App My options list + filters |
| REC-07 | P1 | PASS | Shared option detail + Change |
| REC-08 | P2 | PASS | Expired option — Select blocked |
| REC-09 | P2 | PASS | Logged-out shared link → sign-in |
| REC-10 | P1 | PASS | My bookings shows BR + PNR + owner |
| REC-11 | P2 | PASS | Search BR + Change owner OK; **REL1207-TIMELINE-01** Timeline dialog empty |
| REC-12 | P1 | PASS | API 403 cross-partner / no data leak |

### 2) DutyFree WA / labels / V2 (DF-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| DF-01 | P1 | BLOCKED | Migration test — needs PHP + `doctrine:migrations:migrate` / DB (ops/eng) |
| DF-02 | P1 | PASS | Prepaid order → WA order placed + charged amount |
| DF-03 | P2 | PASS | Pay-at-store → WA quotes final price |
| DF-04 | P1 | PASS | Status change Confirmed/Ready/Delivered/Cancelled → WA |
| DF-05 | P2 | PASS | No status change / Received/Partial → no WA |
| DF-06 | P1 | PASS | Status save immediate (not blocked by notify) |
| DF-07 | P2 | PASS | Fast Confirmed→Cancelled → both WAs sent — **accepted as expected**; **DF-07-WA-RACE** wontfix |
| DF-08 | P1 | PASS | notifyOrderStatus no/wrong key → 401 |
| DF-09 | P2 | BLOCKED | Needs `app:whatsapp:retry-failed` + failed log row |
| DF-10 | P2 | BLOCKED | Needs `whatsapp_config.yml` kill-switch access |
| DF-11 | P1 | PASS | Labels/counts OK; DF-11-STATUS / DF-11-COPY closed |
| DF-20 | P1 | PASS | Airport/terminal/destination sheet |
| DF-21 | P2 | PASS | Offers / filter / sort / search / scroll |
| DF-22 | P1 | PASS | Replace-bag when other store |
| DF-23 | P1 | PASS | Customs liquor 0.2 L; **DF-23-CUSTOMS** closed |
| DF-24 | P1 | PASS | Validation chips (unavailable / sold out / price) |
| DF-25 | P1 | PASS | After cart validate ~3s → checkout passenger details |
| DF-26 | P1 | NOT TESTED | **Not missed** — UTR: cart always validated before checkout (no realistic submit failure); Nexus has no Failed status. Place-order happy path not forced (no-prod-book) |
| DF-27 | P2 | PASS | Cancelled/Completed/history OK; Failed removed from Nexus |
| DF-28 | P2 | PARTIAL | PWA OK; **native app after release** pending |
| DF-29 | P3 | **FAIL** | Arabic raw i18n keys. Bug **DF-29-I18N** |

### 3) Booking assign + customer tier (TIER-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| TIER-01 | P1 | PASS | Assign owner — customer tier unchanged |
| TIER-02 | P1 | PASS | Auto-assign on confirm — tier unchanged |
| TIER-03 | P1 | NOT TESTED | **Not missed** — checked BR: no Benefits option on detail; User ledger Dec empty / BR not listed |
| TIER-04 | P1 | PASS | Create customer from assign → default tier |
| TIER-05 | P2 | NOT TESTED | **Not missed** — UTR: cannot force default-tier subscription failure from Nexus UI |
| TIER-06 | P2 | PASS | Suggested owners any tier |
| TIER-07 | P1 | PASS | Share / booking links not empty |

### 4) Partner wallets / SSR / dues / Delay Care / cancel

| ID | P | Status | Notes |
|----|---|--------|-------|
| WAL-01 | P1 | PASS | Partner wallet page + ledger (smt) |
| WAL-02 | P1 | PASS | Wallet capture on BR |
| WAL-03 | P1 | PASS | Mattermost low-balance alert (smt PROD) |
| WAL-04 | P2 | PASS | Nexus Wallet alerts section + filters |
| WAL-05 | P2 | PASS | Needs action filter |
| SSR-01 | P1 | PASS | Passengers by BR/PNR + services per leg |
| SSR-02 | P1 | NOT TESTED | **Not missed** — Add services opened on BR; supplier catalogue empty / prices unavailable |
| SSR-03 | P1 | NOT TESTED | **Not missed** — blocked on SSR-02 (needs pending purchase + FlightSsrSweepCommand) |
| SSR-04 | P2 | NOT TESTED | **Not missed** — blocked on SSR-02 (airline-side SSR change + audit) |
| SSR-05 | P2 | NOT TESTED | **Not missed** — blocked on SSR-02 (resolve failed purchase) |
| DUE-01 | P1 | NOT TESTED | **Not missed** — no due-amount booking to settle this pass |
| DUE-02 | P2 | NOT TESTED | **Not missed** — no stuck-in-progress settlement to clear this pass |
| DC-01 | P1 | PENDING | **Deferred after release** (note: BR1796812687545856 Claim submitted) |
| DC-02 | P1 | PENDING | **Deferred after release** — ineligible / no-cover refuse |
| DC-03 | P1 | PENDING | **Deferred after release** — ops approve/reject/resolve + audit |
| DC-04 | P2 | PENDING | **Deferred after release** — CS Team role screens |
| CAN-01 | P1 | PASS | Cancel + refund on BR1796652917847659 |

### 5) Flight offers / pricing (FLT-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| FLT-01 | P1 | PASS | Domestic-only offer applies domestic; not intl |
| FLT-02 | P1 | PASS | No tripType offer applies both |
| FLT-03 | P2 | PASS | Missing tripType vs offer → OFFER_INVALID |
| FLT-04 | P1 | PASS | % of fare+tax matches app |
| FLT-05 | P2 | PASS | Subtotal = fare+tax (no platform fees in subtotal) |
| FLT-06 | P1 | PASS | Wrong tripType offer not applied |
| FLT-07 | P1 | PASS | Price change recalculates/clears offer |
| FLT-08 | P2 | PASS | BFL NONPRIME fallback |
| FLT-09 | P3 | PASS | Remove clears discount |
| FLT-10 | P1 | PASS | Pricing fail → Whoops / Flight Unavailable |
| FLT-11 | P2 | PASS | Seat map OK / fail / clear states |
| FLT-12 | P2 | PASS | Intl RT combined fare |
| FLT-13 | P3 | PASS | Details OK without booking-owner userId |
| FLT-14 | P2 | PASS | Airline logos on desktop + Nexus |

### 6) vip-desktop book-on-behalf (BOB-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| BOB-01…06 | P1/P2 | PASS | Checkout prefill from customer (incl. passport) |

### 7) Guest login + history (GL-* / HIS-*)

| ID | P | Status | Notes |
|----|---|--------|-------|
| GL-01 | P1 | PASS | Guest → login before payment |
| GL-02 | P1 | PASS | Guest service form + price (no pay) |
| GL-03 | P2 | PASS | Contact phone/email prefill |
| GL-04 | P1 | PASS | Tier fare change flight + hotel |
| GL-05 | P2 | PASS | Lounge review offers after login |
| GL-06 | P2 | N/A | Obsolete — login before cart validation |
| GL-07 | P2 | PASS | eSIM price kept after login |
| GL-08 | P2 | PASS | Review reload fail → Retry |
| GL-09 | P1 | PASS | My Bookings no second login |
| GL-10 | P3 | PASS | Membership pages no stuck loader |
| GL-11 | P3 | PASS | Airport search from services list |
| HIS-01 | P1 | PASS | Order/Request History load once |
| HIS-02 | P2 | PASS | History reload once after re-login |

### Regression smoke (ops / checklist)

| Check | Status |
|-------|--------|
| Deploy order / migrations | NOT TESTED | Ops/eng — same access as DF-01 |
| App sign-up/login | NOT TESTED | Agent OTP/login gate; not run as separate smoke this pass |
| E2E flight without offer | PARTIAL | BR booked via Nexus recs; cancel covered by CAN-01 |
| Hotel/bus/lounge/eSIM book | NOT TESTED | No-prod-book / out of this pass |
| Flight cancel/refund | PASS | CAN-01 |
| Non-DF Nexus order edit | NOT TESTED | Out of this pass scope |
| Non-DF WhatsApp once | NOT TESTED | Out of this pass scope |
| Role access after Route seeder | NOT TESTED | Needs role matrix beyond REC-01 sample |
| Old booking history | NOT TESTED | Out of this pass scope |
| Six brands + ar/de | NOT TESTED | Full brand matrix not run; **DF-29** AR fail already logged |

---

## Open bugs (devs)

| Bug ID | Severity | Summary |
|--------|----------|---------|
| **DF-29-I18N** | Medium | DutyFree Arabic shows raw keys (`dutyfree.dutyfree_home.cold.*` etc.) |
| **REL1207-TIMELINE-01** | Medium | My bookings **Timeline** dialog empty; detail page Timeline has events — soft / non-blocking |

## Closed / wontfix this release pass

| Bug ID | Notes |
|--------|-------|
| DF-11-STATUS | Status labels fixed |
| DF-11-COPY | Delivered copy OK |
| DF-23-CUSTOMS | Liquor 0.2 of 1 L OK |
| DF-07-WA-RACE | Wontfix — both Confirmed+Cancelled WA on fast flip accepted as expected |
