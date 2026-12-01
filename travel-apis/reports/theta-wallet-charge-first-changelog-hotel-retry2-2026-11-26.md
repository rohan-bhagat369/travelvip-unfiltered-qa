# Theta wallet charge-first changelog

- Ran: 2026-11-26T11:31:43.918Z
- Base: https://theta-api.travelvip.ai
- Partner: vgm · tier 10546901
- Summary: **5 PASS / 3 BUG / 2 NOT TESTED**

| Product | Case | Verdict | HTTP | Code | BR | Wallet Δ | Notes |
|---------|------|---------|------|------|----|----------|-------|
| hotel | F | PASS | 502 | WALLET_COMMIT_FAILED |  | -9671.98999999999 |  |
| hotel | C | BUG | 200 |  | BR1795692623213181 | -640.5 | Balance restored (±2) |
| hotel | H | PASS | 200 |  | BR1795692632112748 | -9459.48999999999 |  |
| hotel | A | BUG | 200 |  | BR1795692646842162 | 0 | Booking accepted / not wallet-fail |
| hotel | D | BUG | 200 |  | BR1795692661447560 | 0 | Charged (no refund) |
| hotel | G | PASS | 200 |  | BR1795692675811409 | -9685.01000000001 |  |
| hotel | I | PASS | 200 |  | BR1795692689335309 | -9459.48999999999 |  |
| hotel | J | PASS | 400 | BOOKING_NOT_CANCELLABLE | BR1795692646842162 | 0 |  |
| all | B | NOT TESTED |  |  |  |  | needs low-balance partner; not forced in this run |
| all | K | NOT TESTED |  |  |  |  | Blocked: vgm B2B is wallet-only; Card/Stripe is web path — need shop/Stripe or non-wallet partner |

DB + Mattermost checks were **NOT TESTED** from this runner — verify manually for Cases E/F/G/H/I alerts.
