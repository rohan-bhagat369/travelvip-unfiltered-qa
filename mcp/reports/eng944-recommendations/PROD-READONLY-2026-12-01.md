# ENG-944 — Production read-only recheck · 2026-12-01

**Env:** `https://nexus.travelvip.ai` · Superadmin Rohan Bhagat  
**Scope:** Dashboard only — no Book this / Book now / Assign submit / WhatsApp send

## Summary

Dashboard assisted-booking surface looks **good** on prod. Booked hand-over UI is present; **PNR shows** on My bookings + in WhatsApp draft (gamma ENG944-PNR1 not reproducing here).

## Checks

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 1 | Assisted booking nav | **PASS** | Book for a customer · My bookings · My recommendations |
| 2 | Sidebar badge | **PASS*** | Badge **2** (“picked, not booked yet”); *see note below |
| 3 | List Mine · All | **PASS** | 3 customers: Atul **Booked**, Rohan **Viewed**, Akash **Viewed** |
| 4 | Filter Booked | **PASS** | Atul only |
| 5 | Filter Customer selected | **PASS** (empty) | “Nothing matches” — list row status is latest send; Rohan’s latest is Viewed even with older selected sends |
| 6 | Atul detail Booked | **PASS** | `IXA → GAU · 9 Feb` · **Booked · BR1796108023357284** · Open booking · Share on WhatsApp · choice IndiGo 6E 6552 |
| 7 | Rohan detail | **PASS** | Mix of **Viewed** + **Customer selected** sends; Customer's choice + note “hello confirm this flight”; Book this visible (not clicked) |
| 8 | My bookings row | **PASS** | BR1796108023357284 · **PNR LCTN4G** · Confirmed · customer link Atul · Change owner / WhatsApp / Timeline |
| 9 | WhatsApp dialog draft (Cancel, no send) | **PASS** | Phone `9665498686`; message includes **PNR LCTN4G** + BR + route + shop link |

## Note — badge vs Customer selected filter

Badge says **2** picked-not-booked, but **Customer selected** filter is empty. List status uses the **latest** send (e.g. Rohan latest = Viewed). Older selected sends still show on detail. Aligns with known “badge counts differently than filter/list” behaviour — Low observation, not a blocker for dashboard read-only.

## Evidence

- List: `prod-readonly-2026-12-01-list.png`
- Atul Booked: `prod-readonly-2026-12-01-atul-booked.png`
- My bookings: `prod-readonly-2026-12-01-my-bookings.png`

## Verdict

**Pass (read-only dashboard).** Nav, statuses, Booked detail + BR, My bookings customer link / owner / PNR / WA draft all look correct on production.
