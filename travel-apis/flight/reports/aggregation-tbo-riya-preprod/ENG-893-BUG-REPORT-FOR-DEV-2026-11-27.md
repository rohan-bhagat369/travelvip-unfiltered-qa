# ENG-893 — Flight aggregation (TBO + Riya): bug report for dev

Environment: preprod (`https://preprod-api.travelvip.ai`), partner `vgm`. Tested 26–27 Nov 2026 on fresh routes and dates, so nothing came from the old cache. **No booking, ticket or cancel calls were made.**
Build under test: `feat/multi-vendor-aggregation` as described in your status doc. Four of the five commits were unit-tested only on your side, so this is their first preprod run.

**Bottom line:** the filter-count, airline-name, per-passenger-price, logo, `legId` (pricing) and `fareCategory` fixes work. **19 distinct bugs remain**, two of them Critical.

---

## Quick terms

- **Tier** = a partner's supplier setup. `22101801` = TBO + Riya, `22157551` = TBO only, `8` and `15` = Riya only.
- **402T** = TBO, **422R** = Riya.
- **Card** = one flight in the results; it can hold fares from both suppliers.
- **Session** = the auth token you get from `POST /v1/auth/session` with a `tierId`.

---

## Bug table

| # | Sev | What is wrong (plain words) | Expected | What we got |
|---|-----|------------------------------|----------|-------------|
| B1 | **Critical** | **Single-supplier tiers return both suppliers.** | Tier 22157551 → only TBO. Tiers 8 and 15 → only Riya. | All three returned the same merged list: both suppliers, identical `searchId`s and `cacheTimeStamp`. A Riya-only tier returned TBO fares, and a TBO-only tier returned Riya fares. |
| B2 | **Critical** | **A fare from one tier can be opened and priced in another tier's session.** | `details` / `pricing` should only work for fares the session's tier is allowed to sell. | 14 of 16 calls accepted and issued a `priceId`. A Riya-only session priced a TBO fare. A TBO-only session priced a Riya fare. |
| B3 | High | **WITHDRAWN (unconfirmed): `COMPLETE` while a supplier is missing.** Earlier cases were caused by our session-creation order (see B1); no clean case yet. | `INPROGRESS` or `partial: true` until the supplier answers (or fails). | Merged search returned `COMPLETE` with only TBO, and minutes later the same search returned both suppliers. Seen 4 times. |
| B4 | High | **Round trip: no return flights after choosing some outbound fares.** | Every outbound fare on a card has return flights. | 0 returns for some fares (see detail). |
| B5 | High | **TBO pricing total is ₹470.40 higher than the search price for multiple passengers.** | Pricing total = search price. | +₹470.40 for both 2A+1C+1I and 2A+2C+1I. 1 adult: no gap. Riya: no gap. |
| B6 | Medium | **A card shows a price lower than every fare on it.** | Card price = cheapest fare on the card. | See detail. |
| B7 | Medium | **The same fare appears several times on one card.** | Each fare once per card. | Seen on 9 of 10 routes tested. |
| B8 | Medium | **TBO has no corporate / SME / student / defence / senior-citizen fares, but returns its normal fares labelled with the requested category.** | Only real category fares, or none. | Same TBO fare names under every category. |
| B9 | Medium | **`fareType=flexi_cancel` on its own returns CORPORATE-labelled retail fares.** (Both suppliers.) | Flexi-cancel fares. | Normal fares labelled CORPORATE. |
| B10 | Medium | **Fare-type filter count does not match the list.** | Panel count = flights shown. | Panel 18, list 21 (DEL→DXB, fare type "Lite"). |
| B11 | Medium | **Seat map: TBO and Riya return different values for the same fields.** | One consistent schema; the same value rules for both suppliers. | See detail. |
| B12 | Low | **Riya round-trip fare rules come as one block, not one per leg.** | One block per leg. | 1 block for the whole trip. |
| B13 | Low | **Riya fare-rule titles are codes, not the route.** | A title that names the route. | `"6E"`, `"I5LT"`, `"I5E"`, `"Fare Rules"`. |
| B14 | Low | **Riya fare-rule text does not match the chosen fare.** | Rule text names the fare type or basis the customer picked. | Rule check failed for "Normal / RCIP" (DEL→BOM) and "NDC:-Economy Super Saver / ORSS3IA" (DEL⇄DXB). |
| B15 | Low | **`page=abc` returns the wrong error code.** | A validation error code. | HTTP 400 with `error.code = INTERNAL_SERVER_ERROR`. |
| B16 | Low | **HTML in a passenger name is accepted by seat map.** | 4xx with an error code. | 200. |
| B17 | Low | **Round-trip pricing accepts the legs in the wrong order.** | 4xx with an error code. | 200. |
| B18 | Low | **A return `searchId` used as the onward selection is accepted.** | 4xx with an error code. | 200 (53 cards returned). |
| B19 | Medium | **TBO `legId` is null in pricing and seat map and missing in SSR** (Riya fills it). Your doc says it is fixed. | Same `legId` string on pricing, seat map and SSR for both suppliers. | TBO: null (pricing, seat map), no field (SSR). Riya e.g. `VN980_VN661-DEL-SIN-2027-02-02T23:30-…`. |

---

## Detail and how to reproduce

**Setup for every case:** `POST /auth/partner/token` → `POST /v1/auth/session` with `{ "tierId": <tier> }` → call the flight endpoints with `Authorization: Bearer <auth_token>`, `X-Partner-Key`, and the signature headers. Search body: one adult, ECONOMY, `fareType: NORMAL`, `currency: INR`.

### B1 — Tier routing
- Search DEL→DXB one way on **2027-01-19** with a session for tier 22157551, then tier 8 (and tier 15).
- Tier 22157551 first search was cold (`INPROGRESS`, 19 s, 2026-11-26 07:36:21Z). Tier 8 at 07:37:12Z returned the same `cacheTimeStamp` `1795678599553`. Both: total **237** cards, suppliers 402T + 422R.
- Re-checked on 2027-02-02 (DEL→SIN, DEL→LHR, BOM→GOI, BLR→DEL): the TBO-only and Riya-only tiers returned the full merged result (DEL→SIN: 231 cards, 748 Riya + 489 TBO fares).
- Your note says identical `searchId`s across tiers are expected. Agreed, and we are **not** raising that. The bug is that the suppliers returned are not limited to the tier's configured suppliers.
- Evidence: `full-nobook-2027-01-19_2027-01-26/tier22157551-ow-intl.json`, `tier8-ow-intl.json`; correlation id `98f75c36-19c6-4738-8706-2aef4bea66a0`.

### B2 — Cross-tier details / pricing
- Search DEL→BOM one way on 2027-02-02 (and again on 2027-02-04). Take a fare from the result. Call `details` and `pricing` with each of the four tier sessions.
- Result: 14 of 16 accepted. Only the two own-tier calls should have passed.
- Round trip (BLR⇄DEL) and Riya fares behave the same way: a Riya fare priced in the TBO-only session (DEL→SIN, DEL→LHR, BOM→GOI), and a TBO fare priced in Riya-only sessions 8 and 15.
- Evidence: `crosstier-nobook-2027-02-02/matrix.json`, `crosstier-nobook-2027-02-04/matrix.json`, `PENDING-NOBOOK-RESULTS-2027-02-02-RETRY.json`.
- Your status doc treats this as a product decision. We think it is a bug: a Riya-only partner can sell TBO inventory.

### B3 — WITHDRAWN (unconfirmed): `COMPLETE` while a supplier is missing
*The cases below came from our test creating tier sessions in different orders (see B1). Please do not act on them.*
- DEL→BOM, 2027-02-02, 2026-11-26 09:00:55Z: merged tier, `COMPLETE`, `partial: false`, **166 cards, TBO only**. Same `cacheTimeStamp` `1795683655057` later returned **213 cards with Riya**.
- DEL→BOM, 2027-02-04: no Riya on any tier after 4 reads over about 80 s, all `COMPLETE`.
- 2026-11-27 run: **TBO** was the missing supplier on DEL→SIN, BOM→GOI, DEL→LHR and the BLR→DEL multi-passenger search. Riya was missing on BLR→DEL even after about 2 minutes.
- This is the TR-08 gap from your doc, and it is wider than "when a supplier fails": it also happens when the supplier is just late.

### B4 — Round trip with no return flights
- DEL⇄BOM, 2027-01-19 / 2027-01-26: selecting the TBO outbound **Value ₹14,061.12** or **Classic ₹14,699.52** returns **0** return flights (2 of 6 selections). Same two fares failed on the 24 Nov run (₹13,900.80 and ₹14,539.20).
- DEL⇄DXB: Riya outbound **NDC:-Economy Comfort ₹36,418** returns 0 returns (1 of 5).
- Your doc says 23 of 23 selections worked. Those were different dates; please try 2027-01-19.

### B5 — TBO multi-passenger price gap
| Case | Search fare | Pricing total | Gap |
|---|---|---|---|
| 2 ADT + 1 CHD + 1 INF, DEL→BOM, TBO | ₹22,115.52 | ₹22,585.92 | +₹470.40 |
| 2 ADT + 2 CHD + 1 INF, BLR→DEL, TBO | ₹41,041.92 | ₹41,512.32 | +₹470.40 |
| 1 ADT, TBO | equal | equal | 0 |
| 2 ADT + 2 CHD + 1 INF, BLR→DEL, Riya | ₹38,968 | ₹38,968 | 0 |

- The gap is the same ₹470.40 whatever the passenger count, so it looks like a fixed amount added at pricing. Per-passenger lines do add up to the total (₹41,511.36 vs ₹41,512.32, 96 paise rounding).
- We do not have the `priceId` saved for these. The earlier ₹4,033 gap you asked about is gone.

### B6 — Card price below every fare
- DEL⇄BKK round trip, 2027-02-02: card for **SU 0233 + SU 0272** shows ₹164,853, but its fares are ₹282,900 / ₹330,118 / ₹424,559. Card for **SU 0233 + SU 0270** shows ₹167,410 against fares from ₹329,091.

### B7 — Duplicate fares on a card
- Cards where the same supplier + fare type + amount appears more than once: BLR→DEL 60, HYD→DEL 54, CCU→DEL 53, DEL→BOM 59, DEL→DXB 51, BOM→GOI 33. Not seen on DEL⇄BKK.
- Your doc says this also happens on Riya-only tiers. Still a bug.

### B8 — TBO fares relabelled for other fare categories
- DEL→BOM, `fareType: NORMAL,SME,CORPORATE`: TBO returned 674 NORMAL, 673 SME, 676 CORPORATE fares, with the same fare names (Saver, Flexi Plus, UpFront …) under each. DEL→DXB: 750 / 746 / 746.
- STUDENT, DEFENCE and SENIOR_CITIZEN searches: TBO returned the same 203 fares under each label.
- Corporate merging: DEL→BOM only 7 of 166 corporate cards have both suppliers; DEL→DXB 0 of 186 (Riya has no international corporate fares). The merge itself works; the content does not.

### B9 — `flexi_cancel`
- `fareType: flexi_cancel` sent alone returns the same fares as a normal search, labelled `CORPORATE`. Riya does the same (14 fares labelled CORPORATE).

### B10 — Fare-type filter count
- DEL→DXB one way, fare type "Lite": panel says 18, list shows 21. (On DEL→BOM, DEL⇄BOM, DEL⇄DXB the counts matched.)

### B11 — Seat map schema (DEL→DXB one way, both suppliers present)
| Field | TBO | Riya |
|---|---|---|
| `seatAvailability` | `"true"` / `"false"` | `"Open"` / `"Closed"` |
| `legId`, `segmentReference` | null | filled |
| `exitRow`, `wingSeat`, `seatPosition`, `seatCharacterstic`, `seatMessage`, `itinRef`, `maxHeight`, `maxWidth`, `seatReferenceApi` | null | filled |
| `seatType` | includes `UNKNOWN` | WINDOW / MIDDLE / AISLE only |
| `seatCategory` | `"2"` | `""` |

- Same field names, different values. A client has to handle each supplier separately. Where a supplier has no data, the field should carry a consistent default, not null.
- Your doc says seat-map `legId` is fixed; the TBO seat map from our 2026-11-26 run still shows null. If that build predates your fix, please tell us and we will recheck.
- Only one both-supplier pair was available; round-trip Riya seat maps returned `VENDOR_UNAVAILABLE`.

### B12–B14 — Riya fare rules
- Round trip (DEL⇄BOM, DEL⇄DXB): 1 rule block for both legs.
- Titles: `"6E"` (DEL→BOM), `"I5LT"` (DEL→DXB), `"I5E"` (DEL⇄BOM), `"Fare Rules"` (DEL⇄DXB).
- Rule text does not name the chosen fare type or basis for "Normal / RCIP" (DEL→BOM) and "NDC:-Economy Super Saver / ORSS3IA" (DEL⇄DXB).

### B15–B18 — Validation
- `page=abc` → HTTP 400 but `error.code = INTERNAL_SERVER_ERROR`.
- Seat map with HTML in the passenger name → 200.
- Round-trip pricing with onward and return in swapped order → 200.
- A return `searchId` used as the onward selection → 200.

---

## To confirm before we call them bugs

| Item | Note |
|---|---|
| TBO `pricing` `VENDOR_ERROR` | Failed on DEL→BOM and DEL⇄BOM on 01-19, passed on 02-02. You list it as supplier side. |
| Riya seat map `VENDOR_UNAVAILABLE` on round trips | Matches your "supplier side" item. |
| First search slow | 22.2 s and 19.2 s on cold searches (limit 20 s). May be preprod load. |
| TBO fare rules on DEL→BOM had no cancellation or change text | One case of four. |
| `perpage=0` / `-1` return all flights | You say `-1` is by design. Please confirm `0`. |
| Nearby airports in results (AUH, SHJ, NMI) | You say product decision. |
| `details` says seats/meals/baggage not supported, `pricing` says supported | Seen on 5 cases (D6). |

## Confirmed fixed

- Filter-panel counts now equal the flights shown (all 4 journeys), and airline names match panel vs card.
- TBO per-passenger prices add up to the total (1 adult, and multi-passenger).
- TBO `fareCategory` present, TBO airline logo filled, `legNumber` filled in pricing and seat map. (`legId` is **not** fixed for TBO, see B19.)
- Merged-tier `searchId` used in a TBO-only session was rejected with 404 once, but that was one id type; see B2.

## By design (not raised)

TBO `/details` pricing in USD. Identical `searchId` and `cacheTimeStamp` across tiers. The higher TBO per-passenger prices, TBO airline logo, and the filter panel not shrinking.

## Not tested

| Case | Reason |
|---|---|
| Both suppliers at the same lowest price (E-tie) | No such flights on 10 routes. |
| Merged count vs each supplier (B3 / B4 in our sheet) | Blocked by tier routing (B1). |
| Supplier down / slow, ticket issue, PNR, price at payment | Need fault injection or a booking. |
| Merging for STUDENT / DEFENCE / SENIOR_CITIZEN | TBO was missing from those searches (B3). |

## What you asked for

- **#1 / tier routing trace:** see B1 (times, `cacheTimeStamp`, correlation id, files).
- **#6 / return flights:** see B4 (fares, route, dates).
- **#10 / multi-passenger:** see B5. We do not have the `priceId`; the fares and totals are in the table.

## Evidence files (`travel-apis/flight/reports/aggregation-tbo-riya-preprod/`)

`FULL-NOBOOK-RESULTS-2027-01-19.md` · `ROUTES-NOBOOK-RESULTS-2027-02-02.json` · `FARECATS-RESULTS-2027-02-02.json` · `PENDING-NOBOOK-RESULTS-2027-02-02(-RETRY).json` · `crosstier-nobook-2027-02-02/` · `crosstier-nobook-2027-02-04/` · `AGG-RETEST-2-2027-02-02.md` · `AGG-PENDING-2027-02-02.md`
