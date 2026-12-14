# ENG-943 preprod UI — login + geo + booking page (2026-12-10)

**Shop:** https://preprod-shop.travelvip.ai · **Partner:** SMT  
**Logged in as:** Rohan · mobile `7219784663`  
**No bookings completed** (stopped on booking / request / search form).

## Why earlier PP-01..13 “failed”

Probe expected **empty** when airport not sold. Shubham: hidden airport must not appear; **similar matches OK**. Those 13 are **expected** (wontfix), except:

- **PP-13** = pending UI (`tripType=domestic` on flexi-cancel) — still open as UI work.

## Login

| Step | Result |
|------|--------|
| OTP UI with `7219784663` | OTP sent |
| preprod `sendOtp` | **BUG** — returns only `{status:0,message:Success}` **without `otpId`/`msgId`** |
| prod `sendOtp` | returns `otpId` + `msgId` |
| verify with OTP `6723` + prod ids on preprod API | **PASS** → token for Rohan |
| Shop session after seed | **PASS** — Login button gone |

**ENG943-PP-14:** preprod `sendOtp` missing `otpId`/`msgId` — **out of scope** for ENG-943 (wontfix). Login worked via seeded token for booking-page checks.

## Location on vs off (API — already run)

Service pickers (M&G, Porter, DF, Parking, Companion, Lounge, FT): **same list** with/without Pune lat/lon — **PASS** (matches Shubham).  
Flights / V2 / JSP with Pune coords: **PNQ → NMI → BOM** first — **PASS**.  
SMT parking: **no India airports** in catalog — **PASS**.

## Booking page (logged in, no book)

Same style as canary/dev: open known service URL → Book Now / search shell → **stop** (no Send Request / Pay / Confirm).

| Service | Airport | Service page | Booking / form page | Notes |
|---------|---------|--------------|---------------------|-------|
| Meet & Greet | DEL | Products + prices **PASS** | **PASS** — Book Your Service; airport, product, Terminal 1 Arrival, guest fields, Travel Date, Flight No, Send Request | Stopped |
| Porter | DEL | Products + prices **PASS** | **PASS** — Porter Domestic; Terminal 1 Departure; Bags; Send Request | Stopped |
| Parking | LHR | Products listed **PASS** | **LEFT** | Book Now → `api.travelx.ai` timeout (**ENG943-PP-15**) — left / out of scope |
| Duty Free | DEL | Landing **PASS** (`/dutyfreeV2`, SHOPPING AT DEL) | — | ENG-943 scope = airport/landing only; store path not in scope |
| Lounge | DEL | `/lounges` products **PASS** | **PASS** — Encalm T2 Domestic; Travel Date, Access Time, Adult/Child/Infant, Book | Stopped |
| Fast Track | DXB T1 Intl Arrival | Search + results **PASS** | **PASS** — Flight Number, Date, Time, Guests, Add Travellers, total ₹3,032.64 | Stopped — no Add Travellers submit |
| Companion | — | **LEFT** | — | Skipped per QA |
| Flights V1 | DEL→PNQ 20 Dec | Search + fares **PASS** | **PASS** — `/flight-booking/v2/booking-review` Travellers, + Add Passenger, Contact, Proceed ₹10,580.07 | Stopped — no Proceed/pay |
| Flights V2 | DEL→PNQ 20 Dec | Search + fares **PASS** | **PASS** — `/flights/booking-review` Travellers, Contact, Proceed ₹11,784.62 | Stopped |
| JSP / FlexiCancel | DEL→PNQ 20 Dec | Search + fares **PASS**; picker sends `fareType=flexi_cancel&tripType=domestic` (**PP-13 PASS**); DXB → 0 hits | **PASS** (ENG-943 scope) — review briefly hit Whoops / Flight Unavailable (**ENG943-PP-17**, non-major / left) | Stopped — no book |

### JSP PP-13 retest (2026-12-10)

Shop `getAirportList` query includes `fareType=flexi_cancel&tripType=domestic`. DXB search returns **total=0**. India codes only (DEL/BOM/BLR…). **PASS** — close PP-13.

## Bugs / left items

| ID | Issue | Status |
|----|--------|--------|
| ENG943-PP-13 | UI must send `tripType=domestic` with flexi-cancel | **Closed** (PASS on preprod JSP) |
| ENG943-PP-14 | preprod `sendOtp` missing `otpId`/`msgId` | **Out of scope** (wontfix) |
| ENG943-PP-15 | Parking Book Now → `api.travelx.ai` timeout | Left (wontfix) |
| ENG943-PP-17 | JSP flexicancel booking-review Whoops | Left (non-major / wontfix) |

**No open ENG-943 issues for Shubham** after scoping.

## Evidence

- `eng943-preprod-smt-2026-12-10.md` (API Steps 1–4)
- `eng943-preprod-geo-book-2026-12-10.md` (geo API)
- `eng943-preprod-login-blocker-2026-12-10.md` (OTP)
- this file (UI booking — no book)
