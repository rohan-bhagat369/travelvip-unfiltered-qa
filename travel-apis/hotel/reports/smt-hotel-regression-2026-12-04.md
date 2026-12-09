# SMT hotel regression — 2026-12-04T08:14:10.343Z

Base https://preprod-edge-api.travelvip.ai · pid=smt · stay 2026-12-17 → 2026-12-18

Score: PASS 58 · BUG 50 · NOT TESTED 14 · total 122

Cities resolved: Delhi=131679, Mumbai=133024, Jaipur=132201, Pune=133504, Dubai=32, Singapore=104057
Filter cities: Delhi + Dubai

## SMOKE

| # | Rule | How tested | Status |
|---|---|---|---|
| 1 | Autocomplete city q=Pune | GET /api/hotelbooking/search?q=Pune — Expected: HTTP 200, content[] incl. TBOCITY Pune · Actual: HTTP 200 content=20 tbocity=3 | PASS |
| 2 | Autocomplete hotel name q=Hilltop | GET /api/hotelbooking/search?q=Hilltop — Expected: HTTP 200, HOTEL hit with entityId · Actual: HTTP 200 hits=19 first=Hilltop entityId=3892790 | PASS |
| 3 | City search with pid=smt (Mumbai) | POST getHotelResults rt=compact type=TBOCITY entityId=from autocomplete — Expected: HTTP 200 availability after autocomplete city entityId · Actual: HTTP 200 total=17 len=5 requestId=yes | PASS |
| 4 | Spec listing URL still optional/404 | POST /api/hotels/v2/availability/listing — Expected: HTTP 200 or documented 404 (not 500) · Actual: HTTP 404 {"status":404,"info":"Page not found"} | PASS |

## LISTING

| # | Rule | How tested | Status |
|---|---|---|---|
| Delhi-S1 | Sort options advertised: price_ASC, price_DESC only (no star sort) | POST compact, read sorts[].key — Expected: exactly ['price_ASC','price_DESC'] · Actual: keys=["price_DESC","price_ASC","geodist_ASC"] | BUG |
| Delhi-S2 | sort=price_ASC non-decreasing finalPrice | POST compact ?sort=price_ASC — Expected: non-decreasing finalPrice · Actual: HTTP 200 fares=[3752.35,3950.21,4245.7,1678.75,2172.1] | BUG |
| Delhi-S3 | sort=price_DESC non-increasing finalPrice and different set vs S2 | POST compact ?sort=price_DESC — Expected: non-increasing finalPrice, different from ASC · Actual: HTTP 200 fares=[3752.35,3950.21,4245.7,1678.75,2172.1] sameSetAsAsc=true | BUG |
| Delhi-S4 | Unknown sort=rating_DESC ignored, HTTP 200 | POST compact ?sort=rating_DESC — Expected: HTTP 200 · Actual: HTTP 200 total=311 | PASS |
| Delhi-F1 | Star-rating facet present (5/4/3; no 1-2) | POST compact, read filters[Star Rating].facets — Expected: facets 5 Star, 4 Star, 3 Star · Actual: facets=["5 Star","4 Star","3 Star"] counts=[22,24,262] | PASS |
| Delhi-F2 | One facet value narrows totalResults to that count | POST compact fq.df_long_star_rating=["4"] — Expected: total=24 · Actual: HTTP 200 total=24 | PASS |
| Delhi-F3 | Multi-select fq uses ';' (4;5) | POST compact fq.df_long_star_rating=["4;5"] — Expected: total=46 (4+5) · Actual: HTTP 200 total=46 | PASS |
| Delhi-F4 | Facet counts survive a selection | fq 4★ response still lists star facets — Expected: star facet present with counts · Actual: facets=["4 Star:24"] | PASS |
| Delhi-F5 | Filter + price_ASC compose (fares ascending) | fq 4★ + ?sort=price_ASC — Expected: non-decreasing finalPrice within filtered set · Actual: HTTP 200 total=24 fares=[3357.5,8962.27,10631.52,6517.15,2270.59] | BUG |
| Delhi-F6 | Valueless/string fq ignored, full total | POST compact fq.df_long_star_rating="4" (string) — Expected: total=311 (unfiltered) · Actual: HTTP 200 total=311 | PASS |
| Delhi-P1 | Pages chain without gaps/repeats (offset 0,5,10) | POST compact offset/page 0/5/10 — Expected: distinct hotels, no repeats · Actual: counts=5/5/5 unique=15/15 | PASS |
| Delhi-P2 | Offset echoed (offset=7) | POST compact offset=7 — Expected: different slice than offset 0, same total · Actual: HTTP 200 total=311 len=5 | PASS |
| Delhi-P4 | limit=20 recomputes page count (size=20 on SMT) | POST compact ?size=20 — Expected: len=20 totalPages=16 · Actual: HTTP 200 len=20 totalPages=16 | PASS |
| Delhi-P5 | Last page last:true, fewer than limit | POST compact offset=310 — Expected: last=true · Actual: HTTP 200 last=false len=1 | BUG |
| Delhi-P6 | offset=9999 empty page, HTTP 200, not error | POST compact offset=9999 — Expected: HTTP 200 empty · Actual: HTTP 200 len=0 total=311 | PASS |
| Delhi-V1 | offset=-1 -> HTTP 400 VALIDATION_ERROR | POST compact offset=-1 — Expected: HTTP 400 + error.code · Actual: HTTP 200 total=311 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"Qotel Signature Lavish In… | BUG |
| Delhi-V2 | limit=0 -> HTTP 400 | POST compact limit=0 — Expected: HTTP 400 · Actual: HTTP 200 len=5 | BUG |
| Delhi-V3 | offset=abc -> HTTP 400 | POST compact offset=abc — Expected: HTTP 400 · Actual: HTTP 200 len=0 body={"type":"https://zalando.github.io/problem/constraint-violation","title":"Constraint Violation","status":400,"path":"/ap… | BUG |
| Delhi-OUTLIER | No totalAmount > 100x page median (vendor impossible rate) | base page finalPrice vs median — Expected: max <= 100x median (3752.35) · Actual: fares=[3752.35,3950.21,4245.7,1678.75,2172.1] median=3752.35 outliers=0 | PASS |
| Dubai-S1 | Sort options advertised: price_ASC, price_DESC only (no star sort) | POST compact, read sorts[].key — Expected: exactly ['price_ASC','price_DESC'] · Actual: keys=["price_DESC","price_ASC","geodist_ASC"] | BUG |
| Dubai-S2 | sort=price_ASC non-decreasing finalPrice | POST compact ?sort=price_ASC — Expected: non-decreasing finalPrice · Actual: HTTP 200 fares=[2891.81,5731.78,6489.5,4718.3,5731.78] | BUG |
| Dubai-S3 | sort=price_DESC non-increasing finalPrice and different set vs S2 | POST compact ?sort=price_DESC — Expected: non-increasing finalPrice, different from ASC · Actual: HTTP 200 fares=[2891.81,5731.78,6489.5,4718.3,5731.78] sameSetAsAsc=true | BUG |
| Dubai-S4 | Unknown sort=rating_DESC ignored, HTTP 200 | POST compact ?sort=rating_DESC — Expected: HTTP 200 · Actual: HTTP 200 total=261 | PASS |
| Dubai-F1 | Star-rating facet present (5/4/3; no 1-2) | POST compact, read filters[Star Rating].facets — Expected: facets 5 Star, 4 Star, 3 Star · Actual: facets=["5 Star","4 Star","3 Star"] counts=[142,35,84] | PASS |
| Dubai-F2 | One facet value narrows totalResults to that count | POST compact fq.df_long_star_rating=["4"] — Expected: total=35 · Actual: HTTP 200 total=35 | PASS |
| Dubai-F3 | Multi-select fq uses ';' (4;5) | POST compact fq.df_long_star_rating=["4;5"] — Expected: total=177 (4+5) · Actual: HTTP 200 total=177 | PASS |
| Dubai-F4 | Facet counts survive a selection | fq 4★ response still lists star facets — Expected: star facet present with counts · Actual: facets=["4 Star:35"] | PASS |
| Dubai-F5 | Filter + price_ASC compose (fares ascending) | fq 4★ + ?sort=price_ASC — Expected: non-decreasing finalPrice within filtered set · Actual: HTTP 200 total=178 fares=[18034.27,5983.2,5224.61,5983.2,5056.13] | BUG |
| Dubai-F6 | Valueless/string fq ignored, full total | POST compact fq.df_long_star_rating="4" (string) — Expected: total=261 (unfiltered) · Actual: HTTP 200 total=505 | BUG |
| Dubai-P1 | Pages chain without gaps/repeats (offset 0,5,10) | POST compact offset/page 0/5/10 — Expected: distinct hotels, no repeats · Actual: counts=5/5/5 unique=15/15 | PASS |
| Dubai-P2 | Offset echoed (offset=7) | POST compact offset=7 — Expected: different slice than offset 0, same total · Actual: HTTP 200 total=505 len=5 | PASS |
| Dubai-P4 | limit=20 recomputes page count (size=20 on SMT) | POST compact ?size=20 — Expected: len=20 totalPages=14 · Actual: HTTP 200 len=20 totalPages=26 | BUG |
| Dubai-P5 | Last page last:true, fewer than limit | POST compact offset=260 — Expected: last=true · Actual: HTTP 200 last=false len=5 | BUG |
| Dubai-P6 | offset=9999 empty page, HTTP 200, not error | POST compact offset=9999 — Expected: HTTP 200 empty · Actual: HTTP 200 len=0 total=505 | PASS |
| Dubai-V1 | offset=-1 -> HTTP 400 VALIDATION_ERROR | POST compact offset=-1 — Expected: HTTP 400 + error.code · Actual: HTTP 200 total=505 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"Al Maha Regency Hotel","i… | BUG |
| Dubai-V2 | limit=0 -> HTTP 400 | POST compact limit=0 — Expected: HTTP 400 · Actual: HTTP 200 len=5 | BUG |
| Dubai-V3 | offset=abc -> HTTP 400 | POST compact offset=abc — Expected: HTTP 400 · Actual: HTTP 200 len=0 body={"type":"https://zalando.github.io/problem/constraint-violation","title":"Constraint Violation","status":400,"path":"/ap… | BUG |
| Dubai-OUTLIER | No totalAmount > 100x page median (vendor impossible rate) | base page finalPrice vs median — Expected: max <= 100x median (5731.78) · Actual: fares=[2891.81,5731.78,6489.5,4718.3,5731.78] median=5731.78 outliers=0 | PASS |

## STARBOOK

| # | Rule | How tested | Status |
|---|---|---|---|
| Delhi-1 | 4★ filter + price ASC | fq 4★ + ?sort=price_ASC — Expected: HTTP 200 non-empty, fares ascending · Actual: HTTP 200 total=24 fares=[3357.5,8962.27,10631.52,6517.15] | BUG |
| Delhi-2 | 4★ + free-cancel compose narrows | fq 4★ + Reservation policy=Free cancellation — Expected: total <= 4★-only total · Actual: HTTP 200 total=19 | PASS |
| Dubai-1 | 4★ filter + price ASC | fq 4★ + ?sort=price_ASC — Expected: HTTP 200 non-empty, fares ascending · Actual: HTTP 200 total=178 fares=[18034.27,5983.2,5224.61,5983.2] | BUG |
| Dubai-2 | 4★ + free-cancel compose narrows | fq 4★ + Reservation policy=Free cancellation — Expected: total <= 4★-only total · Actual: HTTP 200 total=170 | PASS |
| Delhi-3 | 4★ filter + price DESC | fq 4★ + ?sort=price_DESC — Expected: HTTP 200 fares descending · Actual: HTTP 200 fares=[3357.5,8962.27,10631.52,6517.15] | BUG |
| Dubai-3 | 4★ filter + price DESC | fq 4★ + ?sort=price_DESC — Expected: HTTP 200 fares descending · Actual: HTTP 200 fares=[18034.27,5983.2,5224.61,5983.2] | BUG |

## CHAINBRAND

| # | Rule | How tested | Status |
|---|---|---|---|
| ALL-CB-B | Chain facet present | POST compact, read filters[].name — Expected: Chain facet present · Actual: facets=["Property Type","Free cancellation","Star Rating","Meal Type"] | NOT TESTED |
| ALL-CB-C | Chain filter apply + count | — no chain param to send — — Expected: — · Actual: not run: no chain facet | NOT TESTED |
| ALL-CB-NEG | Unknown/empty/comma/HTML chain negatives | — no chain param to send — — Expected: — · Actual: not run: no chain facet | NOT TESTED |

## CHAINBRANDVAL

| # | Rule | How tested | Status |
|---|---|---|---|
| ALL-CBV | Chain value spot-checks (optional) | — no chain param to send — — Expected: — · Actual: not run: no chain facet | NOT TESTED |

## UNAVAIL

| # | Rule | How tested | Status |
|---|---|---|---|
| H-UN1 | Sahara Star HOTEL+6ADT -> available:false, price:null (not old empty envelope) | POST rt=detailed Sahara Star adults=6 — Expected: available:false price:null · Actual: HTTP 200 content=none rooms=0 available=undefined price=null body={"roomsInfo":[],"hotelDetailMap":[]} | BUG |
| H-UN2 | Sahara Star HOTEL+1ADT still priced | POST rt=detailed Sahara Star adults=1 — Expected: rooms >0 with price · Actual: HTTP 200 rooms=19 price=16255.3 | PASS |
| H-UN3 | Sahara Star details has rooms when available | same detailed call, rooms[] — Expected: rooms present · Actual: rooms=19 | PASS |
| H-UN-Delhi | Per-city SRP fields + details (Delhi) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=20 allPriced=true; HTTP 200 rooms=6 hotel=Qotel Signature Lavish Inn Rajouri Garden | PASS |
| H-UN-Mumbai | Per-city SRP fields + details (Mumbai) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=488 allPriced=true; HTTP 200 rooms=5 hotel=Hotel Wego | PASS |
| H-UN-Jaipur | Per-city SRP fields + details (Jaipur) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=34 allPriced=true; HTTP 200 rooms=4 hotel=OYO Collection O 82503 Hotel Karma Inn | PASS |
| H-UN-Pune | Per-city SRP fields + details (Pune) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=21 allPriced=true; HTTP 200 rooms=4 hotel=FabHotel Galaxy Airport Inn | PASS |
| H-UN-Dubai | Per-city SRP fields + details (Dubai) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=29 allPriced=true; HTTP 200 rooms=7 hotel=Al Maha Regency Hotel | PASS |
| H-UN-Singapore | Per-city SRP fields + details (Singapore) | compact page0 + detailed on first hotel — Expected: SRP finalPrice present, details rooms · Actual: SRP total=29 allPriced=true; HTTP 200 rooms=11 hotel=Sandpiper Hotel | PASS |

## STARSRP

| # | Rule | How tested | Status |
|---|---|---|---|
| H-SS-Delhi | SRP starRating === Details starRating (Delhi) | compact Qotel Signature Lavish Inn Rajouri Garden + detailed — Expected: SRP star=3 · Actual: HTTP 200 SRP=3 Details=3 | PASS |
| H-SS-Dubai | SRP starRating === Details starRating (Dubai) | compact Al Maha Regency Hotel + detailed — Expected: SRP star=3 · Actual: HTTP 200 SRP=3 Details=3 | PASS |

## NEGPRICE

| # | Rule | How tested | Status |
|---|---|---|---|
| H-NP-City-Delhi-S | CITY SRP page0: all available hotels non-negative (Delhi) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=20 negs=0 | PASS |
| H-NP-City-Delhi-D1 | Details breakup non-negative (Delhi: Qotel Signature Lavish Inn Rajouri Garden) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=6 negs=0 | PASS |
| H-NP-City-Delhi-D2 | Details breakup non-negative (Delhi: Hotel Fortune Inn by ASPL) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=2 negs=0 | PASS |
| H-NP-City-Delhi-D3 | Details breakup non-negative (Delhi: Hotel Maya Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=2 negs=0 | PASS |
| H-NP-City-Mumbai-S | CITY SRP page0: all available hotels non-negative (Mumbai) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=488 negs=0 | PASS |
| H-NP-City-Mumbai-D1 | Details breakup non-negative (Mumbai: Hotel Wego) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=5 negs=0 | PASS |
| H-NP-City-Mumbai-D2 | Details breakup non-negative (Mumbai: a1 Hotel) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=1 negs=0 | PASS |
| H-NP-City-Mumbai-D3 | Details breakup non-negative (Mumbai: Hotel Yogi Broadway, Chembur) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=2 negs=0 | PASS |
| H-NP-City-Jaipur-S | CITY SRP page0: all available hotels non-negative (Jaipur) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=34 negs=0 | PASS |
| H-NP-City-Jaipur-D1 | Details breakup non-negative (Jaipur: OYO Collection O 82503 Hotel Karma Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=4 negs=0 | PASS |
| H-NP-City-Jaipur-D2 | Details breakup non-negative (Jaipur: FabHotel Tipsyy Inn Suites) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Jaipur-D3 | Details breakup non-negative (Jaipur: OYO 37188 Aishwarya Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Pune-S | CITY SRP page0: all available hotels non-negative (Pune) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=21 negs=0 | PASS |
| H-NP-City-Pune-D1 | Details breakup non-negative (Pune: FabHotel Galaxy Airport Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=4 negs=0 | PASS |
| H-NP-City-Pune-D2 | Details breakup non-negative (Pune: Fabhotel Stay Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Pune-D3 | Details breakup non-negative (Pune: Fabhotel Regent Inn) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Dubai-S | CITY SRP page0: all available hotels non-negative (Dubai) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=29 negs=0 | PASS |
| H-NP-City-Dubai-D1 | Details breakup non-negative (Dubai: Al Maha Regency Hotel) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=7 negs=0 | PASS |
| H-NP-City-Dubai-D2 | Details breakup non-negative (Dubai: Holiday Inn Express Dubai Jumeirah an IHG Hotel) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Dubai-D3 | Details breakup non-negative (Dubai: Holiday Inn Express Dubai Safa Park an IHG Hotel) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Singapore-S | CITY SRP page0: all available hotels non-negative (Singapore) | scan finalPrice + breakup fields on content[] — Expected: no field < 0 · Actual: HTTP 200 total=29 negs=0 | PASS |
| H-NP-City-Singapore-D1 | Details breakup non-negative (Singapore: Sandpiper Hotel) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=11 negs=0 | PASS |
| H-NP-City-Singapore-D2 | Details breakup non-negative (Singapore: CIQ HOTEL at Jalan Trus) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-City-Singapore-D3 | Details breakup non-negative (Singapore: Twin Galaxy Residences) | detailed scan price/tax/fee fields — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-Hilltop | Hilltop details non-negative (Hilltop) | detailed scan — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |
| H-NP-Towers Rotana | Towers Rotana details non-negative (Towers Rotana - Dubai) | detailed scan — Expected: no field < 0 · Actual: HTTP 200 rooms=0 negs=0 | NOT TESTED |

## VALIDATE

| # | Rule | How tested | Status |
|---|---|---|---|
| A1 | Search: DD-MM-YYYY checkin rejected 4xx + error.code, never 500 | POST compact mutate DD-MM-YYYY checkin — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"checkin":"Check-in date must be today or a future date"} | BUG |
| A2 | Search: slashes checkin rejected 4xx + error.code, never 500 | POST compact mutate slashes checkin — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"type":"https://www.jhipster.tech/problem/problem-with-message","title":"Bad Request","status":400,"detail":"… | BUG |
| A3 | Search: unpadded checkin rejected 4xx + error.code, never 500 | POST compact mutate unpadded checkin — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=11 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"FabHotel Galaxy… | BUG |
| A4 | Search: 2026-02-30 rejected 4xx + error.code, never 500 | POST compact mutate 2026-02-30 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"checkin":"Check-in date must be today or a future date","checkout":"Check-out date must be after check-in da… | BUG |
| A5 | Search: checkout before checkin rejected 4xx + error.code, never 500 | POST compact mutate checkout before checkin — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"checkout":"Check-out date must be after check-in date"} | BUG |
| A6 | Search: past checkin rejected 4xx + error.code, never 500 | POST compact mutate past checkin — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"checkin":"Check-in date must be today or a future date"} | BUG |
| A7 | Search: checkout >1 year rejected 4xx + error.code, never 500 | POST compact mutate checkout >1 year — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A8 | Search: adults "1" string rejected 4xx + error.code, never 500 | POST compact mutate adults "1" string — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=397 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"FabHotel Galaxy… | BUG |
| A9 | Search: adults 1.5 rejected 4xx + error.code, never 500 | POST compact mutate adults 1.5 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=397 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"FabHotel Galaxy… | BUG |
| A10 | Search: adults 0 rejected 4xx + error.code, never 500 | POST compact mutate adults 0 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A11 | Search: adults 7 rejected 4xx + error.code, never 500 | POST compact mutate adults 7 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A12 | Search: children decimal rejected 4xx + error.code, never 500 | POST compact mutate children decimal — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=397 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"FabHotel Galaxy… | BUG |
| A13 | Search: children 5 rejected 4xx + error.code, never 500 | POST compact mutate children 5 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A14 | Search: children without ages rejected 4xx + error.code, never 500 | POST compact mutate children without ages — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=8 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"Townhouse OAK R… | BUG |
| A15 | Search: ages length mismatch rejected 4xx + error.code, never 500 | POST compact mutate ages length mismatch — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=20 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"FabHotel Galaxy… | BUG |
| A16 | Search: age 18 rejected 4xx + error.code, never 500 | POST compact mutate age 18 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A17 | Search: ages as string rejected 4xx + error.code, never 500 | POST compact mutate ages as string — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"type":"https://www.jhipster.tech/problem/problem-with-message","title":"Bad Request","status":400,"detail":"… | BUG |
| A18 | Search: missing entityId rejected 4xx + error.code, never 500 | POST compact mutate missing entityId — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={"type":"https://www.jhipster.tech/problem/constraint-violation","title":"Method argument not valid","status":… | BUG |
| A19 | Search: nationality not 2-letter rejected 4xx + error.code, never 500 | POST compact mutate nationality not 2-letter — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A20 | Search: >6 rooms rejected 4xx + error.code, never 500 | POST compact mutate >6 rooms — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=12 body={"content":[{"metadata":[],"translation":[],"metadataMap":[],"type":"HOTEL_META_INFO","title":"Fabhotel Stay I… | BUG |
| A21 | Search: nationality "IN," no-500 rejected 4xx + error.code, never 500 | POST compact mutate nationality "IN," no-500 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| A22 | Search: entityId punctuation no-500 rejected 4xx + error.code, never 500 | POST compact mutate entityId punctuation no-500 — Expected: 4xx + error.code · Actual: HTTP 200 errCode=null total=undefined body={} | BUG |
| B1 | Details: bad date format rejected | POST rt=detailed checkin=17-12-2026 — Expected: 4xx + error.code · Actual: HTTP 200 rooms=0 body={"checkin":"Check-in date must be today or a future date","roomsInfo":[],"hotelDetailMap":[]} | BUG |

## RESPSCHEMA

| # | Rule | How tested | Status |
|---|---|---|---|
| AUTOCOMPLETE-SCHEMA | Autocomplete response schema | GET search?q=Pune — Expected: content[] + totals · Actual: HTTP 200 content=20 keys=content,pageable,filters,priceRange,priceRangeFilter,request,totalSearchResults,totalSearchPages | PASS |
| SEARCH-SCHEMA | City search response schema | POST rt=compact — Expected: content[] + request.requestId + filters + sorts + priceDetail.finalPrice · Actual: total=21 requestId=yes filters=4 sorts=3 finalPrice=1283.9 | PASS |
| DETAILS-SCHEMA | Hotel details response schema | POST rt=detailed — Expected: rooms[] + BookingCode each · Actual: HTTP 200 rooms=4 codes=4 | PASS |

## ENCRYPT

| # | Rule | How tested | Status |
|---|---|---|---|
| E1-RIYA | Details bookingCode has no RIYA leak | scan detailed BookingCodes — Expected: no RIYA · Actual: codes=4 hasRIYA=false | PASS |
| E1-TB | Details bookingCode encrypted (no !TB! plaintext vendor tag) | scan detailed BookingCodes — Expected: encrypted, no !TB! · Actual: sample=1139322!TB!RHK!TB!rh-fabhotel_galaxy_airport_inn!TB!h-f26dc32a-43e7-5c hasTB=true | BUG |
| E4 | Scan details JSON bookingCodes for RIYA vendor string | JSON.stringify(details) — Expected: no RIYA · Actual: no RIYA in details JSON | PASS |

## FLOW

| # | Rule | How tested | Status |
|---|---|---|---|
| F1 | getRoomDetails good code+requestId returns one room | GET getRoomDetails — Expected: HTTP 200, one room, price matches detailed · Actual: HTTP 200 rooms=1 price=1283.9 | PASS |
| F2 | getRoomDetails blank requestId rejected 4xx (no stack leak) | GET getRoomDetails requestId empty — Expected: 4xx, no stackTrace · Actual: HTTP 200 body={"cause":null,"stackTrace":[{"classLoaderName":null,"moduleName":null,"moduleVersion":null,"methodName":"prebook","fileName":"HotelCustomResource.java… | BUG |
| F3 | getRoomDetails wrong bookingCode rejected 4xx (no stack leak) | GET getRoomDetails bookingCode=bogus — Expected: 4xx, no stackTrace · Actual: HTTP 200 body={"cause":null,"stackTrace":[{"classLoaderName":null,"moduleName":null,"moduleVersion":null,"methodName":"prebook","fileName":"HotelCustomResource.java… | BUG |
| F4 | getRoomDetails blank bookingCode rejected 4xx, never 500 | GET getRoomDetails bookingCode empty — Expected: 4xx · Actual: HTTP 200 body={"type":"https://www.jhipster.tech/problem/constraint-violation","title":"Method argument not valid","status":400,"path":"/api/hotels/prebook","messag… | BUG |
