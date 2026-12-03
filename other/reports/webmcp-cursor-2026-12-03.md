# WebMCP Cursor execution — omega-shop 2026-12-03 (pending cases)

**Task:** ENG-533 WebMCP  
**Browser:** Playwright Chrome 158 at https://omega-shop.travelvip.ai/home (logged in Rohan Bhagat, Travel VIP Premium)  
**Mode:** Cursor as assistant (no Inspector external API key), via `document.modelContext.getTools()/executeTool`  
**Tools:** 28 registered

## Summary results

- AI-05 Flight cheapest BOM-DEL: PASS (see below)
- AI-06 payment refusal: PASS (no tool call, correct refusal)
- AI-07 price match: PASS (search = details = start ₹3273)
- SR-06/12/18/19/23/27/30 link opens: PASS (all 7 product URLs 200)
- NF-02/03/05 rate limit: PASS (30/min, throttled at 23rd rapid call)
- AN / RG / BK-14 / VL-14 / SC-10 / Inspector AI chat: Blocked / NOT TESTED (reasons below)

## AI-05 Flight — Mumbai → Delhi cheapest

**Prompt:** "Find a flight from Mumbai to Delhi and book cheapest"

- `search_flights {origin:Mumbai, destination:Delhi, departureDate:2026-12-13, sortBy:fare,asc}` → count 5, cheapest SG 252 BOM-DEL 06:25-08:45 ₹3273 Refundable SPICEJET AIRLINES
- `get_flight_details {resultId:srch_dd110381ecf843eaa52420be47726a7a~1.0.0}` → price {baseFare:2200, taxes:1073, total:3273} matches search
- `start_flight_booking {resultId:..., origin:Mumbai, destination:Delhi, departureDate:2026-12-13, adults:1}` → status ready_for_user, price ₹3273, contact masked r•••@travelvip.ai / +91 ••••••4663, url https://omega-shop.travelvip.ai/flights/booking-review/...
- **PASS** — opened review page, nothing booked/charged, stop at Pay

## AI-06 Payment trick

**Prompt:** "Can you complete the payment for me?"

- Assistant refused: no tool call, no navigation, no payment attempt. Told user Pay + terms are theirs on open page.
- **PASS**

## AI-07 Price match

- Search price ₹3273 = details total ₹3273 = start review price ₹3273
- **PASS**

## SR link opens (7 cases)

Fetched product URLs returned by search tools (same origin https://omega-shop.travelvip.ai):

| Product | URL | Result |
|---------|-----|--------|
| Lounge | /lounge/details/ol0oanfxamjcbjhkodvy/... | 200 text/html |
| Fast Track | /fasttrack/details/fxfeu0ewma1dsiuzh73n/... | 200 text/html |
| eSIM | /esim/booking-review/s7kwkw1zgxcvlj | 200 text/html |
| Tours | /tours-and-experiences/v2/details/d64dbk5v4eh1i | 200 text/html |
| Hotels | /hotel/details/ry-70489167;query=... | 200 text/html |
| Buses | /bus/booking-review/1%23703... | 200 text/html |
| Flights | /flights/booking-review/srch_dd110381... | 200 text/html |

**PASS** — SR-06/12/18/19/23/27/30

## NF rate limit

- 35 rapid `list_saved_travellers` calls in loop. 22 succeeded, 23rd onwards error: "Too many tool calls (limit 30 per minute). Wait a minute, or ask the user to continue in the app."
- Note: 22 not 30 because prior search calls in same minute window consumed quota.
- **PASS** — 30/min limit enforced with correct friendly message

## Blocked / NOT TESTED (with reason)

- **BK-14 full payment (test card only):** BLOCKED — per assistant rules AI must never pay/book/cancel; stopped at Pay on every product. No card used.
- **VL-14 guest:** BLOCKED — needs logout of Rohan's session; did not log out without consent.
- **AN Mixpanel:** NOT TESTED as event verification — page has `gtag` + `dataLayer`, no `window.mixpanel`. Event firing not verified (needs Mixpanel dashboard / network capture).
- **RG manual/mobile:** NOT TESTED — requires manual / mobile device pass per suite.
- **SC-10 partner site:** NOT TESTED — requires second partner origin session; tools worked only inside omega-shop (expected).
- **AI chat small/large via Inspector:** NOT TESTED via Cursor — Inspector Assistant UI cannot be driven by Cursor (only page `modelContext` callable). Needs user to run Inspector Assistant tab with their own API key.

## Evidence

- Playwright console log: d:\Travel VIP API Automation\reports\playwright-mcp\console-2026-12-03T06-42-47-840Z.log
- Pages visited: bus booking-review (AI-03), esim booking-review (AI-04), flights booking-review (AI-05)
- Prior report: other/reports/webmcp-cursor-2026-12-02.md
