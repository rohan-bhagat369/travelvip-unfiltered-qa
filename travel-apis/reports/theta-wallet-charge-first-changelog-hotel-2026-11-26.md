# Theta wallet charge-first changelog

- Ran: 2026-11-26T11:29:28.914Z
- Base: https://theta-api.travelvip.ai
- Partner: vgm · tier 10546901
- Summary: **1 PASS / 7 BUG / 3 NOT TESTED**

| Product | Case | Verdict | HTTP | Code | BR | Wallet Δ | Notes |
|---------|------|---------|------|------|----|----------|-------|
| hotel | E | PASS | 502 | WALLET_COMMIT_FAILED |  | 0 |  |
| hotel | F | BUG | 500 |  |  | 0 | WALLET_COMMIT_FAILED HTTP 502; Response is wallet commit failure (supplier not charged path) |
| hotel | C | BUG | 500 |  |  | 0 | Hotel FAILED / 400; refund.status SUCCESS + walletTransactionId |
| hotel | H | BUG | 500 |  |  | 0 | Booking continues normally; Wallet charged |
| hotel | A | BUG | 500 |  |  | 0 | Booking accepted / not wallet-fail |
| hotel | D | BUG | 500 |  |  | 0 | Stays PENDING (not FAILED); Charged (no refund) |
| hotel | G | BUG | 500 |  |  | 0 | refund.status FAILED; Still charged (not refunded) |
| hotel | I | BUG | 500 |  |  | 0 | refund.status FAILED; Still charged (not refunded) |
| hotel | J | NOT TESTED |  |  |  |  | no Case A BR to cancel |
| all | B | NOT TESTED |  |  |  |  | needs low-balance partner; not forced in this run |
| all | K | NOT TESTED |  |  |  |  | Blocked: vgm B2B is wallet-only; Card/Stripe is web path — need shop/Stripe or non-wallet partner |

DB + Mattermost checks were **NOT TESTED** from this runner — verify manually for Cases E/F/G/H/I alerts.
