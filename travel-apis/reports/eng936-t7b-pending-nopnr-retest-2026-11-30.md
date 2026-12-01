# ENG-936 T7b — Pending no-PNR cancel + CANCELLED (2026-11-30)

**Env:** `https://theta-api.travelvip.ai` · partner `vgm`  
**Probe:** `travel-apis/scripts/probe-theta-eng936-t7b-retest.js`  
**Expect (Chaitanya / Dev fix):** partner cancel attempt → supplier `CANCELLED` → **no** `Supplier Cancelled, No Refund` (`wallet.supplier_cancelled_no_request`)

| Step | Result |
|------|--------|
| Book `provider_no_response` | `BR1796030042218154` Pending · ₹4757 · no PNR on detail |
| Partner cancel | **422** `PNR_NOT_FOUND` |
| CANCELLED webhook | **200** · booking status **Cancelled** |
| Mattermost `critical-partner-alerts-dev` | **No** `Supplier Cancelled, No Refund` for this BR (checked through ~09:15 UTC+) |

## Verdict: **PASS** — extra Supplier Cancelled alert not observed

Same path that **failed** on 2026-11-27 (`BR1795774355501595` / `BR1795773938457174`).

### Caveat (race)

`critical-vendor-alerts-dev` / `flight-alerts-dev` still posted Riya **TrackStatus Confirmed** for `BR1796030042218154` at **09:14:13 UTC** (PNR `X468TB` / vendor `BX30HK0011`) ~6s after cancel `PNR_NOT_FOUND`. That is separate from the wallet Supplier Cancelled alert under test.

Raw: `travel-apis/reports/eng936-t7b-retest-2026-11-30.json`
