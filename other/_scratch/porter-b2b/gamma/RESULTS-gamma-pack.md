# Porter gamma-api pack

Generated: 2026-12-14T08:00:09.475Z
API: https://gamma-api.travelvip.ai · Nexus: gamma-nexus

## BRs
- BR1797235201649716 (happy)
- BR1797235202693478 (flightTime-only)
- BR1797235202618928 (travelTime-only)
- BR1797235203535914 (for-cancel)
- BR1797235204345653 (create-booking, pi_3UmUAzEWyGwVPuvk01ilvjME)

| Rule | How tested | Status | Actual |
|---|---|---|---|
| Gamma auth | partner token + session on gamma-api | **PASS** | https://gamma-api.travelvip.ai |
| Airports type=porter | GET /v1/airports/search | **PASS** | airportId=12 |
| Porters list | Terminal 1/DEPARTURE | **PASS** | product=hsjxkz0wujq5ob |
| Porter detail | GET /v1/porters/hsjxkz0wujq5ob | **PASS** | option=980fdeeb-682f-418b-b658-26b5dfb9ece6 |
| submit-request happy | wallet | **PASS** | br=BR1797235201649716 {"status":"Request Submitted","statusCode":200,"bookingRefId":"BR1797235201649716","amountCharged":500,"currency":"INR","_meta":{"correlation_id":"0072f335-3d97 |
| flight/travel time stored | GET booking after submit flightTime+travelTime=16:00 | **PASS** | flight.time=16:00 details.flightTime=undefined |
| flightTime-only persists | submit flightTime=17:15 no travelTime | **PASS** | stored=17:15 |
| travelTime-only persists | submit travelTime=18:45 | **PASS** | stored=18:45 |
| X1 <24h refused | submit today | **PASS** | HTTP 200 br=- {"status":400,"code":"BOOKING_TOO_LATE","message":"Porter must be booked at least 24 hours before the flight time.","minHoursBeforeService":24,"_meta":{"correlation_id":"0072f335-3 |
| X2 bad flightTime 25:00 | submit | **PASS** | HTTP 200 br=- {"status":400,"code":"VALIDATION_ERROR","message":"Invalid flightTime \"25:00\". Expected a valid time in HH:mm (24-hour) format.","_meta":{"correlation_id":"00 |
| X3 two passengers refused | submit 2 ADT | **PARTIAL** | HTTP 200 code=VALIDATION_ERROR {"status":400,"code":"VALIDATION_ERROR","message":"Only one passenger is allowed per porter booking.","_meta":{"correlation_id":"0072f335-3d97-4583-a715-2c5ad7a |
| noOfBags 100 refused | submit | **PASS** | HTTP 200 {"status":400,"code":"VALIDATION_ERROR","message":"Invalid noOfBags. Expected a whole number between 0 and 99.","_meta":{"correlation_id":"0072f335-3d97-4583-a7 |
| Cancel @150 | POST /porters/cancel | **PASS** | cancel HTTP 200 booking=Cancelled {"statusCode":200,"bookingRefId":"BR1797235203535914","status":"Cancelled","refund":{"status":"COMPLETED","amount":500,"currency":"INR","des |
| Web create-booking | POST create-booking | **PASS** | HTTP 200 br=BR1797235204345653 pi=pi_3UmUAzEWyGwVPuvk01ilvjME |
| Stripe confirm | pi=pi_3UmUAzEWyGwVPuvk01ilvjME | **PASS** | HTTP 200 status=succeeded |
| porters/booking after pay | POST /porters/booking | **PASS** | HTTP 200 {"statusCode":200,"bookingReference":"BR1797235204345653","bookingStatus":"REQUEST_SUBMITTED","userStatus":"Request Submitted","result":"SUBMITTED","_meta":{"correlation_id":"0072f |
| Booking history | GET history | **PASS** | HTTP 200 |
