# BR1796970043363188 — Benepik ANS V2 Flight Confirmed + Partial Cancel

**Env:** `dev-benepik` · API status **Cancelled** · 6 pax · RT DEL↔PNQ · 11–12 Jan 2027 · PNRs `SIM-EY3YL1` / `SIM-MVXC5S`  
**Cancel 1:** onward `SIM-EY3YL1` · charge **24660** · refund **12589.91**  
**Cancel 2:** return `SIM-MVXC5S` · charge **2400** · refund **28554.96**  
**Full cancel totals:** charge **27060** · refund **41144.87** · remaining/paid shown **33354.95**  
**UI page:** Login Failed (SSO) — status from API + emails  
**Captured:** 2026-12-11

| Check | Status |
|-------|--------|
| ANS V2 / template | Yes — `[DEV] Benepik` / `CSV2 Benepik` |
| User Confirmed | PASS — 6 Travellers · total INR 74499.82 · ECONOMY |
| Admin Confirmed | PASS |
| CS Ticketed | PASS — 4-stage through Ticketed · Partner Benepik |
| User Cancellation Requested (1st) | PASS — 12:04 · ECONOMY · both leg PNRs in body |
| User Partially Cancelled | PASS — 12:07 · refund 12589.91 · charge 24660 |
| Admin Partially Cancelled | PASS — same body as User |
| CS Cancellation Requested + Partially Cancelled | PASS — stages present · refund/charge match |
| User Cancellation Requested (2nd) | PASS — 12:23 |
| User Cancelled (full) | PASS — 12:36 · header **Onward + Return PNRs** · ECONOMY · refund 41144.87 |
| Admin Cancelled | PASS — received 12:36 |
| CS Booking Cancelled | PASS — charge 27060 · refund 41144.87 · total 33354.95 |

## Cabin class + RT PNR (Confirmed + Cancel)

| Surface | Cabin | PNR |
|---------|-------|-----|
| API | ECONOMY both legs | `SIM-EY3YL1` + `SIM-MVXC5S` |
| User/Admin Confirmed body | ECONOMY both legs | both PNRs per leg |
| User/Admin cancel body | ECONOMY both legs | both PNRs per leg |
| Header / Gmail snippet (all chrome) | ECONOMY in meta | **outbound only** `SIM-EY3YL1` |
| CS Confirmed journey | no cabin | outbound `SIM-EY3YL1` only |
| CS cancel stages | no cabin / no journey block | **no PNR** in cancel stage body |

**Soft (all-partner CSV2/chrome pattern):** header summarises outbound PNR; full User/Admin body has return. CS cancel stages omit Journey/PNR (charges + stage only).

Evidence: `email/`
