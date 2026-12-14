# BR1796981711174435 — Benepik ANS V2 Flight Confirmed + Cancelled (OW)

**Env:** `dev-benepik` · API status **Cancelled** · tripType **O** · 2 pax (ADT+CHD)  
**Route:** PNQ→DEL · SG 106 · 29 Jan 2027 · cabin **ECONOMY**  
**PNR:** `SIM-S2V0IJ` (onward only)  
**Original total:** **INR 8882.34**  
**Cancel:** PNR `SIM-S2V0IJ` · status Cancelled · charge **10800** · refund **0** · 09:42Z  
**UI page:** https://dev-benepik.travelvip.ai/flight-booking/v2/booking-details/BR1796981711174435  
**Captured:** 2026-12-11

| Check | Status |
|-------|--------|
| ANS V2 / template | Yes — `[DEV] Benepik` / `CSV2 Benepik` |
| User Confirmed | PASS — 3:06 · Onward PNR only · ECONOMY · fare matches |
| Admin Confirmed | PASS |
| CS Ticketed | PASS — Payment Init→OK→Submitted→Ticketed |
| User Cancellation Requested | **NOT RECEIVED** |
| Admin / CS Cancellation Requested | **NOT RECEIVED** |
| User Cancelled | PASS — 3:12 · Onward PNR · ECONOMY · charge 10800 · refund 0 |
| Admin Cancelled | PASS — same |
| CS Booking Cancelled | PASS — charge 10800 · refund 0 |

## Fare breakup (Confirmed / Cancelled lines vs API)

| Line | Email | API |
|------|-------|-----|
| Base | 3400.00 | 3400 |
| Tax | 1682.34 | 1682.34 |
| Seat | 0.00 | — |
| Meal | 0.00 | (SSR meals present; no mealPrice) |
| Baggage | 3000.00 | 3000 |
| Convenience | 800.00 | 800 |
| **Total Amount paid** | **8882.34** | **8882.34** |

## Cancel charge / refund vs API

| Channel | Charge | Refund | API |
|---------|--------|--------|-----|
| User / Admin Cancelled | 10800 | 0 | 10800 / 0 |
| CS Booking Cancelled | 10800 | 0 | 10800 / 0 |

Match — **PASS**.

## Softs

- **No Cancellation Requested** stage/mail (Confirmed → Cancelled only) — same pattern as some RT fast completes.
- Cancelled chrome: **Total Amount paid stays original 8882.34**; charge/refund listed separately.
- **Charge 10800 > original paid 8882.34** (API same) — email mirrors API; product/pricing soft, not an email mismatch.
- CS Confirmed: base+tax listed; Total still full (bag/conv in Total only).
- OW header correctly shows **Onward PNR only** (no Return PNR) on Confirmed + Cancelled.

Evidence: `email/`
