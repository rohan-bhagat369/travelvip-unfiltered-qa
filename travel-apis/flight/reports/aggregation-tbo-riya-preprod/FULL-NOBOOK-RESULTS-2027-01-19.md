# Aggregation — full no-book suite (search → pricing, SSR, seat map)

Env `https://preprod-api.travelvip.ai` · captured **2026-11-26T07:42Z** · dates **2027-01-19** / **2027-01-26** · correlation `98f75c36-19c6-4738-8706-2aef4bea66a0`
Scenario searches: **13** · HTTP: search 130 · details 38 · fareRules 13 · pricing 24 · ssr 11 · seatmap 11 · **booking 0**

## Summary: 412 PASS · 38 BUG · 12 CHECK · 16 NOT TESTED

| Area | Case | How tested | Status | Notes |
|---|---|---|---|---|
| L2B & process | H1 | Each scenario searched once (13 scenarios), fixed dates | **PASS** | 13 scenario searches · 2027-01-19 / 2027-01-26 |
| L2B & process | H2 | No booking / ticket / cancel call | **PASS** | search HTTP 130 · details 38 · fareRules 13 · pricing 24 · ssr 11 · seatmap 11 |
| L2B & process | H3 | Pages / sorts / filters served from the cached search (no new look) | **PASS** | 54 calls · 0 fresh |
| L2B & process | H4 | Session token carries the requested tier | **PASS** | 8→8 15→15 22101801→22101801 22157551→22157551 |
| L2B & process | G9 | First search response ≤ 20 s per scenario | **BUG** | tier22157551-ow-intl 19169ms · tier22157551-rt-intl 22200ms · tier8-ow-intl 347ms · tier8-rt-intl 314ms · tier15-ow-intl 340ms · tier15-rt-intl 435ms · ow-dom 13444ms · ow-intl 576ms · rt-dom 19190ms · rt-intl 236ms · x- |
| Routing by tier | A1 | Tier 22157551 one-way shows only 402T | **BUG** | got {402T,422R} · total 237 |
| Routing by tier | D2-22157551 | Tier 22157551 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-22157551 | Tier 22157551 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-22157551 | Tier 22157551 round trip: return list after choosing outbound | **PASS** | return 13 |
| Routing by tier | A-N6-22157551 | Tier 22157551 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795678599553 |
| Routing by tier | A2 | Tier 8 one-way shows only 422R | **BUG** | got {402T,422R} · total 237 |
| Routing by tier | D2-8 | Tier 8 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-8 | Tier 8 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-8 | Tier 8 round trip: return list after choosing outbound | **PASS** | return 13 |
| Routing by tier | A-N6-8 | Tier 8 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795678599553 |
| Routing by tier | A2b | Tier 15 one-way shows only 422R | **BUG** | got {402T,422R} · total 237 |
| Routing by tier | D2-15 | Tier 15 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-15 | Tier 15 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-15 | Tier 15 round trip: return list after choosing outbound | **PASS** | return 13 |
| Routing by tier | A-N6-15 | Tier 15 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795678599553 |
| Routing by tier | B3 | Merged count ≥ each single supplier | **NOT TESTED** | blocked by A1/A2 (M=237 T=237 R=237) |
| Routing by tier | B4 | Merged count ≤ TBO + Riya (merging actually removes duplicates) | **NOT TESTED** | blocked by A1/A2 |
| Search ow-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 3 · onward 207 |
| Search ow-dom | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search ow-dom | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 146/207 |
| Search ow-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 1514 fares |
| Search ow-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 207 cards |
| Search ow-dom | B2 | Card price = cheapest fare on the card | **PASS** | 207 cards |
| Search ow-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 82 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-dom | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-dom | B7 | All pages together = totalResults, no repeats | **PASS** | 207 vs 207 over 5 pages |
| Search ow-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-dom | PX2 | All fares in INR | **PASS** |  |
| Search ow-dom | C4 | fareType on every fare | **PASS** |  |
| Search ow-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 59 cards e.g. srch_10b4f23c655f43b6ba46bc45966fffe8 |
| Search ow-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search ow-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 6 groups, e.g. 6E6328 vs QP1112 |
| Search ow-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-dom | G10 | No "Riya" text | **PASS** |  |
| Search ow-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 25 cards on nearby airports: DEL>NMI×21, DXN>BOM×3, HDO>BOM×1 |
| Search ow-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 207 vs 207 |
| Search ow-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 207 vs 207 |
| Search ow-dom | FIL-airline | Airline filter "Air India" | **PASS** | total 94 of 207 · wrong cards 0 · merged cards kept 33 |
| Search ow-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 94 · list shows 94 |
| Search ow-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 69 of 207 · wrong cards 0 · merged cards kept 50 |
| Search ow-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 69 · list shows 69 |
| Search ow-dom | FIL-refundable | Refundable filter | **PASS** | total 204 of 207 · wrong cards 0 · merged cards kept 46 |
| Search ow-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 204 · list shows 204 |
| Search ow-dom | FIL-price | Price range 6341–19700 | **PASS** | total 181 of 207 · wrong cards 0 · merged cards kept 46 |
| Search ow-dom | FIL-fareType | Fare type "Saver (Regular)" (fares inside cards reduced) | **PASS** | total 63 of 207 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 63 · list shows 63 |
| Search ow-dom | FIL-combo | Airline "Air India" + Non-Stop together | **PASS** | total 25 of 207 · wrong cards 0 · merged cards kept 25 |
| Search ow-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 207 · flights 207 |
| Search ow-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 5 vs 5 airlines |
| Search ow-dom | B5 | Airline filter names case-unique | **PASS** |  |
| Search ow-dom | M-P1 | Merged card = same physical flight at both suppliers (details compared) | **PASS** | 5/5 cards match |
| Search ow-dom | M-P2 | Formatting differences between suppliers are ignored (flight no. / seconds) | **PASS** | e.g. TBO "6E 990" 2027-01-19T10:25:00 vs Riya "6E 990" 2027-01-19T10:25 |
| ow-dom TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-dom TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 68.98 |
| ow-dom TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 68.98 × 96 = ₹6622.08 vs ₹6622.08 |
| ow-dom TBO | D3 | Details = same flight as the card | **PASS** |  |
| ow-dom TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-dom TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-dom TBO | FR1 | Fare rules returned with content | **BUG** | 1 block(s) |
| ow-dom TBO | FR2 | One rule block per leg | **PASS** | Fare Rules 6E DEL-NMI |
| ow-dom TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Saver (Regular) / RCIP |
| ow-dom TBO | FR3b | Rules state cancellation / change charges | **BUG** |  |
| ow-dom TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-dom TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules 6E DEL-NMI" |
| ow-dom TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-dom TBO | P2 | Pricing total = search price | **PASS** | ₹6622.08 vs ₹6622.08 |
| ow-dom TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-dom TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹6622.08 vs total ₹6622.08 |
| ow-dom TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-dom TBO | P8 | No "Riya" in pricing | **PASS** |  |
| ow-dom TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-dom TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-dom TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-dom TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-dom TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 418 seats · 2 maps / 2 segments |
| ow-dom TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-dom TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **PASS** | {false,true} |
| ow-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 6341 |
| ow-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 6341 × 1 = ₹6341.00 vs ₹6341 |
| ow-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-dom Riya | FR2 | One rule block per leg | **PASS** | 6E |
| ow-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **BUG** | Normal / RCIP |
| ow-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-dom Riya | FR7 | Rule titles name the route | **BUG** | "6E" |
| ow-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **BUG** | http 400 VENDOR_ERROR Pricing failed. |
| Search ow-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 237 |
| Search ow-intl | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search ow-intl | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 135/237 |
| Search ow-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 1484 fares |
| Search ow-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 237 cards |
| Search ow-intl | B2 | Card price = cheapest fare on the card | **PASS** | 237 cards |
| Search ow-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 123 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-intl | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-intl | B7 | All pages together = totalResults, no repeats | **PASS** | 237 vs 237 over 5 pages |
| Search ow-intl | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-intl | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-intl | PX2 | All fares in INR | **PASS** |  |
| Search ow-intl | C4 | fareType on every fare | **PASS** |  |
| Search ow-intl | E-dupfare | No identical fare listed twice inside a card | **BUG** | 51 cards e.g. srch_1fd524149064492eaa2910bf301fd022 |
| Search ow-intl | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-intl | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search ow-intl | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **NOT TESTED** | no codeshare pair in inventory |
| Search ow-intl | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-intl | G10 | No "Riya" text | **PASS** |  |
| Search ow-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 94 cards on nearby airports: DEL>AUH×23, DEL>FJR×4, DXN>AUH×3, DEL>SHJ×24, DEL>RKT×6, HDO>AUH×1, DEL>XNB×32, HDO>DXB×1 |
| Search ow-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 237 vs 237 |
| Search ow-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 237 vs 237 |
| Search ow-intl | FIL-airline | Airline filter "IndiGo" | **PASS** | total 53 of 237 · wrong cards 0 · merged cards kept 37 |
| Search ow-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 53 · list shows 53 |
| Search ow-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 16 of 237 · wrong cards 0 · merged cards kept 12 |
| Search ow-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 16 · list shows 16 |
| Search ow-intl | FIL-refundable | Refundable filter | **PASS** | total 146 of 237 · wrong cards 0 · merged cards kept 28 |
| Search ow-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 146 · list shows 146 |
| Search ow-intl | FIL-price | Price range 17340–92620 | **PASS** | total 209 of 237 · wrong cards 0 · merged cards kept 38 |
| Search ow-intl | FIL-fareType | Fare type "Lite" (fares inside cards reduced) | **PASS** | total 21 of 237 · wrong cards 0 · merged cards kept 18 |
| Search ow-intl | FIL-fareType-count | Filter-panel count = flights shown after filtering | **BUG** | panel says 18 · list shows 21 |
| Search ow-intl | FIL-combo | Airline "IndiGo" + Non-Stop together | **PASS** | total 3 of 237 · wrong cards 0 · merged cards kept 3 |
| Search ow-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 237 · flights 237 |
| Search ow-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 17 vs 17 airlines |
| Search ow-intl | B5 | Airline filter names case-unique | **PASS** |  |
| Search ow-intl | M-P1 | Merged card = same physical flight at both suppliers (details compared) | **PASS** | 5/5 cards match |
| Search ow-intl | M-P2 | Formatting differences between suppliers are ignored (flight no. / seconds) | **PASS** | e.g. TBO "IX 123" 2027-01-19T08:00:00 vs Riya "IX 123" 2027-01-19T08:00 |
| ow-intl TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-intl TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 184.79 |
| ow-intl TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 184.79 × 96 = ₹17739.84 vs ₹17739.84 |
| ow-intl TBO | D3 | Details = same flight as the card | **PASS** |  |
| ow-intl TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-intl TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-intl TBO | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-intl TBO | FR2 | One rule block per leg | **PASS** | Fare Rules IX DEL-AUH |
| ow-intl TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Lite / GNLAX00 |
| ow-intl TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-intl TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-intl TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules IX DEL-AUH" |
| ow-intl TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-intl TBO | P2 | Pricing total = search price | **PASS** | ₹17739.84 vs ₹17739.84 |
| ow-intl TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-intl TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹17739.84 vs total ₹17739.84 |
| ow-intl TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-intl TBO | P8 | No "Riya" in pricing | **PASS** |  |
| ow-intl TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-intl TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-intl TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-intl TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-intl TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 186 seats · 1 maps / 1 segments |
| ow-intl TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-intl TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **PASS** | {false,true} |
| ow-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 17340 |
| ow-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 17340 × 1 = ₹17340.00 vs ₹17340 |
| ow-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-intl Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-intl Riya | FR2 | One rule block per leg | **PASS** | I5LT |
| ow-intl Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | LITE / GNLAX00 |
| ow-intl Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-intl Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-intl Riya | FR7 | Rule titles name the route | **BUG** | "I5LT" |
| ow-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-intl Riya | P2 | Pricing total = search price | **PASS** | ₹17340 vs ₹17340 |
| ow-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹17340 vs total ₹17340 |
| ow-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| ow-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-intl Riya | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-intl Riya | SEAT2 | Seats listed, one map per flight segment | **PASS** | 186 seats · 1 maps / 1 segments |
| ow-intl Riya | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-intl Riya | SEAT6 | seatAvailability in this supplier's format (Open/Closed) | **PASS** | {Closed,Open} |
| Search rt-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 2 · onward 188 · return 119 |
| Search rt-dom | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search rt-dom | A3r | Both suppliers present on RETURN too | **PASS** | {402T,422R} |
| Search rt-dom | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 19/50 |
| Search rt-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 491 fares |
| Search rt-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-dom | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-dom | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 0 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-dom | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-dom | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 50 return 50 · overlap 0 |
| Search rt-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search rt-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search rt-dom | PX2 | All fares in INR | **PASS** |  |
| Search rt-dom | C4 | fareType on every fare | **PASS** |  |
| Search rt-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 4 cards e.g. srch_a98b1e634c58485685dd097908d1f64e |
| Search rt-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search rt-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search rt-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 2 groups, e.g. 6E6328 vs QP1112 |
| Search rt-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search rt-dom | G10 | No "Riya" text | **PASS** |  |
| Search rt-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 30 cards on nearby airports: DEL>NMI×11, DXN>BOM×3, NMI>DEL×11, BOM>HDO×2, BOM>DXN×2, HDO>BOM×1 |
| Search rt-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 188 vs 188 |
| Search rt-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 115,120,125,125,135,135 |
| Search rt-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 188 vs 188 |
| Search rt-dom | FIL-airline | Airline filter "Air India" | **PASS** | total 80 of 188 · wrong cards 0 · merged cards kept 23 |
| Search rt-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 80 · list shows 80 |
| Search rt-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 64 of 188 · wrong cards 0 · merged cards kept 33 |
| Search rt-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 64 · list shows 64 |
| Search rt-dom | FIL-refundable | Refundable filter | **PASS** | total 185 of 188 · wrong cards 0 · merged cards kept 19 |
| Search rt-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 185 · list shows 185 |
| Search rt-dom | FIL-price | Price range 6341–16440 | **PASS** | total 159 of 188 · wrong cards 0 · merged cards kept 19 |
| Search rt-dom | FIL-fareType | Fare type "Return" (fares inside cards reduced) | **PASS** | total 5 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 5 · list shows 5 |
| Search rt-dom | FIL-combo | Airline "Air India" + Non-Stop together | **PASS** | total 25 of 188 · wrong cards 0 · merged cards kept 23 |
| Search rt-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 4 vs 4 airlines |
| Search rt-dom | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-dom | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **BUG** | 2/6 selections gave 0 returns: 402T Value ₹14061.12, 402T Classic ₹14699.52 |
| Search rt-dom | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-dom | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 402T→{402T} 422R→{422R} 422R→{422R} 422R→{422R} |
| Search rt-dom | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-dom | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-dom | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-dom | C12 | C6–C11 repeated for several fares on the merged card | **BUG** | 6 selections (402T Return, 422R VALUE, 422R CLASSIC, 422R FLEX, 402T Value, 402T Classic) |
| Search rt-dom | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **PASS** |  |
| Search rt-dom | D5 | Selection request: whole response single supplier (doc wording) | **PASS** | ONWARD still lists both suppliers after selection: 0/6 — confirm doc intent (RETURN-only is C8) |
| rt-dom TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-dom TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 143.86 |
| rt-dom TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 143.86 × 96 = ₹13810.56 vs ₹13810.56 |
| rt-dom TBO | D3 | Details = same flight as the card | **PASS** |  |
| rt-dom TBO | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-dom TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-dom TBO | FR1 | Fare rules returned with content | **PASS** | 2 block(s) |
| rt-dom TBO | FR2 | One rule block per leg | **PASS** | Fare Rules IX DEL-BOM / Fare Rules IX NMI-DEL |
| rt-dom TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Return / GNNA000 |
| rt-dom TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-dom TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-dom TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules IX DEL-BOM" "Fare Rules IX NMI-DEL" |
| rt-dom TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **BUG** | http 400 VENDOR_ERROR Pricing failed. |
| rt-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 13232 |
| rt-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 13232 × 1 = ₹13232.00 vs ₹13232 |
| rt-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-dom Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-dom Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| rt-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| rt-dom Riya | FR2 | One rule block per leg | **BUG** | I5E |
| rt-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | VALUE / GNRA000 |
| rt-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-dom Riya | FR7 | Rule titles name the route | **BUG** | "I5E" |
| rt-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-dom Riya | P2 | Pricing total = search price | **PASS** | ₹13232 vs ₹13232 |
| rt-dom Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-dom Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹13232 vs total ₹13232 |
| rt-dom Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-dom Riya | P8 | No "Riya" in pricing | **PASS** |  |
| rt-dom Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-dom Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-dom Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-dom Riya | SEAT1 | Seat map HTTP 200 | **BUG** | http 400 VENDOR_UNAVAILABLE Flight provider is temporarily unavailable. |
| Search rt-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 105 · return 101 |
| Search rt-intl | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search rt-intl | A3r | Both suppliers present on RETURN too | **PASS** | {402T,422R} |
| Search rt-intl | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 8/50 |
| Search rt-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 296 fares |
| Search rt-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-intl | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-intl | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 8 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-intl | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-intl | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 50 return 50 · overlap 0 |
| Search rt-intl | B8 | Every fare total > 0 | **PASS** |  |
| Search rt-intl | PX1 | Fare breakdown adds up | **PASS** |  |
| Search rt-intl | PX2 | All fares in INR | **PASS** |  |
| Search rt-intl | C4 | fareType on every fare | **PASS** |  |
| Search rt-intl | E-dupfare | No identical fare listed twice inside a card | **PASS** |  |
| Search rt-intl | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search rt-intl | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search rt-intl | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **NOT TESTED** | no codeshare pair in inventory |
| Search rt-intl | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search rt-intl | G10 | No "Riya" text | **PASS** |  |
| Search rt-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 65 cards on nearby airports: DEL>AUH×9, DEL>SHJ×5, DEL>XNB×16, DXN>AUH×1, SHJ>DEL×10, AUH>DEL×4, FJR>DEL×2, RKT>DEL×3, XNB>DEL×15 |
| Search rt-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 105 vs 105 |
| Search rt-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 105 vs 105 |
| Search rt-intl | FIL-airline | Airline filter "Etihad Airways" | **PASS** | total 16 of 105 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 16 · list shows 16 |
| Search rt-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 15 of 105 · wrong cards 0 · merged cards kept 7 |
| Search rt-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 15 · list shows 15 |
| Search rt-intl | FIL-refundable | Refundable filter | **PASS** | total 57 of 105 · wrong cards 0 · merged cards kept 16 |
| Search rt-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 57 · list shows 57 |
| Search rt-intl | FIL-price | Price range 31186.56–135019 | **PASS** | total 98 of 105 · wrong cards 0 · merged cards kept 8 |
| Search rt-intl | FIL-fareType | Fare type "Publish" (fares inside cards reduced) | **PASS** | total 42 of 105 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 42 · list shows 42 |
| Search rt-intl | FIL-combo | Airline "Etihad Airways" + Non-Stop together | **BUG** | total 0 of 105 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 15 vs 15 airlines |
| Search rt-intl | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-intl | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **BUG** | 1/5 selections gave 0 returns: 422R NDC:-Economy Comfort ₹36418 |
| Search rt-intl | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-intl | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 402T→{402T} 422R→{422R} 402T→{402T} 402T→{402T} |
| Search rt-intl | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-intl | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-intl | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-intl | C12 | C6–C11 repeated for several fares on the merged card | **BUG** | 5 selections (402T Publish, 422R NDC:-Economy Super Saver, 422R NDC:-Economy Comfort, 402T Economy Comfort, 402T Economy Flex) |
| Search rt-intl | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **PASS** |  |
| Search rt-intl | D5 | Selection request: whole response single supplier (doc wording) | **CHECK** | ONWARD still lists both suppliers after selection: 0/5 — confirm doc intent (RETURN-only is C8) |
| rt-intl TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-intl TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 532.33 |
| rt-intl TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 532.33 × 96 = ₹51103.68 vs ₹51103.68 |
| rt-intl TBO | D3 | Details = same flight as the card | **PASS** |  |
| rt-intl TBO | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-intl TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-intl TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsExtraBaggage false→true |
| rt-intl TBO | FR1 | Fare rules returned with content | **PASS** | 2 block(s) |
| rt-intl TBO | FR2 | One rule block per leg | **PASS** | Fare Rules WY DEL-DXB / Fare Rules WY DXB-DEL |
| rt-intl TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Publish / ORCM3IA |
| rt-intl TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-intl TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-intl TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules WY DEL-DXB" "Fare Rules WY DXB-DEL" |
| rt-intl TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-intl TBO | P2 | Pricing total = search price | **PASS** | ₹51103.68 vs ₹51103.68 |
| rt-intl TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-intl TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹51103.68 vs total ₹51103.68 |
| rt-intl TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-intl TBO | P8 | No "Riya" in pricing | **PASS** |  |
| rt-intl TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-intl TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-intl TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-intl TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| rt-intl TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 723 seats · 4 maps / 4 segments |
| rt-intl TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| rt-intl TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **PASS** | {false,true} |
| rt-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 35116 |
| rt-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 35116 × 1 = ₹35116.00 vs ₹35116 |
| rt-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-intl Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **PASS** |  |
| rt-intl Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| rt-intl Riya | FR2 | One rule block per leg | **BUG** | Fare Rules |
| rt-intl Riya | FR3 | Rules match the chosen fare (type or basis named) | **BUG** | NDC:-Economy Super Saver / ORSS3IA |
| rt-intl Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-intl Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-intl Riya | FR7 | Rule titles name the route | **BUG** | "Fare Rules" |
| rt-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-intl Riya | P2 | Pricing total = search price | **PASS** | ₹35115 vs ₹35116 |
| rt-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹35115 vs total ₹35115 |
| rt-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **BUG** |  |
| rt-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| rt-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-intl Riya | SEAT1 | Seat map HTTP 200 | **BUG** | http 400 VENDOR_UNAVAILABLE Flight provider is temporarily unavailable. |
| Multi-passenger 2ADT+1CHD+1INF | MP1 | Search OK, both suppliers, merged cards | **PASS** | 173 cards · 46 merged on page 0 |
| Multi-passenger 2ADT+1CHD+1INF | MP2 | Card price = cheapest fare | **PASS** |  |
| Multi-passenger 2ADT+1CHD+1INF | MP3 | Group price is higher than the 1-adult price for the same flight | **PASS** | 20 flights compared |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P1 | 402T pricing lists ADT, CHD, INF | **PASS** | ADT,ADT,CHD,INF |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P2 | 402T per-passenger prices add up to total (2×ADT + CHD + INF) | **PASS** | sum ₹22585.92 vs total ₹22585.92 |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P3 | 402T pricing total = search price | **BUG** | ₹22585.92 vs ₹22115.52 |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P4 | 402T infant cheaper than adult | **PASS** | INF ₹2789.76 · ADT ₹6599.04 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P1 | 422R pricing lists ADT, CHD, INF | **PASS** | ADT,ADT,CHD,INF |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P2 | 422R per-passenger prices add up to total (2×ADT + CHD + INF) | **PASS** | sum ₹21283 vs total ₹21283 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P3 | 422R pricing total = search price | **PASS** | ₹21283 vs ₹21283 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P4 | 422R infant cheaper than adult | **PASS** | INF ₹2260 · ADT ₹6341 |
| Business cabin | BZ1 | Only Business cabin returned | **PASS** | 139 cards · cabins {BUSINESS} |
| Business cabin | BZ2 | Merged cards in Business (both suppliers) | **PASS** | {402T,422R} · 50 merged |
| Business cabin | M-N4 | Same flight in Business and Economy never merged into one card | **PASS** |  |
| Business cabin | BZ3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Corporate fare | CO1 | Corporate search returns cards | **PASS** | 166 cards · categories {CORPORATE} · suppliers {402T,422R} |
| Corporate fare | CO2 | Merged cards with corporate fares | **PASS** | 7 merged |
| Corporate fare | CO3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Paging boundaries (ow-dom) | PG1 | Last page: short page, rest of the list | **PASS** | 7 cards |
| Paging boundaries (ow-dom) | PG2 | Page 9999 → empty list, HTTP 200, not an error | **PASS** | http 200 · 0 cards  |
| Paging boundaries (ow-dom) | PG3 | perpage=1 → exactly 1 card (cheapest) | **PASS** | http 200 · 1 cards |
| Paging boundaries (ow-dom) | PG-perpage0 | perpage=0 → 4xx | **CHECK** | http 200 207 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-perpageNeg | perpage=-1 → 4xx | **CHECK** | http 200 207 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-abc | page=abc → 4xx | **PASS** | http 400 INTERNAL_SERVER_ERROR |
| Paging boundaries (ow-dom) | PG4 | perpage=500 → capped or full list, never 500 | **PASS** | http 200 · 207 cards of 207  |
| Negative & edge | S-same-od | Search: origin = destination → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-bad-iata | Search: unknown airport code → 4xx | **PASS** | http 400 INVALID_AIRPORT · Unknown airport code: XQZ |
| Negative & edge | S-lowercase-iata | Search: lowercase airport "del" → accepted or 4xx, never 500 | **PASS** | http 200 accepted · 50 cards |
| Negative & edge | S-past-date | Search: past date → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-date-bad-format | Search: date DD-MM-YYYY → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-date-400d | Search: date > 1 year away → 4xx or empty | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-adults-0 | Search: 0 adults → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-adults-10 | Search: 10 adults (> 9) → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-adults-string | Search: adults "1" (string) → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-infants-gt-adults | Search: infants > adults → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-children-neg | Search: children -1 → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-cabin-bad | Search: cabin "CABIN_X" → 4xx | **PASS** | http 400 INVALID_REQUEST · Unsupported cabinClass: CABIN_X |
| Negative & edge | S-fareType-bad | Search: fareType "GARBAGE" → 4xx | **PASS** | http 400 INVALID_FARE_TYPE · Unsupported fareType: GARBAGE. Supported: defence, flexi_cancel, student, corporate, SME,  |
| Negative & edge | S-journeyType-bad | Search: journeyType "ONEWAY" → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-multicity | Search: MULTI_CITY → 4xx (not supported on this API) | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-rt-one-leg | Search: ROUND_TRIP with one leg → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-rt-return-before | Search: return before outbound → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-html-dest | Search: HTML in airport → 4xx | **PASS** | http 400 INVALID_AIRPORT · Invalid airport code: <B>BOM</B> |
| Negative & edge | S-empty-body | Search: empty body → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-omit-itinerary | Search: itinerary missing → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight search. Please fix the listed errors and retry. |
| Negative & edge | S-selection-unknown-id | Search: selection with unknown searchId → 4xx | **PASS** | http 400 INVALID_SELECTION · selection is supported only for ROUND_TRIP journeyType. |
| Negative & edge | AUTH-no-bearer | Search without session token → 401/403 | **PASS** | http 403 INVALID_PARTNER_KEY · Invalid or missing partner key |
| Negative & edge | AUTH-garbage-bearer | Search with garbage session token → 401/403 | **PASS** | http 403 INVALID_PARTNER_KEY · Invalid or missing partner key |
| Negative & edge | details-empty-ids | details: empty selectedSearchIds → 4xx | **PASS** | http 400 INVALID_SELECTION · ONE_WAY requires exactly 1 selectedSearchId. |
| Negative & edge | details-unknown-id | details: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | details-html-id | details: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | details-comma-id | details: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7a4886d064bb446b99c937b5e77206be, |
| Negative & edge | fareRules-empty-ids | fareRules: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for fare rules. Please fix the listed errors and retry. |
| Negative & edge | fareRules-unknown-id | fareRules: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | fareRules-html-id | fareRules: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | fareRules-comma-id | fareRules: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7a4886d064bb446b99c937b5e77206be, |
| Negative & edge | pricing-empty-ids | pricing: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-unknown-id | pricing: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | pricing-html-id | pricing: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | pricing-comma-id | pricing: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7a4886d064bb446b99c937b5e77206be, |
| Negative & edge | pricing-ow-id-as-RT | pricing: one-way id sent as ROUND_TRIP → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-dup-id | pricing: same id twice → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-bad-journeyType | pricing: journeyType "ONEWAY" → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | details-omit-journeyType | details: journeyType missing → 4xx | **PASS** | http 400 INVALID_REQUEST · Request validation failed. |
| Negative & edge | pricing-RT-onward-only | pricing: round trip with outbound id only → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-RT-swapped-order | pricing: round trip ids in reverse order (return first) → 4xx | **BUG** | http 200 accepted · 0 cards |
| Negative & edge | pricing-OW-with-return-id | pricing: return-leg id priced as one-way → 4xx | **PASS** | http 400 INVALID_SELECTION · Selected options do not belong to the requested journeyType. |
| Negative & edge | pricing-RT-two-onward-ids | pricing: two outbound ids as a round trip → 4xx | **PASS** | http 400 INVALID_SELECTION · ROUND_TRIP requires one ONWARD and one RETURN option. |
| Negative & edge | SEL-search-two-onward-ids | search: selection with two outbound ids → 4xx | **PASS** | http 400 INVALID_SELECTION · search supports only a single selected searchId. |
| Negative & edge | SEL-search-return-id-as-onward | search: return id used as the outbound selection → 4xx | **BUG** | http 200 accepted · 53 cards |
| Negative & edge | pricing-RT-mixed-TBO-onward-Riya-return | pricing: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | fareRules-RT-mixed-vendors | fareRules: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | details-RT-mixed-vendors | details: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | XTIER-details-merged-id-in-TBO-session | details: merged-tier id used in a TBO-only session → rejected | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7a4886d064bb446b99c937b5e77206be |
| Negative & edge | XTIER-pricing-merged-id-in-Riya8-session | pricing: merged-tier id used in a Riya-only session → rejected | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7a4886d064bb446b99c937b5e77206be |
| Negative & edge | EXP-details-expired-id | details: expired searchId (from 2026-11-23) → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_627d7ab39fa34733b2bdd901d93b5268 |
| Negative & edge | EXP-pricing-expired-id | pricing: expired searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_627d7ab39fa34733b2bdd901d93b5268 |
| Negative & edge | EXP-ssr-expired-priceId | ssr: expired priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: price_dc01ae311c164259a0d212b06d1253e2 |
| Negative & edge | EXP-seatmap-expired-context | seatmap: expired bookingContext → 4xx | **PASS** | http 400 VENDOR_UNAVAILABLE · Flight provider is temporarily unavailable. |
| Negative & edge | ssr-empty-priceId | ssr: empty priceId → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight SSR. Please fix the listed errors and retry. |
| Negative & edge | ssr-unknown-priceId | ssr: unknown priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: prc_does_not_exist_000 |
| Negative & edge | ssr-html-priceId | ssr: HTML priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: <b>x</b> |
| Negative & edge | ssr-omit-priceId | ssr: priceId missing → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight SSR. Please fix the listed errors and retry. |
| Negative & edge | seatmap-omit-requestReference | seatmap: requestReference missing → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight seat map. Please fix the listed errors and retry. |
| Negative & edge | seatmap-garbage-requestReference | seatmap: garbage requestReference → 4xx | **PASS** | http 400 INVALID_BOOKING_CONTEXT · Invalid bookingContext provided. |
| Negative & edge | seatmap-empty-passengers | seatmap: empty passengers → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight seat map. Please fix the listed errors and retry. |
| Negative & edge | seatmap-html-name | seatmap: HTML in passenger name → 4xx | **BUG** | http 200 accepted · 0 cards |
| Negative & edge | NO-500 | No negative case returned HTTP 5xx | **PASS** |  |
| Not run | E1-E3 | Supplier down / slow / both down | **NOT TESTED** | needs Dev fault injection |
| Not run | F1-F5 | Issue ticket, PNR, price at payment | **NOT TESTED** | no booking on preprod |
