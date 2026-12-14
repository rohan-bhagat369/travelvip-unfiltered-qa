# Porter request flow — E2E test report (2026-12-14)

**Source:** Dev changelog / Porter request flow test guide + `porter_api.apidog.json` (B2B vgm) / `porter_web.apidog.json` (web smt)  
**API:** `https://api-staging.travelvip.ai` · partner **vgm** (B2B)  
**Nexus ops:** deferred (today’s BRs not visible on stage-/dev-nexus)  
**Evidence:** `other/_scratch/porter-b2b/`

## Bookings created (B2B)

| BR | Purpose |
|---|---|
| BR1797226416795653 | Flow1 approve-confirm (Nexus later) |
| BR1797226418353650 | Flow2 extra-pay (Nexus later) |
| BR1797226418481916 | Flow1b lower-price (Nexus later) |
| BR1797226418330325 | Flow1a confirm@150 (Nexus later) |
| BR1797226418270071 | Flow5 mark-failed (Nexus later) |
| BR1797226418254056 | Flow4 cancel-desk (Nexus later) |
| BR1797226417158342 | Flow3 Nexus reject (Nexus later) |
| BR1797226992717233 | cancel@150 retest |
| BR1797227007184811 | travelTime alias (flightTime=17:45 OK) |
| BR1797227007153114 | flightTime-only (stored null) |

## Results table

| Rule | How tested | Status | Actual |
|---|---|---|---|
| B2B airports `type=porter` | GET `/v1/airports/search?type=porter&q=delhi` | **PASS** | HTTP 200, DEL found |
| B2B porters list + detail | GET `/v1/porters` + detail | **PASS** | DEL T2 Departure ₹500 `ov1azph6i5f7ri` |
| Flow1.1 submit-request → Request Submitted | POST submit-request (wallet) | **PASS** | e.g. BR1797226416795653 |
| `flightTime` persisted | submit `flightTime=17:15` then GET booking | **BUG** | `details.flightTime=null` |
| `travelTime` alias | submit `travelTime=17:45` | **PASS** | stored as `17:45` |
| Both fields | submit both | **PARTIAL** | only `travelTime` wins (`18:45`); `flightTime` ignored |
| X1 book &lt; 24h refused | submit travelDate=today | **BUG** | accepted → Request Submitted |
| X2 bad `flightTime` 25:00 | submit | **BUG** | accepted → Request Submitted |
| X2 missing time | submit without time | **BUG** | accepted; flightTime null |
| X3 two passengers | submit 2 ADT | **BUG** | refused msg OK but HTTP 200, no `error.code` |
| noOfBags 100 | submit | **BUG** | refused msg OK but HTTP 200, no `error.code` |
| Bad flightNo `!!!` | submit | **PARTIAL** | accepted (no format check) |
| X7 idempotent X-Request-Id | repeat submit same id+body | **BUG** | second call did not return same BR |
| X8 same X-Request-Id different body | mutated body | **BUG** | accepted new booking (no DUPLICATE_REQUEST) |
| Cancel @150 | POST `/porters/cancel` (Apidog body) | **BUG** | HTTP **404** Page not found |
| create-extra-payment as wallet (2e) | POST create-extra-payment | **PASS** | 404 / not for wallet (guide: USE_FINALIZE_BOOKING) |
| finalize @150 | POST finalize-booking | **BUG** | refuses with msg but HTTP 200, no `error.code` |
| Generic `updateAirportServiceBooking` on porter | POST with porter BR | **BUG** | **200 Booking updated** — expected USE_PORTER_UPDATE_BOOKING |
| GET booking / status / history | read APIs | **PASS** | history + status OK |
| penalty-check | GET/POST variants | **BUG** | 404 |
| decline-extra-payment | POST paths | **PARTIAL** | 404 (endpoint missing or Nexus-only) |
| Nexus Flow1–5 ops | stage + dev nexus | **BLOCKED** | today’s BRs not on dashboard |
| Mattermost Porter alerts channel | `flight-alerts-dev` | **PASS** | all 5 alert types seen (prior smt BRs) |
| Web sendOtp (smt / alpha-web) | GET `delta-api` `/api/sendOtp` | **PASS** | Success |
| Web verifyOtp | OTP **4343** on `delta-api` (alpha-web path) | **PASS** | JWT returned; alpha-web login → `/home` as Chaitanya |
| Web OTP JWT on `/v1/porters` | Bearer OTP token + signing | **BUG** | `Missing pid in auth token` — OTP JWT has no `pid` |
| Web airports / porters / detail | staging + B2B pid-bearing session | **PASS** | BOM airportId=12 · product `hsjxkz0wujq5ob` |
| Web create-booking (card path) | POST `/v1/airportServices/porters/create-booking` | **BUG** | HTTP **404** on staging + delta (worked in Apidog 2026-12-03) |
| Web Stripe + `/porters/booking` | after create-booking PI | **NOT TESTED** | blocked by create-booking 404 |
| Web alpha-web Porter tile | click Porter Service after OTP | **PARTIAL** | redirects to membership `/membership/10565143` paywall |
| Web UI airport search w/ bad token | fasttracks search | **BUG** | HTTP 500 Invalid Token (should be 401) |

## Top bugs to file

1. **PORTER-01** Critical — `flightTime` ignored; only `travelTime` stored  
2. **PORTER-02** Critical — min 24h / invalid flightTime / missing time accepted  
3. **PORTER-03** High — `POST .../porters/cancel` → 404 on staging  
4. **PORTER-04** High — validation/finalize errors return HTTP 200 without `error.code`  
5. **PORTER-05** High — generic `updateAirportServiceBooking` updates porter BR (should USE_PORTER_UPDATE)  
6. **PORTER-06** Medium — idempotency X-Request-Id not enforced  
7. **PORTER-07** Medium — Nexus not showing api-staging porter BRs (env pairing)  
8. **PORTER-08** Critical — web `POST .../porters/create-booking` → 404 (card path dead)  
9. **PORTER-09** High — web OTP JWT missing `pid` → cannot call signed `/v1` product APIs

## Deferred (needs Nexus)

Flow1 approve/confirm, 1a/1b, Flow2 extra-pay (+2a–2f), Flow3 reject, Flow4 cancel desk, Flow5 mark failed / vendor cancel / refund retry, X9 dual approve, X11–X15 DB/audit checks.
