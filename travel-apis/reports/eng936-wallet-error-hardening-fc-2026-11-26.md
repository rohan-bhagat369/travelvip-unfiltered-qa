# ENG-936 wallet error/refund hardening

- Ran: 2026-11-26T13:01:24.198Z
- Base: `https://theta-api.travelvip.ai`
- Summary: PASS 8 · BUG 2 · NOT TESTED 0

| Product | Test | Header | Verdict | BR | Notes |
|---------|------|--------|---------|----|-------|
| flight | 2 | `provider_http_4xx` | **PASS** | — | TICKET_ISSUANCE_FAILED |
| flight | 3 | `provider_http_5xx` | **PASS** | BR1795697968326510 | pending |
| flight | 4 | `provider_exception` | **PASS** | BR1795697979889573 | PENDING |
| flight | 6 | `provider_reject,wallet_refund_record_fail` | **BUG** | — | TICKET_ISSUANCE_FAILED |
| flight | 1 | `` | **PASS** | BR1795698000667077 | pending |
| cab | 2 | `provider_http_4xx` | **PASS** | BR1795698016102444 | Failed |
| cab | 3 | `provider_http_5xx` | **BUG** | BR1795698030831595 | Pending |
| cab | 4 | `provider_exception` | **PASS** | BR1795698045613003 | PENDING |
| cab | 6 | `provider_reject,wallet_refund_record_fail` | **PASS** | BR1795698064622157 | Failed |
| cab | 1 | `` | **PASS** | BR1795698079444851 | Pending |
