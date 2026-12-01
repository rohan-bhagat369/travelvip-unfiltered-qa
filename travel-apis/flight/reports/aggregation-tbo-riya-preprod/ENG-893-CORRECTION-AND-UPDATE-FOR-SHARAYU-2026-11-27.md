Hi Sharayu,

Thanks for the fixes. I re-ran the full no-book suite on preprod (131 search calls, 0 booking calls). Results below, plus one correction to my earlier report.

## Correction to my earlier report

**B3 is withdrawn.** The "COMPLETE while a supplier is missing" cases I reported (seen 4 times) were caused by my test scripts, not by the API. I created the TBO-only and Riya-only sessions after the merged one, and the supplier set followed the last session created (see B1). With only the merged session created, I could not reproduce B3. `COMPLETE_PARTIAL_SOURCES` has never appeared, so it needs a failing supplier to confirm. The file I posted earlier still lists B3, so please ignore that row.

## B1 repro (matches your root cause)

1. Create a session for tier 22101801 (merged) and keep the token.
2. Create a session for tier 8 (Riya only).
3. Search using the 22101801 token.

Result: Riya-only cards. Creating a TBO-only session last gives TBO-only cards. The supplier set follows the last session created for the partner, not the token on the request.

## Status after your fixes

| # | Issue | Status |
|---|---|---|
| B1 | Single-supplier tiers return both suppliers | **Open** (see repro above) |
| B2 | Cross-tier fare accepted | **Open** (a Riya fare priced in the TBO-only session and a TBO fare in the Riya-only session; hidden behind B1) |
| B3 | COMPLETE while a supplier is missing | **Withdrawn** (see correction) |
| B4 | Round trip with no returns | **Fixed** (12 TBO outbounds tried, each had 2 to 15 returns) |
| B5 | Pricing differs from search price | **Open, narrowed** (see question below) |
| B6 | Card price below its fares | Not reproduced |
| B7 | Duplicate fares on a card | **Open** (Riya side: 52, 5 and 20 cards on three of the four journeys) |
| B8 | TBO fares relabelled for other fare types | **Not fixed** (see below) |
| B9 | `flexi_cancel` label | Riya's CORPORATE label is by design; the TBO half is the same as B8 |
| B10 | Fare-type filter count | **Fixed** |
| B11 | Seat map differs by supplier | **Partly fixed** (see below) |
| B12 | Riya round-trip fare rules in one block | **Open** (rt-dom and rt-intl) |
| B13 | Riya fare-rule titles are codes (`I5B`, `I5LT`, `I5E`) | **Open** |
| B14 | Riya rule text doesn't match the fare | Not reproduced |
| B15 | `page=abc` error code | **Fixed** (400 `INVALID_PARAMETER`) |
| B16 | HTML in passenger name | **Fixed** (400 `INVALID_REQUEST`) |
| B17 | Swapped round-trip legs | **Fixed** (400 `INVALID_SELECTION`) |
| B18 | Return `searchId` used as onward | **Not fixed** (200 with 55 cards) |
| B19 | TBO `legId` null | **Mostly fixed** (filled in pricing and seat map; SSR still has one null row) |

## Details on what is still open

- **B8:** For CORPORATE, STUDENT, DEFENCE, SENIOR_CITIZEN and flexi_cancel, about 207 TBO fares still come back with `fareCategory` null. They are not dropped and not labelled.
- **B11:** `seatAvailability` is now Open/Closed and `UNKNOWN` is gone. Still different between suppliers:
  - `seatType` casing: Window/Middle/Aisle (TBO) vs WINDOW/MIDDLE/AISLE (Riya).
  - TBO `segmentReference` is null.
  - Some TBO rows have an empty `seatType`.
- **B5:** BLR to DEL, 2 adults + 2 children + 1 infant: pricing is TBO +₹469.44 and Riya +₹2,559 over the search price (same on two runs). DEL to BOM with 2A+1C+1I and a single adult are equal. The Riya add-on has varied between +₹250, +₹2,559 and +₹2,817 depending on the journey. Is the convenience fee meant to be left out of the search price? If yes, B5 may be expected for some passenger mixes.
- **B19:** The one remaining null `legId` is in the SSR response.

## New items from this run

- TBO fare rules on rt-intl have no cancellation or change text.
- First search on tier 22157551 round trip took 23.1 s (limit 20 s). rt-dom took 17.2 s.
- Riya seat map on rt-dom returned `VENDOR_UNAVAILABLE`.

## Questions

1. `perpage=0`, nearby airports, and the `details` vs `pricing` capability flags: what is the intended behaviour? I'll raise these as a separate item with 5 cases.
2. Can we get a way to force a supplier failure on preprod? That's the only way for me to test B3 (`COMPLETE_PARTIAL_SOURCES`) and the E1 to E3 fault cases.

## Not tested

- E-tie and M-N1/M-N2 (no such flights on any route today).
- Anything that needs a booking (F1 to F5).
- The round-trip filter panel beyond page 0.

I'll retest B1 and B2 as soon as B1 is fixed. Full table: `ENG-893-FINAL-RETEST-2026-11-27.md`.
