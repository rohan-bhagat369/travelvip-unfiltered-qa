# Zenith hotel cancel enhancements

**Base:** `https://gamma-api.travelvip.ai`  
**At:** 2026-12-10T07:00:05.632Z

## Counts

| PASS | BUG | CHECK | NOT TESTED |
|---:|---:|---:|---:|
| 5 | 1 | 1 | 0 |

| Rule | How tested | Status | Evidence |
|---|---|---|---|
| E1_PENALTY | zenith live | **PASS** | ok |
| E1_CANCEL_GET | zenith live | **PASS** | ok |
| E1_CANCEL_POST | zenith live | **BUG** | expected HTTP 400 BOOKING_NOT_CANCELLABLE; got HTTP 200 BOOKING_NOT_CANCELLABLE |
| E1_STATUS | zenith live | **PASS** | stays Confirmed, no wallet refund |
| E1_CANCEL | zenith live | **PASS** | ok |
| E2 | zenith live | **PASS** | Cancellation Requested; booking Confirmed; no refund |
| E2_POST | zenith live | **CHECK** |  |

### Raw

See `latest.json` for full bodies.
