# ENG-936 T7b — Pending no-PNR + CANCELLED alert (2026-11-27 ~15:42 IST)

**Env:** `https://theta-api.travelvip.ai` · partner `vgm`  
**Scenario:** same as yesterday `BR1795699539636345` — Pending, no PNR → cancel `PNR_NOT_FOUND` → supplier CANCELLED webhook  
**Expect (Dev fix):** **no** `Supplier Cancelled, No Refund`

| Step | Result |
|------|--------|
| Book `provider_no_response` | `BR1795774355501595` Pending · ₹1825 · no PNR |
| Partner cancel | **422** `PNR_NOT_FOUND` |
| CANCELLED webhook | **200** |
| Mattermost `critical-partner-alerts-dev` | **Still fired** `Supplier Cancelled, No Refund` · `wallet.supplier_cancelled_no_request` @ **15:42:40 IST** · Cancellation Request: **None** |

## Verdict: **FAIL** — fix not observed on theta

Same behaviour as yesterday Partial and the earlier 15:35 run (`BR1795773938457174`).
