# Theta wallet charge-first changelog

- Ran: 2026-11-26T11:27:02.037Z
- Base: https://theta-api.travelvip.ai
- Partner: vgm · tier 10546901
- Summary: **19 PASS / 8 BUG / 2 NOT TESTED**

| Product | Case | Verdict | HTTP | Code | BR | Wallet Δ | Notes |
|---------|------|---------|------|------|----|----------|-------|
| flight | E | PASS | 502 | WALLET_COMMIT_FAILED |  | 0 |  |
| flight | F | PASS | 502 | WALLET_COMMIT_FAILED |  | -10393 |  |
| flight | C | PASS | 502 | TICKET_ISSUANCE_FAILED |  | 0 |  |
| flight | H | PASS | 200 |  | BR1795692133962947 | -10393 |  |
| flight | A | PASS | 200 |  | BR1795692156655946 | -10393 |  |
| flight | D | PASS | 200 |  | BR1795692183403042 | -10393 |  |
| flight | G | PASS | 502 | TICKET_ISSUANCE_FAILED |  | -10393 |  |
| flight | I | PASS | 502 | TICKET_ISSUANCE_FAILED |  | -10393 |  |
| flight | J | PASS | 200 |  | BR1795692156655946 | 0 |  |
| hotel | E | BUG |  |  |  |  | prepare+book |
| hotel | F | PASS | 502 | WALLET_COMMIT_FAILED |  | -9459.48999999999 |  |
| hotel | C | BUG |  |  |  |  | prepare+book |
| hotel | H | BUG |  |  |  |  | prepare+book |
| hotel | A | BUG | 200 |  | BR1795692249754541 | 0 | Booking accepted / not wallet-fail |
| hotel | D | BUG | 200 |  | BR1795692260845895 | 0 | Stays PENDING (not FAILED); Charged (no refund) |
| hotel | G | BUG | 200 |  | BR1795692249754541 | 0 | Failure response present; refund.status FAILED; Still charged (not refunded) |
| hotel | I | BUG | 500 |  |  | 0 | refund.status FAILED; Still charged (not refunded) |
| hotel | J | PASS | 400 | BOOKING_NOT_CANCELLABLE | BR1795692249754541 | 0 |  |
| cab | E | PASS | 502 | WALLET_COMMIT_FAILED |  | 0 |  |
| cab | F | PASS | 502 | WALLET_COMMIT_FAILED |  | -640.5 |  |
| cab | C | PASS | 200 |  | BR1795692321829561 | 0 |  |
| cab | H | PASS | 200 |  | BR1795692336360131 | -640.5 |  |
| cab | A | PASS | 200 |  | BR1795692356282663 | -640.5 |  |
| cab | D | BUG | 200 |  | BR1795692377911654 | -640.5 | Stays PENDING (not FAILED) |
| cab | G | PASS | 200 |  | BR1795692397681130 | -640.5 |  |
| cab | I | PASS | 200 |  | BR1795692412373638 | -640.5 |  |
| cab | J | PASS | 200 |  | BR1795692356282663 | 590.5 |  |
| all | B | NOT TESTED |  |  |  |  | needs low-balance partner; not forced in this run |
| all | K | NOT TESTED |  |  |  |  | Blocked: vgm B2B is wallet-only; Card/Stripe is web path — need shop/Stripe or non-wallet partner |

DB + Mattermost checks were **NOT TESTED** from this runner — verify manually for Cases E/F/G/H/I alerts.
