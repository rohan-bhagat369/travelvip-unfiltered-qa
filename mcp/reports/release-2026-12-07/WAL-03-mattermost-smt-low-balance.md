# WAL-03 — Mattermost low-balance alert (smt PROD)

**Case:** WAL-03 · Partner wallet low-balance alert raised  
**Result:** **PASS**  
**Checked:** 2026-12-09  
**Channel:** PROD | Critical Partner Alerts (`critical-partner-alerts-prod`)  
**Post id:** `be813rqegffb5dma6rgz53juar`  
**Posted:** 2026-12-07T18:38:49.436Z  
**Follow-up:** Atul @amaan (`g8n6dyosojfbdbjw7bbmnjuamc`, 18:40 UTC)

## Alert body

```
⚠️ Wallet Low Balance — wallet.low_balance
> PRODUCTION | Partner: TravelVIP (smt)

Currency            INR
Balance             8953202
Available Credit    396556
Credit Limit        1000000
Utilization %       60.34
Triggered On        balance
Recommended Action  Please Top up the wallet to avoid booking failures.
```

## Notes

- Event code `wallet.low_balance` confirmed on production for partner `smt`.
- Same-day DEV channel also had an smt low-balance post (2026-12-07 18:27 UTC).
