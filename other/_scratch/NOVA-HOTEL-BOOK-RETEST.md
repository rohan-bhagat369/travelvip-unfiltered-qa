# Nova hotel book retest

**When:** 2026-11-26T07:47:43.000Z (approx; see JSON)  
**Base:** `https://dev-nova-api.travelvip.ai`  
**Creds:** staging partner `vgm` / tier `10546901`  
**Task:** ENG-822 (Amaan / Node migration)

## Verdict vs yesterday

| Check | 2026-11-25 | 2026-11-26 retest |
|-------|------------|-------------------|
| Auth session | 200 (fixed earlier) | 200 |
| Finalize HTTP | **500** Internal Server Error | **200** |
| BR issued | no | **BR1795679263513032** |
| Booking status | n/a (crash) | Pending → **Failed** |
| Fail reason | Node 500 | `Agent balance is not sufficient for this booking.` |
| Bookings history | **500** | **200** |

**Bottom line:** Yesterday’s Node finalize **500 crash is fixed**. API accepts the book and returns a BR. The booking then fails on supplier/agent balance (not the previous Internal Server Error).

## Hotel

- Sofitel Mumbai BKC Hotel · check-in 2026-12-21 · Luxury Room
- Amount: INR 22922.41

## Finalize sample

```json
{"status":"Pending","statusCode":200,"bookingRefId":"BR1795679263513032","_meta":{"correlation_id":"retest-1795679263040-akxem"}}
```

## Status sample

```json
{"bookingReferenceId":"BR1795679263513032","status":"Failed","message":"Agent balance is not sufficient for this booking.","salesSummary":{"totalAmount":22922.41,"currency":"INR"}}
```
