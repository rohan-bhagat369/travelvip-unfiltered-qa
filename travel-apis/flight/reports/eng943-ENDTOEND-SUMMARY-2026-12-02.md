# ENG-943 — Airport search: canary (new) vs beta (current) — full test summary

**Date:** 2026-12-02 · **Tester:** Rohan (QA) · **Task:** ENG-943
**Compared:** canary-api / canary-shop (new) vs beta-api / beta-shop (current)
**Partners:** SMT (beta-shop default) and TVS (canary-shop default), both run on both envs
**Services:** Parking, Porter, Meet & Greet, Lounge, Fast Track, Flights search, Flights v2 search, JSP flights search

**Rule used to call something an issue:** only (a) something that works on beta and is missing or breaks on canary, or (b) an HTTP 5xx on bad input. Extra airports on canary, hidden airports, and better matching are differences for dev review, not issues.

---

## 1. Issues (worked on beta, breaks on canary)

| # | Service | Issue | Beta | Canary | Severity | Bug ID |
|---|---|---|---|---|---|---|
| 1 | Parking | Airport list ignores the parking filter (`servicetype=airport_parking`). Picker shows every airport, including ones with no parking product. | 283 (SMT) / 278 (TVS) | **10,508** | High | ENG943-BC-01 |
| 2 | JSP flights search | Airport list ignores `fareType=flexi_cancel`. Picker loses its scope. | 154 (SMT, India only) | **10,508** | Medium | ENG943-BC-02 |

Both bugs are one cause: canary `GET /api/airportServices/getAirportList` takes no filter for `servicetype=airport_parking` or `fareType`, and the shop sends no `type` for Parking.

### Also found, not caused by this change (log only)

| Finding | Detail | Bug ID |
|---|---|---|
| Invalid Bearer token returns HTTP 500 | `Invalid Token 1`, in all 8 services, on both beta and canary | ENG943-BC-06 |

### Dev to confirm (hide-rule and data, not raised as bugs)

| # | Question | Evidence |
|---|---|---|
| 1 | Railway stations are meant to be hidden. 798 are still returned on canary. | Flights, Flights v2, JSP, Parking (e.g. `SYG Shaoyang Railway Station`, `DHC Bremen HBF`). Beta Flights v2 returns them too. Beta legacy flights hides most. |
| 2 | `BEY` Beirut (Lebanon) is still listed and searchable in Lounge. | Lounge canary and beta. Hidden in the other 7 services. (ENG943-BC-04) |
| 3 | Closed airports: no field or name pattern to check against. | Need the closed list from dev. |
| 4 | Partner scoping: canary returns the same global list for SMT and TVS (except Porter: TVS also has DEL). | Beta scopes by partner: JSP SMT 154 vs TVS 9,732, Parking SMT 283 vs TVS 278. |
| 5 | Catalog data quality (ENG943-BC-05). | 4 duplicate codes (BBA, GBI, MDA, MZS), 2 airports with no title (DPP, YR6), 84 no city, 34 no country, 11 non-IATA codes (XS1-XS9, PGKD, YR6). Same on beta Flights v2. |
| 6 | Invalid `page` / `perpage` / `servicetype` silently reset to defaults instead of a 4xx. | Beta returns an empty result. |
| 7 | Page 0 returns `perpage + 3` entries because of the nearby airports. | `perpage=5` gives 8. |

---

## 2. Comparison per service

Counts are unique airport codes. Query results are SMT (TVS is the same unless noted). "Better" = canary finds the intended airport at a better rank than beta.

| Service | Count: beta → canary (SMT / TVS) | Missing on canary | Extra on canary | Queries (~100 per service) | Verdict |
|---|---|---|---|---|---|
| **Parking** | 283 → **10,508** / 278 → **10,508** | 0 | 10,225 / 10,230 (whole catalog) | same 19 · better 60 · worse 0 | **Issue #1** |
| **Porter** | 415 → 416 / 414 → 416 | 1 (BEY) | TRV, PNH; TVS also DEL | same 51 · better 6 · worse 0 · 22 not offered | OK |
| **Meet & Greet** | 801 → 872 / 801 → 872 | 2 (BEY, TLV) | 73 real airports (e.g. LED, STR, YEG) | same 63 · better 13 · worse 0 · 3 not offered | OK |
| **Lounge** | 507 → 507 / 507 → 507 | 0 | 0 | same 41 · better 8 · worse 0 · 30 not offered | PASS (same set); BEY still listed |
| **Fast Track** | 75 → 75 / 75 → 75 | 0 | 0 | same 10 · better 3 · worse 0 · 66 not offered | PASS (same set) |
| **Flights search** | 9,732 → 10,508 / same | 25 (SY/IL/LB) | 801 (798 railway stations, NMI, DXN) | same 63 · better 15 · worse 1 (`abu dhabi`: AUH #3, was #1) | OK, railway stations to confirm |
| **Flights v2 search** | 10,508 → 10,508 / same | 0 | 0 | same 79 · better 0 · worse 0 | PASS (identical on both envs) |
| **JSP flights search** | 154 → **10,508** / 9,732 → 10,508 | 0 (SMT) / 25 (TVS) | 10,354 (SMT) / 801 (TVS) | SMT: same 36 · better 43 · worse 0. TVS: same 63 · better 15 · worse 1 (`abu dhabi`) | **Issue #2** (SMT) |

**Missing on canary (all Syria / Israel / Lebanon, none unexplained):**
BEV, BEY, DAM, DEZ, EIY, HFA, KAC, KSW, KYE, LTK, MIP, MTZ, PMS, RPN, SOR, TLV, VDA, VTM, YOT, ALP, ETM, ETH, GZA, SDV, SED (25 in Flights search and TVS JSP) · BEY, TLV (Meet & Greet) · BEY (Porter).

**Search behaviour:**
- Codes: beta fuzzy-matches (`PNQ` returns `PNH` first, `AMD` returns `AMS`); canary puts the exact code first.
- Typos: canary finds `mumbay`, `chenai`, `hyderbad`, `kolkatta`, `ahmedabd`, `dubaii`, `londn`, `heathrw`, `frankfrt`, `punee`, `bangkk` where beta returns noise or nothing.
- "Not offered": the airport is in neither catalog (e.g. Fast Track has no Indian airports). Canary returns an empty list, beta returns unrelated airports. The shop needs a clear "no results" state.

**Negative / edge cases (54 per service per partner, both envs):**

| Case | Beta | Canary | Verdict |
|---|---|---|---|
| `!@#$`, `<script>`, `../../etc/passwd`, `{{7*7}}`, `${7*7}` on Flights search | HTTP 500 | 200 | Canary fixed (25 cases) |
| SQL-style input, unicode, emoji, 300-char string, null byte | 200, no leak | 200, no leak | PASS |
| Input reflected in response | no | no | PASS |
| Invalid `page`/`perpage` (`abc`, `0`, `-5`, empty) | 200, empty | 200, defaults | Differs, no 4xx either side |
| No auth, no key, bad key, no `pid`, bad `pid` | same | same | PASS |
| Bad Bearer token | **500** | **500** | Pre-existing on both |
| `tripType=domestic` on `lhr` | ignored | returns 0 (filter works) | Canary better |
| Invalid `servicetype` / `type` | 200 empty | 200 full list | Differs |
| `latitude` / `longitude` | ignored | nearby sorted first, invalid values ignored | PASS |
| Old routes on canary-api (`/api/getAirportList`, `/airport-services`) | n/a | still 200 | Backwards compatible |
| Page 0/1/2 repeated codes | none | none | PASS |

---

## 3. Removed fields: `aiportCodeCity`, `address`, `preOrderEnabled`, `tag`

Canary no longer sends any of the 4 fields, on every service including Duty Free. Beta still sends them. Checked by API, by reading the canary shop bundle, and by Playwright UI on both shops.

| Field | Beta API (DXB / DEL / BOM) | Canary API | What the canary UI does | UI result (beta vs canary) | Broken? |
|---|---|---|---|---|---|
| `aiportCodeCity` | `DXB - Dubai`, `DEL - New Delhi`, `BOM - Mumbai` | absent | Rebuilds it from the code only | Selected label and recent searches **identical** (`DEL - Indira Gandhi International Airport`) | No |
| `address` | `Dubai, Dubai, United Arab Emirates`, `New Delhi, Delhi, India` | absent | Builds "Airport Name, City, Country" | No address string rendered on the flights, JSP, Duty Free or home screens on either env. Home header shows name + city on both. | No (string format differs, not visible) |
| `preOrderEnabled` | DXB `0`, DEL `1`, BOM `1` | absent | Only read in the `selected_airport` analytics event | Duty Free (`/airport/dutyfree` → BOM → Terminal 2 Departure → detail) loads with % OFF discounts on both | No. Analytics value is now null |
| `tag` ("Local Offers") | DXB/AUH `Local Offers`, others `null` | absent | Chip only renders when `tag` is set and the picker has no `type` | Chip **not seen on either shop** in the flights picker (SMT, DXB) or JSP | No on screens checked. Canary can never show it — dev to confirm intended |

UI screens checked on both shops: flights picker (list rows, selected label, recent searches), JSP picker, Duty Free list and detail, canary home header.

---

## 4. What was tested, what was not

| Area | Status |
|---|---|
| Airport count, all 8 services, SMT + TVS | Tested |
| Missing / extra airports per service | Tested (lists below) |
| ~100 queries per service: codes, cities, countries, names, typos, prefixes, hidden-airport probes | Tested |
| 54 negative / edge cases per service | Tested |
| Removed fields: API, bundle read, UI on both shops | Tested |
| Closed airports hidden | Not verifiable (no data) |
| **Booking flow end to end** (search → select → review → pay → confirmation) | **NOT TESTED** (deferred) |
| Duty Free order placed and confirmation | NOT TESTED (booking flow) |
| Screens that render raw `address` | None found in the flows checked |

## 5. Bug register

| Bug ID | Title | Severity | Raised as issue |
|---|---|---|---|
| ENG943-BC-01 | Parking list ignores parking filter | High | Yes |
| ENG943-BC-02 | JSP list ignores `fareType=flexi_cancel` | Medium | Yes |
| ENG943-BC-03 | 798 railway stations still returned | Medium | Dev to confirm |
| ENG943-BC-04 | BEY still listed in Lounge | Low | Dev to confirm |
| ENG943-BC-05 | Catalog data quality | Low | Dev to confirm |
| ENG943-BC-06 | Bad Bearer token returns 500 (both envs) | Low | Pre-existing |

## 6. Evidence files (`travel-apis/flight/reports/`)

- `eng943-beta-vs-canary-2026-12-02.md` — first full comparison report
- `eng943-fields-impact-2026-12-02.md` — removed-fields report with UI results
- `eng943-beta-vs-canary/results.json` — every comparison row
- `eng943-beta-vs-canary/intent.json` — query results judged against the intended airport
- `eng943-beta-vs-canary/composition.json` — railway / SY-IL-LB / India counts per service and env
- `eng943-beta-vs-canary/missing-on-canary-<partner>-<service>.csv`
- `eng943-beta-vs-canary/extra-on-canary-<partner>-<service>.csv`
- `eng943-beta-vs-canary/name-diffs-<partner>-<service>.json`
- Scripts: `scripts/probe-eng943-beta-vs-canary.mjs`, `scripts/lib-eng943-compare.mjs`, `scripts/_eng943-intent.mjs`, `scripts/_eng943-composition.mjs`
- UI screenshots: `reports/playwright-mcp/`

