Hi Sharayu,

I retested your fixes on preprod (no booking, 131 search calls). B4, B10, B15, B16 and B17 are fixed. These are the issues still open:

| # | Sev | Issue | Status | Evidence |
|---|---|---|---|---|
| B1 | Critical | Single-supplier tiers return both suppliers | **Open** (API layer) | All tiers return the same 201 cards. Searches return whichever supplier the last created session has. |
| B2 | Critical | Fare from one tier prices in another tier's session | **Open** (hidden behind B1) | A Riya fare priced in the TBO-only session and a TBO fare in the Riya-only session. |
| B3 | High | `COMPLETE` while a supplier is missing | **Unconfirmed** | No clean case. `COMPLETE_PARTIAL_SOURCES` was never seen. Needs a failing supplier to confirm. |
| B5 | High | Pricing differs from search price | **Open, narrowed** | BLR to DEL, 2A+2C+1I: TBO +₹469.44, Riya +₹2,559. DEL to BOM 2A+1C+1I and a single adult are equal. |
| B6 | Medium | Card price below all its fares | **Not reproduced** | Card price equals the cheapest fare on all 4 journeys. |
| B7 | Medium | Same fare repeated on a card | **Open** (Riya side) | 52 cards ow-dom, 5 ow-intl, 20 rt-dom. rt-intl is clean. |
| B8 | Medium | TBO relabelled fares for other fare types | **Not fixed** | About 207 TBO fares come back with `fareCategory` null for CORPORATE, STUDENT, DEFENCE, SENIOR_CITIZEN and flexi_cancel. |
| B9 | Medium | `flexi_cancel` returns CORPORATE-labelled fares | **Partly fixed** | Riya's CORPORATE label is by design. The TBO half is the same as B8. |
| B11 | Medium | Seat map differs by supplier | **Partly fixed** | `seatAvailability` is now Open/Closed. Still different: `seatType` casing (Window vs WINDOW), TBO `segmentReference` null, TBO rows with empty `seatType`. |
| B12 | Low | Riya round-trip fare rules in one block | **Open** (Riya) | rt-dom `I5B`, rt-intl `6ENIN-AUH-IN`. |
| B13 | Low | Riya fare-rule titles are codes | **Open** (Riya) | `I5B`, `I5LT`, `I5E`. |
| B14 | Low | Riya rule text doesn't match the fare | **Not reproduced** | Passes on all journeys in this run. |
| B18 | Low | Return `searchId` accepted as onward | **Not fixed** | HTTP 200 with 55 cards. |
| B19 | Medium | TBO `legId` null | **Mostly fixed** | Filled in pricing and seat map. SSR still has one null row. |

## B1 repro

1. Create a session for tier 22101801 (merged) and keep the token.
2. Create a session for tier 8 (Riya only).
3. Search using the 22101801 token.

Result: Riya-only cards. The supplier set follows the last session created for the partner, not the token on the request.

## Also seen

- TBO fare rules on rt-intl have no cancellation or change text.
- First search on tier 22157551 round trip took 23.1 s (limit 20 s).
- Riya seat map on rt-dom returned `VENDOR_UNAVAILABLE`.

## Questions

1. B5: Is the convenience fee meant to be left out of the search price? The Riya add-on varied between +₹250, +₹2,559 and +₹2,817 depending on the journey.
2. What is the intended behaviour for `perpage=0`, nearby airports, and the `details` vs `pricing` capability flags?
3. Can we get a way to force a supplier failure on preprod? B3 can't be tested without it.

## Not tested

- E-tie and M-N1/M-N2 (no such flights on any route today).
- Anything that needs a booking.

Full report: `ENG-893-FINAL-RETEST-2026-11-27.md`.
