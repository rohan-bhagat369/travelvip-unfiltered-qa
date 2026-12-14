# ENG-902 gamma recheck — Stripe webhook — 2026-12-10 (~12:53 IST)

**Base:** `https://gamma-api.travelvip.ai`  
**Stripe endpoint:** `enabled` → `https://gamma-api.travelvip.ai/api/updatePaymentStatus`

## Result vs earlier blocker

| TC | Earlier | Now | Evidence |
|---|---|---|---|
| B2 webhook-only | Stuck Payment in progress | **PASS** | `BR1796887415575502` → **Failed** without app attach · Stripe `pending_webhooks=0` |
| B8 webhook retry | Invalid signature / NT | **PASS*** | Natural Stripe delivery Confirmed `BR1796887395828349`; event retry OK; attach → *Booking already processed*; no double book. *Manual forge with local whsec still Invalid signature (secret file ≠ endpoint secret — not needed for real Stripe delivery)* |
| B9 invalid signature | PASS on correct path | **PASS** | `POST /api/updatePaymentStatus` → HTTP 400 Invalid signature |
| B1 / B4 / B5 / B6 / B7 | PASS | **PASS** | unchanged |
| B3 webhook-first | NT | Still hard to force | Approx path only; B2 proves webhook books |

## Part B counts (this recheck)

| PASS | BUG | NOT TESTED |
|---:|---:|---:|
| 6 (+ B9/B8 via dedicated probe) | 0 | B3 (true webhook-first race) |

Logs: `gamma-partB-recheck-2026-12-10.log` · `b8-b9-recheck-2026-12-10.log`
