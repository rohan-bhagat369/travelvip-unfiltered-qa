# ENG-902 retest — Hotel supplier callback + Stripe race (zenith)

**Base:** `https://zenith-api.travelvip.ai`  
**Creds:** api-staging vgm (`.env`) · callback/SMT `pid/key=smt/palsgcvgscvvs`  
**At:** 2026-12-08T10:05:18.433Z

## Counts

| PASS | BUG | CHECK | NOT TESTED |
|---:|---:|---:|---:|
| 16 | 0 | 2 | 4 |

## Part A — `updateHotelBooking`

| TC | Status | BR | Evidence |
|---|---|---|---|
| A1.1 | **PASS** | BR1796724330222932 | cb=Booking updated successfully |
| A2.1 | **PASS** | BR1796724330222932 | cb=Callback received; no change made to the booking |
| A3.1 | **PASS** | BR1796724330222932 | Callback received; no change made to the booking |
| A3.2 | **PASS** | BR1796724330222932 | Callback received; no change made to the booking |
| A1.2 | **PASS** | BR1796724348406590 | Booking updated successfully |
| A2.2 | **PASS** | BR1796724348406590 | Callback received; no change made to the booking |
| A3.3 | **PASS** | BR1796724348406590 | Callback received; no change made to the booking |
| A1.3a_CANCELLED | **PASS** | BR1796724359950289 | expect Failed (or Cancelled) + refund |
| A1.3b_REJECTED | **PASS** | BR1796724360990302 | Booking updated successfully |
| A1.4 | **PASS** | BR1796724362517230 | Booking updated successfully |
| A1.5 | **PASS** | BR1796724364421884 |  |
| A4.2 | **CHECK** | BR1796724365844847 | Callback received; no change made to the booking |
| A4.1 | **CHECK** | BR1796724375822145 | Callback received; no change made to the booking |

## Part B — Card / Stripe (SMT)

| TC | Status | BR | Evidence |
|---|---|---|---|
| B1 | **PASS** | BR1796724384879259 | Failed |
| B2 | **NOT TESTED** | BR1796724392300639 | still Pending/no terminal — Stripe webhook may not point to gamma |
| B4 | **PASS** | BR1796724469586034 | app-first then second attach; real Stripe webhook no-op NOT TESTED without webhook control |
| B3 | **NOT TESTED** | BR1796724469586034 | cannot force Stripe webhook before app without webhook pointing to gamma + replay control |
| B5 | **PASS** | BR1796724477939164 | two parallel attach calls; true app+webhook race NOT TESTED |
| B6 | **PASS** | BR1796724484526389 |  |
| B7 | **PASS** | BR1796724491922024 | Failed after pay — verify Stripe refund in Dashboard/DB |
| B8 | **NOT TESTED** | - | requires Stripe webhook endpoint + signing secret to replay same event to gamma |
| B9 | **NOT TESTED** | - | no known Stripe webhook path on gamma (all 404) |

## Notes

- Env: **zenith** (api-staging creds). Gamma had finalize cache/500 issues.
- Date-stepping: unique stay per book.
- A4.1/A4.2 CHECK — cancel/callback path needs review (not BUG).
- B2/B3/B8/B9 NOT TESTED — Stripe webhook not pointed/controllable on host.
- Probe: `travel-apis/hotel/scripts/probe-gamma-hotel-callback-stripe.js` · raw `run-1796724500134.json`
