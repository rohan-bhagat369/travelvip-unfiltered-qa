# Release 2026-12-07 — Changelog QA Report

**Date:** 2026-12-07  
**Source:** Prod release changelog + Tracker test cases  
**Test plan:** https://tracker.travelvip.ai/tasks/documents/04e85b67-7729-428c-8b6f-f2655fb9be9b  
**Constraint:** **Do not book on production** for any service (flight, hotel, cab, lounge, FastTrack, DutyFree, eSIM, bus, etc.). Agent never books. QA manual books only if explicitly allowed later.  
**Overall result:** **Partial / Blocked** (manual book claimed; Nexus UI + full matrix not agent-verified)

---

## Changelog covered (prod)

| Surface | Changes |
|---------|---------|
| **Nexus** | Offline recommendations (#92); DutyFree WA + status labels; assign booking no longer changes customer tier (#96); partner wallets, Add services, flight dues, Delay Care (#99) |
| **PHP API** | Offline recs (#308); DutyFree WA via RML; flight offers by trip type / no platform fees; assign tier fix (#313); wallets/SSR/dues/Delay Care (#316); WA log → Doctrine migrations (#317) |
| **vip-desktop** | Checkout prefill from customer (incl. passport); airline logo from flight API |
| **TravelVIP App** | Offline recs (#357); DutyFree V2 rebuild; flight offers by trip type + price recheck + NONPRIME fallback + pricing fail redirect + seat map/search fixes; guest must login before book; history no double-load (#358) |

Tagged commits (from test doc): nexus `0ceaf9a` · PHP `b9c7dc0` · vip-desktop `e4c89b7` · Angular `a8b4505`

---

## Manual evidence claimed by QA

| Item | Value |
|------|--------|
| Flow | Flight booked **from Nexus recommendations** |
| Booking ref | **BR1796652917847659** |
| PNR | **K8TWGV** |
| Trip | GAU → IXA · 22 Jan 2027 · 1 pax · Confirmed · Partner wallet |
| Owner | Arvind Patil #14061 · Booked by atulu@scandid.in via Nexus |
| Env | Prod Nexus + App (`shop.travelvip.ai`) |

Agent could **not** open this BR in Nexus (login required in Playwright) or via API (`theta-api` → `BOOKING_NOT_FOUND`). Treat BR as **QA-provided**; Nexus screens for this BR still need filled Pass/Fail below.

---

## Results by feature area

Legend: **PASS** / **FAIL** / **PARTIAL** / **NOT TESTED** / **BLOCKED**

### 1) Nexus offline recommendations (REC-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| REC-01 | P1 | **PASS** | 2026-12-08: (1) Superadmin OK prior. (2) Agent + Assisted booking only → Recs / Book for customer / My bookings / Wallet alerts visible · `REC-01-kedar-agent-assisted-booking.png`. (3) Role **Only Smt Views** (no Assisted booking) → Assisted Booking section **absent**; Duty-free / other menus only · `REC-01-no-assisted-booking-role.png` |
| REC-02 | P1 | **PARTIAL** | Agent Book for a customer UI OK (client + tier + Book now visible) — **Book now not clicked** (no prod book) |
| REC-03 | P1 | **PARTIAL** | Book-from-rec path used; badge still shows 2 (other pending/selected sends) |
| REC-04 | P2 | **PASS** | QA manual: My recommendations for +91 75060 60815 — GAU→IXA **Booked** + BR1796652917847659 + picked IndiGo 6E 146; DEL⇄DXB **Customer selected** (Ethiopian); Open booking / Copy / WhatsApp · `REC-04-recommendations-booked.png` · `REC-04-customer-selected-and-booked.png` |
| REC-05 | P1 | **PASS** | Hand-off: Booked BR + Open booking → Confirmed detail (6E 146 GAU→IXA) |
| REC-06 | P1 | **PASS** | QA: Options from the travel desk — filters Pending(0) / Acted on(2) / All(2); rows Being booked (DEL→BOM) + Booked (IXA→GAU + BR) · `REC-06-my-options.png` |
| REC-07 | P1 | **PASS** | 2026-12-08 App: My options → DEL⇄DXB detail shows agent, dates, 2 options + prices (IndiGo ₹44,438 / Ethiopian Your choice), status Picked→Booking, **Change** available; Booked row GAU→IXA + BR. Hotel option not opened this run · `REC-07-my-options-list.png` · `REC-07-option-detail-change.png` |
| REC-08 | P2 | **PARTIAL** | 2026-12-08: Expired option DEL→BOM badge **Expired**; detail “This link has expired” + Go To Home (Select blocked). Empty list + offline/Retry **NOT TESTED** · `REC-08-expired-list.png` · `REC-08-link-expired.png` |
| REC-09 | P2 | **PASS** | QA manual 2026-12-08 — shared recommendation link while logged out → sign-in / return path verified |
| REC-10 | P1 | **PASS** | QA manual: My bookings shows **BR1796652917847659** Confirmed · PNR **K8TWGV** · GAU→IXA 22 Jan 2027 · owner Arvind Patil #14061 · booked by atulu@scandid.in via Nexus · Partner wallet · `REC-10-my-bookings-BR1796652917847659.png` |
| REC-11 | P2 | **PARTIAL** | Search by BR + Change owner works (owner → Atul Ugale #16104); WhatsApp/email send not fully verified |
| REC-12 | P1 | **NOT TESTED** | API 401/403 cross-partner |

### 2) DutyFree WA / labels / V2 (DF-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| DF-01 | P1 | **NOT TESTED** | Migrations |
| DF-02 | P1 | **NOT TESTED** | Skipped for now — prepaid DutyFree WA |
| DF-03 | P2 | **NOT TESTED** | Pay-at-store WA |
| DF-04 | P1 | **PASS** | 2026-12-08 retest: dashboard status change works (`order_confirmed`, `order_ready`, `order_collected`) — unblocks prior “no usable status” block |
| DF-05 … DF-10 | P1/P2 | **NOT TESTED** | Status edit unblocked (DF-04/11); WA send paths still not retested |
| DF-11 | P1 | **PASS** | 2026-12-08 retest: dashboard → **order_confirmed / order_ready / order_collected**; app `#TX1796666861614338` Delivered + Collected stepper · `DF-11-order-delivered-collected-app.png`. **DF-11-STATUS** closed. **DF-11-COPY** retest **PASS** + closed (Delivered copy OK) |
| DF-27 | P2 | **PARTIAL** | Cancelled+refunded order 7236 detail OK (refund banner, net refund, provider id); failed/completed set not fully checked |
| DF-20 | P1 | **PASS** | QA manual 2026-12-07 — airport/terminal/destination sheet; back; switch airports; store list matches last airport |
| DF-21 | P2 | **PASS** | QA manual 2026-12-07 — offer chips, offers view, filter/sort, search, scroll OK |
| DF-22 | P1 | **PASS** | QA manual 2026-12-07 — replace-bag prompt when adding from another store |
| DF-23 | P1 | **FAIL** | **Bug DF-23-CUSTOMS:** Cart has Glenlivet 100Cl ×3 (3 L) but Customs limits “Liquor” shows **0 L / 2** and “Nothing in your bag yet”. Evidence: https://prnt.sc/pJ2kHFeYVcXO · `DF-23-customs-fail.png`. **2026-12-08:** pending **backend changes** — retest after BE fix |
| DF-24 | P1 | **PARTIAL** | QA manual 2026-12-07 — validation / issue chips work before checkout; not all force cases (unavailable / sold out / price change) fully exercised |
| DF-25 … DF-26 | P1 | **NOT TESTED** | Place order (manual QA only) |
| DF-28 | P2 | **PARTIAL** | 2026-12-08 — verified on **PWA** (back / sheets / safe-area OK). **Native app** recheck **after release** still pending |
| DF-29 | P3 | **NOT TESTED** | |

### 3) Booking assign + customer tier (TIER-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| TIER-01 | P1 | **PASS** | QA manual 2026-12-07 — owner changed on BR1796652917847659; customer Arvind Patil tier unchanged; booking tier unchanged |
| TIER-02 | P1 | **PASS** | QA manual 2026-12-08 — auto-assign on confirm does not change customer membership tier |
| TIER-03 | P1 | **NOT TESTED** | Benefits charged to agent ledger |
| TIER-04 | P1 | **NOT TESTED** | Create customer from assign dialog |
| TIER-05 | P2 | **NOT TESTED** | Default-tier sub failure |
| TIER-06 | P2 | **PASS** | QA manual 2026-12-07 — suggested owners on BR1796652917847659 match email/mobile any tier |
| TIER-07 | P1 | **NOT TESTED** | Booking-added email customer links |

**On this BR:** open Assign / suggested owners; confirm customer tier unchanged if owner changed.

### 4) Partner wallets / SSR / dues / Delay Care (WAL / SSR / DUE / DC / CAN)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| WAL-01 | P1 | **PASS** | QA manual: Partners → Partner wallets · partner **smt** Active wallet · balance ₹1,01,209.28 (cash/credit/holds) + ledger · `WAL-01-partner-wallet-smt.png` |
| WAL-02 | P1 | **PASS** | BR1796652917847659 Partner wallet **Captured** INR 3,219.00; ledger debit −₹3,219 Committed 07 Dec 07:45 pm · `REC-10-booking-detail-wallet.png` · `WAL-01-partner-wallet-smt.png` |
| WAL-03 | P1 | **NOT TESTED** | Skipped for now — low balance path |
| WAL-04 | P2 | **NOT TESTED** | Resolve wallet alert |
| WAL-05 | P2 | **PASS** | QA manual: My bookings → Needs action filter OK |
| SSR-01 | P1 | **PASS** | QA manual 2026-12-07 — BR1796652917847659 Passengers by BR; pax by PNR; services per leg OK |
| SSR-02 … SSR-05 | P1/P2 | **NOT TESTED** | |
| DUE-01 / DUE-02 | P1/P2 | **NOT TESTED** | |
| DC-01 … DC-04 | P1/P2 | **NOT TESTED** | |
| CAN-01 | P1 | **NOT TESTED** | |

**On this BR:** SSR-01 if Confirmed/ticketed; WAL if wallet pay was used.

### 5) Flight offers / pricing (FLT-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| FLT-01 | P1 | **PASS** | QA manual 2026-12-08 — Domestic: HDO→BOM domestic-only ₹750 applied (−₹750) · `FLT-01-domestic-offer-750.png`. Intl: same domestic-only offer does **not** apply / `OFFER_INVALID` |
| FLT-02 | P1 | **PASS** | QA manual 2026-12-08 — offer with no trip type applies to domestic + international |
| FLT-03 | P2 | **PASS** | QA manual 2026-12-08 — pricing missing tripType while offer has tripType → OFFER_INVALID 400 |
| FLT-04 | P1 | **PASS** | QA manual 2026-12-08 — % offer = % of (fare + tax); API total matches app |
| FLT-05 | P2 | **PASS** | QA 2026-12-07 shop review `srch_4596ed…`: UI Subtotal ₹7,611 = API `totalWithoutPlatformFees` (5885+1726); Domestic ₹750 offer → payable ₹7,211 · `FLT-05-fare-summary.png` |
| FLT-06 | P1 | **PASS** | QA: wrong tripType offer not applied. Screenshot DEL→AUH: International ₹750 applied (Remove); Domestic stays Apply only · `FLT-06-offer-list.png`. Note: same `srch_4596ed` curl still returns DEL→BOM domestic (5885/1726/7611) — UI shot is intl leg |
| FLT-07 | P1 | **PASS** | QA manual 2026-12-07 — valid offer; on price change discount recalculates/clears as expected |
| FLT-08 | P2 | **PASS** | QA manual 2026-12-08 — BFL NONPRIME fallback verified (SRP toggle / offer path); earlier Flight Details had no Remove (`FLT-08-bfl-offer-applied-no-remove.png`) |
| FLT-09 | P3 | **PASS** | QA manual 2026-12-07 — Remove on applied offer clears discount |
| FLT-10 | P1 | **PASS** | 2026-12-08: pricing blocked → error UI (“Whoops / Something Went Wrong” + modal **Flight Unavailable** with **Reload** + **Back**) · `FLT-10-whoops-try-again.png` · `FLT-10-flight-unavailable-reload-back.png` |
| FLT-11 | P2 | **PASS** | QA manual 2026-12-08: Seat map OK DEL→HYD; DEL→BOM different map (no stale); fail/clear states — Whoops/Try Again, “Seat map is unavailable…”, and **“Your not allow select seat map.”** (copy typo; map cleared, ₹0 Continue); map reload OK after · `FLT-11-seatmap-*.png` · `FLT-11-fare-expired-modal.png` |
| FLT-12 | P2 | **PASS** | QA manual 2026-12-08 — DEL↔DXB 25–30 Dec intl RT: outbound+return selection shows **combined** ₹47,037.30 (not OW sum); fare summary base+tax ₹47,037.30 + conv ₹999 = ₹48,036.30 · no book · `FLT-12-intl-rt-combined-srp.png` · `FLT-12-intl-rt-fare-summary.png` |
| FLT-13 | P3 | **PASS** | QA manual 2026-12-08 — flightV2Details + booking details OK without `userId`; no booking-owner userId required/exposed |
| FLT-14 | P2 | **PASS** | QA manual 2026-12-08 — IndiGo logos on vip-desktop SRP (GAU→IXA) + Nexus My recommendations shared option; logos render (API/fallback) · `FLT-14-desktop-srp-indigo-logo.png` · `FLT-14-nexus-rec-indigo-logo.png` |

### 6) Agent book-on-behalf desktop (BOB-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| BOB-01 … BOB-06 | P1/P2 | **NOT TESTED** | Skipped for now — desktop prefill from customer |

### 7) Guest login + history (GL-* / HIS-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| GL-01 | P1 | **PASS** | QA manual 2026-12-07 — guest reaches review; login modal before payment |
| GL-02 | P1 | **PASS** | QA manual 2026-12-08: guest Porter list (Login visible) → Book Your Service form; mobile +91 9665498686 + email prefilled; Price Overview ₹750 −₹112.50 = ₹637.50 (base kept + discount). **Book Now not completed** · `GL-02-porter-guest-list.png` · `GL-02-book-service-*.png` |
| GL-03 | P2 | **PASS** | 2026-12-08: contact Email + Mobile **+91 9665498686** prefilled on passenger/contact step; guest list “Select from Atul Ugale's guest list” · `GL-03-contact-phone-prefill.png` |
| GL-04 | P1 | **PASS** | **Flight:** IX-1080 Lite payable ₹7,609.18 (conv ₹350) → higher tier ₹7,509.18 (conv ₹250). **Hotel:** Zara Dormitory 19–20 Dec — Lite/7% review base ₹382.06 −₹26.70 +tax = **₹366.57**; higher tier/10% −₹38.20 +tax = **₹355.10** (offers reloaded) · flight `GL-04-*.png` · hotel `GL-04-hotel-*.png` |
| GL-05 | P2 | **PASS** | 2026-12-08 **Lounge** review after login: fare break-up + member offer load then CTA enabled — 10% → ₹1,296 (Verify & Proceed); 15% Premium → ₹1,224 (Pay Now). Bus not retested. **Do not pay** · `GL-05-lounge-review-10pct.png` · `GL-05-lounge-review-15pct.png` |
| GL-06 | P2 | **N/A** | 2026-12-08 — case obsolete: guests must log in before booking; flow updated to login **before** cart validation so guest-bag→login transfer (reject/stop) no longer applies. Setup SS kept: `GL-06-cart-unavailable-item.png` |
| GL-07 | P2 | **PASS** | QA manual 2026-12-08 — India eSIM **3 Days / 300 MB** ₹403.37 kept after login (Verify & Proceed → Proceed to Pay); no pay · `GL-07-esim-before-login.png` · `GL-07-esim-after-login.png` |
| GL-08 | P2 | **PASS** | QA manual 2026-12-08 — flight review reload fail after login → **Whoops / Try Again** (Retry path) · `GL-08-review-reload-fail-try-again.png` |
| GL-09 | P1 | **PASS** | QA manual 2026-12-07 — My Bookings, no second login |
| GL-10 | P3 | **PASS** | QA manual 2026-12-08 — Fast Track + Lounge + Flights membership pages load fully; no stuck loader (`GL-10-fasttrack-membership.png`, `GL-10-lounge-membership.png`, `GL-10-flights-membership.png`) |
| GL-11 | P3 | **PASS** | QA manual 2026-12-08 — flight airport search suggestions from airport services list OK |
| HIS-01 | P1 | **PASS** | QA manual 2026-12-07 — Order History + Request History load once |
| HIS-02 | P2 | **PASS** | QA manual 2026-12-07 — leave + re-login/reload; Order History loads once |

### Agent environment blockers

| Blocker | Impact |
|---------|--------|
| Nexus Playwright session at `/login` | Cannot verify REC/TIER/WAL/SSR UI for BR |
| Tracker MCP tool discovery error (SSE 404) | Cannot pull task activity via MCP |
| `shop.travelvip.ai` login gate | Cannot run App FLT/DF/HIS without OTP in agent browser |
| API `theta-api` `BOOKING_NOT_FOUND` for BR | Cannot confirm booking status/PNR from agent API env |

---

## Regression smoke (from test doc)

| Check | Status |
|-------|--------|
| Deploy order / migrations | **NOT TESTED** (ops) |
| Normal app sign-up/login | **BLOCKED** (agent) / manual TBD |
| E2E flight without offer | **PARTIAL** — QA booked BR1796652917847659 from Nexus recs; detail not agent-verified |
| Hotel/bus/lounge/eSIM book | **NOT TESTED** |
| Flight cancel / refund | **NOT TESTED** |
| Non-DutyFree Nexus order edit | **NOT TESTED** |
| Non-DF WhatsApp once | **NOT TESTED** |
| Role access after Route seeder | **NOT TESTED** |
| Old booking history | **NOT TESTED** |
| Six brands + ar/de | **NOT TESTED** |

---

## Verdict (as of 2026-12-08 evening)

| Metric | Count |
|--------|------:|
| **PASS** | **~45** matrix IDs (incl. full FLT-01…14, GL/HIS, TIER-01/02/06, DF-04/11/20–22, etc.) |
| **FAIL** | **1** (DF-23 — waiting backend) |
| **BLOCKED** | **0** |
| **PARTIAL** | **7** (REC-02/03/08/11 · DF-24/27/28) |
| **N/A** | **1** (GL-06 obsolete) |
| **NOT TESTED** | remaining DF WA/place-order, TIER-03/04/05/07, WAL-03/04, SSR-02+, DUE/DC/CAN, BOB, ops smoke |
| **Release sign-off** | **No** |

| Area | Verdict |
|------|---------|
| Nexus rec → flight book | **PASS path** — BR1796652917847659 · PNR K8TWGV · wallet captured |
| Flight offers / seat / logos / guest+history | **PASS** (FLT + GL/HIS complete except GL-06 N/A) |
| DutyFree browse + status edit | **Mostly PASS**; customs **FAIL** (BE); WA/place-order NT |
| Desktop BOB / Delay Care / cancel / many money paths | **NOT TESTED** (several skipped) |

**Open bugs:** DF-23-CUSTOMS (Medium, pending backend) · Closed: DF-11-STATUS, DF-11-COPY

---

## Remaining high-value (if continuing later)

**FAIL:** DF-23-CUSTOMS  
**BLOCKED:** —  
**PARTIAL:** REC-02/03/08/11 · DF-24/27/28 · (smoke E2E flight)  
**NOT TESTED (high):** REC-12 · DF-01/02/03/05–10/25/26/29 · TIER-03/04/05/07 · WAL-03/04 · SSR-02–05 · DUE/DC/CAN · BOB-01–06 · ops smoke  
**N/A:** GL-06 · **Closed:** DF-11-STATUS · **PASS late:** FLT-01…04 · FLT-08  





---

## Evidence links

- Test cases: https://tracker.travelvip.ai/tasks/documents/04e85b67-7729-428c-8b6f-f2655fb9be9b  
- Manual BR: `BR1796652917847659` · PNR `K8TWGV`  
- Report: `mcp/reports/release-2026-12-07/CHANGELOG-QA-REPORT.md`  
- Dashboard: `qa-log/dashboard/index.html`
