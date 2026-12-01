# ENG-893 — Final retest after Sharayu's fixes (preprod, no book)

Run: 2026-11-27. Full no-book suite on 2027-03-02 / 03-09 (13 scenario searches, 131 search calls, 0 booking calls) and an extended smoke pass on 2027-03-04 / 03-11. Both ran with only the merged session created before the checks (the tier follows the last session created, so the tier tests ran last).

Full suite: **451 PASS · 27 BUG · 14 CHECK · 15 NOT TESTED** (was 412 / 38 / 12 / 16 on 2027-01-19). Four of the 27 are the seat-format check (`SEAT6`), which still expects the old true/false values. Treat those as passes, so 23 are real.

| # | Sev | Issue | Final status | Evidence |
|---|---|---|---|---|
| B1 | Critical | Single-supplier tiers return both suppliers | **OPEN** (API layer) | A1/A2/A2b fail; all tiers return the same 201 cards; searches under the TBO-only and Riya-only tokens return whichever supplier the last created session has |
| B2 | Critical | Fare from one tier prices in another tier's session | **OPEN** (masked by B1) | XTIER details and pricing accepted; Riya fare priced in TBO-only session and TBO fare in Riya-only session |
| B3 | High | `COMPLETE` while a supplier is missing | **UNCONFIRMED** | No clean case; `COMPLETE_PARTIAL_SOURCES` never seen (needs a failing supplier) |
| B4 | High | Round trip: no returns after some outbound fares | **FIXED / not reproducible** | C6 and C12 pass; all 12 TBO outbounds tried (DEL⇄BOM, BLR⇄DEL, incl. Value, Classic, Flex) returned 2 to 15 returns |
| B5 | High | Pricing differs from search price | **OPEN** (narrowed) | BLR→DEL 2A+2C+1I: TBO +₹469.44, Riya +₹2,559 (same on two runs). DEL→BOM 2A+1C+1I: both suppliers equal. Single adult: equal |
| B6 | Medium | Card price below all its fares | **Not reproduced** | Card price = cheapest fare passes on all 4 journeys. DEL⇄BKK not retested |
| B7 | Medium | Same fare repeated on a card | **OPEN** (Riya side) | 52 cards ow-dom, 5 ow-intl, 20 rt-dom; rt-intl clean |
| B8 | Medium | TBO relabelled fares for other fare types | **NOT FIXED** | CORPORATE, STUDENT, DEFENCE, SENIOR_CITIZEN, flexi_cancel: ~207 TBO fares returned with `fareCategory` null, not dropped |
| B9 | Medium | `flexi_cancel` returns CORPORATE-labelled fares | **Part fixed** | Riya label CORPORATE is by design; TBO half same as B8 |
| B10 | Medium | Fare-type filter count mismatch | **FIXED** | Panel = list on all 4 journeys; no `Lite`/`LITE` split |
| B11 | Medium | Seat map differs by supplier | **PARTLY FIXED** | `seatAvailability` Open/Closed and no `UNKNOWN`. Still differs: `seatType` Window/Middle/Aisle (TBO) vs WINDOW/MIDDLE/AISLE (Riya), TBO `segmentReference` null, TBO empty `seatType` rows |
| B12 | Low | Riya round-trip fare rules one block | **OPEN** (Riya) | rt-dom `I5B`, rt-intl `6ENIN-AUH-IN` |
| B13 | Low | Riya fare-rule titles are codes | **OPEN** (Riya) | `I5B`, `I5LT`, `I5E` |
| B14 | Low | Riya rule text does not match fare | **Not reproduced** | FR3 passes on all journeys in this run |
| B15 | Low | `page=abc` wrong error code | **FIXED** | 400 `INVALID_PARAMETER` |
| B16 | Low | HTML in passenger name accepted | **FIXED** | 400 `INVALID_REQUEST` |
| B17 | Low | Swapped round-trip legs accepted | **FIXED** | 400 `INVALID_SELECTION` |
| B18 | Low | Return `searchId` as onward accepted | **NOT FIXED** | 200 with 55 cards |
| B19 | Medium | TBO `legId` null | **MOSTLY FIXED** | Filled in pricing and seat map; SSR still has a null row |

## Also seen in this run
- TBO fare rules on rt-intl have no cancellation or change text (FR3b).
- Slow first search: tier 22157551 round trip 23.1 s (limit 20 s); rt-dom 17.2 s.
- Riya seat map on rt-dom returned `VENDOR_UNAVAILABLE` (supplier side).
- Not tested: E-tie, M-N1/M-N2 (no such flights on these routes today), E1 to E3 (fault injection), F1 to F5 (booking), RT filter panel (page 0 only), B3/B4 of our sheet (blocked by B1).
- To confirm with Sharayu: `perpage=0`, nearby airports, `details` vs `pricing` capability flags.

Raw files: `FULL-NOBOOK-RESULTS-2027-03-02.(md|json)`, `SMOKE-NOBOOK-RESULTS-2027-03-04.json`.
