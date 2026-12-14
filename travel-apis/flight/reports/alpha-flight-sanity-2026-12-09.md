# Alpha API flight booking sanity — 2026-12-09

**Base:** `https://alpha-api.travelvip.ai`  
**Creds:** staging `.env` (partner `vgm`, `TIER_ID=10546901`)  
**Tracker hub:** ENG-290 · booking evidence → QA-24

## Verdict

**Partial.** OW domestic book path works end-to-end (Confirmed). RT search/pricing on alpha is unreliable (inventory / incomplete search / `INVALID_SELECTION`). Cancel without PNR is rejected; cancel *with* PNR accepts as “Cancellation Requested” but status stayed `Confirmed` during short polls.

## Results

| # | Rule | How tested | Status |
|---|------|------------|--------|
| 1 | Partner auth + session | `POST /auth/partner/token` → `POST /v1/auth/session` with staging secrets | PASS |
| 2 | Airports lookup | `GET /v1/flights/airports?airport=DEL` → HTTP 200, hits in `result[]` | PASS |
| 3 | Airlines catalog | Smoke `GET /v1/flights/airlines?airline=AI` | PASS |
| 4 | citySearch | Smoke `GET /v1/flights/citySearch?q=Pune` | PASS |
| 5 | Correlation pin | Smoke CORR.1–2 across hops | PASS |
| 6 | OW search → pricing | DEL→BOM future date; `searchId` + `priceId` | PASS |
| 7 | OW issue-ticket → Confirmed | `POST /api/v2/flights/booking/issue-ticket` | PASS |
| 8 | Booking status / detail | Status Confirmed; PNR `8EMP7M` on itinerary | PASS |
| 9 | Cancel without PNR | v1 cancel → `VALIDATION_ERROR` pnr required (HTTP 200 duplicate cache) | PASS (correct reject) |
| 10 | Cancel with PNR | v1 cancel → Success / Cancellation Requested; status still Confirmed in ~24s polls | Partial |
| 11 | RT search BOM–BLR / DEL–BOM | Often `NO_FLIGHTS_FOUND` or search never completes (60 polls) | BUG |
| 12 | RT pricing BOM–GOI | searchIds returned → pricing `INVALID_SELECTION` | BUG |
| 13 | Smoke harness SMOKE.1 | Harness expects `content|airports|results`; alpha returns `result[]` (data present) | Harness mismatch (not product) |
| 14 | Smoke harness SMOKE.4 | Hardcoded travel date `2026-10-08` (past) → `VALIDATION_ERROR` | Harness mismatch (not product) |

## Live booking fixture

| Field | Value |
|-------|-------|
| BR | `BR1796808100963625` |
| Route | OW DEL → BOM (AI 887) |
| PNR | `8EMP7M` |
| Price | INR 7188 (base 5038 + tax 1800 + CF 350) |
| Issue | HTTP 200 → pending → **Confirmed** |
| Cancel | Requested with PNR; airline cancel in progress (`CANCELLATION_ALREADY_IN_PROGRESS` on v2 replay) |

## Commands

```powershell
$env:BASE_URL='https://alpha-api.travelvip.ai'
# auth + OW book
node travel-apis/flight/scripts/book-one-flight.js
# smoke
npm run flight:regression:smoke
# RT attempts (hung / failed)
node travel-apis/flight/scripts/book-rt-one.js
```

## Bugs logged

- **FLT-ALPHA-RT-01** — Round-trip search/pricing broken or inventory-empty on alpha (staging vgm creds).
