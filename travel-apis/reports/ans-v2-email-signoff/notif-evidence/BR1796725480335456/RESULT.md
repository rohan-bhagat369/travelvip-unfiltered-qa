# BR1796725480335456 — Benepik ANS V2 Flight Confirmed + Cancel Requested

**Env:** `https://dev-benepik.travelvip.ai` · partner Benepik  
**API:** status still **Confirmed** · cancel requested on **both** PNRs `SIM-ECM1T8` / `SIM-RGUKTB` (charge/refund null on status)  
**Page:** Login Failed (SSO) — emails + API  
**Trip:** RT DEL↔PNQ · AI 1730 / AI 1853 · 24–25 Dec 2026 · 4 pax · Total **₹74,599.82**  
**Captured:** Confirmed 2026-12-08 · Cancel Requested 2026-12-11

| Check | Status |
|-------|--------|
| ANS V2 / template | Yes — `[DEV] Benepik` / `CSV2 Benepik` |
| User Confirmed | PASS (Dec 8) |
| Admin Confirmed | PASS |
| CS Ticketed | PASS — 4-stage through Ticketed |
| User Cancellation Requested | PASS — 12:50 · both PNRs in header · ECONOMY · both legs |
| Admin Cancellation Requested | PASS — 12:50 |
| CS Cancellation Requested | PASS — stage present · estimates shown |

## Fare / refund

| Source | Notes |
|--------|--------|
| Confirmed | Base 37334 + tax 9705.82 + bag 24360 + conv 3200 = **74599.82** PASS |
| User/Admin Cancel Requested | **No** fare / charge / refund block |
| CS Cancel Requested | Total **74599.82** · charge **13780** · refund **23519.91** · journey PNR **SIM-ECM1T8** only |
| API cancel | both PNRs requested · charge/refund **null** |

**Soft:** CS `charge + refund = 37299.91` = exactly **half** of 74599.82 while both legs were cancel-requested; chrome cancel mail has both PNRs but no money lines.

Evidence: `email/`
