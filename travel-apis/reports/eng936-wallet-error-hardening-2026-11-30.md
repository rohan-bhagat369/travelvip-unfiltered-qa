# ENG-936 wallet error/refund hardening

- Ran: 2026-11-30T09:22:36.455Z
- Base: `https://theta-api.travelvip.ai`
- Summary: PASS 6 · BUG 7 · NOT TESTED 5

| Product | Test | Header | Verdict | BR | Notes |
|---------|------|--------|---------|----|-------|
| flight | 2 | `provider_http_4xx` | **NOT TESTED** | — | FLIGHT_VENDOR_DOWN: NO_FLIGHTS_FOUND |
| flight | 3 | `provider_http_5xx` | **NOT TESTED** | — | FLIGHT_VENDOR_DOWN: NO_FLIGHTS_FOUND |
| flight | 4 | `provider_exception` | **NOT TESTED** | — | FLIGHT_VENDOR_DOWN: NO_FLIGHTS_FOUND |
| flight | 6 | `provider_reject,wallet_refund_record_fail` | **BUG** | BR1796030338635071 | pending |
| flight | 5 | `` | **NOT TESTED** | — |  |
| flight | 1 | `` | **PASS** | BR1796030381246674 | pending |
| hotel | 2 | `provider_http_4xx` | **BUG** | BR1796030396611086 | Pending |
| hotel | 3 | `provider_http_5xx` | **PASS** | BR1796030410511028 | Pending |
| hotel | 4 | `provider_exception` | **BUG** | BR1796030424838223 | Pending |
| hotel | 6 | `provider_reject,wallet_refund_record_fail` | **BUG** | BR1796030441649882 | Pending |
| hotel | 5 | `provider_sync_confirmed` | **BUG** | BR1796030454452453 | Pending |
| hotel | 1 | `` | **PASS** | BR1796030467132726 | Pending |
| cab | 2 | `provider_http_4xx` | **BUG** | BR1796030485255504 | Pending |
| cab | 3 | `provider_http_5xx` | **PASS** | BR1796030501887200 | Pending |
| cab | 4 | `provider_exception` | **PASS** | BR1796030516491320 | Pending |
| cab | 6 | `provider_reject,wallet_refund_record_fail` | **BUG** | BR1796030535671997 | Pending |
| cab | 5 | `` | **NOT TESTED** | — |  |
| cab | 1 | `` | **PASS** | BR1796030552973514 | Pending |
