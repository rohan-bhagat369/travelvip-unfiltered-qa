# ENG-936 wallet error/refund hardening

- Ran: 2026-11-30T10:00:35.041Z
- Base: `https://theta-api.travelvip.ai`
- Summary: PASS 13 · BUG 3 · NOT TESTED 2

| Product | Test | Header | Verdict | BR | Notes |
|---------|------|--------|---------|----|-------|
| flight | 2 | `provider_http_4xx` | **PASS** | — | TICKET_ISSUANCE_FAILED |
| flight | 3 | `provider_http_5xx` | **PASS** | BR1796032624478056 | pending |
| flight | 4 | `provider_exception` | **PASS** | BR1796032636757068 | PENDING |
| flight | 6 | `provider_reject,wallet_refund_record_fail` | **PASS** | — | TICKET_ISSUANCE_FAILED |
| flight | 5 | `` | **NOT TESTED** | — |  |
| flight | 1 | `` | **PASS** | BR1796032658387005 | pending |
| hotel | 2 | `provider_http_4xx` | **PASS** | BR1796032673787102 | FAILED |
| hotel | 3 | `provider_http_5xx` | **BUG** | BR1796032686540892 | Pending |
| hotel | 4 | `provider_exception` | **BUG** | BR1796032700559034 | Pending |
| hotel | 6 | `provider_reject,wallet_refund_record_fail` | **PASS** | BR1796032717621165 | FAILED |
| hotel | 5 | `provider_sync_confirmed` | **PASS** | BR1796032732731944 | Confirmed |
| hotel | 1 | `` | **PASS** | BR1796032745914161 | Pending |
| cab | 2 | `provider_http_4xx` | **BUG** | BR1796032763181165 | Failed |
| cab | 3 | `provider_http_5xx` | **PASS** | BR1796032778469237 | Pending |
| cab | 4 | `provider_exception` | **PASS** | BR1796032794185289 | PENDING |
| cab | 6 | `provider_reject,wallet_refund_record_fail` | **PASS** | BR1796032814840092 | Failed |
| cab | 5 | `` | **NOT TESTED** | — |  |
| cab | 1 | `` | **PASS** | BR1796032831980016 | Pending |
