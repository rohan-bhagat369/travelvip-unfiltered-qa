# ENG-943 addendum — removed airport-search fields (aiportCodeCity, address, preOrderEnabled, tag)

Date: 2026-12-02. Method: API probes on beta vs canary, shop bundle read (canary-shop main.js, dutyfree-home chunk), and Playwright UI on both shops (2026-12-02). No booking/payment.

## What the API does now

Beta `GET /api/getAirportList` (flights) returns all 4 fields (DXB: `aiportCodeCity "DXB - Dubai"`, `address "Dubai, Dubai, UAE"`, `preOrderEnabled 0`, `tag "Local Offers"`; DEL/BOM `preOrderEnabled 1`). Canary `GET /api/airportServices/getAirportList` returns none of the 4, on every service including Duty Free (`type=dutyfree`).

## Where the canary UI gets them from (from the bundle)

- `normalizeAirportListEntry` (canary) synthesises `aiportCodeCity` = code only and `address` = "Airport Name, City, Country". Bundle comment: `tag` and `preOrderEnabled` are "optional everywhere they are read (offer chip, analytics) and stay absent".
- Airport list rows render `airportCode`, `airportName`, `city, country` plus a tag chip only when `tag && !type && showLocalOfferTag`. No `aiportCodeCity` in the list.
- `preOrderEnabled` is read only in analytics (`trackSelectedAirport` -> `pre_order_enabled`), same as beta.
- Duty Free UI (dutyfree-home chunk) does not reference `preOrderEnabled` / `aiportCodeCity` on either env; pre-order discount copy comes from product `discountConfig` (`preOrderDiscountText/Amount`).

## Per-field verdict

| Field | API evidence | Expected canary UI effect | Broken? |
|---|---|---|---|
| `aiportCodeCity` | Gone; UI derives code only | Airport lists fine. Recent-airports label becomes "DEL" instead of "DEL - New Delhi" | No breakage; cosmetic difference |
| `address` | Gone; UI builds "Name, City, Country" | Header location string differs (e.g. DEL: "Indira Gandhi..., New Delhi, India" vs beta "New Delhi, Delhi, India") | No breakage; different string |
| `preOrderEnabled` | Gone | Duty Free pre-order option unaffected (product `discountConfig`); only analytics value missing | No breakage |
| `tag` ("Local Offers", SMT DXB/AUH) | Gone | "Local Offers" chip never renders on canary | Feature gone by design of the field removal — needs dev/product confirm it is intended |

## Booking path

Downstream booking uses `bookingContext` / airportId server-side (see inventory canary-catalog probes), not display strings, so these 4 fields cannot break booking APIs. Booking flow itself still NOT TESTED (deferred).

## UI results (Playwright, 2026-12-02, screenshots in reports/playwright-mcp/)

| # | Check | Beta | Canary | Verdict |
|---|---|---|---|---|
| 1 | Airport list row (flights picker) | code chip + name + "City , Country" | same | PASS |
| 2 | "Local Offers" chip | NOT shown in flights picker for DXB either (type-gated); JSP picker has no DXB (India scope) | not shown | No difference on these screens; badge can never render on canary — confirm intended |
| 3 | Selected label (From) | `DEL - Indira Gandhi International Airport` | `DEL - Indira Gandhi International Airport` | PASS — identical |
| 4 | Recent searches | DEL + name + city | DEL + name + city | PASS — identical |
| 5 | Address display | home header shows name + city; no address string found | home header shows "Chhatrapati Shivaji Maharaj International Airport / Mumbai" | No blank/missing; address not rendered on these screens on either |
| 6 | Duty Free pre-order | Mumbai Duty Free detail loads; product discounts shown (% OFF); "Confirm Airport" dialog on entry (stale PNQ selection) | `/airport/dutyfree` -> BOM -> Terminal 2 Departure -> detail loads; products with % OFF discounts | PASS — works on canary |

## For dev review (expected differences, not bugs per QA stance)

- Local Offers badge no longer shown anywhere (SMT DXB/AUH) — confirm intended.
- Header address string changed in format (not visible on the screens checked).
- Recent-airports label format unchanged in flights picker.
- `pre_order_enabled` analytics event now null.
- Duty Free pre-order browse + discounts work on canary.

## Still not tested

- Duty Free order placed / booking confirmation (booking flow deferred).
- Any screen that renders the raw `address` field (none found in flights, JSP, dutyfree, home flows checked).
