# Booking update webhook (`phpApiUrl`) — zenith

**Task:** [ENG-1108](https://tracker.travelvip.ai/tasks/ENG-1108)  
**Env:** `https://zenith-api.travelvip.ai` (gtx-ui-dev)  
**At:** 2026-12-08

## Verdict (webhook routing)

| Service | BR | Webhook hit | host | path | App/status | Result |
|---------|----|-------------|------|------|------------|--------|
| Fast Track | `BR1796725398650179` | 10:23:22 | `http://zenith-api.travelvip.ai` | `/api/airportServices/updateAirportServiceBooking` | CONFIRMED | **PASS** |
| Fast Track | `BR1796729669496691` | 11:34:33 | same | same | CONFIRMED | **PASS** |
| Fast Track | `BR1796729821629831` | 11:37:04 | same | same | CONFIRMED | **PASS** |
| eSIM | `BR1796729848223142` | 11:37:33 | same | `/api/airportServices/updateAirportServiceBooking` | CONFIRMED (COMMBITZ) | **PASS** |
| Hotel | `BR1796729864295760` | 11:37:46 | same | `/api/v1/hotels/updateHotelBooking` | Failed (webhook still delivered) | **PASS** |
| Cab | `BR1796730103640188` | 11:41:49 | same | `/api/airportServices/updateAirportServiceBooking` | CONFIRMED | **PASS** |
| Flight (DEL–PNQ) | `BR1796730327421066` | 11:46:09 | same | `/api/airportServices/updateAirportServiceBooking` | IN_PROGRESS | **PASS** |
| Lounge (HAK) | `BR1796730725454324` | 11:52:09 | same | `/api/airportServices/updateAirportServiceBooking` | CONFIRMED (DragonPass `MS20261208BM1YS4B`) | **PASS** |
| Attractions | — | — | — | — | — | **NOT TESTED** (no bookable slot) |
| Porter | — | — | — | — | — | **NOT TESTED** (no finalize path in pack) |

**Counts:** 8 PASS (webhook) · 0 BUG · 2 NOT TESTED (Attractions, Porter)

## Acceptance check

- [x] Outbound includes `phpApiUrl` = `https://zenith-api.travelvip.ai/api/` (seen on FT/Lounge CREATE)
- [x] Zenith receives booking status updates (`Booking update webhook hit`)
- [x] `host` = zenith domain (`http://` OK)
- [x] `path` identifies service (hotel uses dedicated path; FT/eSIM/Cab/Flight used generic airport-services update)
- [x] Status updates applied where supplier completed (FT/eSIM/Cab → Confirmed; Hotel Failed still got callback; Flight → In Progress)
- [ ] Full matrix Attractions / Porter / Lounge happy-path still open

## Grep used

```bash
cd deploy/php_projects/zenith-api
grep "Booking update webhook hit" var/logs/prod/airport_service/airport_service_booking-$(date +%F).log
```
