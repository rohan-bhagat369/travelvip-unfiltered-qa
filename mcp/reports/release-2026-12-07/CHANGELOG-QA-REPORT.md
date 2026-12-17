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
| PNR | **K8IWGV** (earlier notes had K8TWGV typo) |
| Trip | GAU → IXA · 22 Jan 2027 · 1 pax · **Cancelled + Refunded** (was Confirmed) · Partner wallet |
| Owner | Yajat Galba #63457 (was Arvind Patil #14061) · Booked by atulu@scandid.in via Nexus · cancel req **#82** |
| Env | Prod Nexus + App (`shop.travelvip.ai`) |

Agent could **not** open this BR in Nexus (login required in Playwright) or via API (`theta-api` → `BOOKING_NOT_FOUND`). Treat BR as **QA-provided**; Nexus screens for this BR still need filled Pass/Fail below.

---

## Results by feature area

Legend: **PASS** / **FAIL** / **PARTIAL** / **NOT TESTED** / **BLOCKED**

### 1) Nexus offline recommendations (REC-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| REC-01 | P1 | **PASS** | 2026-12-08: (1) Superadmin OK prior. (2) Agent + Assisted booking only → Recs / Book for customer / My bookings / Wallet alerts visible · `REC-01-kedar-agent-assisted-booking.png`. (3) Role **Only Smt Views** (no Assisted booking) → Assisted Booking section **absent**; Duty-free / other menus only · `REC-01-no-assisted-booking-role.png` |
| REC-02 | P1 | **PASS** | 2026-12-09 QA mark Pass — Book for a customer UI OK (client + tier + Book now) · `REC-02-book-for-customer-recheck.png` |
| REC-03 | P1 | **PASS** | 2026-12-09 QA mark Pass — book-from-rec path used · `REC-03-recommendations-recheck.png` |
| REC-04 | P2 | **PASS** | QA manual: My recommendations for +91 75060 60815 — GAU→IXA **Booked** + BR1796652917847659 + picked IndiGo 6E 146; DEL⇄DXB **Customer selected** (Ethiopian); Open booking / Copy / WhatsApp · `REC-04-recommendations-booked.png` · `REC-04-customer-selected-and-booked.png` |
| REC-05 | P1 | **PASS** | Hand-off: Booked BR + Open booking → Confirmed detail (6E 146 GAU→IXA) |
| REC-06 | P1 | **PASS** | QA: Options from the travel desk — filters Pending(0) / Acted on(2) / All(2); rows Being booked (DEL→BOM) + Booked (IXA→GAU + BR) · `REC-06-my-options.png` |
| REC-07 | P1 | **PASS** | 2026-12-08 App: My options → DEL⇄DXB detail shows agent, dates, 2 options + prices (IndiGo ₹44,438 / Ethiopian Your choice), status Picked→Booking, **Change** available; Booked row GAU→IXA + BR. Hotel option not opened this run · `REC-07-my-options-list.png` · `REC-07-option-detail-change.png` |
| REC-08 | P2 | **PASS** | 2026-12-09 QA mark Pass — expired option DEL→BOM badge **Expired**; detail “This link has expired” + Go To Home (Select blocked) · `REC-08-expired-list.png` · `REC-08-link-expired.png` |
| REC-09 | P2 | **PASS** | QA manual 2026-12-08 — shared recommendation link while logged out → sign-in / return path verified |
| REC-10 | P1 | **PASS** | QA manual: My bookings shows **BR1796652917847659** Confirmed · PNR **K8TWGV** · GAU→IXA 22 Jan 2027 · owner Arvind Patil #14061 · booked by atulu@scandid.in via Nexus · Partner wallet · `REC-10-my-bookings-BR1796652917847659.png` |
| REC-11 | P2 | **PASS** | 2026-12-09 QA mark Pass — Search by BR + Change owner OK. Known non-blocking: **REL1207-TIMELINE-01** My bookings Timeline dialog empty vs detail Timeline (9) · `REC-11-timeline-dialog-recheck.png` |
| REC-12 | P1 | **PASS** | 2026-12-09 QA mark Pass — prod `GET /api/v2/recommendations` without/invalid partner key → **403 INVALID_PARTNER_KEY** (no data). Nexus unauth rec endpoints redirect to login. Cross-pid: `?pid=vgm` / phone+`pid=vgm` return **empty** (no smt leak for publicId `aQ1vns6Q5Gaq7VqLhTBhJQ` / Arvind). · `REC-12-cross-partner.md` |

### 2) DutyFree WA / labels / V2 (DF-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| DF-01 | P1 | **BLOCKED** | **Migration test** — needs PHP env + `doctrine:migrations:migrate` / DB access (ops/eng). Not runnable from App/Nexus QA. Expect: fresh DB creates `whatsapp_notification_log` (+ attempts, `idx_wa_status_updated`); hand-run DB migrations skip cleanly |
| DF-02 | P1 | **PASS** | QA manual 2026-12-09 — prepaid DutyFree order → WhatsApp “order placed” with charged amount OK |
| DF-03 | P2 | **PASS** | QA manual 2026-12-09 — pay-at-store order → WhatsApp quotes final price OK |
| DF-04 | P1 | **PASS** | 2026-12-08 retest: dashboard status change works (`order_confirmed`, `order_ready`, `order_collected`) — unblocks prior “no usable status” block |
| DF-05 | P2 | **PASS** | QA manual 2026-12-09 — save with no status change + Received/Partial → no WhatsApp |
| DF-06 | P1 | **PASS** | QA manual 2026-12-09 — status change save succeeds **immediately** (Nexus not blocked by slow/notify path) |
| DF-07 | P2 | **PASS** | 2026-12-09 QA: fast Confirmed then Cancelled → customer got **both** Confirmed **and** Cancelled WhatsApp — **accepted as expected**. Bug **DF-07-WA-RACE** → wontfix |
| DF-08 | P1 | **PASS** | Agent 2026-12-09: `POST https://api.travelvip.ai/api/dutyfree/notifyOrderStatus` — no key → **401**; wrong key → **401** `Invalid API key` |
| DF-09 | P2 | **BLOCKED** | 2026-12-09 — needs eng console `app:whatsapp:retry-failed` + failed log row |
| DF-10 | P2 | **BLOCKED** | 2026-12-09 — no access to `whatsapp_config.yml` kill switches |
| DF-11 | P1 | **PASS** | 2026-12-08 retest: dashboard → **order_confirmed / order_ready / order_collected**; app `#TX1796666861614338` Delivered + Collected stepper · `DF-11-order-delivered-collected-app.png`. **DF-11-STATUS** closed. **DF-11-COPY** retest **PASS** + closed (Delivered copy OK) |
| DF-27 | P2 | **PASS** | QA manual 2026-12-09 — Cancelled OK (prior); **Completed** + **Order history** PASS. **Failed:** status **removed** from Nexus dashboard · `DF-27-nexus-status-no-failed.png` |
| DF-20 | P1 | **PASS** | QA manual 2026-12-07 — airport/terminal/destination sheet; back; switch airports; store list matches last airport |
| DF-21 | P2 | **PASS** | QA manual 2026-12-07 — offer chips, offers view, filter/sort, search, scroll OK |
| DF-22 | P1 | **PASS** | QA manual 2026-12-07 — replace-bag prompt when adding from another store |
| DF-23 | P1 | **PASS** | 2026-12-09 retest: Botanist Gin 20cl shows Customs **Liquor 0.2 of 1 L** · `DF-23-customs-liquor-0.2L-ok.jpg`. Prior fail SS kept: `DF-23-customs-fail.png`. Bug **DF-23-CUSTOMS** closed |
| DF-24 | P1 | **PASS** | QA manual 2026-12-09 — validation chips + force cases (unavailable / sold out / price change) verified; no pay |
| DF-25 | P1 | **PASS** | 2026-12-09 QA: after **cart validation**, ~**3s** countdown then UI redirects to **checkout → passenger details** (current auto-proceed behaviour; does not auto place order) |
| DF-26 | P1 | **NOT TESTED** | 2026-12-09 QA: **Unable to reproduce** fail/resubmit path — cart is validated every time before checkout (no realistic submit failure); Nexus dashboard also has **no Failed status** (removed — see DF-27). Happy-path place order not forced under no-prod-book |
| DF-28 | P2 | **PARTIAL** | 2026-12-08 — verified on **PWA** (back / sheets / safe-area OK). **Native app** recheck **after release** still pending |
| DF-29 | P3 | **FAIL** | QA manual 2026-12-09 Arabic: raw i18n keys on home (`dutyfree.dutyfree_home.cold.*`); store mixed EN/AR + footer key. Bug **DF-29-I18N** · `DF-29-ar-*.png` |

### 3) Booking assign + customer tier (TIER-*)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| TIER-01 | P1 | **PASS** | QA manual 2026-12-07 — owner changed on BR1796652917847659; customer Arvind Patil tier unchanged; booking tier unchanged |
| TIER-02 | P1 | **PASS** | QA manual 2026-12-08 — auto-assign on confirm does not change customer membership tier |
| TIER-03 | P1 | **NOT TESTED** | 2026-12-09 Nexus check on BR1796652917847659: **no Benefits option** on booking detail (only Add services SSR, catalogue empty). **User ledger** (`/userLedger`) shows old bookings; Dec 1–9 filter = **No rows** — Dec BR not listed. Cannot verify agent vs customer benefit charge without a redeemable benefit UI |
| TIER-04 | P1 | **PASS** | 2026-12-09 Change owner → Search customer → created **Yajat Galba** #63457; dialog said partner **smt** default tier + booking stays on TravelxVIP Lite. Assign success: “BR1796652917847659 now belongs to Yajat Galba.” App membership: **Travel VIP Lite** (Member ID 7276273004, validity Dec 9, 2027) · `TIER-04-yajat-galba-lite-membership.jpg`. Booking tier on My bookings still **TravelxVIP Lite Membership** |
| TIER-05 | P2 | **NOT TESTED** | 2026-12-09 — **Unable to reproduce**: needs forced failure of default-tier subscription create at customer create/assign. No way to trigger that failure from Nexus UI (happy path covered by TIER-04) |
| TIER-06 | P2 | **PASS** | QA manual 2026-12-07 — suggested owners on BR1796652917847659 match email/mobile any tier |
| TIER-07 | P1 | **PASS** | 2026-12-09 Nexus My recommendations → Arvind Patil #14061: **Copy link** on DEL⇄DXB — customer link filled: `https://shop.travelvip.ai/shared-options/aQ1vns6Q5Gaq7VqLhTBhJQ` (not empty). Also **Copy booking link** / WhatsApp on booked BR1796652917847659 |

**On this BR:** open Assign / suggested owners; confirm customer tier unchanged if owner changed.

### 4) Partner wallets / SSR / dues / Delay Care (WAL / SSR / DUE / DC / CAN)

| ID | Priority | Status | Notes |
|----|----------|--------|-------|
| WAL-01 | P1 | **PASS** | QA manual: Partners → Partner wallets · partner **smt** Active wallet · balance ₹1,01,209.28 (cash/credit/holds) + ledger · `WAL-01-partner-wallet-smt.png` |
| WAL-02 | P1 | **PASS** | BR1796652917847659 Partner wallet **Captured** INR 3,219.00; ledger debit −₹3,219 Committed 07 Dec 07:45 pm · `REC-10-booking-detail-wallet.png` · `WAL-01-partner-wallet-smt.png` |
| WAL-03 | P1 | **PASS** | 2026-12-09 Mattermost **PROD \| Critical Partner Alerts**: `wallet.low_balance` for partner **TravelVIP (smt)** at 2026-12-07 18:38 UTC — Balance `8953202`, Available Credit `396556` / Credit Limit `1000000`, Utilization **60.34%**, Triggered On `balance`, action “Please Top up…”. Atul tagged @amaan. Post `be813rqegffb5dma6rgz53juar` · evidence `WAL-03-mattermost-smt-low-balance.md` |
| WAL-04 | P2 | **PASS** | 2026-12-09 Nexus (read-only): Assisted booking → **Wallet alerts** (`/wallets/alerts`) section is visible with all filters |
| WAL-05 | P2 | **PASS** | QA manual: My bookings → Needs action filter OK |
| SSR-01 | P1 | **PASS** | QA manual 2026-12-07 — BR1796652917847659 Passengers by BR; pax by PNR; services per leg OK |
| SSR-02 | P1 | **NOT TESTED** | 2026-12-09 BR1796652917847659: **Add services** section/dialog opens (GAU→IXA), but UI error **“Couldn't get prices from the airline” / “The supplier did not return a catalogue.”** Nothing bought; Review purchase disabled. Cannot complete seat/meal/bag + wallet pay until catalogue returns |
| SSR-03 … SSR-05 | P1/P2 | **NOT TESTED** | Blocked on SSR-02 catalogue (SSR-03 needs pending purchase; SSR-04/05 need add/change outcomes) |
| DUE-01 / DUE-02 | P1/P2 | **NOT TESTED** | |
| DC-01 … DC-04 | P1/P2 | **PENDING** | 2026-12-09 QA: Delay Care pack **pending** (recheck after release). Note kept: BR1796812687545856 Nexus DelayCare **Claim submitted** · alpha-shop confirmation URL · `DC-01-BR1796812687545856-delaycare-claim-submitted.png` |
| CAN-01 | P1 | **PASS** | 2026-12-09 QA: BR1796652917847659 cancel + refund verified. Request **#82** closed 01:23 pm · status **Cancelled** · Payment **Refunded** · kept fee **₹350** · refund **₹2,869** to partner wallet (**refund #111**) · captured ₹3,219 · unaccounted ₹0 · `CAN-01-cancel-refund-BR1796652917847659.md` · screenshots `CAN-01-*.png` |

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
| BOB-01 … BOB-06 | P1/P2 | **PASS** | 2026-12-09 QA mark Pass — vip-desktop checkout prefill from customer (incl. passport / BOB pack) |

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
| Flight cancel / refund | **PASS** — BR1796652917847659 full cancel #82 · wallet refund ₹2,869 / fee ₹350 · `CAN-01-cancel-refund-BR1796652917847659.md` |
| Non-DutyFree Nexus order edit | **NOT TESTED** |
| Non-DF WhatsApp once | **NOT TESTED** |
| Role access after Route seeder | **NOT TESTED** |
| Old booking history | **NOT TESTED** |
| Six brands + ar/de | **NOT TESTED** |

---

## Verdict (merged main + session as of 2026-12-09)

| Metric | Count |
|--------|------:|
| **PASS** | **most matrix** — REC-01…12 · FLT-01…14 · GL/HIS · TIER-01/02/04/06/07 · WAL-01…05 · SSR-01 · CAN-01 · BOB · DF-02…08/11/20–25/27 |
| **FAIL** | **1** — **DF-29-I18N** |
| **BLOCKED** | **3** — DF-01 (PHP migrate access) · DF-09 · DF-10 |
| **PARTIAL** | **1** — DF-28 (native app after release) |
| **N/A** | **1** — GL-06 |
| **PENDING** | **DC-01…04** — Delay Care after release |
| **NOT TESTED** | DF-26 (UTR fail path) · TIER-03/05 · SSR-02…05 · DUE · ops smoke |
| **Release sign-off** | **No** |

| Area | Verdict |
|------|---------|
| Nexus rec → flight book | **PASS** — BR1796652917847659 · later **CAN-01 Cancelled + refunded** |
| Flight offers / guest+history / BOB | **PASS** |
| DutyFree | **Mostly PASS**; open **DF-29** AR i18n; DF-07 accepted expected; DF-09/10 blocked; DF-28 native pending |
| SSR / dues | **NOT TESTED** (SSR catalogue empty) |
| Delay Care | **PENDING** DC-01…04 — after release (BR1796812687545856 Claim submitted noted) |

**Open bugs:** DF-29-I18N (Medium) · **REL1207-TIMELINE-01** (Medium, non-blocking on REC-11) · Closed/wontfix: DF-11-STATUS, DF-11-COPY, **DF-23-CUSTOMS**, **DF-07-WA-RACE**

---

## Remaining high-value (if continuing later)

**FAIL:** DF-29-I18N · REL1207-TIMELINE-01 (soft)  

**BLOCKED:** DF-01 (migration — PHP/migrate access) · DF-09 · DF-10  
**PARTIAL:** DF-28  
**PENDING:** DC-01…04 (Delay Care — after release)  


**NOT TESTED (high):** DF-26 (UTR) · TIER-03/05 · SSR-02…05 · DUE · ops smoke  



**N/A:** GL-06 · **Closed:** DF-11-STATUS · DF-11-COPY · DF-23-CUSTOMS  








---

## Evidence links

- Test cases: https://tracker.travelvip.ai/tasks/documents/04e85b67-7729-428c-8b6f-f2655fb9be9b  
- Manual BR: `BR1796652917847659` · PNR `K8TWGV`  
- Report: `mcp/reports/release-2026-12-07/CHANGELOG-QA-REPORT.md`  
- Dashboard: `qa-log/dashboard/index.html`
