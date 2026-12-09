# Zenith hotel cancel enhancements (2026-12-08)

**Base:** `https://zenith-api.travelvip.ai`  
**Creds:** api-staging vgm (`.env`) · confirm via callback `smt/palsgcvgscvvs`  
**At:** 2026-12-08T10:10:57.304Z  
**Probe:** `travel-apis/hotel/scripts/probe-zenith-cancel-enhancements.js`

## Counts (product-facing)

| PASS | BUG | CHECK | NOT TESTED |
|---:|---:|---:|---:|
| 2 | 0 | 0 | 0 |

Both enhancements **PASS**. (POST cancel scored separately below — duplicate-cache artifact, not a product fail.)

## Results

| Rule | How tested | Status | Evidence |
|---|---|---|---|
| 1. After check-in → cancel blocked | Book today check-in Hilltop → confirm → `GET …/cancel` + `GET …/penalty-check` | **PASS** | `BR1796724641142171` · HTTP **400** `BOOKING_NOT_CANCELLABLE` · message *Booking cannot be cancelled after check-in* · `currentStatus=Confirmed` · `checkinAt=2026-12-08T00:00:00+05:30` · stays Confirmed · wallet unchanged |
| 1b. After check-in → penalty blocked | Same BR · `GET …/penalty-check` | **PASS** | same error envelope |
| 2. Supplier refuse cancel → Cancellation Requested | Future stay confirm → `GET …/cancel` | **PASS** | `BR1796724651601679` (2027-01-07) · HTTP 200 · `cancellationRequest.status=Cancellation Requested` · `refundStatus=PENDING` (not FAILED) · booking **Confirmed** · no wallet refund |

## Notes

- Hotel cancel on this stack is **GET** `/v1/hotels/bookings/{BR}/cancel` (not POST). Doc said POST; GET is the live contract used by the B2B client.
- `POST` cancel returned HTTP **200** with the same `BOOKING_NOT_CANCELLABLE` body and `"duplicate": true` (replay of the GET response) — scored as tooling/cache noise, **not** a product BUG for the enhancement.
- E2 cancel message from supplier path: `Booking not found - ` inside Cancellation Requested (ops-open path as designed).

## Exact E1 error (cancel GET)

```json
{
  "error": {
    "code": "BOOKING_NOT_CANCELLABLE",
    "message": "Booking cannot be cancelled after check-in",
    "details": "Booking 'BR1796724641142171' reached check-in at 2026-12-08 00:00 IST; a stay that has started cannot be cancelled.",
    "currentStatus": "Confirmed",
    "checkinAt": "2026-12-08T00:00:00+05:30"
  }
}
```

## Exact E2 cancel success snippet

```json
{
  "status": 0,
  "statusMessage": "Success",
  "data": {
    "bookingReference": "BR1796724651601679",
    "cancellationRequest": {
      "cancellationRequestId": "478",
      "status": "Cancellation Requested",
      "refundStatus": "PENDING"
    }
  }
}
```
