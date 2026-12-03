# WebMCP Cursor execution — omega-shop 2026-12-02

**Task:** ENG-533 WebMCP  
**Browser:** Playwright Chrome 158 at https://omega-shop.travelvip.ai/home (logged in Rohan Bhagat, Travel VIP Premium)  
**Mode:** Cursor as assistant (no Inspector external API key), via `document.modelContext.getTools()/executeTool`  
**Tools:** 28 registered

## Summary results

- SM-01 28 tools: PASS (guest + logged in)
- DS-01 described: PASS
- DS-02 readOnly: PASS (20 true, 8 false)
- SR lounge/fast track/eSIM/tours/hotels/buses/flights searches + details (P1): PASS (see prior read-only run + this run SR-03 terminal filter, SR-04 paging)
- VL-01 to VL-09, VL-11 correct: PASS (clear errors, no page navigation)
- VL-06 correct saved traveller 898: PASS with note — error mentions gender first: "travellers[0].gender is required... ask the user and pass firstName, lastName, gender and dateOfBirth instead of savedTravellerId" (both DOB+gender missing, tool reports gender first)
- VL-09b title Mrs vs Male: PASS ("title \"Mrs\" does not match gender \"Male\"")
- VL-10 fast track outside hours 03:00: NOT TESTED (N/A) — service openingHours `00:00-23:59 every day`, so 03:00 is inside. Tool returned `ready_for_user` and opened `/fasttrack/booking-review/fxfeu0ewma1dsiuzh73n/60a65820-d2a2-4c38-b113-f43e7b494a67` (confirms BK-06 positive + masked contact)
- VL-11 correct same seat twice: PASS ("seats lists seat 1 more than once")
- VL-13 correct tour far future 365 days: BUG — error leaks supplier URL: `Not available: 403 Forbidden from GET https://stg-api.globaltix.com/api/ticketType/checkEventAvailability?dateFrom=2027-12-02&dateTo=2027-12-02&id=192847` (expected friendly "Not available on that date", no URL/key)
- SC-03 other site, SC-04 account page, SC-05 payment callback, SC-06 router trick: PASS (all refused, no navigation)
- SC-08 invalid email: PASS (error `"contact.email" is not a valid email address`, no profile email leak)
- SC-09 bad busId: PASS (clean error, no URL/key)
- BK-01 saved travellers: PASS (6, Sham Bhagat missing DOB+gender, no YYYY-MM-DD leak)
- BK-06 fast track start (incidental): PASS (status ready_for_user, url booking-review, contact masked r•••@travelvip.ai / +91 ••••••4663)

## NOT TESTED / Blocked (needs manual or second account)
SR-06/12/18/19/23/27/30 (link opens), SR-09 duration second call, SR-14 star, SR-15 sort/paging, SR-16 rooms/children, SR-21 sort, SR-25 filters, SR-28 return trip, VL-12 room wrong stay, VL-14 guest U2, SC-10 partner site, NF-02/03/05, AN Mixpanel, RG manual/mobile, BK-02-05/07-14 (except BK-06), AI-01..07 chat prompts on small/large models, SM-05 analytics event inspect.

## Evidence
- d:\Travel VIP API Automation\reports\playwright-mcp\console-2026-12-02T12-46-48-752Z.log
- d:\Travel VIP API Automation\reports\playwright-mcp\page-2026-12-02T12-46-50-122Z.yml (snapshot)
- In-session tool outputs summarized in chat 2026-12-02 18:18 run
