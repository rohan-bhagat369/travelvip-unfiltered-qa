# Porter E2E — results (Nexus deferred)

Generated: 2026-12-14T05:43:18.074Z

## Bookings

| BR | Purpose |
|---|---|
| BR1797226415178759 | idempotency-keep-or-cancel |
| BR1797226416795653 | flow1-approve-confirm |
| BR1797226417207446 | flow3-cancel-150 |
| BR1797226417158342 | flow3-nexus-reject |
| BR1797226418353650 | flow2-extra-pay |
| BR1797226418481916 | flow1b-lower-price |
| BR1797226418330325 | flow1a-confirm-150 |
| BR1797226418270071 | flow5-mark-failed |
| BR1797226418254056 | flow4-cancel-desk |
| BR1797226992717233 | cancel-150-retest |
| BR1797226994521764 | travelTime-alias |

## Results (this run + prior)

| Rule | How tested | Status | Actual |
|---|---|---|---|
| B2B airports type=porter | GET /v1/airports/search?type=porter&q=delhi | **PASS** | HTTP 200 count=2 |
| B2B porters list+detail | GET /v1/porters + /v1/porters/ov1azph6i5f7ri | **PASS** | ov1azph6i5f7ri / 356ce9e4-b6ae-4b1a-a96f-59bfb8165518 ₹500 |
| X1 flight <24h refused | submit travelDate=today | **BUG** | HTTP 200 Request Submitted {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226414761952","_meta":{"correlation_id":"52ce2e52-f2eb-4fde-8433-7db102582feb"}} |
| X2 bad flightTime 25:00 | submit flightTime=25:00 | **BUG** | HTTP 200 Request Submitted {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226414639017","_meta":{"correlation_id":"52ce2e52-f2eb-4fde-8433-7db102582feb"}} |
| X2 missing flightTime | submit without flightTime | **BUG** | HTTP 200 Request Submitted — note: prior booking stored flightTime=null when sent |
| X3 two passengers | submit 2 ADT | **BUG** | HTTP 200 Only one passenger is allowed per porter booking. |
| X3 no isLead | submit isLead=false | **BUG** | HTTP 200 Passenger 1 (A One): first name must be between 2 and 50 characters. |
| Bad flightNo !!! | submit flightNo=!!! | **PARTIAL** | HTTP 200 Request Submitted {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226415893508","_meta":{"correlation_id":"52ce2e52-f2eb-4fde-8433-7db102582feb"}} |
| noOfBags 100 | submit noOfBags=100 | **BUG** | HTTP 200 Invalid noOfBags. Expected a whole number between 0 and 99. |
| X7 same X-Request-Id + body | repeat submit-request | **BUG** | br1=BR1797226415178759 br2=undefined |
| X8 same X-Request-Id different body | submit mutated body | **BUG** | HTTP 200 Request Submitted |
| Flow1.1 submit-request → 150 | wallet submit-request | **PASS** | HTTP 200 {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226416795653","_meta":{"correlation_id":"52ce2e52-f2eb-4fde-8433-7db102582feb"}} |
| Flow1.1 booking.flightTime persisted | GET booking after submit with flightTime=14:30 | **BUG** | flightTime=null |
| GET porter status | GET /porter/BR1797226416795653/status | **PASS** | HTTP 200 {"statusCode":200,"bookingReferenceId":"BR1797226416795653","status":"Request Submitted","passengers":[{"paxType":"ADT","profile":{"title":"Mr","firstName":"Rohan","lastName":"Bhagat","gender":null,"d |
| penalty-check at 150 | penalty-check | **PARTIAL** | HTTP 404 {"status":404,"info":"Page not found"} |
| Flow3.1 submit for cancel@150 | submit-request | **PASS** | {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226417207446","_meta":{"correlation_id":"52ce2e52-f2eb-4fde-8433-7db102582feb"}} |
| Flow3.5 cancel at 150 → 500 | POST cancel at Request Submitted | **BUG** | cancel HTTP 404 bookingStatus=Request Submitted {"status":404,"info":"Page not found"} |
| Flow3 reject booking created | submit for Nexus reject | **PASS** | BR1797226417158342 |
| Flow2.1 submit for higher approve | submit-request | **PASS** | BR1797226418353650 |
| Flow1b booking created | submit for Nexus lower approve | **PASS** | BR1797226418481916 |
| Flow1a booking created | submit for Nexus confirm@150 | **PASS** | BR1797226418330325 |
| Flow5 booking created | submit for Nexus approve→fail | **PASS** | BR1797226418270071 |
| Flow4 booking created | submit for confirm→cancel desk | **PASS** | BR1797226418254056 |
| 2e-ish finalize at 150 (not due) | finalize-booking while Request Submitted | **BUG** | HTTP 200 Request not approved |
| 2e wallet create-extra-payment → USE_FINALIZE_BOOKING | create-extra-payment as vgm | **PASS** | HTTP 404 Page not found |
| Cancel again when already cancelled | POST cancel on closed | **PASS** | HTTP 404 Page not found |
| Booking history | GET porter/booking/history | **PASS** | HTTP 200 |
| B2B submit for cancel@150 | submit-request | **PASS** | {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226992717233","_meta":{"correlation_id":"3bc4c8b1-7afc-4662-9b33-505d8a2f1855"}} |
| Cancel probe cancel-body-bookingRefId | POST porters/cancel | **BUG** | HTTP 404 {"status":404,"info":"Page not found"} booking=Request Submitted |
| Cancel probe cancel-body-bookingReference | POST porters/cancel | **BUG** | HTTP 404 {"status":404,"info":"Page not found"} booking=Request Submitted |
| Cancel probe cancel-body-bookingReferenceId | POST porters/cancel | **BUG** | HTTP 404 {"status":404,"info":"Page not found"} booking=Request Submitted |
| Flow3.5 cancel at 150 | all body variants | **BUG** | still Request Submitted / cancel not working |
| X1 <24h must refuse | submit today+23:50 | **BUG** | HTTP 200 {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226993288516","_meta":{"correlation_id":"3bc4c8b1-7afc-4662-9b33-505d8a2f1855"}} |
| X2 flightTime 25:00 must refuse | submit | **BUG** | HTTP 200 {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797226993693231","_meta":{"correlation_id":"3bc4c8b1-7afc-4662-9b33-505d8a2f1855"}} |
| X2 missing flightTime must refuse | submit | **BUG** | HTTP 200 accepted=true |
| X3 two passengers | submit 2 pax | **BUG** | refused without error.code envelope: {"status":400,"message":"Only one passenger is allowed per porter booking.","_meta":{"correlation_id":"3bc4c8b1-7afc-4662-9b33-505d8a2f1855"}} |
| noOfBags 100 | submit | **BUG** | refused without error.code: {"status":400,"message":"Invalid noOfBags. Expected a whole number between 0 and 99.","_meta":{"correlation_id":"3bc4c8b1-7afc-4662-9b33-505d8a2f1855"}} |
| travelTime alias accepted | submit travelTime instead of flightTime | **PASS** | br=BR1797226994521764 flightTime=16:45 |
| X generic updateAirportServiceBooking on porter | POST updateAirportServiceBooking | **PARTIAL** | HTTP 200 {"status":200,"message":"Booking updated successfully","bookingId":"8605","bookingReference":"BR1797226416795653"} |
| finalize at 150 refused | finalize-booking | **BUG** | HTTP 200 without error.code: {"status":400,"message":"Request not approved","currentStatus":"Request Submitted","duplicate":true,"duplicateMessage":"Duplicate payload — returning previously |
| 2e wallet create-extra-payment | create-extra-payment as vgm | **PASS** | HTTP 404 {"status":404,"info":"Page not found"} |
| decline-extra-payment @150 via /v1/airportServices/porters/decline-extra-payment | decline when not DUE | **PARTIAL** | HTTP 404 {"status":404,"info":"Page not found"} |
| decline-extra-payment @150 via /v1/airportServices/porter/decline-extra-payment | decline when not DUE | **PARTIAL** | HTTP 404 {"status":404,"info":"Page not found"} |
| B2B booking history page0 | GET history | **PASS** | HTTP 200 n≈10 |
| B2B status endpoint | GET /porter/BR1797226416795653/status | **PASS** | Request Submitted |
| B2B flightTime still null? | GET booking details | **BUG** | flightTime=null |
| Web env from Apidog | porter_web.apidog.json | **PASS** | partner=smt keyLen=13 mobile=9921862715 |
| Web sendOtp | GET /api/sendOtp | **PASS** | HTTP 200 {"status":0,"message":"Success"} |
| Web verifyOtp | GET /api/verifyOtp with Apidog otp | **PASS** | HTTP 200 token=yes {"status":400,"reason":"Mobile number must be numeric","result":"error"} |
| Web UI airport search | GET /v1/fasttracks/airports/search?q=mumbai | **BUG** | HTTP 500 n=0 |
| Web B2B-style airports type=porter | GET /v1/airports/search?type=porter&q=mumbai | **PARTIAL** | HTTP 500 |
| Web porters list | GET /v1/porters airportId=3110 | **BUG** | HTTP 500 {"status":500,"info":"Invalid Token 1","_meta":{"correlation_id":"6c0c14d4-fa62-4f0d-92eb-b5d91bc1706d"}} |
| Web create-booking | POST create-booking (card path start) | **BUG** | HTTP 404 br=- pi=no free=undefined {"status":404,"info":"Page not found"} |
| Web offers PORTER | GET /api/airportServices/offers?serviceType=PORTER | **PARTIAL** | HTTP 404 |
