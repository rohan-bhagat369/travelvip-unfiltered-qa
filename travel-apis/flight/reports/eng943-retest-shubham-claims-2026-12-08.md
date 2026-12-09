# ENG-943 retest — Shubham claimed fixes (2026-12-08)

**Compared:** canary-api / canary-shop vs beta-api  
**Partners:** SMT + TVS  
**Evidence:** `eng943-claim-retest-2026-12-08.json`, recount `eng943-beta-vs-canary/` (count phase with updated canary params), live FlexiCancel UI network capture

## Claim vs result

| Claim | Result | Notes |
|---|---|---|
| **ENG943-BC-01 Parking** → 283 SMT / 278 TVS | **PASS** | Shop sends `type=airport_parking` (+ `servicetype`). Counts match beta exactly. |
| **ENG943-BC-02 JSP flexi-cancel** → India-only 170 | **FAIL (shop)** / **PASS (API only)** | API returns **170** when `fareType=flexi_cancel` **and** `tripType=domestic` (includes NMI, DXN). Live canary-shop FlexiCancel picker call omits `fareType` and `tripType` → full catalog **10,508**. UI still lists ATL/DXB/LHR; search `dxb` returns DXB. |
| **"abu dhabi" ranking** → AUH first | **PASS** | Flights SMT+TVS top1 = AUH |
| **Partner scoping** M&G 799, Porter 414/413, Duty Free 170, Companion 423 | **PASS** | Matches. TVS Porter has no DEL. LED gone from M&G. |
| **Invalid type** → "no data" | **PASS** | `type=garbage` → HTTP 200, `info=Data not found`, n=0 |
| ENG943-BC-03 / BC-04 / SY-IL-LB / page+3 / removed fields | Accepted as not issues / config | Not re-raised |
| ENG943-BC-05 / BC-06 | Still open, pre-existing on beta | Left open |

## Count phase (canary params aligned to shop / claimed filters)

| Service | SMT beta → canary | TVS beta → canary | Verdict |
|---|---|---|---|
| Parking (`type=airport_parking`) | 283 → **283** | 278 → **278** | PASS |
| Porter | 415 → 414 (−BEY) | 414 → 413 (−BEY) | PASS (expected hide) |
| Meet & Greet | 801 → 799 (−BEY,TLV) | same | PASS (expected hide) |
| Lounge / Fast Track | 507 / 75 identical | identical | PASS |
| Flights search | 9732 → 10508 (+stations, −SY/IL/LB) | same | Accepted per changelog |
| Flights v2 | 10508 identical | identical | PASS |
| JSP API (`fareType` + `tripType=domestic`) | 154 → **170** (+16) | 9732 → **170** | API OK; **shop still broken** |

## Live FlexiCancel shop evidence (canary-shop · pid=tvs)

Blank picker request (no India filter):

`GET /api/airportServices/getAirportList?...&page=0&perpage=20&latitude=…&longitude=…`  
→ no `fareType`, no `tripType`, no `servicetype`  
→ suggestions include **ATL, DXB, HND, LHR** after nearby India airports  

Search `dxb`:

`…&airport=dxb…` → **DXB** returned (international), despite UI copy “Indian domestic routes”.

Root cause: shop `AirportListComponent` calls `getAllAirports(..., fareType)` but live FlexiCancel path observed without those params; even with `fareType=flexi_cancel` alone the API still returns 10,512 — **`tripType=domestic` is required** and the shop never passes it (`getAllAirports` accepts `tripType` but no caller sets `'domestic'`).

## Bug status recommendation

| Bug | Action |
|---|---|
| ENG943-BC-01 | **fixed** (retest PASS) |
| ENG943-BC-02 | **open** — still FAIL on canary-shop FlexiCancel / JSP picker |
| ENG943-BC-03..06 | unchanged (accepted / pre-existing) |

## Booking E2E

See follow-up section / separate report — started after this compare.
