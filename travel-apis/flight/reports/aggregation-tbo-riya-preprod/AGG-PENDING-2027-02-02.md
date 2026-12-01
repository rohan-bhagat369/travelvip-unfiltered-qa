# ENG-893 pending cases (preprod, no book) — 2026-11-27
Raw: PENDING-NOBOOK-RESULTS-2027-02-02.json · 58 HTTP calls (16 search, 12 details, 13 pricing, 4 fareRules, 4 ssr, 4 seatmap) · booking 0

| Pending case | Result | Evidence |
|---|---|---|
| Cross-tier on round trip (TBO fare) | BUG (AGG-11) | BLR-DEL rt: Riya-only sessions 8 and 15 detailed + priced a TBO fare (priceId issued). One way same. |
| Cross-tier with Riya fares | NOT TESTED | Riya (422R) absent in every merged search during this run (see AGG-12) |
| Tier routing re-check (BLR-DEL) | BUG (AGG-01) | TBO-only tier and Riya-only tier 8 returned identical 118 cards, 402T fares only |
| details→fareRules→pricing→SSR→seatmap, TBO, 4 routes | PASS | BLR-DEL, DEL-SIN, BOM-GOI, DEL-LHR: all 200, pricing = search price, breakdown + pax sum ok, no Riya leak |
| Same flow for Riya on those routes | NOT TESTED | Riya absent during run |
| Fare types STUDENT / DEFENCE / SENIOR_CITIZEN / flexi_cancel | PARTIAL / BUG | All accepted (200). TBO returned the same 203 retail fares for each (same 144 cards, same fare names) labelled with the requested category. Riya absent → merge not testable |
| flexi_cancel sent alone | BUG (AGG-15) | Returned the same retail fares labelled CORPORATE, not flexi-cancel fares |
| Multi-pax 2ADT+2CHD+1INF | BUG (AGG-06) | TBO pricing ₹41,512.32 vs search ₹41,041.92: +₹470.40. Same +₹470.40 as 2ADT+1CHD+1INF; 1 adult has no gap. Looks like a fixed amount added at pricing. Pax lines add up (₹41,511.36, 96p rounding) |

## Riya late arrival (AGG-12)
Merged searches on BLR-DEL, DEL-SIN, BOM-GOI, DEL-LHR returned COMPLETE with only TBO fares during the run (BLR-DEL 118 cards). Minutes later the same searches returned both suppliers (BLR-DEL 186 cards, 880 Riya fares). A fresh search can say COMPLETE / partial:false before Riya has arrived. Seen now on 3 runs (02-02 DEL-BOM, 02-04 DEL-BOM, this run). Cache entries also appear to expire within about an hour, so "cached" reads can become new vendor looks.

## Retry with Riya (2026-11-27, raw: PENDING-NOBOOK-RESULTS-2027-02-02-RETRY.json + cross-tier rerun)
| Case | Result | Evidence |
|---|---|---|
| Cross-tier with Riya fares (DEL-SIN, DEL-LHR, BOM-GOI) | BUG (AGG-11) | A Riya fare detailed + priced (priceId) in the TBO-only session 22157551 on all 3 routes; TBO fare priced in Riya-only sessions 8 and 15 on DEL-SIN and DEL-LHR. Own-tier calls fine. |
| Tier routing with Riya present (DEL-SIN, DEL-LHR, BOM-GOI) | BUG (AGG-01) | TBO-only tier and Riya-only tier 8 returned the full merged list (e.g. DEL-SIN 231 cards, 748 Riya + 489 TBO fares) |
| Riya details→fareRules→pricing→SSR→seatmap (DEL-SIN, BOM-GOI, DEL-LHR) | PASS | All 200, pricing = search price, breakdown + pax sum ok, no leak |
| Riya multi-pax 2ADT+2CHD+1INF (BLR-DEL) | PASS | pricing ₹38,968 = search ₹38,968, diff 0. So the +₹470.40 gap (AGG-06) is TBO-only |
| Riya fare types STUDENT / DEFENCE / SENIOR_CITIZEN | PASS (Riya only) | Own category per fare (39 / 7 / 53 fares). TBO absent in these searches so merge not testable |
| flexi_cancel alone (Riya) | BUG (AGG-15) | Riya also labels it CORPORATE |
| RT cross-tier retry | INCONCLUSIVE | searchIds expired (404 SEARCH_ID_NOT_FOUND) after the cache refreshed; first run showed TBO fare accepted in Riya-only sessions on RT |
| Supplier missing (AGG-12) | Worse than thought | This run TBO was the missing supplier on DEL-SIN, BOM-GOI, DEL-LHR and BLR-DEL-multipax; Riya missing on BLR-DEL even after ~2 min. Either supplier can drop out while response says COMPLETE / partial:false. |

## Seat map schema differs by supplier (AGG-16)
Source: full-nobook-2027-01-19_2027-01-26/ow-intl-402T-seatmap.json vs ow-intl-422R-seatmap.json (DEL-DXB OW, the only pair with both seat maps; rt-intl Riya was VENDOR_UNAVAILABLE, ow-dom / rt-dom had one supplier each).
Same field names; values differ:
- TBO null, Riya filled: segments[].legId, segments[].segmentReference, seatMap[].exitRow, itinRef, maxHeight, maxWidth, seatCharacterstic, seatMessage, seatPosition, seatReferenceApi, wingSeat
- seatType: TBO includes UNKNOWN, Riya only WINDOW/MIDDLE/AISLE
- seatCategory: TBO "2", Riya ""
- seatAvailability "true"/"false" (TBO) vs "Open"/"Closed" (Riya): earlier treated as by design (2026-11-24); on 2026-11-27 the user decided it is a bug too (common schema, values should be consistent)
- TBO seat map legId null contradicts the status doc ("legId fixed for seat map"); build on 01-19 may be older, recheck on current build

## TBO legId / legNumber / logo on current build (2026-11-27, DEL-SIN, BLR-DEL, DEL-LHR)
- Airline logo: 0 null on TBO-only cards (28 / 15 / 36 cards) — fixed.
- legNumber: 1 on pricing and seat map for both suppliers — fixed.
- legId: Riya filled everywhere (pricing, SSR, seat map). TBO null in pricing (DEL-SIN) and seat map; SSR has no legId field for TBO — NOT fixed. (TBO pricing returned VENDOR_ERROR on BLR-DEL and DEL-LHR, so only DEL-SIN could be checked in full; the 2026-11-26 data showed the same nulls.)
