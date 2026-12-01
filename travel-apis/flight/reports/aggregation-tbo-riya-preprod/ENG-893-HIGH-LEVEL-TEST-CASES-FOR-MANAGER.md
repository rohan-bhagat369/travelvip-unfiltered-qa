# ENG-893: merged TBO + Riya flight search, high-level test coverage

**Feature:** One flight search that shows fares from both suppliers (TBO and Riya) on the same flight card.
**Environment:** Preprod, partner `vgm`. Tested in two rounds, the latest full run on 2026-11-27. **No bookings were made** (131 search calls, 0 booking calls, to respect the look-to-book ratio).

| # | Area | What was tested | Result |
|---|---|---|---|
| 1 | Tier routing | Merged tier shows both suppliers. TBO-only tier shows only TBO. Riya-only tier shows only Riya. | **Open.** Single-supplier tiers still return both suppliers (B1). |
| 2 | Merged results | The same flight from both suppliers sits on one card. Card price equals the cheapest fare. No empty cards. | **Mostly pass.** The same fare is still repeated on some cards (B7, Riya side). |
| 3 | Round trip | Outbound selection shows return flights. Every outbound fare has returns. | **Pass.** Earlier "no returns" bug is fixed (B4). |
| 4 | Filters, sort, paging | Fare-type filter counts, sort by price/stops/duration, page boundaries, cached pages served without new supplier calls. | **Pass.** Filter count bug fixed (B10). `perpage=0` behaviour to confirm. |
| 5 | Fare categories | Corporate, Student, Defence, Senior Citizen and Flexi-cancel fares show only the right category. | **Open.** About 207 TBO fares come back unlabelled (B8, B9). |
| 6 | Fare rules | Rules match the chosen fare and are readable. | **Open.** Riya round-trip rules are in one block with code titles (B12, B13). TBO rt-intl rules have no cancel or change text. |
| 7 | Details, pricing and extras | Search to details to pricing to SSR (meals, baggage). IDs and leg references are present. Price matches the search price. | **Partly pass.** Price differs for some passenger mixes (B5). A null leg id remains in SSR (B19). |
| 8 | Multi-passenger | 2 adults + 2 children + 1 infant pricing on several routes. | **Open.** Extra amount varies by supplier on one route (B5). |
| 9 | Seat map | Same response format from both suppliers. | **Partly fixed** (B11). Not retested on Monday: Riya seat map was timing out, so it was skipped. |
| 10 | Cross-tier safety | A fare found in one tier cannot be priced in another tier's session. | **Open** (B2, hidden behind B1). |
| 11 | Input validation | Bad page value, HTML in passenger name, swapped round-trip legs, expired ids, wrong search id. | **Mostly pass.** Fixed: B15, B16, B17. Open: a return search id is still accepted as onward (B18). |
| 12 | Supplier failure | A missing supplier shows as partial, not complete. | **Unconfirmed** (B3). On 2026-11-30 TBO returned no results (`VENDOR_ERROR`) and the merged tier showed Riya only with `COMPLETE_PARTIAL_SOURCES`. That suggests the new status works, but it needs a retest when TBO is back. |
| 13 | Route coverage | 13 scenarios plus 10 extra routes across domestic and international, one way and round trip. Business cabin. Nearby airports. | **Pass** with notes. Nearby-airport flights appear in results. |
| 14 | Performance | First search responds within 20 seconds. | **One miss.** TBO-only round trip took 23.1 s. |
| 15 | Look-to-book safety | Searches reuse cached results where possible and no booking, ticket or cancel call is made. | **Pass.** 131 search calls, 0 booking calls. |

## Summary of 19 reported bugs after the dev fix
- **Fixed (5):** B4, B10, B15, B16, B17.
- **Mostly or partly fixed (4):** B9, B11, B19, and B3 (needs a retest).
- **Still open or not fixed (8):** B1, B2, B5, B7, B8, B12, B13, B18.
- **Not reproduced (2):** B6, B14.

## Not tested
- Supplier down or slow on purpose, and anything that needs a booking (cases F1 to F5).
- Flights with equal fares between suppliers (E-tie) and the M-N1/M-N2 cases: no matching flights on any route we tried.
- Full retest on 2026-11-30: blocked because TBO is not returning results on preprod.
