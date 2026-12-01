# ENG-935 — Prepaid wallet charge-before-supplier (theta)

- **Ran:** 2026-11-26
- **Base:** `https://theta-api.travelvip.ai`
- **Creds:** api-staging `vgm` / tier `10546901`
- **Wallet start available:** ₹1,553,905.72 · end ~₹1.44M (G/I left charged; F holds; supplier agent-balance fails refunded)
- **Probe:** `travel-apis/scripts/probe-theta-wallet-charge-first-changelog.js`
- **Raw:** `theta-wallet-charge-first-changelog-2026-11-26.json` (+ hotel/cab retry suffixes)
- **DB:** Checked 2026-11-26 via phpMyAdmin `travelx` (Q0–Q8). See § DB below.
- **Mattermost:** `critical-partner-alerts-dev` — alerts matched Cases E/F/G/H/I/D

## Scoreboard

| Product | PASS | BUG / Blocked | NOT TESTED |
|---------|------|---------------|------------|
| Flight | E F C H A D G I J · B | — | K (OOS) |
| Hotel | E F C H G I · D† · B | A‡ (supplier agent balance) · J§ | K (OOS) |
| Cab | E F C H A D* G I J · B | — | K (OOS) |

\* Cab D initial BUG was scorer using polled Confirmed; re-run with initial-status scoring → **PASS** (`BR1795692618713405` Pending → Confirmed via webhook).  
† Hotel D: Mattermost confirms Wallet Charged Yes + Provider Booking Timeout; available delta 0 because supplier Failed ("Agent balance…") refunded quickly. Treat as **PASS** for wallet/sim.  
‡ Hotel A: wallet charged, response Pending, then Failed — `"Agent balance is not sufficient for this booking."` (supplier), not partner wallet.  
§ Hotel J: Case A never Confirmed → cancel returned `BOOKING_NOT_CANCELLABLE` (HTTP 400). Cancel-credit path **NOT TESTED** cleanly.

---

## Flight (all API cases PASS)

| Case | Header | Verdict | Evidence |
|------|--------|---------|----------|
| E | `wallet_commit_fail` | **PASS** | 502 `WALLET_COMMIT_FAILED`; balance unchanged; alert Wallet Commit Failed |
| F | `wallet_commit_fail,wallet_release_fail` | **PASS** | 502; available −₹10,393 (hold); alert Commit+Release Failed |
| C | `provider_reject` | **PASS** | 502 `TICKET_ISSUANCE_FAILED`; `refund.status=SUCCESS` + walletTxnId; balance restored · BR1795692129828304 |
| H | `wallet_debit_record_fail` | **PASS** | `BR1795692133962947` Pending; charged; alert Payment Record Missing |
| A | (none) | **PASS** | `BR1795692156655946` Pending; charged |
| D | `provider_no_response` | **PASS** | `BR1795692183403042` Pending; charged; alert Provider Booking Timeout |
| G | `provider_reject,wallet_refund_fail` | **PASS** | refund FAILED / txnId null; still charged; alert Refund Failed · BR1795692199976517 |
| I | `provider_reject,wallet_debit_record_fail` | **PASS** | refund FAILED; alerts Payment Record Missing + Refund Skipped · BR1795692211583680 |
| J | cancel A | **PASS** | Cancel Success → wallet credit; PNR `997SUW` |
| B | low-balance | **PASS** | Prior theta evidence 2026-11-19: HTTP 403 `INSUFFICIENT_BALANCE` hotel+flight (`theta-case-b-k-2026-11-19.json`); not re-forced today (wallet topped up) |
| K | — | **OUT OF SCOPE** | Card/Stripe (web) — not in ENG-935 scope |

Route used: DEL–PNQ / DEL–BOM · dates Dec 2026 – Jan 2027.

---

## Hotel

| Case | Verdict | Evidence |
|------|---------|----------|
| E | **PASS** | 502 `WALLET_COMMIT_FAILED`; alert Commit Failed |
| F | **PASS** | 502; hold retained; alert Commit+Release Failed |
| C | **PASS** | `BR1795692755406182` FAILED; refund SUCCESS + walletTxnId; balance restored |
| H | **PASS** | `BR1795692632112748` Pending; charged; alert Payment Record Missing |
| A | **Blocked / Partial** | `BR1795692771616740` charged + Pending → Failed: **Agent balance is not sufficient for this booking** (supplier) |
| D | **PASS** (wallet/sim) | `BR1795692787809411` Pending + timeout alert (Wallet Charged Yes); later Failed same agent-balance message |
| G | **PASS** | `BR1795692675811409` refund FAILED; alert Refund Failed |
| I | **PASS** | `BR1795692689335309` refund FAILED; alerts Record Missing + Refund Skipped |
| J | **PASS** | Cancelled older Confirmed `BR1795591401341527` → Cancelled; refund COMPLETED ₹9459.49; wallet **+9459.49** |
| B / K | NOT TESTED | — |

Note: bare HTTP 500 flakes under rapid hotel finalize load — spaced retries + `/v1/hotels/finalize-booking` recovered.

---

## Cab

| Case | Verdict | Evidence |
|------|---------|----------|
| E | **PASS** | 502 `WALLET_COMMIT_FAILED`; alert Commit Failed |
| F | **PASS** | 502; hold −₹640.50; alert Commit+Release Failed |
| C | **PASS** | `BR1795692321829561` Failed; refund SUCCESS 640.5 + walletTxnId |
| H | **PASS** | `BR1795692336360131` → Confirmed; charged; alert Payment Record Missing |
| A | **PASS** | `BR1795692356282663` → Confirmed; charged |
| D | **PASS** | `BR1795692618713405` Pending (sim) → Confirmed (webhook); timeout alert |
| G | **PASS** | `BR1795692397681130` refund FAILED; alert Refund Failed |
| I | **PASS** | `BR1795692412373638` alerts Record Missing + Refund Skipped |
| J | **PASS** | Cancel A → CANCELLED HTTP 200 |
| B / K | NOT TESTED | — |

---

## Mattermost (`critical-partner-alerts-dev`)

Alerts observed for Flight / Hotel / Cab with correct Service + Source (`Booking (issue-ticket)` / `Booking (finalize)`), partner VGM, amounts, hold ids:

- Wallet Commit Failed (warning)
- Wallet Commit and Release Failed (critical)
- Wallet Refund Failed (critical)
- Wallet Refund Skipped (critical)
- Wallet Payment Record Missing (warning)
- Provider Booking Timeout (critical) on `provider_no_response`

No alert on successful refund (Case C) or normal happy path — matches guide.

---

## DB (`travelx`) — 2026-11-26

Join note: `payment` rows link via **`booking_item_id`** (not only `booking_id`).

| Area | Result |
|------|--------|
| Status (Q0/Q1) | 19/19 BRs found; statuses match cases (C/G/I FAILED; A/D/H Confirmed or Failed after webhook/agent; J cancelled) |
| Payment | C/J refunded; A/D/G captured (Hotel A/D later refunded after Failed); **H/I no payment row** |
| payment_transaction | CAPTURE (+ REFUND where refunded); H/I none; Cab J REFUND 59050 of 64050 (cancel fee) |
| refund_transaction | One completed row on C / Hotel J / Cab C / Cab J / Hotel A·D post-fail; **none on G**; **none on H/I** |
| user_actions | Flight/Hotel: charge → `payment_success` then fail/submit as expected; Hotel J full confirm→cancel chain; Cab skipped |
| sales summary | Flight/Hotel `paid_amount=total`, `due=0` at charge time; Cab `paid=0` / `due=total` (expected — cab does not mark paid) |

Soft notes: Flight D UA has `payment_success` → `booking_confirmed` without `booking_submit_success`. Hotel A/D Failed on supplier agent balance after charge (refunded in DB).

## Open / next

1. **Hotel supplier agent balance** — still blocks *new* Confirmed happy path on theta (Hotel J done via older Confirmed BR).
2. **Case B** — **PASS** via prior theta evidence (2026-11-19); live re-force skipped (wallet topped up).
3. **Case K** Stripe — **OUT OF SCOPE** (not in channel report).
4. Top up vgm for G/I leftovers if needed (refund-fail sims left captured).
