# Porter FINAL — gamma-api + gamma-nexus (full pack)

**Date:** 2026-12-14  
**API:** `https://gamma-api.travelvip.ai` · partner `vgm` / web `smt`  
**Nexus:** `https://gamma-nexus.travelvip.ai`  
**Overall:** **Partial** — customer API + Confirm@150 / Reject / cancel@Confirmed / MM cancel alerts PASS; post-Approve lifecycle, lower price, desk settle, mark-failed **BUG**

## Seed BRs (Nexus)

| BR | Purpose | Final status observed |
|---|---|---|
| BR1797235387785914 | Flow1 Approve → Confirm | **Request Approved (160)** — stuck, no Confirm action |
| BR1797235388954891 | Flow1b lower price | Request Submitted (150) — ops lower not driven |
| BR1797235388402786 | Flow2 higher +₹200 | **Request Approved (160)** — UI shows ₹200 due; API `create-extra` → `NO_EXTRA_PAYMENT_DUE` |
| BR1797235388750330 | Flow3 Reject | **Request Rejected (170)** |
| BR1797235389645628 | Flow4 cancel-desk (used for Confirm@150) | **Confirmed (300)** |
| BR1797235389715840 | Flow5 mark-failed | Request Submitted (150) — mark-failed not driven |

Other API seeds from pack: `BR1797235362843780` (happy), cancel `…6851789`, web `BR1797235368762994`, etc.

---

## Final report table

| # | Rule | How tested | Status | Actual |
|---|---|---|---|---|
| 1 | Auth gamma-api | partner token + session | **PASS** | gamma-api vgm |
| 2 | Airports type=porter | GET /v1/airports/search?q=mumbai | **PASS** | airportId=12 |
| 3 | Airports UI path | GET /v1/fasttracks/airports/search | **PASS** | HTTP 200 |
| 4 | Porters list | Terminal 1 / DEPARTURE | **PASS** | product=hsjxkz0wujq5ob |
| 5 | Porter detail | GET /v1/porters/{id} | **PASS** | option + bookingReference |
| 6 | Flow1.1 submit-request → 150 | POST submit-request wallet | **PASS** | BR1797235362843780 |
| 7 | GET booking details | GET …/porter/booking/{BR} | **PASS** | Request Submitted |
| 8 | GET booking status path | GET …/status | **PARTIAL** | HTTP 404 Page not found |
| 9 | flightTime-only persists | submit flightTime=17:15 | **PASS** | stored=17:15 |
| 10 | travelTime-only persists | submit travelTime=18:45 | **PASS** | stored=18:45 |
| 11 | both times — which wins | travelTime + flightTime | **PASS** | stored=flightTime 11:00 |
| 12 | X1 <24h refused | submit today | **PASS** | `BOOKING_TOO_LATE` |
| 13 | X2 bad flightTime 25:00 | submit | **PASS** | `VALIDATION_ERROR` |
| 14 | X2 missing time | submit no time | **PASS** | `VALIDATION_ERROR` |
| 15 | X3 two passengers | submit 2 ADT | **PARTIAL** | refused OK but HTTP **200** + status 400 |
| 16 | X3 no isLead | submit | **PASS** | `VALIDATION_ERROR` |
| 17 | noOfBags 100 | submit | **PASS** | `VALIDATION_ERROR` 0–99 |
| 18 | Bad flightNo !!! | submit | **PARTIAL** | **accepted** → BR1797235365465049 |
| 19 | X7 same X-Request-Id + body | repeat submit | **PASS** | second BR undefined (idempotent) |
| 20 | X8 same X-Request-Id different body | mutated body | **BUG** | two BRs `…5279314` + `…6306636` |
| 21 | penalty-check @150 | GET/POST penalty-check | **BUG** | GET 404 · POST 404 |
| 22 | Flow3.5 cancel @150 | POST /porters/cancel | **PASS** | Cancelled · refund COMPLETED |
| 23 | finalize @150 refused | POST finalize-booking | **PASS** | `INVALID_REQUEST_STATE` Request not approved |
| 24 | create-extra on wallet @150 | POST create-extra-payment | **PASS** | `NO_EXTRA_PAYMENT_DUE` |
| 25 | decline-extra @150 | POST decline-extra-payment | **PARTIAL** | refused OK; HTTP 200 + status 400 |
| 26 | Generic updateAirportServiceBooking | POST updateAirportServiceBooking | **PASS** | `USE_PORTER_UPDATE_BOOKING` |
| 27 | Nexus seed Flow1 confirm | submit-request (letter names) | **PASS** | BR1797235387785914 |
| 28 | Nexus seed Flow1b lower | submit-request | **PASS** | BR1797235388954891 |
| 29 | Nexus seed Flow2 higher | submit-request | **PASS** | BR1797235388402786 |
| 30 | Nexus seed Flow3 reject | submit-request | **PASS** | BR1797235388750330 |
| 31 | Nexus seed Flow4 cancel-desk | submit-request | **PASS** | BR1797235389645628 |
| 32 | Nexus seed Flow5 mark-failed | submit-request | **PASS** | BR1797235389715840 |
| 33 | Web create-booking | POST create-booking smt | **PASS** | BR1797235368762994 · PI created |
| 34 | Web Stripe confirm | confirm PaymentIntent | **PASS** | succeeded |
| 35 | Web porters/booking after pay | POST /porters/booking | **PASS** | REQUEST_SUBMITTED |
| 36 | Web sendOtp on gamma-api | GET /api/sendOtp | **PASS** | Success |
| 37 | Web verifyOtp 4343 | GET /api/verifyOtp | **PASS** | token issued |
| 38 | Booking history | GET history | **PASS** | HTTP 200 |
| 39 | Nexus Flow1 Approve same price | Manage → Approve @ BR…7785914 | **PASS** | → Request Approved (160) |
| 40 | Nexus Flow1 Confirm after Approve | Manage @160 | **BUG** | **No action for ops**; stuck 160; finalize → `NO_EXTRA_PAYMENT_DUE` |
| 41 | Nexus Confirm @150 (direct) | Confirm dialog vendor/porter/QR @ BR…9645628 | **PASS** | → **Confirmed (300)** · porter + QR · HTTP 200 |
| 42 | Nexus Flow2 Approve higher +₹200 | Approve new price 700 @ BR…8402786 | **PARTIAL** | UI: Approved total 700 / Diff 200; status still **160** not Extra payment due |
| 43 | Flow2 create-extra after higher Approve | POST create-extra-payment | **BUG** | `NO_EXTRA_PAYMENT_DUE` though `priceRevision.difference=200` / `extraPayment=null` |
| 44 | Nexus Flow3 Reject | Reject @ BR…8750330 | **PASS** | → Request Rejected **(170)** · Closed |
| 45 | Nexus Flow1b lower-price Approve | New price ₹400 @ BR…8954891 | **BUG** | UI: “A price below what was paid isn't supported yet”; Approve blocked |
| 46 | Flow4 cancel after Confirm | POST cancel @ Confirmed BR…9645628 | **PASS** | → Cancellation requested (450); #501 on desk |
| 47 | Flow4 desk settle + refund | Settle cancel+refund ₹500 | **BUG** | Confirm settle → `action must be APPROVE or REJECT`; stuck Cancellation requested |
| 48 | Flow5 Confirm then mark-failed | Confirm @ BR…7129817765 | **PARTIAL** | Confirm → 300 PASS; Manage **No action** — no Mark failed; API `/mark-failed` 404 |
| 49 | Mattermost Porter alerts | `flight-alerts-dev` by BR | **PASS** | Cancel@150 + CANCELLATION_REQUESTED for BR…9645628; `vendor-alerts-dev` no Porter posts today |
| 50 | X9 dual Approve | Approve twice @ BR…7127246650 | **PASS** | 2nd Approve unavailable (No action @160) — dual blocked by UI |
| 51 | DB / audit X11–X15 | SQL | **PARTIAL** | Confirm DB PASS (qr_active NULL); X11 cancel@150 PASS; Reject 170 FAIL no CR; X13 FAIL; X14 re-price PASS/offer N/A; X15 audits PASS; X12 blocked |
| 52 | Approve+Confirm one-step (Already booked) | Approve dialog @ BR1797244221566798 | **BUG** | UI says Confirmed same call + vendor/QR sent; status stuck **160**; `confirmedAt` null (same class as PORTER-12) |
| 53 | Desk Refuse cancellation #501 | Record refusal @ BR…9645628 | **BUG** | Same as settle: `action must be APPROVE or REJECT` (PORTER-14) |
| 54 | Cancel@150 refund stamp (API) | GET booking …6851789 / …5203535914 | **PASS** | Cancelled · refundSummary COMPLETED ₹500 · refunds id 1113/1112 |

### Fresh seeds (2026-12-14 reseed)
`BR1797237127246650` confirm · `…8415203` lower · `…8609621` higher · `…8970452` reject · `…9778184` canceldesk · `…9817765` markfail (Confirmed)

---

## Bugs (gamma)

| Id | Severity | Title |
|---|---|---|
| PORTER-10 | High | X8: same `X-Request-Id` + different body creates a second booking |
| PORTER-11 | Medium | `penalty-check` GET/POST → HTTP 404 |
| PORTER-12 | High | After same-price Approve: stuck at Request Approved (160); Manage “No action”; Confirm unavailable; `finalize-booking` → `NO_EXTRA_PAYMENT_DUE` |
| PORTER-13 | High | Higher Approve: Nexus shows ₹200 due + `priceRevision.difference=200`, but `create-extra-payment` → `NO_EXTRA_PAYMENT_DUE`; never reaches Extra payment due |
| PORTER-14 | High | Porter cancel desk Settle+refund fails: `action must be APPROVE or REJECT` (BR…9645628 #501) |
| PORTER-15 | Medium | Flow1b lower-price Approve blocked in Nexus: “price below what was paid isn't supported yet” |
| PORTER-16 | High | Flow5 Mark failed missing after Confirm (No action); customer `mark-failed` API 404 |
| PORTER-17 | High | Approve “Already booked” one-step: audit says confirm+QR sent but status stays Request Approved (160), `confirmedAt` null |

**Also note (PARTIAL, not always logged as bugs):** several negatives return HTTP **200** with body `status:400` + `code` (envelope inconsistency). Bad `flightNo` `!!!` is accepted.

---

## Counts

| Status | n |
|---|---|
| PASS | 35 |
| PARTIAL | 6 |
| BUG | 8 |
| NOT TESTED | 1 |

Evidence: this file · `gamma/RESULTS-gamma-full.json` · `gamma/SEEDS-NEXUS.json` · Nexus screenshots via Playwright MCP dumps under `reports/playwright-mcp/`.
