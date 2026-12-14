# Hotel and room mapping: QA test plan (preprod, 5 cities)

Dec 14, 2026 · @Pratik

## Start here: what hotel mapping and room mapping are

This is the first QA round for hotel mapping and room mapping. Read this section before testing.

### Where our hotels come from

We do not own hotel rooms. We get them from 4 suppliers, called **vendors**: **TBO, RateHawk, IOLX and Riya**. Each vendor sends its own list of hotels and rooms, with its own names and its own prices.

The same real hotel is often sold by several vendors, and each one names it and its rooms differently. Without matching, a guest would see the same hotel 2 to 4 times in the city list, and the same room 2 or 3 times on the hotel page under different names.

### How to see which vendor a room comes from

The room list itself does not name the vendor. But every hotel page response includes a check block called **`roomMatch`**, added for this test round, and the site passes it to you as it is. It has one entry per room price, and says:

| In `roomMatch` | What it tells you |
| --- | --- |
| `ourRoom` → `name` | The room line the guest sees (e.g. "Standard King Room"). |
| `kept` | The price that is shown for that line: which `vendor` (RHK = RateHawk, IOLX, RIYA, TBO), the vendor's own room name (`liveName`), `price`, `meal`, `refundable`. |
| `mergedFrom` | The other vendors' prices for the same room and option that were folded into this line (same fields). If it lists a different vendor from `kept`, this line **combines vendors**. |
| `placed: false` + `reason` | A price that was not combined and shows as its own line. `vendor not mapped` = TBO; `key not linked on this card` or `no room links published for this card` = not matched (kept apart on purpose). |

Example, Novotel New Delhi Aerocity: the line "Standard King Room" has `kept` = Riya "Standard King Room" INR 11,699.80 and `mergedFrom` = RateHawk "Standard Double room (full double bed) (king size bed)" INR 13,714.56. Two vendors, one line, cheapest price shown: correct.

### Hotel mapping

**Hotel mapping matches each vendor's hotel to one real hotel.** The guest sees **one card per hotel**, and that card holds the rooms of every vendor that sells it.

### Room mapping

**Room mapping does the same for rooms, inside one hotel.** When 2 or more vendors sell the same room, the guest sees **one room line**, at the **lowest price** among those vendors.

Example: Novotel New Delhi Aerocity, 10 to 11 Jan 2027, room only, refundable.

|  | What the guest sees |
| --- | --- |
| **Before** (2 lines for one room) | Riya "Standard King Room" INR 11,699.80 · RateHawk "Standard Double room (full double bed) (king size bed)" INR 13,714.56 |
| **After** (1 line) | "Standard King Room" INR 11,699.80, the cheaper of the two |

Both are the same room: standard grade, one king or double bed, room only, refundable. So they become one line.

### What stays separate

- **Different rooms never combine.** Twin beds vs a double bed, a suite vs a room, pool view vs no view, deluxe vs standard: always separate lines.
- **Options stay separate.** Under one room line, room only vs breakfast, and refundable vs non-refundable, are still separate choices with their own prices.
- **TBO is not matched yet.** TBO rooms always show as their own lines.
- **When we are not sure, we keep rooms apart.** So a line that looks like a duplicate is acceptable. Two different rooms on one line is a serious bug.

### How the matching is decided

The matches are made before anyone searches, by our matching rules and checked by the data team. The search only uses matches that are already saved. So the same hotel gives the same result every time, and a room that was never matched simply shows as its own line.

### What QA checks, in short

1. **Combined correctly:** no line mixes two different rooms, no card mixes two different hotels.
2. **Combined where expected:** the rooms listed for the test hotels show as one line.
3. **Nothing lost:** no room or option disappears, the booking review shows the same room as the line, and the price matches.

**Also in this build:** RateHawk rooms no longer go missing on the hotel page, and the hotel page now waits up to 25 s for Riya (never more than 30 s for any vendor). TC-12 and TC-13 cover these.

## Words used in this doc

| Word | Meaning |
| --- | --- |
| Vendor | A supplier we get hotel rooms from: TBO, RateHawk, IOLX or Riya. Shown in the roomMatch block. |
| Hotel card | One hotel in the city list. After hotel mapping, one card = one real hotel. |
| Room line | One room type on the hotel page (e.g. "Standard King Room"). After room mapping, one line can hold rooms from several vendors. |
| Option | A choice under a room line: meal plan (room only, breakfast) and refundable or non-refundable. Each option has its own price. |
| Combined (merged) | Rooms from 2+ vendors shown as one room line. |
| Wrong combine | Two different rooms shown as one line. The most serious bug in this round. |
| Duplicate | The same room shown on 2 lines. Acceptable when we were not sure. |
| Control hotel | A test hotel with no rooms matched yet, where nothing should combine. Used to check that nothing combines by mistake. |
| Partner (pid) and tier | Settings that decide who gets the new behaviour. In this round: partner `smt`, tier `7678252`. |
| V1 and V2 | Two versions of our hotel search. Both have the change. |
| Prebook | The price check just before booking. |

## Where to test

Test on **preprod** with partner **`smt`** and tier **`7678252`**. The new behaviour is switched on only for this partner and tier; with any other tier you will see the old results.

| Setting | Value |
| --- | --- |
| Environment | Preprod |
| Partner (pid) | `smt` |
| Tier (tierId) | `7678252` |
| Cities | Mumbai, New Delhi, Pune, Jaipur, Goa (only part of Goa) |
| Main dates | Check-in 10 Jan 2027, check-out 11 Jan 2027 (1 night) |
| Second dates | Check-in 20 Jan 2027, check-out 22 Jan 2027 (2 nights) |
| Guests | 1 room, 2 adults. Also try 2 adults + 1 child aged 5. |
| Nationality / currency | India / INR |
| Versions | V1 and V2 hotel search both have the change |

Not in this round: V3 hotel search, other cities, prod.

## What to expect

**Correct:**

- Each hotel appears once in the city list.
- Each room listed for a test hotel shows as one line, not 2 or 3 lines with similar names.
- On the hotel page, a room sold by 2 or more vendors appears **once**, at the lowest price among them.
- Under one room line, meal plan (room only, breakfast) and refundable / non-refundable still show as separate options.
- Booking (prebook) a room gives the same price as shown on the hotel page.
- The same search twice gives the same rooms. The second time is faster.
- A hotel page loads within 30 s (most within 3 to 20 s).

**A bug:**

- Two **different** hotels in one card.
- Two **different** rooms shown as one line: twin beds with a double bed, a suite with a room, pool view with no view, deluxe with standard.
- Prebook price differs from the price shown.
- The booking review page shows a different room from the line you picked (e.g. you picked a King room and the review says Twin).
- A hotel page takes more than 30 s.

## Test cases

Run these in each of the 5 cities, using the test hotels in the next section plus at least 5 other hotels per city opened from the city list.

| ID | Test | Steps | Expected | Result |
| --- | --- | --- | --- | --- |
| TC-01 | No duplicate hotels | Search the city. Go through the full list. | Each hotel appears once. A rare duplicate is low priority. | Not run |
| TC-02 | No mixed hotels | Open 10 hotels from the list. Compare name, address and photos with the rooms shown. | All rooms belong to that hotel. | Not run |
| TC-03 | All vendors present | Open each test hotel. Look at the vendors in `roomMatch`. | The vendors listed for that hotel in the next section appear. | Not run |
| TC-04 | Same room shows once | Open each test hotel. Find the rooms listed for it in the next section. | Each listed room is one line, and `roomMatch` shows 2+ vendors under it (`kept` + `mergedFrom`). | Not run |
| TC-05 | No wrong combine | For every line with 2+ vendors in `roomMatch`, compare each vendor's room name. | Same bed (twin vs double/king), same view, same grade (standard, deluxe, premium, executive), room vs suite. | Not run |
| TC-06 | Booking review shows the same room | Pick an option on a combined line and go to the booking review (prebook). | The room there is the same room as the line (wording may differ). | Not run |
| TC-07 | Options stay separate | Look under one room line. | Room only / breakfast and refundable / non-refundable are separate options, each with its own price. | Not run |
| TC-08 | Lowest price shown | In `roomMatch`, compare the `kept` price with the `mergedFrom` prices. | `kept` is the lowest for that option. | Not run |
| TC-09 | Prebook price | Prebook an option from a combined line. | Prebook price = price shown (up to INR 1 rounding). | Not run |
| TC-10 | TBO stays apart | Check the TBO entries in `roomMatch`. | `placed: false`, reason `vendor not mapped`. | Not run |
| TC-11 | Same result twice | Open the same hotel twice within 5 minutes. | Same rooms and vendors both times; the second load is faster. | Not run |
| TC-12 | RateHawk not lost | Open a test hotel that lists RateHawk, twice. | RHK appears in `roomMatch` both times. | Not run |
| TC-13 | Hotel page time | Time each hotel page. | Loads within 30 s; most within 3 to 20 s. | Not run |
| TC-14 | City list fills in | Search each city. Note the hotel count, then page down. | First page within about 10 s. The count grows for a few pages, then stays the same. | Not run |
| TC-15 | V1 and V2 the same | Same hotel, same dates, through V1 and V2. | Same vendors and the same combined lines. | Not run |
| TC-16 | Child and 2 nights | Repeat TC-04 and TC-05 with 2 adults + 1 child, and with 20 to 22 Jan. | Combines still correct. Rooms can differ, because vendors sell different rooms on other dates. | Not run |

## Test hotels by city

The dev team checked these hotels on 14 Dec for 10 to 11 Jan 2027, 2 adults. "Rooms that should show as one" are rooms sold by 2 or more vendors that must appear as a single line. Vendors change what they sell, so on other dates a room can show from one vendor only. Hotels marked **control** have no rooms combined yet: every vendor's room stays its own line there, which is correct.

### Mumbai

| Hotel (id) | Vendors with rooms | Rooms that should show as one | Result |
| --- | --- | --- | --- |
| The Fountain Inn Fort (900011930) | TBO, IOLX, RateHawk, Riya | Deluxe Double Room 1 Double Bed (IOLX + RateHawk); Standard Double Room, 1 Double Bed (IOLX + RateHawk); Deluxe Double room with city view (RateHawk + Riya) | Not run |
| Hotel Malad Inn (900024965) | TBO, RateHawk, Riya | Superior Double room (RateHawk + Riya) | Not run |
| Hotel Indiana Inn (900016008), **control** | TBO, RateHawk, Riya | None | Not run |

### New Delhi

| Hotel (id) | Vendors with rooms | Rooms that should show as one | Result |
| --- | --- | --- | --- |
| Novotel New Delhi Aerocity (900017521) | TBO, IOLX, RateHawk, Riya | Standard King Room; Standard Twin Room; Premier King Room; Premier Twin Room (RateHawk + Riya) | Not run |
| Hilton Garden Inn Saket (900004428) | TBO, IOLX, RateHawk, Riya | King Bed Premium Room; 2 Twin Bed Premium Room; Executive Double Suite Room (RateHawk + Riya) | Not run |
| Four Points by Sheraton Airport Highway (900039930) | TBO, IOLX, RateHawk, Riya | Executive Suite, 1 King Bed (IOLX + Riya) | Not run |
| Emarald Hotel (900003459) | TBO, Riya (RateHawk and IOLX had no rooms on 10 to 11 Jan) | None on 10 to 11 Jan; try 20 to 22 Jan | Not run |

### Pune

| Hotel (id) | Vendors with rooms | Rooms that should show as one | Result |
| --- | --- | --- | --- |
| Treebo Lotus Baner (808635475) | RateHawk, Riya | Standard Double room; Deluxe Double room (RateHawk + Riya) | Not run |
| Vivanta by Taj Blue Diamond (900004039) | TBO, IOLX, RateHawk, Riya | Superior Room Queen Bed (IOLX + RateHawk + Riya: 3 vendors, one line); Premium Room Queen Bed (IOLX + RateHawk); Superior Room Twin Bed (RateHawk + Riya) | Not run |
| Holiday Inn Express Hinjewadi (900014548) | TBO, IOLX, RateHawk, Riya | None on 10 to 11 Jan; check that all 4 vendors show rooms | Not run |
| Radisson Blu Hinjawadi (900007547) | TBO, Riya (RateHawk and IOLX had no rooms on 10 to 11 Jan) | None on 10 to 11 Jan; try 20 to 22 Jan | Not run |

### Jaipur

| Hotel (id) | Vendors with rooms | Rooms that should show as one | Result |
| --- | --- | --- | --- |
| The Byke Grassfield (900005550) | TBO, RateHawk, Riya | Deluxe Double room; Executive Double room (RateHawk + Riya) | Not run |
| Hilton Jaipur (900016318) | TBO, IOLX, RateHawk (Riya when it answers in time) | Executive Double room; Executive Twin room (IOLX + RateHawk). Double and Twin must stay separate lines. | Not run |
| Riverarch Greenfields Resort (900007585), **control** | RateHawk, Riya | None | Not run |

### Goa (part)

| Hotel (id) | Vendors with rooms | Rooms that should show as one | Result |
| --- | --- | --- | --- |
| DoubleTree by Hilton Arpora Baga (900003887) | TBO, IOLX, RateHawk, Riya | Deluxe Room, 1 King Bed, Balcony, Pool View; Premium Room, 1 King Bed, Balcony; Premium Room, 1 King Bed, Balcony, Pool View; Luxury Room, 1 Double Bed, Balcony (IOLX + RateHawk). Pool view and no pool view must stay separate lines. | Not run |
| Novotel Goa Candolim (900003942), **control** | TBO, RateHawk, Riya | None | Not run |
| Novotel Goa Dona Sylvia (900003508), **control** | TBO, RateHawk, Riya | None | Not run |

**Please look closely at one room:** Novotel New Delhi Aerocity, "Standard King Room". It also includes Riya's room named just "Double room". Tell us whether you think that is the same room.

## Known behaviour (not bugs)

| What you see | Why |
| --- | --- |
| TBO rooms are never combined with other vendors | TBO is not part of room mapping yet. |
| A room is combined on one date but not another | It is combined only when 2+ vendors sell that room that night. |
| A vendor shows no rooms for a hotel | That vendor had no rooms for those dates. Try the second dates. |
| IOLX missing on some hotels | Some IOLX suppliers do not send prices. That is on IOLX's side. |
| Two lines that look like the same room | When we are not sure two rooms are the same, we keep them apart. A duplicate is acceptable; a wrong combine is the bug. |
| City list count grows over the first few pages | The search fills in step by step (e.g. New Delhi: 12, then 115, 254, 265 hotels). |
| Hotels already on screen do not get more vendors | The first page shows as soon as about 10 hotels are ready. Vendors that answer later show on later pages or on a new search. This improves in the next version. |
| A hotel page takes 20 to 30 s | The page waits for every vendor, up to 30 s. |
| Riya missing on a hotel page now and then | Riya took longer than 25 s. Try again a minute later. |

## How to report a bug

Include:

1. Test case ID (e.g. TC-05), city and hotel name (with id).
2. Dates and guests used.
3. V1 or V2, and the time of the search.
4. A screenshot of the room lines, and for a wrong combine or missing vendor, a copy of that line's roomMatch entry.

| Priority | Examples |
| --- | --- |
| Critical | Two different hotels in one card. Two different rooms on one line. Prebook price differs from the shown price. |
| High | A room from the test tables does not show as one line while both vendors sell it. A vendor missing on two tries in a row. Hotel page over 30 s. |
| Low | A duplicate hotel or a duplicate-looking room line. |
