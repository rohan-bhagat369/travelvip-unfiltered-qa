# ENG-902 retest — Hotel supplier callback + Stripe race (zenith)

**Base:** `https://zenith-api.travelvip.ai`  
**Creds:** api-staging vgm (`.env`) · callback/SMT `pid/key=smt/palsgcvgscvvs`  
**At:** 2026-12-09T14:10:01.192Z

## Counts

| PASS | BUG | CHECK | NOT TESTED |
|---:|---:|---:|---:|
| 16 | 0 | 2 | 4 |

## Part A — `updateHotelBooking`

| TC | Status | BR | Evidence |
|---|---|---|---|
| A1.1 | **PASS** | BR1796825412639868 | cb=Booking updated successfully |
| A2.1 | **PASS** | BR1796825412639868 | cb=Callback received; no change made to the booking |
| A3.1 | **PASS** | BR1796825412639868 | Confirmed |
| A3.2 | **PASS** | BR1796825412639868 | Confirmed |
| A1.2 | **PASS** | BR1796825432899829 | Failed |
| A2.2 | **PASS** | BR1796825432899829 | Failed |
| A3.3 | **PASS** | BR1796825432899829 | Failed |
| A1.3a_CANCELLED | **PASS** | BR1796825447924682 | expect Failed (or Cancelled) + refund |
| A1.3b_REJECTED | **PASS** | BR1796825455389495 | Failed |
| A1.4 | **PASS** | BR1796825462727261 | Confirmed |
| A1.5 | **PASS** | BR1796825468765237 | |
| A4.2 | **CHECK** | BR1796825475847131 | cancel left Confirmed; callback ignored |
| A4.1 | **CHECK** | BR1796825492861545 | cancel left Confirmed; callback ignored |

## Part B — Card / Stripe (SMT)

| TC | Status | BR | Evidence |
|---|---|---|---|
| B1 | **PASS** | BR1796825506268398 | Failed |
| B2 | **NOT TESTED** | BR1796825515334511 | Payment in progress — Stripe webhook may not point to zenith |
| B4 | **PASS** | BR1796825591425866 | app-first then second attach already processed |
| B3 | **NOT TESTED** | BR1796825591425866 | cannot force webhook-first without webhook control |
| B5 | **PASS** | BR1796825599211362 | two parallel attach calls |
| B6 | **PASS** | BR1796825609346666 | card declined |
| B7 | **PASS** | BR1796825618266291 | Failed after pay |
| B8 | **NOT TESTED** | - | needs Stripe webhook + signing secret |
| B9 | **NOT TESTED** | - | no known Stripe webhook path (404s) |

## Notes

- Retest **2026-12-09** on zenith after Janhavi ask.
- A4.1/A4.2 CHECK — cancel left booking Confirmed (not Cancelled); CANCELLED callback correctly ignored; wallet unchanged.
- B2/B3/B8/B9 NOT TESTED — Stripe webhook not pointed/controllable on zenith.
- Probe: `travel-apis/hotel/scripts/probe-gamma-hotel-callback-stripe.js` · raw `run-1796825625697.json` · log `zenith-run-2026-12-09.log`
