# ENG-943 preprod — geo + booking-page (API) · 2026-12-10

**Why earlier PP-01..13 "failed":** probe expected empty when airport not sold. Shubham: hidden airport must not appear; **similar matches OK**. PP-12 service pickers do not geo-sort. PP-13 is pending UI (`tripType=domestic`).

## Summary
| PASS | BUG | EXPECTED | INFO | NOT_TESTED | Total |
|---:|---:|---:|---:|---:|---:|
| 30 | 8 | 0 | 6 | 0 | 44 |

## Bugs
| # | Section | Rule | Actual |
|---:|---|---|---|
| 18 | book | Meet & Greet products | [{"path":"/api/airportServices/meetngreet","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/meetngreet","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/getMeetGreetList","status":404,"n":0,"info":"Page not found","noRecord":true}] |
| 20 | book | Porter products | [{"path":"/api/airportServices/porters","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/porters","status":404,"n":0,"info":"Page not found","noRecord":true}] |
| 22 | book | Duty Free products | [{"path":"/api/dutyfree/stores","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/getDutyFreeList","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/dutyFreeV2/getLocations","status":404,"n":0,"info":"Page not found","noRecord":true}] |
| 24 | book | Parking products | [{"path":"/api/airportServices/parking","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/parking","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/getParkingList","status":404,"n":0,"info":"Page not found","noRecord":true}] |
| 26 | book | Companion products | [{"path":"/api/airportServices/companion","status":404,"n":0,"info":"Page not found","noRecord":true},{"path":"/api/airportcompanion","status":404,"n":0,"info":"Page not found","noRecord":true}] |
| 36 | book-flight | Flights V1 search | no options on known search paths |
| 40 | book-flight | Flights V2 search | no options on known search paths |
| 44 | book-flight | JSP search | no options on known search paths |

Evidence: `travel-apis\flight\reports\eng943-preprod-geo-book-2026-12-10.json`