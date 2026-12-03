# ENG-943 — Airport search: canary-api (new) vs beta-api (current) — 2026-12-02

**Scope:** Parking · Porter · Meet & Greet · Lounge · Fast Track · Flights search · Flights v2 search · JSP flights search
**Partners:** SMT (beta-shop default) and TVS (canary-shop default) — both run on both envs.
**Method:** API level, same guest-auth hop as the shop. Beta uses the routes beta-shop calls (legacy `GET /api/getAirportList`, lounge/fasttrack `GET /api/airportServices/airport-services`). Canary uses the routes canary-shop calls (`GET /api/airportServices/getAirportList`).
**Booking flow:** NOT TESTED in this pass (deferred by request).
**Raw data:** `eng943-beta-vs-canary/` (`results.json`, `intent.json`, `composition.json`, `missing-on-canary-*.csv`, `extra-on-canary-*.csv`, `name-diffs-*.json`)
**Scripts:** `scripts/probe-eng943-beta-vs-canary.mjs`, `scripts/lib-eng943-compare.mjs`

## 1. Total airport count (unique IATA codes)

| Service | Beta SMT | Canary SMT | Beta TVS | Canary TVS | Verdict |
|---|---|---|---|---|---|
| Parking | 283 | **10,508** | 278 | **10,508** | **DIFF — canary ignores the parking filter** |
| Porter | 415 | 416 | 414 | 416 | OK (+1/+2, see §2) |
| Meet & Greet | 801 | 872 | 801 | 872 | OK, canary +71 net |
| Lounge | 507 | 507 | 507 | 507 | PASS (same set) |
| Fast Track | 75 | 75 | 75 | 75 | PASS (same set) |
| Flights search | 9,732 | 10,508 | 9,732 | 10,508 | DIFF (+801 railway stations/others, −25 SY/IL/LB) |
| Flights v2 search | 10,508 | 10,508 | 10,508 | 10,508 | PASS (identical on both envs) |
| JSP flights search | 154 | **10,508** | 9,732 | 10,508 | **DIFF — canary ignores `fareType=flexi_cancel`** |

Canary returns `totalResults=10512`; unique codes are 10,508 (4 duplicated codes — see §5).

**Partner scoping:** on canary the lists are identical for SMT and TVS in every service except Porter (TVS has DEL, SMT does not). Beta scoping is different: JSP SMT = 154 (India only), JSP TVS = 9,732 (global); Parking SMT 283 vs TVS 278. So on canary SMT is not "global vs TVS Indian": both return the same global list. If partner-based scoping is intended (SMT global / TVS India-only), canary does not implement it. Needs Shubham's confirmation.

## 2. Airports missing on either side

### Missing on canary (in beta, not in canary) — all are Syria / Israel / Lebanon

| Service | Count | Airports |
|---|---|---|
| Flights search (SMT and TVS) and JSP (TVS) | 25 each | BEV, BEY, DAM, DEZ, EIY, HFA, KAC, KSW, KYE, LTK, MIP, MTZ, PMS, RPN, SOR, TLV, VDA, VTM, YOT, ALP, ETM, ETH, GZA, SDV, SED |
| Meet & Greet | 2 | BEY, TLV |
| Porter | 1 | BEY |
| Parking, Lounge, Fast Track, Flights v2, JSP (SMT) | 0 | — |

All 28 distinct rows are SY/IL/LB, so there are **no unexplained missing airports**. Full lists: `missing-on-canary-<partner>-<service>.csv`.

### Extra on canary (in canary, not in beta)

| Service | Extra | Notes |
|---|---|---|
| Parking | 10,225 (SMT) / 10,230 (TVS) | The whole catalog, not parking airports |
| JSP | 10,354 (SMT) / 801 (TVS) | Same cause |
| Flights search | 801 | 798 are railway stations (e.g. SYG, ZFV, ZFZ), plus NMI and DXN, the new Navi Mumbai and Noida airports |
| Meet & Greet | 73 | Real airports, e.g. LED, STR, YEG |
| Porter | 2 (SMT), 3 (TVS) | TRV, PNH, and DEL on TVS only |

### Hidden-by-design check

| Rule | Result |
|---|---|
| Syria / Israel / Lebanon hidden | **PASS** in Parking, Porter, M&G, Flights, Flights v2, JSP (TLV, BEY, DAM return 0 on canary) |
| Lounge | **BUG**: `BEY` (Beirut, Lebanon) is still listed and searchable on canary (and on beta) |
| Railway stations hidden | **FAIL**: canary still returns **798 railway-station entries** in Flights, Flights v2, JSP and Parking (e.g. `SYG Shaoyang Railway Station`, `DHC Bremen HBF`, `ZPD Oldenburg Railway Station`). Beta's legacy flights search hides most of them (10 left). Flights v2 on beta already shows all 798. |
| Closed airports hidden | NOT VERIFIABLE: no entries carry "closed" in the name or in a status field. Needs a list from the dev. |

### Name / city differences on airports present on both sides

No difference in Lounge, Fast Track, Parking or Flights v2. Flights search 52, JSP 49, Meet & Greet 11, Porter 5. Canary uses cleaner names and a different city:

| Code | Beta | Canary |
|---|---|---|
| COK | Cochin International Airport · Angamali | Cochin International Airport · Kochi |
| PNQ | Pune Airport / Lohagaon Air Force Station | Pune Airport |
| GOI | Dabolim Airport, Goa · Vasco da Gama | Dabolim Airport · Dabolim |
| TRV | Trivandrum International Airport | Thiruvananthapuram International Airport |
| VTZ | Visakhapatnam Airport / INS Dega | Alluri Sitarama Raju International Airport |

## 3. Search results — common queries

102 queries per service per partner: codes, lowercase and padded codes, cities, countries, airport names, typos, prefixes, hidden-airport probes.

I judged each query against the airport the user meant (e.g. `mumbay` → BOM). I did not compare the lists blindly, because beta pads its results with noise.

| Service (SMT; TVS is the same) | Same rank | Canary better | Canary worse | Not offered by the service |
|---|---|---|---|---|
| Parking | 19 | 60 (beta returns nothing for most India cities) | 0 | 0 |
| Porter | 51 | 6 | 0 | 22 |
| Meet & Greet | 63 | 13 | 0 | 3 |
| Lounge | 41 | 8 | 0 | 30 |
| Fast Track | 10 | 3 | 0 | 66 |
| Flights search | 63 | 15 | **1** | 0 |
| Flights v2 | 79 (identical) | 0 | 0 | 0 |
| JSP | 36 | 6 + 37 beta-empty queries | 0 | 0 |

- **Typos:** canary is clearly better. Beta returns noise or nothing; canary gets `mumbay`, `chenai`, `hyderbad`, `kolkatta`, `ahmedabd`, `dubaii`, `londn`, `heathrw`, `frankfrt`, `punee`, `bangkk` right in the top results.
- **Codes:** beta does a fuzzy match, so `PNQ` returns `PNH`/`KZC` first and `AMD` returns `AMS`. Canary puts the exact code first.
- **Only worse case:** Flights search `abu dhabi` — canary ranks `AUH` third (after `ZVJ` and `AZI`). Beta had `AUH` first.
- **Not offered by the service** means the airport is in neither catalog (e.g. Fast Track has no Indian airports; Lounge has no DEL or MAA). Canary returns an empty list, while beta returns unrelated airports (`CCU` → Durgapur, `HYD` → Karachi). That is correct behaviour on canary, but the UI needs a clear "no results" state.
- **Flights search:** canary lists nearby airports first. `DEL` puts `DXN` (Noida) next, then `HRH`, `HSS`.
- **Result size:** page 0 returns `perpage + 3` entries because of the nearby airports (`perpage=5` gives 8). The page size is not exact.

## 4. Negative / edge cases

54 cases per service per partner, run on both envs: query edge cases, paging, auth, and scope params (`tripType`, `fareType`, `servicetype`, lat/long).

| Case | Beta | Canary | Verdict |
|---|---|---|---|
| `!@#$`, `<script>`, `../../etc/passwd`, `{{7*7}}`, `${7*7}` on Flights search | **HTTP 500** | 200 with empty or "Data not found" | **Canary fixed** (25 cases) |
| Script reflected in the response body | no | no | PASS |
| SQL-style input (`' OR 1=1 --`, `DROP TABLE`) | 200, no leak | 200, no leak | PASS |
| Unicode, emoji, 300-char string, null byte | 200 | 200 | PASS (some beta/canary result differences, no 5xx) |
| Invalid `page` or `perpage` (`abc`, `1.5`, empty, `0`, `-5`) | 200 "Data not found" | 200, silently falls back to defaults | **DIFF**: neither returns 4xx, canary coerces |
| `perpage=100000` | HTTP 200 | HTTP 200, returns the whole list in one page | no 5xx on either |
| No `Authorization`, no key, bad key, no `pid`, bad `pid` | same | same | PASS |
| **Bad Bearer token** | **HTTP 500** `Invalid Token 1` | **HTTP 500** | **BUG on both** (all 8 services, not caused by this change) |
| `tripType=domestic` on `lhr` | ignored (returns results) | returns 0 (domestic filter works) | canary better |
| `tripType=GARBAGE` | 200 | 200 | same |
| Invalid `servicetype` or `type` | 200 empty | 200 returns the full list (seen on Parking and Flights) | **DIFF**: canary falls back to the full catalog |
| `latitude` and `longitude` | ignored | nearby airports sorted first; invalid values ignored with no 5xx | PASS |
| Old routes (`/api/getAirportList`, `/airport-services`) on canary-api | — | still respond 200 | backwards compatible |
| New route on beta-api | responds 200 and matches canary | — | already deployed on beta |
| Page 0/1/2 repeated codes | none | none | PASS |

## 5. Data quality on canary (the same on beta Flights v2)

- **4 duplicate codes:** `BBA` (exact duplicate with entityId `AIRPORT-13`), `GBI`, `MDA` and `MZS` (new Indian airports share a code with an existing foreign airport).
- **Missing fields:** 2 entries have no `title` (`DPP`, `YR6`), 84 have no `city`, and 34 have no `country`.
- **Odd codes:** 11 non-IATA codes (`XS1`–`XS9` test airports, `PGKD`, `YR6`).
- **Wrong city and country:** `SYG Shaoyang Railway Station` is shown in "Norway, United States".

## 6. Summary of findings for Shubham

| # | Finding | Severity | Services |
|---|---|---|---|
| 1 | Parking list returns all 10,508 airports; beta returns 283/278. The `airport_parking` filter is ignored, and `type=parking` returns "Data not found". | High | Parking |
| 2 | JSP ignores `fareType=flexi_cancel`: 10,508 on canary vs 154 on beta (SMT). | Medium | JSP |
| 3 | 798 railway stations are still searchable. | Medium | Flights, Flights v2, JSP, Parking |
| 4 | `BEY` is still listed in Lounge. | Low | Lounge |
| 5 | Partner scoping is not applied: SMT and TVS return the same global list, and Porter differs only by DEL. | Needs confirmation | all |
| 6 | Duplicate codes, missing city/title/country, and test codes in the catalog. | Low | Flights v2, Flights, JSP, Parking |
| 7 | Invalid `page`, `perpage` or `servicetype` values are coerced to defaults instead of a 4xx. | Low | all |
| 8 | Bad Bearer token returns HTTP 500 on both envs. | Low | all |

**Positive:**
- SY/IL/LB are hidden in every service except Lounge.
- Flights search no longer returns 500 on special characters.
- Typo and code matching is better.
- `tripType` and nearby sort work.
- Lounge and Fast Track are identical to beta.

## 7. Not tested

- **Booking flow end to end** (deferred by request).
- Closed airports (no data to check against).
- UI rendering of the pickers (API only).

