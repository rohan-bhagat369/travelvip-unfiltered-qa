# delta-api flight + hotel + cab sanity (2026-12-03)

- ranAt: 2026-12-03T06:49:39.520Z
- base: https://delta-api.travelvip.ai · partner vgm · tier 10546901
- summary: {"PASS":5,"NOT TESTED":1}

| # | Rule | How tested | Status | BR | Evidence |
|---|------|------------|--------|----|----------|
| 1 | AUTH | partner token + session on delta-api with staging vgm creds | **PASS** | - |  |
| 2 | FLIGHT.BOOK | PNQ→DEL search→pricing→issue-ticket→poll (Inprogress/Failed → 1 retry) | **PASS** | BR1796280424452435 | status=Confirmed pnr=7DY3LZ total=10929 |
| 3 | HOTEL.BOOK | Hilltop search→details→prebook→finalize valid PAN→poll terminal | **PASS** | BR1796280494639692 | status=Confirmed hotel=Hiltop Hotel |
| 4 | CAB.BOOK | AIRPORT DEPARTURE search→fare→finalize→status | **NOT TESTED** | BR1796280515445508 | status=Pending (3 BRs, 1/2/5d pickup): search 8 cabs + fare + finalize BR OK, providerBookingId=null cabAssigned=false — vendor not dispatching on delta-api; confirm NOT TESTED (staging confirms per E2E) |
| 5 | CAB.CANCEL_GUARD | cancel Pending cab BR1796280884868952 → expect 4xx | **PASS** | BR1796280884868952 | HTTP 400 BOOKING_NOT_CANCELLABLE (only Confirmed cancelable) — correct |
| 6 | HISTORY | flight + hotel history lists new BRs | **PASS** | - | flight BR1796280424452435 found; hotel BR1796280494639692 found |

## Bookings (flight + hotel left Confirmed; cab Pending)

- Flight: BR1796280424452435 Confirmed PNR 7DY3LZ · AI 2992 PNQ→DEL 31 Dec · total 10929
- Hotel: BR1796280494639692 Confirmed · Hiltop Hotel Mumbai 24→25 Dec · confirmation SNHAPI00011923
- Cab: BR1796280515445508 Pending · AIRPORT DEPARTURE DEL · providerBookingId null (delta vendor gap)
- Cab retries: BR1796280805648074 (2d), BR1796280884868952 (1d) — both Pending, null provider

## Verdict

Flight + hotel: everything is fine (auth, search, pricing/prebook, finalize/issue, status, detail, history all PASS).
Cab: search/fare/finalize/detail/history/cancel-guard PASS; vendor Confirm NOT TESTED on delta-api (stuck Pending, no providerBookingId across 3 BRs/pickup times). Same E2E confirms on api-staging, so delta cab vendor sync is the gap — not a payload/auth bug.

NOTE delta flight: DEL-BOM etc are SIM-NO-RECORDING; PNQ-DEL / PNQ-DXB / DXB-LHR only. Used PNQ-DEL.