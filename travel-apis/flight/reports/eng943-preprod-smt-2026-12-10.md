# ENG-943 — Airport search preprod SMT (API only) · 2026-12-10

**Preprod API:** `https://preprod-api.travelvip.ai`  
**Prod API (compare):** `https://api.travelvip.ai`  
**Partner:** SMT (`pid=smt`, key `palsgcvgscvvs`)  
**Auth:** guest `checkGuestLogin`  
**Endpoint:** `GET /api/airportServices/getAirportList`  
**Scope:** Steps 1–4 API. **Step 5 UI deferred** (no book).

Probe: `travel-apis/flight/scripts/probe-eng943-preprod-smt-2026-12-10.js`  
JSON: `travel-apis/flight/reports/eng943-preprod-smt-2026-12-10.json`

## Verdict

**Partial.** Step 1 counts match the brief on preprod. Most ranking / not-found cases PASS. Real bugs are wrong airports returned when the expected code is **not sold** (should be empty / “no airport found”), plus a few ranking misses, JSP `tripType`, and Parking geo.

## Step 1 — counts (preprod SMT)

| Picker | `type` / query | Prod brief | Preprod expected | Preprod live | Status |
|--------|----------------|----------:|-----------------:|-------------:|--------|
| Meet & Greet | `meetngreet` | 889 | 883 | **883** | PASS |
| Porter | `porter` | 416 | 414 | **414** | PASS |
| Duty Free | `dutyfree` | 182 | 179 | **179** | PASS |
| Parking | `airport_parking` | 284 | 282 | **282** | PASS |
| Companion | `airport_companion` | 615 | 610 | **610** | PASS |
| Lounge | `lounge` | 710 | 709 | **709** | PASS |
| Fast Track | `fasttrack` | 114 | 114 | **114** | PASS |
| Flight search | `servicetype=flightbooking` | 9,637 | 9,637 | **9,637** | PASS |
| Flight V2 | (no type) | — | — | 9,637 | INFO |
| JSP flexi-cancel | `fareType=flexi_cancel` + `tripType=domestic` | — | ~174 | **174** | PASS |

Note: calling the **same new path** on prod currently returns ~**9,662** for every `type` (filter not live on prod). Brief prod numbers are from **prod-shop** DevTools on the legacy picker. Lower preprod counts vs brief prod are **expected**.

## Step 2 / 3 / 4 — summary

| Area | Result |
|------|--------|
| Meet & Greet ranking (codes, cities, typos, old names, intl, alt names, sao paulo, scroll, special chars) | **PASS** (ayodhya empty = EXPECTED — not sold) |
| Companion / Lounge / Flight V1+V2 core ranking | Mostly **PASS** |
| Step 3 not-found IATA lists (TXL/BEY/… per picker) | **PASS** |
| Flight `railway` | **PASS** (no stations) |
| Lounge / Duty Free `PNQ` first | **PASS** |
| Porter `DEL` found | **PASS** |
| Airport card fields (code/name/city/country) | **PASS** |
| Geo empty list without coords | **PASS** |
| Geo Pune nearest on M&G / Flight / Lounge | **PASS** (PNQ-led) |

## Bugs (API) — report these

Per brief: if the airport is **not sold**, empty / “no airport found” is correct. **Bug = wrong airport shown first** (or error).

| ID | Where | Search | Actual | Why bug |
|----|-------|--------|--------|---------|
| ENG943-PP-01 | Porter / Duty Free / Parking | `goa` | **GOA** (Mele) first | GOI not in those catalogs → should be not found; Meet & Greet correctly returns **GOI** |
| ENG943-PP-02 | Parking | `del` / `DEL` | **LIS** (Lisbon) first | DEL not in Parking → should be not found |
| ENG943-PP-03 | Fast Track | `del` / `DEL` | **AGP** (Málaga) first | DEL not in FT → should be not found |
| ENG943-PP-04 | Fast Track | `bangalore` / `bengaluru` | **IXE** (Mangaluru) first | BLR not in FT → should be not found |
| ENG943-PP-05 | Fast Track | `london` | **LGW** first | LHR not in FT → should be not found |
| ENG943-PP-06 | Fast Track | `new york` | **NCL** first | JFK not in FT → should be not found |
| ENG943-PP-07 | Duty Free | `new york` | **LGA** first | JFK not in Duty Free → should be not found |
| ENG943-PP-08 | JSP (`tripType=domestic`) | `man` | **GOX** / GOI… | MAN not in India list → should be not found |
| ENG943-PP-09 | JSP (`tripType=domestic`) | `new york` | **DEL** first | JFK not domestic → should be not found |
| ENG943-PP-10 | Flight search | `tel aviv` | 23 unrelated (LWO…) | Should be not found (TLV hidden) |
| ENG943-PP-11 | Flight search | `doncaster` | 5 unrelated (LNS…) | Should be not found |
| ENG943-PP-12 | Parking | location Pune, empty | **ATL / HND / DFW…** first | Expected nearest India (PNQ / NMI / BOM) |
| ENG943-PP-13 | JSP API | `fareType=flexi_cancel` **without** `tripType=domestic` | totalResults **9,637** | With `tripType=domestic` → **174** India-only. Shop must send `tripType=domestic` or filter is skipped (same as canary BC-02) |

## Expected (not bugs)

- Preprod totals lower than prod brief (883 vs 889, etc.).
- Step 3 IATA “not found” lists when empty.
- Empty result when service not sold (e.g. M&G `ayodhya`, Duty Free `CCU`/`MAA`).

## Not tested this pass

- Step 5 shop UI → booking page (deferred).
- Live prod-shop DevTools recount (legacy `getAirportList` does not expose `totalResults` the same way).

## Probe counts (raw)

From automated matrix: **317 PASS / 18 BUG / 73 EXPECTED / 1 INFO** (409 rows). Several of the 18 raw BUG rows collapse into the 13 unique issues above (e.g. del upper+lower = one issue).
