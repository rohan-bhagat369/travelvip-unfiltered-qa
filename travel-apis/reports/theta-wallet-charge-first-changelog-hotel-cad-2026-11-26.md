# Theta wallet charge-first changelog

- Ran: 2026-11-26T11:33:14.729Z
- Base: https://theta-api.travelvip.ai
- Partner: vgm · tier 10546901
- Summary: **1 PASS / 2 BUG / 2 NOT TESTED**

| Product | Case | Verdict | HTTP | Code | BR | Wallet Δ | Notes |
|---------|------|---------|------|------|----|----------|-------|
| hotel | C | PASS | 200 |  | BR1795692755406182 | 0 |  |
| hotel | A | BUG | 200 |  | BR1795692771616740 | -9671.98999999999 | Booking accepted / not wallet-fail |
| hotel | D | BUG | 200 |  | BR1795692787809411 | 0 | Charged (no refund) |
| all | B | NOT TESTED |  |  |  |  | needs low-balance partner; not forced in this run |
| all | K | NOT TESTED |  |  |  |  | Blocked: vgm B2B is wallet-only; Card/Stripe is web path — need shop/Stripe or non-wallet partner |

DB + Mattermost checks were **NOT TESTED** from this runner — verify manually for Cases E/F/G/H/I alerts.
