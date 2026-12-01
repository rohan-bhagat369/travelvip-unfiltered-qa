# Theta wallet charge-first changelog

- Ran: 2026-11-26T11:30:26.907Z
- Base: https://theta-api.travelvip.ai
- Partner: vgm · tier 10546901
- Summary: **1 PASS / 0 BUG / 2 NOT TESTED**

| Product | Case | Verdict | HTTP | Code | BR | Wallet Δ | Notes |
|---------|------|---------|------|------|----|----------|-------|
| cab | D | PASS | 200 |  | BR1795692618713405 | -10312.48999999999 |  |
| all | B | NOT TESTED |  |  |  |  | needs low-balance partner; not forced in this run |
| all | K | NOT TESTED |  |  |  |  | Blocked: vgm B2B is wallet-only; Card/Stripe is web path — need shop/Stripe or non-wallet partner |

DB + Mattermost checks were **NOT TESTED** from this runner — verify manually for Cases E/F/G/H/I alerts.
