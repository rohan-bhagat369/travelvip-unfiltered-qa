# ENG-944 — Production read-only verification · 2026-11-30

**Env:** `https://nexus.travelvip.ai` · Superadmin Rohan Bhagat · Partner Travel VIP  
**Scope:** Read-only only — no Book this / Book now / Assign / Send / WhatsApp confirm  
**Focus phone:** +91 7219784663 (Rohan · user #33416)

## Checks

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 1 | Assisted booking nav live | **PASS** | Book for a customer · My bookings · My recommendations (+ badge **1**) |
| 2 | Customer detail URL | **PASS** | `/recommendations?cc=91&phone=7219784663` |
| 3 | Detail header | **PASS** | Name **Rohan**, Registered, `+91 72197 84663 · user #33416` |
| 4 | Send A — Customer selected | **PASS** | `BLR → SXV · 15 Dec · 1 adult` · Sent 30 Nov 08:32 pm · viewed / picked · status **Customer selected** · Customer's choice IndiGo 6E 6269+6E 7393 · INR 7,166 · Book this visible (not clicked) · 4 options |
| 5 | Send B — Not opened | **PASS** | `BLR → SXV · 11 Dec · 1 adult` · Sent 30 Nov 08:28 pm · status **Not opened** · 4 options · Book this visible (not clicked) |
| 6 | Sidebar badge | **PASS** | “1 customer picked an option, not booked yet” |
| 7 | Filter Customer selected | **PASS** | Shows Rohan only |
| 8 | Filter Booked | **PASS** | “Nothing matches” (no booked send yet for Mine) |
| 9 | Filter Awaiting customer | **PASS** | “Nothing matches” (customer-level status is selected, not awaiting) |
| 10 | Search phone `7219784663` | **PASS** | Returns Rohan · Customer selected · 2 sends / 8 options |
| 11 | My bookings | **PASS** (empty expected) | “No bookings yet” — no Book now on prod in this session |
| 12 | Book for a customer page | **PASS** | Form + How it works mentions shortlist / Send options / My recommendations (Book now not clicked) |

## Not tested (needs write / book / customer app)

- Book this → book flow  
- Assign owner / WhatsApp confirmation / PNR on My bookings (ENG944-PNR1)  
- Customer My options / shared-options  
- Round-trip send  
- Edges E1–E16  

## Evidence

- Detail: `prod-readonly-detail-7219784663.png`  
- My bookings empty: `prod-readonly-my-bookings-empty.png` (may have raced with navigation; list state also captured via snapshot)

## Verdict

**Partial / Pass for read-only dashboard surface** — Assisted booking + My recommendations (detail, statuses, filters, search, badge) look live and correct on production for this customer. Hand-over / PNR / booking path not exercised.
