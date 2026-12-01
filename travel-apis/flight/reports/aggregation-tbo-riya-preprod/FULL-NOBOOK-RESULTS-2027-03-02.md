# Aggregation — full no-book suite (search → pricing, SSR, seat map)

Env `https://preprod-api.travelvip.ai` · captured **2026-11-27T11:45Z** · dates **2027-03-02** / **2027-03-09** · correlation `077d2347-a9de-425f-a4ec-20e6f174489f`
Scenario searches: **13** · HTTP: search 131 · details 38 · fareRules 13 · pricing 24 · ssr 13 · seatmap 13 · **booking 0**

## Summary: 451 PASS · 27 BUG · 14 CHECK · 15 NOT TESTED

| Area | Case | How tested | Status | Notes |
|---|---|---|---|---|
| L2B & process | H1 | Each scenario searched once (13 scenarios), fixed dates | **PASS** | 13 scenario searches · 2027-03-02 / 2027-03-09 |
| L2B & process | H2 | No booking / ticket / cancel call | **PASS** | search HTTP 131 · details 38 · fareRules 13 · pricing 24 · ssr 13 · seatmap 13 |
| L2B & process | H3 | Pages / sorts / filters served from the cached search (no new look) | **PASS** | 54 calls · 0 fresh |
| L2B & process | H4 | Session token carries the requested tier | **PASS** | 8→8 15→15 22101801→22101801 22157551→22157551 |
| L2B & process | G9 | First search response ≤ 20 s per scenario | **BUG** | tier22157551-ow-intl 10396ms · tier22157551-rt-intl 23092ms · tier8-ow-intl 441ms · tier8-rt-intl 417ms · tier15-ow-intl 473ms · tier15-rt-intl 408ms · ow-dom 9100ms · ow-intl 479ms · rt-dom 17205ms · rt-intl 509ms · x-m |
| Routing by tier | A1 | Tier 22157551 one-way shows only 402T | **BUG** | got {402T,422R} · total 201 |
| Routing by tier | D2-22157551 | Tier 22157551 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-22157551 | Tier 22157551 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-22157551 | Tier 22157551 round trip: return list after choosing outbound | **PASS** | return 2 |
| Routing by tier | A-N6-22157551 | Tier 22157551 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795779627188 |
| Routing by tier | A2 | Tier 8 one-way shows only 422R | **BUG** | got {402T,422R} · total 201 |
| Routing by tier | D2-8 | Tier 8 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-8 | Tier 8 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-8 | Tier 8 round trip: return list after choosing outbound | **PASS** | return 2 |
| Routing by tier | A-N6-8 | Tier 8 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795779627188 |
| Routing by tier | A2b | Tier 15 one-way shows only 422R | **BUG** | got {402T,422R} · total 201 |
| Routing by tier | D2-15 | Tier 15 round trip shows one supplier | **BUG** | got {402T,422R} |
| Routing by tier | D1-15 | Tier 15 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-15 | Tier 15 round trip: return list after choosing outbound | **PASS** | return 2 |
| Routing by tier | A-N6-15 | Tier 15 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1795779627188 |
| Routing by tier | B3 | Merged count ≥ each single supplier | **NOT TESTED** | blocked by A1/A2 (M=201 T=201 R=201) |
| Routing by tier | B4 | Merged count ≤ TBO + Riya (merging actually removes duplicates) | **NOT TESTED** | blocked by A1/A2 |
| Search ow-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 3 · onward 205 |
| Search ow-dom | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search ow-dom | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 132/205 |
| Search ow-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 1437 fares |
| Search ow-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 205 cards |
| Search ow-dom | B2 | Card price = cheapest fare on the card | **PASS** | 205 cards |
| Search ow-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 73 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-dom | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-dom | B7 | All pages together = totalResults, no repeats | **PASS** | 205 vs 205 over 5 pages |
| Search ow-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-dom | PX2 | All fares in INR | **PASS** |  |
| Search ow-dom | C4 | fareType on every fare | **PASS** |  |
| Search ow-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 52 cards e.g. srch_a01f475144f64df8a75fad333a203e07 |
| Search ow-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search ow-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 7 groups, e.g. 6E6114 vs AI2439 |
| Search ow-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-dom | G10 | No "Riya" text | **PASS** |  |
| Search ow-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 20 cards on nearby airports: HDO>BOM×2, DXN>BOM×1, DEL>NMI×17 |
| Search ow-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 205 vs 205 |
| Search ow-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 115,120,125,125,135,135 |
| Search ow-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 205 vs 205 |
| Search ow-dom | FIL-airline | Airline filter "Air India" | **PASS** | total 92 of 205 · wrong cards 0 · merged cards kept 30 |
| Search ow-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 92 · list shows 92 |
| Search ow-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 70 of 205 · wrong cards 0 · merged cards kept 45 |
| Search ow-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 70 · list shows 70 |
| Search ow-dom | FIL-refundable | Refundable filter | **PASS** | total 203 of 205 · wrong cards 0 · merged cards kept 45 |
| Search ow-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 203 · list shows 203 |
| Search ow-dom | FIL-price | Price range 6547–14316 | **PASS** | total 153 of 205 · wrong cards 0 · merged cards kept 45 |
| Search ow-dom | FIL-fareType | Fare type "Promo" (fares inside cards reduced) | **PASS** | total 11 of 205 · wrong cards 0 · merged cards kept 11 |
| Search ow-dom | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 11 · list shows 11 |
| Search ow-dom | FIL-combo | Airline "Air India" + Non-Stop together | **PASS** | total 27 of 205 · wrong cards 0 · merged cards kept 27 |
| Search ow-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 205 · flights 205 |
| Search ow-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 5 vs 5 airlines |
| Search ow-dom | B5 | Airline filter names case-unique | **PASS** |  |
| Search ow-dom | M-P1 | Merged card = same physical flight at both suppliers (details compared) | **PASS** | 5/5 cards match |
| Search ow-dom | M-P2 | Formatting differences between suppliers are ignored (flight no. / seconds) | **PASS** | e.g. TBO "IX 1979" 2027-03-02T11:10:00 vs Riya "IX 1979" 2027-03-02T11:10 |
| ow-dom TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-dom TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 71.95 |
| ow-dom TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 71.95 × 96 = ₹6907.20 vs ₹6907.2 |
| ow-dom TBO | D3 | Details = same flight as the card | **PASS** |  |
| ow-dom TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-dom TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-dom TBO | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-dom TBO | FR2 | One rule block per leg | **PASS** | Fare Rules IX DEL-BOM |
| ow-dom TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Promo / GCBA000 |
| ow-dom TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-dom TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-dom TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules IX DEL-BOM" |
| ow-dom TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-dom TBO | P2 | Pricing total = search price | **PASS** | ₹6907.2 vs ₹6907.2 |
| ow-dom TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-dom TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹6907.2 vs total ₹6907.2 |
| ow-dom TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-dom TBO | P8 | No "Riya" in pricing | **PASS** |  |
| ow-dom TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-dom TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-dom TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-dom TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-dom TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 365 seats · 2 maps / 2 segments |
| ow-dom TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-dom TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **BUG** | {Closed,Open} |
| ow-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 6547 |
| ow-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 6547 × 1 = ₹6547.00 vs ₹6547 |
| ow-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-dom Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-dom Riya | FR2 | One rule block per leg | **PASS** | I5B |
| ow-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Promo / GCBA000 |
| ow-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-dom Riya | FR7 | Rule titles name the route | **BUG** | "I5B" |
| ow-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-dom Riya | P2 | Pricing total = search price | **PASS** | ₹6547 vs ₹6547 |
| ow-dom Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-dom Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹6547 vs total ₹6547 |
| ow-dom Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-dom Riya | P8 | No "Riya" in pricing | **PASS** |  |
| ow-dom Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-dom Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-dom Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-dom Riya | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-dom Riya | SEAT2 | Seats listed, one map per flight segment | **PASS** | 357 seats · 2 maps / 2 segments |
| ow-dom Riya | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-dom Riya | SEAT6 | seatAvailability in this supplier's format (Open/Closed) | **PASS** | {Closed,Open} |
| Search ow-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 201 |
| Search ow-intl | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search ow-intl | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 92/201 |
| Search ow-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 1103 fares |
| Search ow-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 201 cards |
| Search ow-intl | B2 | Card price = cheapest fare on the card | **PASS** | 201 cards |
| Search ow-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 79 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-intl | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-intl | B7 | All pages together = totalResults, no repeats | **PASS** | 201 vs 201 over 5 pages |
| Search ow-intl | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-intl | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-intl | PX2 | All fares in INR | **PASS** |  |
| Search ow-intl | C4 | fareType on every fare | **PASS** |  |
| Search ow-intl | E-dupfare | No identical fare listed twice inside a card | **BUG** | 5 cards e.g. srch_b2278a7826fa4d059994c28ecd538f24 |
| Search ow-intl | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-intl | M-N1 | Same flight number at a different time stays a separate card | **PASS** | 1 flight numbers with ≥2 time variants, e.g. DEL2027-03-02T21:45-SIN2027-03-03T05:55>SIN2027-03-03T14:30-DXB2027-03-03T18:00 / DEL2027-03-02T21:45-SIN2027-03-03T05:55>SIN2027-03-04T14:30-DXB2027-03-04T18:00 |
| Search ow-intl | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **NOT TESTED** | no codeshare pair in inventory |
| Search ow-intl | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-intl | G10 | No "Riya" text | **PASS** |  |
| Search ow-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 72 cards on nearby airports: DEL>SHJ×24, DEL>AUH×24, HDO>DXB×1, DEL>RKT×7, DEL>FJR×4, DXN>AUH×2, DEL>XNB×9, HDO>AUH×1 |
| Search ow-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 201 vs 201 |
| Search ow-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 230,235,235,239,240,240 |
| Search ow-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 201 vs 201 |
| Search ow-intl | FIL-airline | Airline filter "IndiGo" | **PASS** | total 53 of 201 · wrong cards 0 · merged cards kept 36 |
| Search ow-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 53 · list shows 53 |
| Search ow-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 15 of 201 · wrong cards 0 · merged cards kept 13 |
| Search ow-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 15 · list shows 15 |
| Search ow-intl | FIL-refundable | Refundable filter | **PASS** | total 144 of 201 · wrong cards 0 · merged cards kept 35 |
| Search ow-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 144 · list shows 144 |
| Search ow-intl | FIL-price | Price range 16270–92015 | **PASS** | total 161 of 201 · wrong cards 0 · merged cards kept 38 |
| Search ow-intl | FIL-fareType | Fare type "Lite" (fares inside cards reduced) | **PASS** | total 2 of 201 · wrong cards 0 · merged cards kept 2 |
| Search ow-intl | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 2 · list shows 2 |
| Search ow-intl | FIL-combo | Airline "IndiGo" + Non-Stop together | **PASS** | total 3 of 201 · wrong cards 0 · merged cards kept 3 |
| Search ow-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 201 · flights 201 |
| Search ow-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 17 vs 17 airlines |
| Search ow-intl | B5 | Airline filter names case-unique | **PASS** |  |
| Search ow-intl | M-P1 | Merged card = same physical flight at both suppliers (details compared) | **PASS** | 5/5 cards match |
| Search ow-intl | M-P2 | Formatting differences between suppliers are ignored (flight no. / seconds) | **PASS** | e.g. TBO "IX 195" 2027-03-02T07:10:00 vs Riya "IX 195" 2027-03-02T07:10 |
| ow-intl TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-intl TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 174.49 |
| ow-intl TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 174.49 × 96 = ₹16751.04 vs ₹16751.04 |
| ow-intl TBO | D3 | Details = same flight as the card | **PASS** |  |
| ow-intl TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-intl TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-intl TBO | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-intl TBO | FR2 | One rule block per leg | **PASS** | Fare Rules IX DEL-SHJ |
| ow-intl TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Lite / GNLAX00 |
| ow-intl TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-intl TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-intl TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules IX DEL-SHJ" |
| ow-intl TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-intl TBO | P2 | Pricing total = search price | **PASS** | ₹16751.04 vs ₹16751.04 |
| ow-intl TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-intl TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹16751.04 vs total ₹16751.04 |
| ow-intl TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-intl TBO | P8 | No "Riya" in pricing | **PASS** |  |
| ow-intl TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-intl TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-intl TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-intl TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-intl TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 186 seats · 1 maps / 1 segments |
| ow-intl TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-intl TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **BUG** | {Open} |
| ow-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 16270 |
| ow-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 16270 × 1 = ₹16270.00 vs ₹16270 |
| ow-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-intl Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-intl Riya | FR2 | One rule block per leg | **PASS** | I5LT |
| ow-intl Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Lite / GNLAX00 |
| ow-intl Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-intl Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-intl Riya | FR7 | Rule titles name the route | **BUG** | "I5LT" |
| ow-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-intl Riya | P2 | Pricing total = search price | **PASS** | ₹16270 vs ₹16270 |
| ow-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹16270 vs total ₹16270 |
| ow-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| ow-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-intl Riya | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| ow-intl Riya | SEAT2 | Seats listed, one map per flight segment | **PASS** | 186 seats · 1 maps / 1 segments |
| ow-intl Riya | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| ow-intl Riya | SEAT6 | seatAvailability in this supplier's format (Open/Closed) | **PASS** | {Open} |
| Search rt-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 2 · onward 189 · return 180 |
| Search rt-dom | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search rt-dom | A3r | Both suppliers present on RETURN too | **PASS** | {402T,422R} |
| Search rt-dom | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 34/50 |
| Search rt-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 586 fares |
| Search rt-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-dom | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-dom | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 1 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-dom | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-dom | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 50 return 50 · overlap 0 |
| Search rt-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search rt-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search rt-dom | PX2 | All fares in INR | **PASS** |  |
| Search rt-dom | C4 | fareType on every fare | **PASS** |  |
| Search rt-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 20 cards e.g. srch_1c83e114bd084b9384678a2313260647 |
| Search rt-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search rt-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search rt-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 6 groups, e.g. 6E395 vs AI2999 |
| Search rt-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search rt-dom | G10 | No "Riya" text | **PASS** |  |
| Search rt-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 22 cards on nearby airports: NMI>DEL×7, HDO>BOM×1, DXN>BOM×1, DEL>NMI×9, BOM>DXN×2, BOM>HDO×2 |
| Search rt-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 189 vs 189 |
| Search rt-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 115,120,125,125,135,135 |
| Search rt-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 189 vs 189 |
| Search rt-dom | FIL-airline | Airline filter "Air India" | **PASS** | total 80 of 189 · wrong cards 0 · merged cards kept 20 |
| Search rt-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 80 · list shows 80 |
| Search rt-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 66 of 189 · wrong cards 0 · merged cards kept 33 |
| Search rt-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 66 · list shows 66 |
| Search rt-dom | FIL-refundable | Refundable filter | **PASS** | total 187 of 189 · wrong cards 0 · merged cards kept 34 |
| Search rt-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 187 · list shows 187 |
| Search rt-dom | FIL-price | Price range 6547–14316 | **PASS** | total 149 of 189 · wrong cards 0 · merged cards kept 34 |
| Search rt-dom | FIL-fareType | Fare type "Promo" (fares inside cards reduced) | **PASS** | total 11 of 189 · wrong cards 0 · merged cards kept 3 |
| Search rt-dom | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 11 · list shows 11 |
| Search rt-dom | FIL-combo | Airline "Air India" + Non-Stop together | **PASS** | total 27 of 189 · wrong cards 0 · merged cards kept 20 |
| Search rt-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 4 vs 4 airlines |
| Search rt-dom | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-dom | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **PASS** | 6 selections |
| Search rt-dom | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-dom | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 402T→{402T} 422R→{422R} 422R→{422R} 422R→{422R} 422R→{422R} 402T→{402T} |
| Search rt-dom | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-dom | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-dom | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-dom | C12 | C6–C11 repeated for several fares on the merged card | **PASS** | 6 selections (402T Promo, 422R Promo, 422R Value, 422R FLEX, 422R Classic, 402T Value) |
| Search rt-dom | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **PASS** |  |
| Search rt-dom | D5 | Selection request: whole response single supplier (doc wording) | **PASS** | ONWARD still lists both suppliers after selection: 0/6 — confirm doc intent (RETURN-only is C8) |
| rt-dom TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-dom TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 145.4 |
| rt-dom TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 145.4 × 96 = ₹13958.40 vs ₹13958.4 |
| rt-dom TBO | D3 | Details = same flight as the card | **PASS** |  |
| rt-dom TBO | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-dom TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-dom TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| rt-dom TBO | FR1 | Fare rules returned with content | **PASS** | 2 block(s) |
| rt-dom TBO | FR2 | One rule block per leg | **PASS** | Fare Rules IX DEL-BOM / Fare Rules IX NMI-DEL |
| rt-dom TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Promo / GCBA000 |
| rt-dom TBO | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-dom TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-dom TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules IX DEL-BOM" "Fare Rules IX NMI-DEL" |
| rt-dom TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-dom TBO | P2 | Pricing total = search price | **PASS** | ₹13958.4 vs ₹13958.4 |
| rt-dom TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-dom TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹13958.4 vs total ₹13958.4 |
| rt-dom TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-dom TBO | P8 | No "Riya" in pricing | **PASS** |  |
| rt-dom TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-dom TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-dom TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-dom TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| rt-dom TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 725 seats · 4 maps / 4 segments |
| rt-dom TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| rt-dom TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **BUG** | {Closed,Open} |
| rt-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 12675 |
| rt-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 12675 × 1 = ₹12675.00 vs ₹12675 |
| rt-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-dom Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-dom Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| rt-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| rt-dom Riya | FR2 | One rule block per leg | **BUG** | I5B |
| rt-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Promo / GCBA000 |
| rt-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-dom Riya | FR7 | Rule titles name the route | **BUG** | "I5B" |
| rt-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-dom Riya | P2 | Pricing total = search price | **PASS** | ₹12675 vs ₹12675 |
| rt-dom Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-dom Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹12675 vs total ₹12675 |
| rt-dom Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-dom Riya | P8 | No "Riya" in pricing | **PASS** |  |
| rt-dom Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-dom Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-dom Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-dom Riya | SEAT1 | Seat map HTTP 200 | **BUG** | http 400 VENDOR_UNAVAILABLE Flight provider is temporarily unavailable. |
| Search rt-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 87 · return 93 |
| Search rt-intl | A3 | Both suppliers present | **PASS** | {402T,422R} |
| Search rt-intl | A3r | Both suppliers present on RETURN too | **PASS** | {402T,422R} |
| Search rt-intl | A4 | Merged cards exist (both suppliers on one card) | **PASS** | 16/50 |
| Search rt-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 389 fares |
| Search rt-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-intl | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-intl | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **PASS** | 8 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-intl | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-intl | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 37 return 43 · overlap 0 |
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
| Search rt-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 49 cards on nearby airports: DEL>SHJ×7, DEL>AUH×8, HDO>DXB×1, DEL>RKT×5, DEL>FJR×2, AUH>DEL×6, SHJ>DEL×5, FJR>DEL×1, RKT>DEL×4, DEL>XNB×2, XNB>DEL×8 |
| Search rt-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **PASS** | total 87 vs 87 |
| Search rt-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 230,235,235,239,240,240 |
| Search rt-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **PASS** | total 87 vs 87 |
| Search rt-intl | FIL-airline | Airline filter "IndiGo" | **PASS** | total 18 of 87 · wrong cards 0 · merged cards kept 6 |
| Search rt-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 18 · list shows 18 |
| Search rt-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 15 of 87 · wrong cards 0 · merged cards kept 11 |
| Search rt-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 15 · list shows 15 |
| Search rt-intl | FIL-refundable | Refundable filter | **PASS** | total 66 of 87 · wrong cards 0 · merged cards kept 15 |
| Search rt-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 66 · list shows 66 |
| Search rt-intl | FIL-price | Price range 36068.16–90552 | **PASS** | total 67 of 87 · wrong cards 0 · merged cards kept 16 |
| Search rt-intl | FIL-fareType | Fare type "Promo" (fares inside cards reduced) | **PASS** | total 5 of 87 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-fareType-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 5 · list shows 5 |
| Search rt-intl | FIL-combo | Airline "IndiGo" + Non-Stop together | **PASS** | total 3 of 87 · wrong cards 0 · merged cards kept 3 |
| Search rt-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 15 vs 15 airlines |
| Search rt-intl | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-intl | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **PASS** | 6 selections |
| Search rt-intl | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-intl | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 402T→{402T} 422R→{422R} 402T→{402T} 402T→{402T} 402T→{402T} 402T→{402T} |
| Search rt-intl | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-intl | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-intl | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-intl | C12 | C6–C11 repeated for several fares on the merged card | **PASS** | 6 selections (402T Promo, 422R Special, 402T Return Special, 402T Saver (Regular), 402T Flexi Plus, 402T UpFront) |
| Search rt-intl | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **PASS** |  |
| Search rt-intl | D5 | Selection request: whole response single supplier (doc wording) | **PASS** | ONWARD still lists both suppliers after selection: 0/6 — confirm doc intent (RETURN-only is C8) |
| rt-intl TBO | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-intl TBO | D2 | Details currency (TBO USD is expected) | **PASS** | USD 426.69 |
| rt-intl TBO | D2b | Details total = search price (after currency conversion) | **PASS** | USD 426.69 × 96 = ₹40962.24 vs ₹40962.24 |
| rt-intl TBO | D3 | Details = same flight as the card | **PASS** |  |
| rt-intl TBO | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-intl TBO | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-intl TBO | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| rt-intl TBO | FR1 | Fare rules returned with content | **PASS** | 2 block(s) |
| rt-intl TBO | FR2 | One rule block per leg | **PASS** | Fare Rules 6E DEL-DXB / Fare Rules 6E AUH-DEL |
| rt-intl TBO | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Promo / RTTINT |
| rt-intl TBO | FR3b | Rules state cancellation / change charges | **BUG** |  |
| rt-intl TBO | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-intl TBO | FR7 | Rule titles name the route | **PASS** | "Fare Rules 6E DEL-DXB" "Fare Rules 6E AUH-DEL" |
| rt-intl TBO | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-intl TBO | P2 | Pricing total = search price | **PASS** | ₹40962.24 vs ₹40962.24 |
| rt-intl TBO | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-intl TBO | P4 | Passenger prices add up to the total | **PASS** | pax ₹40962.24 vs total ₹40962.24 |
| rt-intl TBO | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-intl TBO | P8 | No "Riya" in pricing | **PASS** |  |
| rt-intl TBO | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-intl TBO | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-intl TBO | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-intl TBO | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| rt-intl TBO | SEAT2 | Seats listed, one map per flight segment | **PASS** | 452 seats · 2 maps / 2 segments |
| rt-intl TBO | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| rt-intl TBO | SEAT6 | seatAvailability in this supplier's format (true/false) | **BUG** | {Closed,Open} |
| rt-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 40320 |
| rt-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 40320 × 1 = ₹40320.00 vs ₹40320 |
| rt-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-intl Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| rt-intl Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| rt-intl Riya | FR2 | One rule block per leg | **BUG** | 6ENIN-AUH-IN |
| rt-intl Riya | FR3 | Rules match the chosen fare (type or basis named) | **PASS** | Special / RTTINT |
| rt-intl Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-intl Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-intl Riya | FR7 | Rule titles name the route | **PASS** | "6ENIN-AUH-IN" |
| rt-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-intl Riya | P2 | Pricing total = search price | **PASS** | ₹40320 vs ₹40320 |
| rt-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹40320 vs total ₹40320 |
| rt-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| rt-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-intl Riya | SEAT1 | Seat map HTTP 200 | **PASS** | http 200   |
| rt-intl Riya | SEAT2 | Seats listed, one map per flight segment | **PASS** | 452 seats · 2 maps / 2 segments |
| rt-intl Riya | SEAT3 | Seat prices ≥ 0, INR, no duplicates, no "Riya" | **PASS** |  |
| rt-intl Riya | SEAT6 | seatAvailability in this supplier's format (Open/Closed) | **PASS** | {Closed,Open} |
| Multi-passenger 2ADT+1CHD+1INF | MP1 | Search OK, both suppliers, merged cards | **PASS** | 197 cards · 50 merged on page 0 |
| Multi-passenger 2ADT+1CHD+1INF | MP2 | Card price = cheapest fare | **PASS** |  |
| Multi-passenger 2ADT+1CHD+1INF | MP3 | Group price is higher than the 1-adult price for the same flight | **PASS** | 20 flights compared |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P1 | 402T pricing lists ADT, CHD, INF | **PASS** | ADT,ADT,CHD,INF |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P2 | 402T per-passenger prices add up to total (2×ADT + CHD + INF) | **PASS** | sum ₹27059.519999999997 vs total ₹27058.56 |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P3 | 402T pricing total = search price | **PASS** | ₹27058.56 vs ₹27058.56 |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T-P4 | 402T infant cheaper than adult | **PASS** | INF ₹2470.08 · ADT ₹8196.48 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P1 | 422R pricing lists ADT, CHD, INF | **PASS** | ADT,ADT,CHD,INF |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P2 | 422R per-passenger prices add up to total (2×ADT + CHD + INF) | **PASS** | sum ₹21954 vs total ₹21954 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P3 | 422R pricing total = search price | **PASS** | ₹21954 vs ₹21954 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P4 | 422R infant cheaper than adult | **PASS** | INF ₹2010 · ADT ₹6648 |
| Business cabin | BZ1 | Only Business cabin returned | **PASS** | 143 cards · cabins {BUSINESS} |
| Business cabin | BZ2 | Merged cards in Business (both suppliers) | **PASS** | {402T,422R} · 49 merged |
| Business cabin | M-N4 | Same flight in Business and Economy never merged into one card | **PASS** |  |
| Business cabin | BZ3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Corporate fare | CO1 | Corporate search returns cards | **PASS** | 138 cards · categories {CORPORATE,} · suppliers {402T,422R} |
| Corporate fare | CO2 | Merged cards with corporate fares | **PASS** | 7 merged |
| Corporate fare | CO3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Paging boundaries (ow-dom) | PG1 | Last page: short page, rest of the list | **PASS** | 5 cards |
| Paging boundaries (ow-dom) | PG2 | Page 9999 → empty list, HTTP 200, not an error | **PASS** | http 200 · 0 cards  |
| Paging boundaries (ow-dom) | PG3 | perpage=1 → exactly 1 card (cheapest) | **PASS** | http 200 · 1 cards |
| Paging boundaries (ow-dom) | PG-perpage0 | perpage=0 → 4xx | **CHECK** | http 200 205 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-perpageNeg | perpage=-1 → 4xx | **CHECK** | http 200 205 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-abc | page=abc → 4xx | **PASS** | http 400 INVALID_PARAMETER |
| Paging boundaries (ow-dom) | PG4 | perpage=500 → capped or full list, never 500 | **PASS** | http 200 · 205 cards of 205  |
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
| Negative & edge | S-fareType-bad | Search: fareType "GARBAGE" → 4xx | **PASS** | http 400 INVALID_FARE_TYPE · Unsupported fareType: GARBAGE. Supported: student, flexi_cancel, defence, NORMAL, senior_c |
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
| Negative & edge | details-comma-id | details: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_839c797db7b2473aaeea45d4a0266251, |
| Negative & edge | fareRules-empty-ids | fareRules: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for fare rules. Please fix the listed errors and retry. |
| Negative & edge | fareRules-unknown-id | fareRules: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | fareRules-html-id | fareRules: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | fareRules-comma-id | fareRules: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_839c797db7b2473aaeea45d4a0266251, |
| Negative & edge | pricing-empty-ids | pricing: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-unknown-id | pricing: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | pricing-html-id | pricing: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | pricing-comma-id | pricing: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_839c797db7b2473aaeea45d4a0266251, |
| Negative & edge | pricing-ow-id-as-RT | pricing: one-way id sent as ROUND_TRIP → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-dup-id | pricing: same id twice → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-bad-journeyType | pricing: journeyType "ONEWAY" → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | details-omit-journeyType | details: journeyType missing → 4xx | **PASS** | http 400 INVALID_REQUEST · Request validation failed. |
| Negative & edge | pricing-RT-onward-only | pricing: round trip with outbound id only → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-RT-swapped-order | pricing: round trip ids in reverse order (return first) → 4xx | **PASS** | http 400 INVALID_SELECTION · Selected flights are out of order: position 1 must be the ONWARD leg. |
| Negative & edge | pricing-OW-with-return-id | pricing: return-leg id priced as one-way → 4xx | **PASS** | http 400 INVALID_SELECTION · Selected options do not belong to the requested journeyType. |
| Negative & edge | pricing-RT-two-onward-ids | pricing: two outbound ids as a round trip → 4xx | **PASS** | http 400 INVALID_SELECTION · ROUND_TRIP requires one ONWARD and one RETURN option. |
| Negative & edge | SEL-search-two-onward-ids | search: selection with two outbound ids → 4xx | **PASS** | http 400 INVALID_SELECTION · search supports only a single selected searchId. |
| Negative & edge | SEL-search-return-id-as-onward | search: return id used as the outbound selection → 4xx | **BUG** | http 200 accepted · 55 cards |
| Negative & edge | pricing-RT-mixed-TBO-onward-Riya-return | pricing: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | fareRules-RT-mixed-vendors | fareRules: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | details-RT-mixed-vendors | details: TBO outbound + Riya return → rejected | **PASS** | http 400 INVALID_COMBINATION · Selected flights come from different searches and cannot be booked together. Select onward |
| Negative & edge | XTIER-details-merged-id-in-TBO-session | details: merged-tier id used in a TBO-only session → rejected | **BUG** | http 200 accepted · 0 cards |
| Negative & edge | XTIER-pricing-merged-id-in-Riya8-session | pricing: merged-tier id used in a Riya-only session → rejected | **BUG** | http 200 accepted · 0 cards |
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
| Negative & edge | seatmap-html-name | seatmap: HTML in passenger name → 4xx | **PASS** | http 400 INVALID_REQUEST · Request validation failed. |
| Negative & edge | NO-500 | No negative case returned HTTP 5xx | **PASS** |  |
| Not run | E1-E3 | Supplier down / slow / both down | **NOT TESTED** | needs Dev fault injection |
| Not run | F1-F5 | Issue ticket, PNR, price at payment | **NOT TESTED** | no booking on preprod |
