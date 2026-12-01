# ENG-944 — Full checklist vs Nexus dashboard (gamma) · 2026-11-29

**Env:** gamma-nexus · alpha-web · zenith-shop · partner `smt`  
**Primary phone:** +91 7219784663 · **Secondary (selected, not booked):** +91 9665498686 (Atul)  
**Booked BR:** `BR1795952858383151` · PNR known from book flow: `SIM-VN2AUN` · Confirmed · DEL→PNQ 10 Dec 2026

## Scenario matrix

| # | Scenario | Status | Evidence / notes |
|---|----------|--------|------------------|
| 1 | Send options (one-way) | **PASS** | Shortlist + Send to 7219784663 (1 option — inventory). Earlier Atul send also OK. |
| 2 | Customer opens & picks | **PASS** (Change not retested) | Pick + Confirm done. **Change → re-pick:** NOT TESTED (needs customer phone). |
| 3 | Agent sees choice | **PASS** | My recommendations: Rohan **Booked**; Atul **Customer selected**; filters Booked / Customer selected / search; detail shows note, choice, Copy link, Open WhatsApp, Open booking. |
| 4 | Book this | **PASS** | Booked + BR + Open booking on Rohan detail. Atul still has **Book this** available. |
| 5 | Hand-over | **PARTIAL** | See breakdown below. |
| 6 | Round trip | **PASS** | New RT booking visible on dashboard as **Booked** for Raj; BR `BR1795955245105464`; route `PNQ ⇄ DEL` / date line `16 Dec - 18 Dec`. |
| 7 | Customer My options | **NOT TESTED** | Needs customer login as 7219784663 on zenith-shop. |

### Scenario 5 hand-over detail

| Step | Expected | Actual | Status |
|------|----------|--------|--------|
| 5.1 Row shows customer name + phone | Rohan · +91 72197 84663 | Present next to lead pax | **PASS** |
| 5.2 Assign owner suggestion | matches recommendation phone | Assigned Rohan Bhagat #17678; button → Change owner | **PASS** |
| 5.3 Assign + email | owner changes; customer email | Owner OK. Email delivery **NOT VERIFIED** (SMTP known fragile) | **PASS** assign / email inbox open |
| 5.4 WhatsApp confirm | phone prefilled; ref, route, date, **PNR**, view link | Phone 7219784663 OK; BR + route + date + view link OK; **PNR missing** | **BUG** ENG944-PNR1 |
| 5.5 Customer app My bookings | booking visible | Confirmation URL without matching login → **No bookings found** | **NEEDS MANUAL** (login as 7219784663) |
| 5.6 RT hand-over (new BR) | booked row + WA confirm for RT | Dashboard row added for `BR1795955245105464`; WhatsApp opens with BR + route + date + link, but **PNR still missing** | **BUG** ENG944-PNR1 |

### Dashboard correctness (verified live)

| Check | Result |
|-------|--------|
| Recommendations · Rohan detail Booked + BR1795952858383151 | OK |
| Recommendations · Raj row after RT | `Booked` with `PNQ ⇄ DEL · 16 Dec - 18 Dec · 1 adult`, 3 sends / 3 options | OK |
| Recommendations · Atul still Customer selected + Book this | OK |
| Recommendations · No name still Not opened | OK |
| Filter Booked → only Rohan | OK |
| Filter Customer selected → only Atul | OK |
| Search name “Atul” | OK |
| My bookings · Assigned filter includes BR | OK |
| My bookings · Search phone 7219784663 → BR | OK |
| My bookings · **PNR / conf. column** | Shows **—** (not `SIM-VN2AUN`) → **BUG** ENG944-PNR1 |
| My bookings · RT booked row | New row shows `BR1795955245105464` with `PNQ → DEL` and status Confirmed | OK |
| Lead passenger cell layout | `Raj Bhagat` jammed against `Rohan · phone` → Low UI note |
| Shared-options wrong number | E1: “sent to +91 ••••••4663” + Sign out | **PASS** incidental |
| WhatsApp options message (prior send) | wa.me with shared-options link | **PASS** |
| WhatsApp confirmation message | No PNR line on OW and RT | **BUG** |

## Edge cases E1–E16

| # | Status |
|---|--------|
| E1 phone mismatch | **PASS** (seen on shared-options) |
| E2–E5, E9–E16 | **NOT TESTED** (except RT main happy path now covered under Scenario 6) |
| E6 shortlist 11th option cap | **BLOCKED** | Could not reach live shortlist/send-options validation in current alpha-web session; direct future search-results URL returned `Search failed` |
| E7 phone validation `91 + 98765` | **BLOCKED** | Same alpha-web search/send-options block |
| E8 phone normalization `+91 98765 43210` / `09876543210` | **BLOCKED** | Same alpha-web search/send-options block |

## Bugs

### ENG944-PNR1 — PNR missing on My bookings + WhatsApp confirmation
- **Severity:** Medium  
- **Where:** Nexus My bookings row `PNR / conf.` = `—` for Confirmed `BR1795952858383151` and `BR1795955245105464`; WhatsApp dialog message has BR/route/date/link but **no PNR**.  
- **Expected (ENG-944 §5.4):** message includes PNR. Column should show PNR when Confirmed.  
- **Actual message (OW):**
  ```
  Hi Rohan, your flight booking is confirmed.
  Booking ref: BR1795952858383151
  DEL → PNQ · 10 Dec 2026
  View your booking: https://zenith-shop.travelvip.ai/flights/booking-confirmation/BR1795952858383151
  ```

- **Actual message (RT):**
  ```
  Hi Raj, your flight booking is confirmed.
  Booking ref: BR1795955245105464
  PNQ → DEL · 16 Dec 2026
  View your booking: https://zenith-shop.travelvip.ai/flights/booking-confirmation/BR1795955245105464
  ```

## What still needs you (manual)

1. **Customer login** as **+91 7219784663** on zenith-shop → open confirmation link + My bookings / My options (Scenarios 5.5 + 7).  
2. **Change option** (Scenario 2.4): on an open (not booked) send, Change → pick other (Atul’s send still open if not booked).  
3. Edges that need you: **E3** bad link, **E6/E7/E8** shortlist/phone validation, **E13** phone browser Open in app.

## Verdict

OW + RT dashboard happy paths work. Assign owner + recommendation statuses look correct, including `Booked`, `Customer selected`, and `Not opened` states. **Not release-complete:** PNR gap on hand-over WhatsApp/list, Scenario 7 still manual-login pending, and shortlist/phone validation edges remain blocked from the current alpha-web session.
