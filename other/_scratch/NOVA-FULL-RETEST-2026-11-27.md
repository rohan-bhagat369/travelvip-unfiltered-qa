# ENG-822 — Nova full retest (changelog B2B API scope)

**When:** 2026-11-27 ~11:50–12:00 IST  
**Node:** `https://dev-nova-api.travelvip.ai`  
**Creds:** api-staging `.env` `vgm` / tier `10546901`  
**Compare:** `https://canary-api.travelvip.ai`  
**Task:** [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822)

## Changelog scope retested (API)

Dev ask (2026-11-25): reverify B2B APIs on Nova for Hotel / Flight / Cab (+ DB separately with user).

| Pack | Result |
|------|--------|
| Sanity | **6/7 OK** · flight.search Node `NO_FLIGHTS_FOUND` on default date while Canary 200 once (inventory flake) |
| Full payload 43 | **36 PASS / 1 WARN / 2 DIFF / 4 SKIP** (flight chain skipped — seed search empty both sides) |
| Live books | Hotel Failed (agent balance) · Cab **Confirmed** · Flight #1 **Pending** · Flight retry **Confirmed** |

## Prior bugs retest

| Bug | Status | Evidence |
|-----|--------|----------|
| NOVA-HTL-01 finalize 500 | still **closed** | finalize 200 + BR |
| NOVA-HTL-02 history 500 | still **closed** | history 200 |
| NOVA-FLT-01 stuck Pending | **still open / reproduced** | new `BR1795760792486772` Pending; old `BR1795694209673660` still Pending; retry Confirmed |
| NOVA-HTL-03 request-action 401 vs 404 | **still open** | Canary 404 · Node 401 |
| Hotel agent balance | env / supplier | `BR1795760694447913` Failed same message |

## Live BRs (Nova today)

| Product | BR | Status |
|---------|----|--------|
| Hotel | BR1795760694447913 | **Failed** — Agent balance is not sufficient |
| Cab | BR1795760721521021 | **Confirmed** · provider `TVIPWE27112611552135FN` |
| Flight #1 | BR1795760792486772 | **Pending** (20 polls) DEL–BOM 2026-12-17 |
| Flight #2 retry | BR1795760892269697 | **Confirmed** BOM–DEL 2026-12-25 · Aisha Verma |

## Payload DIFFs (unchanged)

- Hotel autocomplete: Node adds `tripType` (WARN)
- Cab booking history: Canary **500** · Node **200**
- Hotel `request-action`: Canary **404** · Node **401**

## Not covered this run

- beta-shop UI  
- Fresh DB paste (user can reuse yesterday SQL with new BRs)

## Ask Dev

1. Fix / refund stuck Pending flights with wallet captured (`BR1795694209673660`, `BR1795760792486772`).  
2. Top up hotel supplier agent balance for Confirmed hotel books.  
3. Confirm hotel `request-action` intended code (401 vs 404) — ops only.
