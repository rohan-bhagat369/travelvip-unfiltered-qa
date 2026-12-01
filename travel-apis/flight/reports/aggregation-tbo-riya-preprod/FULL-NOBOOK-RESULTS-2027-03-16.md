# Aggregation — full no-book suite (search → pricing, SSR, seat map)

Env `https://preprod-api.travelvip.ai` · captured **2026-11-30T07:12Z** · dates **2027-03-16** / **2027-03-23** · correlation `ecb9b065-6a36-4119-8f47-92fda82b5b89`
Scenario searches: **13** · HTTP: search 144 · details 12 · fareRules 8 · pricing 14 · ssr 7 · seatmap 0 · **booking 0**

## Summary: 273 PASS · 42 BUG · 9 CHECK · 40 NOT TESTED

| Area | Case | How tested | Status | Notes |
|---|---|---|---|---|
| L2B & process | H1 | Each scenario searched once (13 scenarios), fixed dates | **PASS** | 13 scenario searches · 2027-03-16 / 2027-03-23 |
| L2B & process | H2 | No booking / ticket / cancel call | **PASS** | search HTTP 144 · details 12 · fareRules 8 · pricing 14 · ssr 7 · seatmap 0 |
| L2B & process | H3 | Pages / sorts / filters served from the cached search (no new look) | **PASS** | 51 calls · 0 fresh |
| L2B & process | H4 | Session token carries the requested tier | **PASS** | 8→8 15→15 22101801→22101801 22157551→22157551 |
| L2B & process | G9 | First search response ≤ 20 s per scenario | **PASS** | tier22157551-ow-intl 310ms · tier22157551-rt-intl 354ms · tier8-ow-intl 340ms · tier8-rt-intl 367ms · tier15-ow-intl 180ms · tier15-rt-intl 165ms · ow-dom 253ms · ow-intl 247ms · rt-dom 290ms · rt-intl 484ms · x-multipax |
| Routing by tier | A1 | Tier 22157551 one-way shows only 402T | **BUG** | got {422R} · total 145 |
| Routing by tier | D2-22157551 | Tier 22157551 round trip shows one supplier | **PASS** | got {422R} |
| Routing by tier | D1-22157551 | Tier 22157551 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-22157551 | Tier 22157551 round trip: return list after choosing outbound | **PASS** | return 10 |
| Routing by tier | A-N6-22157551 | Tier 22157551 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1796020865239 |
| Routing by tier | A2 | Tier 8 one-way shows only 422R | **PASS** | got {422R} · total 145 |
| Routing by tier | D2-8 | Tier 8 round trip shows one supplier | **PASS** | got {422R} |
| Routing by tier | D1-8 | Tier 8 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-8 | Tier 8 round trip: return list after choosing outbound | **PASS** | return 10 |
| Routing by tier | A-N6-8 | Tier 8 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1796020865239 |
| Routing by tier | A2b | Tier 15 one-way shows only 422R | **PASS** | got {422R} · total 145 |
| Routing by tier | D2-15 | Tier 15 round trip shows one supplier | **PASS** | got {422R} |
| Routing by tier | D1-15 | Tier 15 round trip: no card without fares | **PASS** | empty=0 |
| Routing by tier | D3-15 | Tier 15 round trip: return list after choosing outbound | **PASS** | return 10 |
| Routing by tier | A-N6-15 | Tier 15 gets its own search result (not the merged tier's cache) | **BUG** | identical searchIds + cacheTimeStamp 1796020865239 |
| Routing by tier | B3 | Merged count ≥ each single supplier | **PASS** | M=145 T=145 R=145 |
| Routing by tier | B4 | Merged count ≤ TBO + Riya (merging actually removes duplicates) | **PASS** | sum=290 |
| Search ow-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 188 |
| Search ow-dom | A3 | Both suppliers present | **BUG** | {422R} |
| Search ow-dom | A4 | Merged cards exist (both suppliers on one card) | **BUG** | 0/188 |
| Search ow-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 911 fares |
| Search ow-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 188 cards |
| Search ow-dom | B2 | Card price = cheapest fare on the card | **PASS** | 188 cards |
| Search ow-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **NOT TESTED** | 0 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-dom | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-dom | B7 | All pages together = totalResults, no repeats | **PASS** | 188 vs 188 over 4 pages |
| Search ow-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-dom | PX2 | All fares in INR | **PASS** |  |
| Search ow-dom | C4 | fareType on every fare | **PASS** |  |
| Search ow-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 60 cards e.g. srch_5e39eb1c2a984a17a12d52a85401aa26 |
| Search ow-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search ow-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 7 groups, e.g. 6E6328 vs QP1112 |
| Search ow-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-dom | G10 | No "Riya" text | **PASS** |  |
| Search ow-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 20 cards on nearby airports: HDO>BOM×2, DXN>BOM×1, DEL>NMI×17 |
| Search ow-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **BUG** | total 188 vs 188 |
| Search ow-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 120,120,125,125,135,135 |
| Search ow-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **BUG** | total 188 vs 188 |
| Search ow-dom | FIL-airline | Airline filter "AIR INDIA" | **PASS** | total 79 of 188 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 79 · list shows 79 |
| Search ow-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 66 of 188 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 66 · list shows 66 |
| Search ow-dom | FIL-refundable | Refundable filter | **PASS** | total 187 of 188 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 187 · list shows 187 |
| Search ow-dom | FIL-price | Price range 6648–14628 | **PASS** | total 149 of 188 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-fareType | Fare type "null" (fares inside cards reduced) | **BUG** | total 188 of 188 · wrong cards 50 · merged cards kept 0 |
| Search ow-dom | FIL-combo | Airline "AIR INDIA" + Non-Stop together | **PASS** | total 27 of 188 · wrong cards 0 · merged cards kept 0 |
| Search ow-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 188 · flights 188 · equals cards counted once per supplier (counted before merge) |
| Search ow-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 4 vs 4 airlines |
| Search ow-dom | B5 | Airline filter names case-unique | **PASS** |  |
| ow-dom TBO | F0 | Supplier fare available | **NOT TESTED** | no fare |
| ow-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 6648 |
| ow-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 6648 × 1 = ₹6648.00 vs ₹6648 |
| ow-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-dom Riya | FR2 | One rule block per leg | **PASS** | 6E |
| ow-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **BUG** | Normal / R0IP |
| ow-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-dom Riya | FR7 | Rule titles name the route | **BUG** | "6E" |
| ow-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **BUG** | http 502 UPSTREAM_API_ERROR Something went wrong. Please try again. |
| Search ow-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 145 |
| Search ow-intl | A3 | Both suppliers present | **BUG** | {422R} |
| Search ow-intl | A4 | Merged cards exist (both suppliers on one card) | **BUG** | 0/145 |
| Search ow-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 484 fares |
| Search ow-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 145 cards |
| Search ow-intl | B2 | Card price = cheapest fare on the card | **PASS** | 145 cards |
| Search ow-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search ow-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **NOT TESTED** | 0 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search ow-intl | B6 | Cheapest first across all pages | **PASS** |  |
| Search ow-intl | B7 | All pages together = totalResults, no repeats | **PASS** | 145 vs 145 over 3 pages |
| Search ow-intl | B8 | Every fare total > 0 | **PASS** |  |
| Search ow-intl | PX1 | Fare breakdown adds up | **PASS** |  |
| Search ow-intl | PX2 | All fares in INR | **PASS** |  |
| Search ow-intl | C4 | fareType on every fare | **PASS** |  |
| Search ow-intl | E-dupfare | No identical fare listed twice inside a card | **BUG** | 5 cards e.g. srch_40bdcccfa3644fe5b2b7f34bdea14e25 |
| Search ow-intl | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search ow-intl | M-N1 | Same flight number at a different time stays a separate card | **PASS** | 1 flight numbers with ≥2 time variants, e.g. DEL2027-03-16T21:45-SIN2027-03-17T05:55>SIN2027-03-17T14:30-DXB2027-03-17T18:00 / DEL2027-03-16T21:45-SIN2027-03-17T05:55>SIN2027-03-18T14:30-DXB2027-03-18T18:00 |
| Search ow-intl | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **NOT TESTED** | no codeshare pair in inventory |
| Search ow-intl | M-N3 | Direct and connecting flights never merged together | **PASS** | both shapes present as separate cards |
| Search ow-intl | G10 | No "Riya" text | **PASS** |  |
| Search ow-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 35 cards on nearby airports: DEL>SHJ×19, DEL>AUH×5, DEL>XNB×9, DEL>RKT×2 |
| Search ow-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search ow-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **BUG** | total 145 vs 145 |
| Search ow-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 230,235,235,239,250,255 |
| Search ow-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **BUG** | total 145 vs 145 |
| Search ow-intl | FIL-airline | Airline filter "AIR INDIA" | **PASS** | total 26 of 145 · wrong cards 0 · merged cards kept 0 |
| Search ow-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 26 · list shows 26 |
| Search ow-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 10 of 145 · wrong cards 0 · merged cards kept 0 |
| Search ow-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 10 · list shows 10 |
| Search ow-intl | FIL-refundable | Refundable filter | **PASS** | total 81 of 145 · wrong cards 0 · merged cards kept 0 |
| Search ow-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 81 · list shows 81 |
| Search ow-intl | FIL-price | Price range 18086–160120 | **PASS** | total 142 of 145 · wrong cards 0 · merged cards kept 0 |
| Search ow-intl | FIL-fareType | Fare type "null" (fares inside cards reduced) | **BUG** | total 145 of 145 · wrong cards 50 · merged cards kept 0 |
| Search ow-intl | FIL-combo | Airline "AIR INDIA" + Non-Stop together | **PASS** | total 4 of 145 · wrong cards 0 · merged cards kept 0 |
| Search ow-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **PASS** | stops counts add to 145 · flights 145 · equals cards counted once per supplier (counted before merge) |
| Search ow-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search ow-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search ow-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 16 vs 16 airlines |
| Search ow-intl | B5 | Airline filter names case-unique | **PASS** |  |
| ow-intl TBO | F0 | Supplier fare available | **NOT TESTED** | no fare |
| ow-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 18086 |
| ow-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 18086 × 1 = ₹18086.00 vs ₹18086 |
| ow-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| ow-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| ow-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **CHECK** | supportsSeats false→true supportsMeals false→true supportsExtraBaggage false→true |
| ow-intl Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| ow-intl Riya | FR2 | One rule block per leg | **PASS** | 1A |
| ow-intl Riya | FR3 | Rules match the chosen fare (type or basis named) | **BUG** | ECOLITE / WDLIT3IA |
| ow-intl Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| ow-intl Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| ow-intl Riya | FR7 | Rule titles name the route | **BUG** | "1A" |
| ow-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| ow-intl Riya | P2 | Pricing total = search price | **PASS** | ₹18086 vs ₹18086 |
| ow-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| ow-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹18086 vs total ₹18086 |
| ow-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| ow-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| ow-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| ow-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| ow-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| ow-intl Riya | SEAT1 | Seat map HTTP 200 | **NOT TESTED** | http undefined   |
| Search rt-dom | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 188 · return 176 |
| Search rt-dom | A3 | Both suppliers present | **BUG** | {422R} |
| Search rt-dom | A3r | Both suppliers present on RETURN too | **BUG** | {422R} |
| Search rt-dom | A4 | Merged cards exist (both suppliers on one card) | **BUG** | 0/50 |
| Search rt-dom | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 508 fares |
| Search rt-dom | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-dom | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-dom | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-dom | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-dom | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **NOT TESTED** | 0 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-dom | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-dom | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 50 return 50 · overlap 0 |
| Search rt-dom | B8 | Every fare total > 0 | **PASS** |  |
| Search rt-dom | PX1 | Fare breakdown adds up | **PASS** |  |
| Search rt-dom | PX2 | All fares in INR | **PASS** |  |
| Search rt-dom | C4 | fareType on every fare | **PASS** |  |
| Search rt-dom | E-dupfare | No identical fare listed twice inside a card | **BUG** | 25 cards e.g. srch_9539e0e12547466c81748c532a3c33c2 |
| Search rt-dom | E-tie | Both suppliers same lowest price → card still shows that price | **NOT TESTED** | 0 tie cards |
| Search rt-dom | M-N1 | Same flight number at a different time stays a separate card | **NOT TESTED** | no such pair in inventory |
| Search rt-dom | M-N2 | Codeshare (same times, different flight numbers) stays as separate cards | **PASS** | 7 groups, e.g. 6E6328 vs QP1112 |
| Search rt-dom | M-N3 | Direct and connecting flights never merged together | **PASS** | only one shape on route |
| Search rt-dom | G10 | No "Riya" text | **PASS** |  |
| Search rt-dom | AP1 | Only DEL/BOM airports returned | **CHECK** | 26 cards on nearby airports: BOM>DXN×3, NMI>DEL×8, HDO>BOM×1, DXN>BOM×1, DEL>NMI×11, BOM>HDO×2 |
| Search rt-dom | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-dom | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **BUG** | total 188 vs 188 |
| Search rt-dom | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 120,120,125,125,135,135 |
| Search rt-dom | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **BUG** | total 188 vs 188 |
| Search rt-dom | FIL-airline | Airline filter "AIR INDIA" | **PASS** | total 79 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 79 · list shows 79 |
| Search rt-dom | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 66 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 66 · list shows 66 |
| Search rt-dom | FIL-refundable | Refundable filter | **PASS** | total 187 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 187 · list shows 187 |
| Search rt-dom | FIL-price | Price range 6648–14628 | **PASS** | total 149 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-fareType | Fare type "null" (fares inside cards reduced) | **BUG** | total 188 of 188 · wrong cards 50 · merged cards kept 0 |
| Search rt-dom | FIL-combo | Airline "AIR INDIA" + Non-Stop together | **PASS** | total 27 of 188 · wrong cards 0 · merged cards kept 0 |
| Search rt-dom | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-dom | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-dom | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-dom | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 4 vs 4 airlines |
| Search rt-dom | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-dom | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **PASS** | 1 selections |
| Search rt-dom | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-dom | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 422R→{422R} |
| Search rt-dom | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-dom | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-dom | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-dom | C12 | C6–C11 repeated for several fares on the merged card | **BUG** | 1 selections (422R Normal) |
| Search rt-dom | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **NOT TESTED** |  |
| Search rt-dom | D5 | Selection request: whole response single supplier (doc wording) | **PASS** | ONWARD still lists both suppliers after selection: 0/1 — confirm doc intent (RETURN-only is C8) |
| rt-dom TBO | F0 | Supplier fare available | **NOT TESTED** | no fare |
| rt-dom Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-dom Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 12776 |
| rt-dom Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 12776 × 1 = ₹12776.00 vs ₹12776 |
| rt-dom Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-dom Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-dom Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-dom Riya | FR1 | Fare rules returned with content | **PASS** | 1 block(s) |
| rt-dom Riya | FR2 | One rule block per leg | **BUG** | 6E |
| rt-dom Riya | FR3 | Rules match the chosen fare (type or basis named) | **BUG** | Normal / R0IP |
| rt-dom Riya | FR3b | Rules state cancellation / change charges | **PASS** |  |
| rt-dom Riya | FR4 | No "Riya" · no script content | **PASS** |  |
| rt-dom Riya | FR7 | Rule titles name the route | **BUG** | "6E" |
| rt-dom Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **BUG** | http 502 UPSTREAM_API_ERROR Something went wrong. Please try again. |
| Search rt-intl | S0 | HTTP 200 and progress COMPLETE | **PASS** | polls 1 · onward 77 · return 99 |
| Search rt-intl | A3 | Both suppliers present | **BUG** | {422R} |
| Search rt-intl | A3r | Both suppliers present on RETURN too | **BUG** | {422R} |
| Search rt-intl | A4 | Merged cards exist (both suppliers on one card) | **BUG** | 0/50 |
| Search rt-intl | A5 | Every fare has sourceCode 402T / 422R only | **PASS** | 589 fares |
| Search rt-intl | B1 | No duplicate flight cards (same flight on two cards) | **PASS** | 50 cards |
| Search rt-intl | B1r | No duplicate flight cards on RETURN | **PASS** |  |
| Search rt-intl | B2 | Card price = cheapest fare on the card | **PASS** | 100 cards |
| Search rt-intl | B12 | Card price equals a real selectable fare | **PASS** |  |
| Search rt-intl | E-1stop | Connecting (multi-segment) flights merge only when every leg matches | **NOT TESTED** | 0 merged multi-segment cards (all segments shared by both suppliers by construction) |
| Search rt-intl | B6 | Cheapest first across page 0 | **PASS** |  |
| Search rt-intl | B7 | Page 1 has no repeats from page 0 | **PASS** | page1 onward 27 return 49 · overlap 0 |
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
| Search rt-intl | AP1 | Only DEL/DXB airports returned | **CHECK** | 37 cards on nearby airports: DEL>AUH×3, DEL>XNB×6, DEL>RKT×1, DEL>FJR×2, HDO>DXB×1, AUH>DEL×7, DXB>DXN×1, XNB>DEL×8, FJR>DEL×2, SHJ>DEL×2, RKT>DEL×3, AUH>DXN×1 |
| Search rt-intl | SORT-stops-asc | sortby=stops,asc orders cards correctly | **PASS** | http 200 · first 0,0,0,0,0,0 |
| Search rt-intl | SORT-stops-asc-merge | Merge still applied with sortby=stops,asc | **BUG** | total 77 vs 77 |
| Search rt-intl | SORT-duration-asc | sortby=duration,asc orders cards correctly | **PASS** | http 200 · first 230,235,235,239,250,255 |
| Search rt-intl | SORT-duration-asc-merge | Merge still applied with sortby=duration,asc | **BUG** | total 77 vs 77 |
| Search rt-intl | FIL-airline | Airline filter "IndiGo Airlines" | **PASS** | total 13 of 77 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-airline-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 13 · list shows 13 |
| Search rt-intl | FIL-stops0 | Stops filter Non-Stop | **PASS** | total 11 of 77 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-stops0-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 11 · list shows 11 |
| Search rt-intl | FIL-refundable | Refundable filter | **PASS** | total 43 of 77 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-refundable-count | Filter-panel count = flights shown after filtering | **PASS** | panel says 43 · list shows 43 |
| Search rt-intl | FIL-price | Price range 33554–256784 | **PASS** | total 76 of 77 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-fareType | Fare type "null" (fares inside cards reduced) | **BUG** | total 77 of 77 · wrong cards 50 · merged cards kept 0 |
| Search rt-intl | FIL-combo | Airline "IndiGo Airlines" + Non-Stop together | **PASS** | total 3 of 77 · wrong cards 0 · merged cards kept 0 |
| Search rt-intl | FIL-panel | Filter-panel counts add up to the number of flights (after merge) | **NOT TESTED** | RT page 0 only |
| Search rt-intl | FIL-names | Airline names identical in the filter panel and on flight cards | **PASS** |  |
| Search rt-intl | FIL-priceEmpty | Price range ₹1–₹2 → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-priceInverted | Price range min > max → 4xx or empty, never 500 | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-unknownAirline | Unknown airline → empty list, not an error | **PASS** | http 200 · total 0  |
| Search rt-intl | FIL-facets | Filter facets stay full after a filter is applied | **PASS** | 15 vs 15 airlines |
| Search rt-intl | B5 | Airline filter names case-unique | **PASS** |  |
| Search rt-intl | C6 | Return list not empty after choosing outbound (every fare on the merged card) | **PASS** | 1 selections |
| Search rt-intl | C7 | Return list shrinks or stays (never grows) | **PASS** |  |
| Search rt-intl | C8 | Returns only from the chosen outbound supplier (mixed = fail) | **PASS** | 422R→{422R} |
| Search rt-intl | C9 | Return cards carry COMBINATION price | **PASS** |  |
| Search rt-intl | C10 | Combined price ≠ 2 × outbound fare | **PASS** |  |
| Search rt-intl | C11 | Combined price ≥ outbound fare | **PASS** |  |
| Search rt-intl | C12 | C6–C11 repeated for several fares on the merged card | **BUG** | 1 selections (422R NDC:-Economy Super Saver) |
| Search rt-intl | C15 | TBO outbound → TBO returns · Riya outbound → Riya returns | **NOT TESTED** |  |
| Search rt-intl | D5 | Selection request: whole response single supplier (doc wording) | **PASS** | ONWARD still lists both suppliers after selection: 0/1 — confirm doc intent (RETURN-only is C8) |
| rt-intl TBO | F0 | Supplier fare available | **NOT TESTED** | no fare |
| rt-intl Riya | D1 | Details HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | D2 | Details currency (TBO USD is expected) | **PASS** | INR 33554 |
| rt-intl Riya | D2b | Details total = search price (after currency conversion) | **PASS** | INR 33554 × 1 = ₹33554.00 vs ₹33554 |
| rt-intl Riya | D3 | Details = same flight as the card | **PASS** |  |
| rt-intl Riya | D3r | Details includes the return leg | **PASS** | 2 legs |
| rt-intl Riya | D4 | No negative amounts · no "Riya" | **PASS** |  |
| rt-intl Riya | D6 | Details and pricing agree on seat/meal/baggage support | **PASS** |  |
| rt-intl Riya | FR1 | Fare rules HTTP 200 | **BUG** | http 502 UPSTREAM_API_ERROR Something went wrong. Please try again. |
| rt-intl Riya | P1 | Pricing HTTP 200 with priceId + bookingContext | **PASS** | http 200   |
| rt-intl Riya | P2 | Pricing total = search price | **PASS** | ₹33555 vs ₹33554 |
| rt-intl Riya | P3 | Pricing breakdown adds up | **PASS** |  |
| rt-intl Riya | P4 | Passenger prices add up to the total | **PASS** | pax ₹33555 vs total ₹33555 |
| rt-intl Riya | P6 | INR, no negative amounts, gstBreakup array/omitted | **PASS** |  |
| rt-intl Riya | P8 | No "Riya" in pricing | **PASS** |  |
| rt-intl Riya | SSR1 | SSR HTTP 200 | **PASS** | http 200  |
| rt-intl Riya | SSR2 | Meal / baggage options listed | **PASS** |  |
| rt-intl Riya | SSR3 | SSR prices ≥ 0, INR, no "Riya" | **PASS** |  |
| rt-intl Riya | SEAT1 | Seat map HTTP 200 | **NOT TESTED** | http undefined   |
| Multi-passenger 2ADT+1CHD+1INF | MP1 | Search OK, both suppliers, merged cards | **BUG** | 189 cards · 0 merged on page 0 |
| Multi-passenger 2ADT+1CHD+1INF | MP2 | Card price = cheapest fare | **PASS** |  |
| Multi-passenger 2ADT+1CHD+1INF | MP3 | Group price is higher than the 1-adult price for the same flight | **PASS** | 20 flights compared |
| Multi-passenger 2ADT+1CHD+1INF | MP-402T | 402T pricing | **NOT TESTED** | no fare |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P1 | 422R pricing lists ADT, CHD, INF | **PASS** | ADT,ADT,CHD,INF |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P2 | 422R per-passenger prices add up to total (2×ADT + CHD + INF) | **PASS** | sum ₹22204 vs total ₹22204 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P3 | 422R pricing total = search price | **PASS** | ₹22204 vs ₹22204 |
| Multi-passenger 2ADT+1CHD+1INF | MP-422R-P4 | 422R infant cheaper than adult | **PASS** | INF ₹2260 · ADT ₹6648 |
| Business cabin | BZ1 | Only Business cabin returned | **PASS** | 116 cards · cabins {BUSINESS} |
| Business cabin | BZ2 | Merged cards in Business (both suppliers) | **CHECK** | {422R} · 0 merged |
| Business cabin | M-N4 | Same flight in Business and Economy never merged into one card | **PASS** |  |
| Business cabin | BZ3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Corporate fare | CO1 | Corporate search returns cards | **PASS** | 7 cards · categories {CORPORATE} · suppliers {422R} |
| Corporate fare | CO2 | Merged cards with corporate fares | **CHECK** | 0 merged |
| Corporate fare | CO3 | Card price = cheapest fare · no duplicate cards | **PASS** |  |
| Paging boundaries (ow-dom) | PG1 | Last page: short page, rest of the list | **PASS** | 38 cards |
| Paging boundaries (ow-dom) | PG2 | Page 9999 → empty list, HTTP 200, not an error | **PASS** | http 200 · 0 cards  |
| Paging boundaries (ow-dom) | PG3 | perpage=1 → exactly 1 card (cheapest) | **PASS** | http 200 · 1 cards |
| Paging boundaries (ow-dom) | PG-perpage0 | perpage=0 → 4xx | **CHECK** | http 200 188 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-perpageNeg | perpage=-1 → 4xx | **CHECK** | http 200 188 cards — treated as "return everything" (doc uses size=-1 for all); confirm 0 should do the same |
| Paging boundaries (ow-dom) | PG-abc | page=abc → 4xx | **PASS** | http 400 INVALID_PARAMETER |
| Paging boundaries (ow-dom) | PG4 | perpage=500 → capped or full list, never 500 | **PASS** | http 400 · 0 cards of 188 INVALID_PAGINATION |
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
| Negative & edge | details-comma-id | details: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7577336f9c7d4d1c856569253dd14404, |
| Negative & edge | fareRules-empty-ids | fareRules: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for fare rules. Please fix the listed errors and retry. |
| Negative & edge | fareRules-unknown-id | fareRules: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | fareRules-html-id | fareRules: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | fareRules-comma-id | fareRules: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7577336f9c7d4d1c856569253dd14404, |
| Negative & edge | pricing-empty-ids | pricing: empty selectedSearchIds → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-unknown-id | pricing: unknown searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_00000000000000000000000000000000 |
| Negative & edge | pricing-html-id | pricing: HTML searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: <script>alert(1)</script> |
| Negative & edge | pricing-comma-id | pricing: searchId with trailing comma → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7577336f9c7d4d1c856569253dd14404, |
| Negative & edge | pricing-ow-id-as-RT | pricing: one-way id sent as ROUND_TRIP → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-dup-id | pricing: same id twice → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | pricing-bad-journeyType | pricing: journeyType "ONEWAY" → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight pricing. Please fix the listed errors and retry. |
| Negative & edge | details-omit-journeyType | details: journeyType missing → 4xx | **PASS** | http 400 INVALID_REQUEST · Request validation failed. |
| Negative & edge | pricing-RT-onward-only | pricing: round trip with outbound id only → 4xx | **NOT TESTED** | not run |
| Negative & edge | pricing-RT-swapped-order | pricing: round trip ids in reverse order (return first) → 4xx | **NOT TESTED** | not run |
| Negative & edge | pricing-OW-with-return-id | pricing: return-leg id priced as one-way → 4xx | **NOT TESTED** | not run |
| Negative & edge | pricing-RT-two-onward-ids | pricing: two outbound ids as a round trip → 4xx | **NOT TESTED** | not run |
| Negative & edge | SEL-search-two-onward-ids | search: selection with two outbound ids → 4xx | **NOT TESTED** | not run |
| Negative & edge | SEL-search-return-id-as-onward | search: return id used as the outbound selection → 4xx | **NOT TESTED** | not run |
| Negative & edge | pricing-RT-mixed-TBO-onward-Riya-return | pricing: TBO outbound + Riya return → rejected | **NOT TESTED** | not run |
| Negative & edge | fareRules-RT-mixed-vendors | fareRules: TBO outbound + Riya return → rejected | **NOT TESTED** | not run |
| Negative & edge | details-RT-mixed-vendors | details: TBO outbound + Riya return → rejected | **NOT TESTED** | not run |
| Negative & edge | XTIER-details-merged-id-in-TBO-session | details: merged-tier id used in a TBO-only session → rejected | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7577336f9c7d4d1c856569253dd14404 |
| Negative & edge | XTIER-pricing-merged-id-in-Riya8-session | pricing: merged-tier id used in a Riya-only session → rejected | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_7577336f9c7d4d1c856569253dd14404 |
| Negative & edge | EXP-details-expired-id | details: expired searchId (from 2026-11-23) → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_627d7ab39fa34733b2bdd901d93b5268 |
| Negative & edge | EXP-pricing-expired-id | pricing: expired searchId → 4xx | **PASS** | http 404 SEARCH_ID_NOT_FOUND · No cached search context found for searchId: srch_627d7ab39fa34733b2bdd901d93b5268 |
| Negative & edge | EXP-ssr-expired-priceId | ssr: expired priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: price_dc01ae311c164259a0d212b06d1253e2 |
| Negative & edge | EXP-seatmap-expired-context | seatmap: expired bookingContext → 4xx | **NOT TESTED** | not run |
| Negative & edge | ssr-empty-priceId | ssr: empty priceId → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight SSR. Please fix the listed errors and retry. |
| Negative & edge | ssr-unknown-priceId | ssr: unknown priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: prc_does_not_exist_000 |
| Negative & edge | ssr-html-priceId | ssr: HTML priceId → 4xx | **PASS** | http 400 PRICE_ID_NOT_FOUND · No cached pricing context found for priceId: <b>x</b> |
| Negative & edge | ssr-omit-priceId | ssr: priceId missing → 4xx | **PASS** | http 400 VALIDATION_ERROR · Invalid request payload for flight SSR. Please fix the listed errors and retry. |
| Negative & edge | seatmap-omit-requestReference | seatmap: requestReference missing → 4xx | **NOT TESTED** | not run |
| Negative & edge | seatmap-garbage-requestReference | seatmap: garbage requestReference → 4xx | **NOT TESTED** | not run |
| Negative & edge | seatmap-empty-passengers | seatmap: empty passengers → 4xx | **NOT TESTED** | not run |
| Negative & edge | seatmap-html-name | seatmap: HTML in passenger name → 4xx | **NOT TESTED** | not run |
| Negative & edge | NO-500 | No negative case returned HTTP 5xx | **PASS** |  |
| Not run | E1-E3 | Supplier down / slow / both down | **NOT TESTED** | needs Dev fault injection |
| Not run | F1-F5 | Issue ticket, PNR, price at payment | **NOT TESTED** | no booking on preprod |
