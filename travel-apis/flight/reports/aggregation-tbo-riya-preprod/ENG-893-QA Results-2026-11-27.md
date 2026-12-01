# ENG-893 — QA retest reply: what is fixed, what is still open

Hi Sharayu, thanks for the detailed status doc. We retested your fixes on **preprod** (partner `vgm`) on 26–27 Nov, with **fresh routes and dates** so nothing came from the old cache. **No booking, ticket or cancel calls.** We only compared counts once `progress.state = COMPLETE`.

**Short version:** your filter, airline-name, `fareCategory`, TBO logo, `legNumber` and per-passenger-price fixes work. **19 distinct bugs are still open**, two of them Critical (tier routing and cross-tier access). Details and reproduction steps below, then the open questions for you.

*Terms: tier `22101801` = TBO + Riya, `22157551` = TBO only, `8` and `15` = Riya only. 402T = TBO, 422R = Riya. A card is one flight in the results.*

---

## 1. Your fixes — what we found

### Verified fixed

| Your item | Our result | Evidence |
|---|---|---|
| #4 `fareCategory` null on TBO | **Fixed** | Every fare carries a category, 0 empty (DEL→BOM, DEL→DXB). |
| #8 Filter panel counts wrong after merge | **Fixed** | Airline and stops counts equal the flights shown on all 4 journeys, and on 10 more routes (incl. 2 round trips, all pages). |
| #15 Airline spelled two ways | **Fixed** | Panel and card names identical; no case-split names on 10 routes. |
| Table 2 #2 TBO airline logo | **Fixed** | 0 null logos on TBO-only cards (28 / 15 / 36 cards on DEL→SIN, BLR→DEL, DEL→LHR). |
| Table 2 #5 `legNumber` | **Fixed** | `1` in pricing and seat map, both suppliers. |
| #10 TBO per-pax prices add up to the total | **Fixed** | 1 adult and multi-passenger: lines add up to the total (e.g. ₹22,585.92 = ₹22,585.92). The ₹4,033 gap is gone. See **B5** for a different gap that remains. |
| #2 / NM- cache shared across tiers | **Agreed** | Identical `searchId` / `cacheTimeStamp` across tiers is expected. We are not raising it. |
| TC-010/015/020 wording | **Agreed** | We will reword these. |

### Not fixed or not reproducible on our side

| Your item | Our result |
|---|---|
| #1 Single-supplier tiers show both suppliers | **Still reproduces** → **B1** |
| #3 / A Fare accepted in another tier's session | **Still reproduces** → **B2** |
| #5 CORPORATE not applied on TBO | **Open** → **B8** (labelled retail fares) |
| #6 Non-cheapest TBO outbound → 0 returns | **Still reproduces** → **B4** |
| #7 TBO pricing `VENDOR_ERROR` | Intermittent: failed on 01-19 and again on BLR→DEL and DEL→LHR on 27 Nov; passed elsewhere. Supplier side, as you say. |
| #9 Duplicate fares | **Open** → **B7** |
| #11 / #14 Riya fare rules | **Open** → **B12, B13, B14** |
| #12 Riya seat map on round trips | `VENDOR_UNAVAILABLE` again on rt-dom and rt-intl. Supplier side, as you say. |
| #13 / TR-08 Supplier fails but `COMPLETE` | **Reproduces, and wider** → **B3** |
| #16 Validation | **Still open** → **B15–B18** |
| Table 2 #4 `legId` | **Not fixed for TBO** → **B19** |
| Table 2 #3 `operatingCarrier` | Understood — TBO sends no codeshare. Not raised. |

---

## 2. Bugs still open (19)

| # | Sev | What is wrong | Expected | What we got |
|---|-----|---------------|----------|-------------|
| B1 | **Critical** | **Single-supplier tiers return both suppliers.** | 22157551 → TBO only. 8 and 15 → Riya only. | All three returned the same merged list. A Riya-only tier returned TBO fares; a TBO-only tier returned Riya fares. |
| B2 | **Critical** | **A fare from one tier opens and prices in another tier's session.** | Only fares from the session's own suppliers. | 14 of 16 calls accepted and issued a `priceId`. A Riya-only session priced a TBO fare. |
| B3 | High | **`COMPLETE` / `partial: false` while a supplier's fares are missing.** Either supplier can be the missing one. | `INPROGRESS` or `partial: true` until the supplier answers or fails. | `COMPLETE` with TBO only, then minutes later both suppliers. Seen 4 times. |
| B4 | High | **Round trip: no return flights after choosing some outbound fares.** | Every outbound fare has returns. | 0 returns for some fares (see §3). |
| B5 | High | **TBO pricing total is ₹470.40 above the search price for multi-passenger.** | Pricing total = search price. | +₹470.40 for both 2A+1C+1I and 2A+2C+1I. 1 adult and Riya: no gap. |
| B6 | Medium | **A card shows a price lower than every fare on it.** | Card price = cheapest fare. | e.g. card ₹164,853, fares from ₹282,900. |
| B7 | Medium | **Same fare repeated on one card.** | Each fare once per card. | 9 of 10 routes. |
| B8 | Medium | **TBO returns its normal fares labelled corporate / SME / student / defence / senior citizen.** | Real category fares or none. | Same TBO fare names under every label. |
| B9 | Medium | **`fareType=flexi_cancel` alone returns CORPORATE-labelled fares.** (Both suppliers.) | Flexi-cancel fares. | Normal fares labelled CORPORATE. |
| B10 | Medium | **Fare-type filter count does not match the list.** | Panel count = flights shown. | Panel 18, list 21 (DEL→DXB, "Lite"). |
| B11 | Medium | **Seat map: TBO and Riya return different values on the same fields**, including `seatAvailability`. | One consistent schema for both suppliers. | See §3. |
| B12 | Low | Riya round-trip fare rules come as **one block**, not one per leg. | One per leg. | 1 block. |
| B13 | Low | Riya fare-rule **titles are codes**. | Route name. | `"6E"`, `"I5LT"`, `"I5E"`, `"Fare Rules"`. |
| B14 | Low | Riya fare-rule **text does not match the chosen fare**. | Names the fare type or basis. | Failed for "Normal / RCIP" and "NDC:-Economy Super Saver / ORSS3IA". |
| B15 | Low | `page=abc` returns the **wrong error code**. | Validation code. | HTTP 400, `error.code = INTERNAL_SERVER_ERROR`. |
| B16 | Low | HTML in a passenger name is accepted by seat map. | 4xx + code. | 200. |
| B17 | Low | Round-trip pricing accepts legs in **swapped order**. | 4xx + code. | 200. |
| B18 | Low | A **return `searchId` used as onward** is accepted. | 4xx + code. | 200 (53 cards). |
| B19 | Medium | **TBO `legId` is null in pricing and seat map and missing in SSR.** Riya fills it. | Same `legId` on pricing, seat map and SSR, both suppliers. | TBO null / no field. Riya e.g. `VN980_VN661-DEL-SIN-2027-02-02T23:30-…`. |

---

## 3. Detail and how to reproduce

**Setup:** `POST /auth/partner/token` → `POST /v1/auth/session {tierId}` → flight endpoints with `Authorization: Bearer <auth_token>`, `X-Partner-Key`, signature headers. One adult, ECONOMY, `fareType: NORMAL`, `currency: INR`.

**B1 — Tier routing.** DEL→DXB one way, 2027-01-19. Tier 22157551 (cold, 2026-11-26 07:36:21Z) then tier 8 (07:37:12Z): both **237 cards**, both suppliers, `cacheTimeStamp 1795678599553`. Rechecked 2027-02-02 on DEL→SIN (231 cards, 748 Riya + 489 TBO fares), DEL→LHR, BOM→GOI, BLR→DEL: the TBO-only and Riya-only tiers returned the full merged result. We know identical `searchId`s are expected; the bug is that the suppliers are not limited to the tier. Your DEL→DXB re-run showed 177 / 57 cards; ours did not. Please tell us whether the tier config changed between 24 and 26 Nov. Correlation id `98f75c36-19c6-4738-8706-2aef4bea66a0`.

**B2 — Cross-tier.** Search DEL→BOM one way (2027-02-02 and 02-04), take a fare, call `details` and `pricing` in each of the four sessions: 14 of 16 accepted (only the two own-tier calls should pass). Same for Riya fares (DEL→SIN, DEL→LHR, BOM→GOI: priced in the TBO-only session) and for a round trip (BLR⇄DEL TBO fare priced in Riya-only sessions 8 and 15). We read your "product decision" note; we think this is a bug because a Riya-only partner can sell TBO inventory.

**B3 — `COMPLETE` with a supplier missing.** DEL→BOM 2027-02-02, 2026-11-26 09:00:55Z: merged tier `COMPLETE`, `partial: false`, **166 cards, TBO only**. The same `cacheTimeStamp 1795683655057` later held **213 cards with Riya**. On 2027-02-04 no Riya after 4 reads over about 80 s. On 27 Nov **TBO** was the missing supplier on DEL→SIN, BOM→GOI, DEL→LHR and the BLR→DEL multi-passenger search. This is your TR-08, but it also happens when a supplier is simply late, not only when it fails.

**B4 — No returns.** DEL⇄BOM 2027-01-19 / 01-26: the TBO outbound **Value ₹14,061.12** and **Classic ₹14,699.52** returned **0** returns (2 of 6). The same two fares failed on 24 Nov. DEL⇄DXB: Riya **NDC:-Economy Comfort ₹36,418** returned 0 (1 of 5). Your 23 successful selections were probably on other dates; please try 2027-01-19.

**B5 — TBO multi-passenger gap.**

| Case | Search | Pricing | Gap |
|---|---|---|---|
| 2A+1C+1I DEL→BOM, TBO | ₹22,115.52 | ₹22,585.92 | +₹470.40 |
| 2A+2C+1I BLR→DEL, TBO | ₹41,041.92 | ₹41,512.32 | +₹470.40 |
| 1 adult, TBO | equal | equal | 0 |
| 2A+2C+1I BLR→DEL, Riya | ₹38,968 | ₹38,968 | 0 |

Same ₹470.40 whatever the passenger count: it looks like a fixed amount added at pricing. We do not have the `priceId` saved.

**B6 — Card price.** DEL⇄BKK 2027-02-02: card **SU 0233 + SU 0272** shows ₹164,853, fares ₹282,900 / ₹330,118 / ₹424,559. Card **SU 0233 + SU 0270** shows ₹167,410, fares from ₹329,091.

**B7 — Duplicate fares.** Cards with the same supplier + fare type + amount more than once: BLR→DEL 60, HYD→DEL 54, CCU→DEL 53, DEL→BOM 59, DEL→DXB 51, BOM→GOI 33. You noted Riya-only tiers show it too; still a bug.

**B8 / B9 — Fare categories.** DEL→BOM `NORMAL,SME,CORPORATE`: TBO returned 674 NORMAL / 673 SME / 676 CORPORATE fares with the same names (Saver, Flexi Plus, UpFront …). DEL→DXB: 750 / 746 / 746. STUDENT, DEFENCE and SENIOR_CITIZEN: the same 203 TBO fares under each label. Merge works: DEL→BOM 7 of 166 corporate cards carry both suppliers, DEL→DXB 0 of 186 (Riya has no international corporate fares). `flexi_cancel` alone returns the same fares labelled CORPORATE (Riya too).

**B10 — Fare-type filter.** DEL→DXB one way, fare type "Lite": panel 18, list 21. On DEL→BOM, DEL⇄BOM and DEL⇄DXB the counts matched.

**B11 — Seat map (DEL→DXB one way, both suppliers).**

| Field | TBO | Riya |
|---|---|---|
| `seatAvailability` | `"true"` / `"false"` | `"Open"` / `"Closed"` |
| `legId`, `segmentReference` | null | filled |
| `exitRow`, `wingSeat`, `seatPosition`, `seatCharacterstic`, `seatMessage`, `itinRef`, `maxHeight`, `maxWidth`, `seatReferenceApi` | null | filled |
| `seatType` | includes `UNKNOWN` | WINDOW / MIDDLE / AISLE |
| `seatCategory` | `"2"` | `""` |

Same field names, different values. A client must handle each supplier separately. Where a supplier has no data, the field should carry one consistent default, not null.

**B12–B14 — Riya fare rules.** Round trips (DEL⇄BOM, DEL⇄DXB) return 1 block for both legs. Titles are codes. Rule text does not name the chosen fare for "Normal / RCIP" (DEL→BOM) and "NDC:-Economy Super Saver / ORSS3IA" (DEL⇄DXB).

**B15–B18 — Validation.** `page=abc` → 400 + `INTERNAL_SERVER_ERROR`. HTML in seat-map passenger name → 200. Swapped round-trip order → 200. Return `searchId` as onward → 200.

**B19 — `legId`.** On 27 Nov (DEL→SIN) TBO pricing `legId` is null, TBO seat map `legId` is null (2 of 2), SSR has no `legId` field for TBO. Riya fills all three. TBO pricing returned `VENDOR_ERROR` on BLR→DEL and DEL→LHR, so only DEL→SIN was checked in full; the 26 Nov data showed the same nulls. If the commit is not on preprod yet, tell us and we will recheck.

---

## 4. Please confirm

| Item | Question |
|---|---|
| B1 | Did the tier config change between 24 and 26 Nov? Your re-run gave 177 / 57 cards; we got 237 on every tier. |
| B2 | Can we treat cross-tier access as a bug? |
| B11 | Are the extra null seat-map fields, `seatType` `UNKNOWN`, `seatCategory` and `seatAvailability` differences expected, or should they be made consistent? |
| `perpage=0` | You said `-1` means "all". Does `0` return all as well? |
| Nearby airports (AUH, SHJ, NMI) | Product decision — who owns it? |
| Details vs pricing flags | `details` says seats / meals / baggage not supported, `pricing` says supported (5 cases). Expected? |

## 5. Not tested yet

| Case | Reason |
|---|---|
| Both suppliers at the same lowest price | No such flights on 10 routes. |
| Merged count vs each supplier | Blocked by B1. |
| Supplier down / slow, ticket issue, PNR, price at payment | Need fault injection or a booking. |
| Merging for STUDENT / DEFENCE / SENIOR_CITIZEN | TBO was missing from those searches (B3). |

## 6. Slow first searches (to watch)

Cold searches took up to 22.2 s on tier 22157551 round trip and 19.2 s on two others (limit 20 s). We think it may be preprod load and will watch.

---

Evidence files are under `travel-apis/flight/reports/aggregation-tbo-riya-preprod/`: `FULL-NOBOOK-RESULTS-2027-01-19.md`, `ROUTES-NOBOOK-RESULTS-2027-02-02.json`, `FARECATS-RESULTS-2027-02-02.json`, `PENDING-NOBOOK-RESULTS-2027-02-02(-RETRY).json`, `crosstier-nobook-2027-02-02/`, `crosstier-nobook-2027-02-04/`. We will retest after your next deploy and a cache flush.
