# ENG-822 — Nova full retest (staging creds → Nova base)

**When:** 2026-11-26 ~17:20–17:30 IST  
**Node base:** `https://dev-nova-api.travelvip.ai`  
**Creds:** root `.env` api-staging partner `vgm` / tier `10546901` (not Postman nova-api_dev)  
**Compare legacy:** `https://canary-api.travelvip.ai` (same staging partner)  
**Task:** [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822) · Amaan (PHP→Node)

## Packs run

| Pack | Command | Result |
|------|---------|--------|
| Sanity | `nova-php-sanity-compare.mjs` | **7/7 both OK** · 1 shape note (`tripType` extra on Node hotel autocomplete) |
| Full payload (43) | `ALLOW_BOOK=1 nova-full-payload-compare.mjs` | **40 PASS · 1 WARN · 2 DIFF · 0 SKIP** |
| Live books | `nova-live-book-compare.mjs` | Hotel BR+Failed · Cab **Confirmed** · Flight 1st Pending → retry **Confirmed** |

## Auth

Native Node session **200** with staging `vgm` / `10546901` (no Canary JWT workaround).

## Full payload DIFFs / WARN

| Case | Canary | Node | Note |
|------|--------|------|------|
| `GET /v1/hotels/autocomplete` | 200 | 200 | **WARN** — Node adds `tripType` |
| `GET /v1/hotels/bookings/history` | 200 | **200** | Prior **500 fixed** |
| `GET …/cabs/booking/history` | **500** | **200** | DIFF — Node OK; Canary broken |
| `POST /v1/hotels/booking/request-action` | **404** | **401** | DIFF — auth envelope mismatch |

## Live books (Nova)

| Product | BR | Status | Notes |
|---------|----|--------|-------|
| Hotel | BR1795694125480271 | **Failed** | Finalize HTTP 200 (prior 500 fixed). Fail: `Agent balance is not sufficient for this booking.` (same on Canary) |
| Cab | BR1795694152851057 | **Confirmed** | Provider `TVIPWE261126172552BXIQ` |
| Flight #1 | BR1795694209673660 | **Pending** (still after long poll) | DEL–BOM 2026-12-21 · no Mattermost hit for this BR |
| Flight #2 (retry, different names+dates) | BR1795694347587583 | **Confirmed** | BOM–DEL 2026-12-24 · pax Aisha Verma |

## vs prior open bugs

| Bug | Was | Now |
|-----|-----|-----|
| NOVA-HTL-01 finalize 500 | open/fixed | **closed** — finalize 200 + BR |
| NOVA-HTL-02 history 500 | open/fixed | **closed** — history 200 |

## Evidence

- `other/_scratch/nova-php-sanity-report.json`
- `other/_scratch/NOVA-FULL-PAYLOAD-REPORT.md` / `.json`
- `other/_scratch/NOVA-LIVE-BOOK-REPORT.md` / `.json`
- `other/_scratch/nova-flight-retry.json`

## Ask / open

1. Hotel Confirmed blocked by **supplier agent balance** (env) — not a Node crash.  
2. Confirm intended HTTP for hotel `request-action` without auth (**401** Node vs **404** Canary).  
3. Flight BR1795694209673660 still **Pending** — retry Confirmed; worth checking stuck ticket path on Node.  
4. beta-shop UI + DB validation still **not covered** (per ENG-822 ask).
