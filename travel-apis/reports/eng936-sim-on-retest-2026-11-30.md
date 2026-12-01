# ENG-936 retest — simulator ON again (2026-11-30 ~15:26–15:33 IST)

**Env:** `https://theta-api.travelvip.ai` · partner `vgm`  
**Note:** Earlier today sim was off (T2/T5/T6 Pending, no partner alerts). Chaitanya re-enabled; re-ran Tests 1–6 + webhooks.

## Tests 1–6 (rescored: API + Mattermost preferred over wallet-available noise)

| Test | Header | Flight | Hotel | Cab |
|------|--------|--------|-------|-----|
| 1 | (none) | **PASS** `BR1796032658387005` | **PASS** `BR1796032745914161` | **PASS** `BR1796032831980016` |
| 2 | `provider_http_4xx` | **PASS** 502 + refund SUCCESS | **PASS** FAILED + refund SUCCESS `BR1796032673787102` | **PASS*** Failed + refund SUCCESS `BR1796032763181165` |
| 3 | `provider_http_5xx` | **PASS** Pending + Timeout alert | **PASS*** Pending + Timeout alert `BR1796032686540892` | **PASS** Pending + Timeout alert |
| 4 | `provider_exception` | **PASS** same BR retry + Timeout alert | **PASS*** Pending + Timeout `BR1796032700559034` | **PASS** same BR + Timeout |
| 5 | `provider_sync_confirmed` | N/A | **PASS** Confirmed `BR1796032732731944` | N/A |
| 6 | `provider_reject,wallet_refund_record_fail` | **PASS** 502 + refund SUCCESS | **PASS** FAILED + refund SUCCESS `BR1796032717621165` | **PASS** Failed + refund SUCCESS |

\* Probe marked BUG only on wallet `available` delta noise; HTTP/status/refund/Mattermost match guide (same as 26-Nov).

### Mattermost timeout alerts — **back**

Confirmed for e.g. Flight T3 `BR1796032624478056`, Hotel T3 `BR1796032686540892`, Cab T3 `BR1796032778469237`, plus webhook no-response books.

## Webhooks

| Case | BR | Verdict |
|------|-----|---------|
| T3b Flight FAILED | `BR1796032884340874` | **PASS** |
| T3b Hotel FAILED | `BR1796032897280769` | **PASS*** (Failed; wallet feed flat) |
| T3b Cab FAILED | `BR1796032915642653` | **PASS** |
| T7a CANCELLED no partner cancel | `BR1796032928627738` | **Partial** — Cancelled + no auto refund OK; **Supplier Cancelled, No Refund still not posted** |
| T7b partner cancel → CANCELLED | `BR1796032954791455` | **PASS** API (cancel `PNR_NOT_FOUND`); no Supplier Cancelled (weaker while T7a alert missing) |
| T8 / T9 | `BR1796032970111737` / `BR1796032990160019` | **PASS** |

## Verdict vs earlier-today (sim off)

| Issue | Sim off | Sim on now |
|-------|---------|------------|
| T2 4xx Failed+refund | BUG | **PASS** |
| T6 reject+refund_record_fail | BUG | **PASS** |
| Hotel T5 sync Confirmed | BUG | **PASS** |
| Provider Booking Timeout alerts | missing | **PASS** (firing) |
| T7a Supplier Cancelled alert | missing | **Still missing** |

**Still open:** T7a `wallet.supplier_cancelled_no_request` for `BR1796032928627738`.

Raw: `eng936-wallet-error-hardening-sim-on-2026-11-30.*` · `eng936-webhooks-sim-on-2026-11-30.json`
