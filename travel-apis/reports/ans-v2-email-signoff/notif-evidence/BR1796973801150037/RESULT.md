# BR1796973801150037 — Benepik ANS V2 Confirmed → Partial → Full Cancel

**Env:** `dev-benepik` · API status **Cancelled** · 1 pax · RT PNQ↔DEL · 29–30 Jan 2027  
**Flights:** IX 1084 / IX 1257 · PNRs `SIM-0TWI83` / `SIM-KMB6JT` · cabin **ECONOMY**  
**Original total:** **INR 17054.54**  
**Cancel 1 (onward `SIM-0TWI83`):** charge **6400** · refund **1010** · completed 07:30Z  
**Cancel 2 (return `SIM-KMB6JT`):** charge **8200** · refund **345** · completed 07:32Z  
**Full cancel totals:** charge **14600** · refund **1355**  
**UI page:** not opened (SSO usually Login Failed) — status from API + emails  
**Captured:** 2026-12-11

| Check | Status |
|-------|--------|
| ANS V2 / template | Yes — `[DEV] Benepik` / `CSV2 Benepik` |
| User Confirmed | PASS — 12:54 · both PNRs in header · ECONOMY · fare matches |
| Admin Confirmed | PASS |
| CS Ticketed | PASS — Payment Init→OK→Submitted→Ticketed |
| User Cancellation Requested | **NOT RECEIVED** — no mail for this BR |
| Admin / CS Cancellation Requested | **NOT RECEIVED** — CS thread has no Cancel Request stage |
| User Partially Cancelled | PASS — 1:00 · both PNRs · ECONOMY · charge 6400 · refund 1010 |
| Admin Partially Cancelled | PASS — same |
| CS Partially Cancelled | PASS — charge 6400 · refund 1010 |
| User Cancelled (full) | PASS — 1:02 · both PNRs · ECONOMY · charge 14600 · refund 1355 |
| Admin Cancelled | PASS — same |
| CS Booking Cancelled | PASS — charge 14600 · refund 1355 |

## Fare breakup (Confirmed / cancel lines vs API salesSummary)

| Line | Email | API |
|------|-------|-----|
| Base | 6805.00 | 6805 |
| Tax | 3449.54 | 3449.54 |
| Seat | 1700.00 | 1700 |
| Meal | 100.00 | 100 |
| Baggage | 4200.00 | 4200 |
| Convenience | 800.00 | 800 |
| **Total Amount paid** | **17054.54** | **17054.54** |

Sum of lines = Total — **PASS** (Confirmed + cancel chrome).

## Cancel charge / refund vs API

| Stage | Email charge | Email refund | API |
|-------|--------------|--------------|-----|
| Partially Cancelled (User/Admin/CS) | 6400 | 1010 | onward completed 6400 / 1010 |
| Cancelled (User/Admin/CS) | 14600 | 1355 | 6400+8200 / 1010+345 |

Charge + refund totals **match API** — **PASS**.

## Softs

- **No Cancellation Requested** email/stage for this BR (User/Admin/CS) — went Confirmed → Partially Cancelled → Cancelled only.
- Cancelled / Partially Cancelled chrome: **Total Amount paid stays original 17054.54** (not `original − refund` = 15699.54). Differs from BR1796970043363188 Cancelled where paid showed remaining after refunds.
- Fare lines on Cancelled still show original breakup (= paid); charge/refund listed separately.
- `charge + refund` (15955) ≠ original 17054.54 — expected when paid is not rewritten to remaining.
- CS journey (Confirmed): outbound only · base+tax listed; Total still full with ancillaries in Total only.
- CS cancel stages: charge/refund only · no journey/PNR/cabin block.

**Note:** Chrome header shows **both** PNRs (`Onward … & Return …`) on Confirmed, Partially Cancelled, and Cancelled.

Evidence: `email/`
