# Porter WEB (smt) results

Generated: 2026-12-14T05:50:51.113Z
OTP host: https://delta-api.travelvip.ai · Product host: https://api-staging.travelvip.ai
BR: -

| Rule | How tested | Status | Actual |
|---|---|---|---|
| Web sendOtp | GET https://delta-api.travelvip.ai/api/sendOtp | **PASS** | cached prior send |
| Web verifyOtp | otp=4343 host=delta-api | **PASS** | token len=178 source=delta-api verifyOtp otp=4343 |
| Web OTP token on /v1/porters | Bearer OTP JWT + signing on staging | **BUG** | HTTP 401 {"status":401,"info":"Missing pid in auth token","_meta":{"correlation_id":"b1faecb8-44f9-4e1a-b8ea-0895b6129fbb"}} |
| Web product auth hop | B2B partner+session on api-staging (pid-bearing) | **PASS** | used for /v1 product calls |
| Web airports type=porter | GET /v1/airports/search?type=porter&q=mumbai | **PASS** | HTTP 200 airportId=12 |
| Web airport search (UI path) | GET /v1/fasttracks/airports/search?q=mumbai | **PASS** | HTTP 200 |
| Web porters list | airportId=12 Terminal 1/DEPARTURE | **PASS** | n=1 product=hsjxkz0wujq5ob |
| Web porter detail | GET /v1/porters/hsjxkz0wujq5ob | **PASS** | option=980fdeeb-682f-418b-b658-26b5dfb9ece6 hasBookingRef=true |
| Web offers PORTER | GET /api/airportServices/offers | **PARTIAL** | HTTP 404 |
| Web create-booking | POST `/v1/airportServices/porters/create-booking` | **BUG** | HTTP **404** Page not found (also on delta-api; Apidog had 200 on 2026-12-03) |
| Web Stripe confirm | depends on create-booking PI | **NOT TESTED** | blocked by create-booking 404 |
| Web booking history | GET history | **PASS** | HTTP 200 |
| Web X1 &lt;24h refused | create-booking today | **NOT TESTED** | endpoint 404 — cannot evaluate rule |
| Web alpha-web Porter UI | Porter Service tile after OTP login | **PARTIAL** | Redirects to membership/10565143 paywall |
