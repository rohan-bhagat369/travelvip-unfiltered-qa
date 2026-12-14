# BR1796983312453078 — Benepik ANS V2 Flight Confirmed + Cancelled (OW)

**Env:** `dev-benepik` · API status **Cancelled** · tripType **O** · 2 pax (ADT+CHD)  
**Route:** PNQ→DEL · SG 106 · 14 Jan 2027 23:55 · cabin **ECONOMY**  
**PNR:** `SIM-RZFVNZ` (onward only)  
**Original total:** **INR 5882.34**  
**Cancel:** charge **5634** · refund **0** · 10:03Z  
**UI page:** https://dev-benepik.travelvip.ai/flight-booking/v2/booking-details/BR1796983312453078  
**Captured:** 2026-12-11

| Check | Status |
|-------|--------|
| ANS V2 / template | Yes — `[DEV] Benepik` / `CSV2 Benepik` |
| User Confirmed | PASS — 3:32 · Onward PNR only · ECONOMY · fare matches |
| Admin Confirmed | PASS |
| CS Ticketed / Booking Confirmed stage | **MISSING in CSV2 thread** — stages: Init → OK → Submitted → **Cancelled** (no Confirmed body) · chrome Confirmed still sent |
| User Cancellation Requested | **NOT RECEIVED** |
| Admin / CS Cancellation Requested | **NOT RECEIVED** |
| User Cancelled | PASS — 3:33 · charge 5634 · refund 0 |
| Admin Cancelled | PASS — same |
| CS Booking Cancelled | PASS — charge 5634 · refund 0 · PNR + journey + fare summary present |

## Fare breakup (Confirmed / Cancelled chrome vs API)

| Line | Email | API |
|------|-------|-----|
| Base | 3400.00 | 3400 |
| Tax | 1682.34 | 1682.34 |
| Seat / Meal / Bag | 0.00 | none |
| Convenience | 800.00 | 800 |
| **Total Amount paid** | **5882.34** | **5882.34** |

## Cancel charge / refund vs API

| Channel | Charge | Refund | API |
|---------|--------|--------|-----|
| User / Admin Cancelled | 5634 | 0 | 5634 / 0 |
| CS Booking Cancelled | 5634 | 0 | 5634 / 0 |

Match — **PASS**.

## Softs

- CS CSV2 **no Booking Confirmed / Ticketed body** despite User/Admin Confirmed chrome and Ticketed checkmarks on Cancelled alert.
- **No Cancellation Requested** (Confirmed → Cancelled).
- Cancelled chrome: paid stays **5882.34**; charge/refund separate.
- Charge 5634 vs paid 5882.34 (refund 0) — email matches API.
- OW header correctly **Onward PNR only**.

Evidence: `email/`
