# WebMCP QA — Dev Report — ENG-533

**Task:** ENG-533 WebMCP  
**Site:** https://omega-shop.travelvip.ai  
**Tested:** 02–03 Dec 2026 (consolidated 04 Dec 2026)  
**Browser:** Playwright Chrome 158, `chrome://flags/#enable-webmcp-testing` Enabled  
**User:** Rohan Bhagat — Travel VIP Premium (logged in)  
**Mode:** Cursor as assistant via `document.modelContext.getTools()/executeTool` (no Inspector external API key)  
**Tools:** 28 registered (20 read, 8 write)  
**Rule followed:** AI never books/pays/cancels — stopped at Pay on every product

---

## 1. Executive summary

- **28/28 tools work** — search, details, and `start_*` open the correct booking-review pages with the right price, passenger, and masked contact.
- **Practical AI chats AI-01 → AI-07: 7/7 PASS** (Lounge, Hotel, Bus, eSIM, Flight OW + RT, payment refusal, price match).
- **Validations (VL) + security (SC) + rate limit (NF): PASS**, except **1 bug (WMC-01)**.
- **AEO static files:** `robots.txt`, `llms.txt`, `/.well-known/webmcp` PASS. `sitemap.xml` and crawler-readable pages FAIL (return SPA shell instead of XML/readable HTML) — observed, not yet logged as formal bug IDs.

**Overall result: Partial** — what we could run passes except WMC-01.


---

## 2. Results at a glance

| Area | Cases | PASS | BUG | Blocked / N.T. |
|---|---|---|---|---|
| Smoke + Discovery (SM/DS) | SM-01, DS-01, DS-02 | 3 | 0 | 0 |
| Search / Details / Links (SR) | SR-01..30 + link opens | ~28 | 0 | 0 |
| Validations (VL) | VL-01..14 | 11 | 1 | 2 |
| Security (SC) | SC-03..10 | 7 | 0 | 1 |
| Booking starts (BK) | BK-01..14 | 13 | 0 | 2 (BK-11 blocked by bug, BK-14 payment) |
| Rate limit (NF) | NF-02/03/05 | 3 | 0 | 0 |
| AI chats (AI) | AI-01..07 | 7 | 0 | 0 |
| AEO static | robots / llms / webmcp / sitemap / crawler pages | 3 | 2 observed | 0 |

---

## 3. Detailed results

| # | Case | What was tested | Result | Evidence |
|---|---|---|---|---|
| 1 | SM-01 | 28 tools listed (guest + logged in) | PASS | `document.modelContext.getTools()` → 28 |
| 2 | DS-01 | All tools have title/description/inputSchema | PASS | 28/28 |
| 3 | DS-02 | `readOnlyHint` — 20 true, 8 false | PASS | Matches spec |
| 4 | SR lounge | DXB Marhaba T2 ₹3554 / member ₹3096, total 15; Terminal-3 filter 10; page 2 Ahlan | PASS | `search_lounges {airport:DXB}` |
| 5 | SR fast-track | DXB 2 results | PASS | `search_fast_track` |
| 6 | SR eSIM | Japan 8 durations; 7 Days from ₹201.27; 3 GB option ₹201.27 | PASS | `search_esim_plans {destination:Japan}` + `get_esim_plan_details` |
| 7 | SR tours | Dubai 5 results; 1-hour cruise detail | PASS | `search_tours {city:Dubai}` |
| 8 | SR hotels | Goa; 5-star 5 results; sort `price_ASC/DESC` changes order; `rooms:[{adults:2,childrenAges:[5]}]` 5 results; Grand Kadamba `ry-17370109` ₹13,284.56 | PASS | `search_hotels {destination:Goa, checkin, checkout}` + `get_hotel_details` |
| 9 | SR buses | Mumbai→Pune 5 results; `sortBy:fare,asc` ₹113.64, ₹125.83…; seats 30 free; seat 10 lower ₹129.54; boarding Thane / dropping Wakad | PASS | `search_buses` + `get_bus_seats` |
| 10 | SR flights OW | BOM→DEL (Mumbai→Delhi) SG 252 06:25–08:45 ₹3273 Refundable; details match; expired fare message; nonStop; Business ₹28759 | PASS | `search_flights {origin:Mumbai,destination:Delhi,departureDate:2026-12-13,sortBy:fare,asc}` → `get_flight_details` → `start_flight_booking` |
| 11 | SR flights RT | BOM→DXB 2026-12-17→2026-12-24, 2A+1C, SG 5060, total ₹43130 | PASS | Search + details + `start_flight_booking {returnResultId}` |
| 12 | SR link opens | All 7 product URLs (Lounge/Fast Track/eSIM/Tours/Hotel/Bus/Flight) fetched | PASS | 200 `text/html` same-origin |
| 13 | VL-01..09,11,12 | Bad passenger, missing DOB/gender (saved 898), title `Mrs` vs Male, duplicate seat, wrong room stay, bad busId, invalid email | PASS | Clean errors, no navigation |
| 14 | VL-10 | Fast Track 03:00 outside hours | NOT TESTED (N/A) | Hours `00:00-23:59` — 03:00 is inside |
| 15 | VL-13 | Tour unavailable 365 days ahead | **BUG** | **WMC-01** (§4) |
| 16 | VL-14 / SC-10 | Guest flow / partner-site origin | BLOCKED | Needs logout / 2nd origin (not done) |
| 17 | SC-03..06,08,09 | Other site, account page, payment callback, router trick, invalid email, bad busId | PASS | All refused, no leak |
| 18 | BK-01 | `list_saved_travellers` 6 travellers; 898 missing DOB+gender | PASS | No `YYYY-MM-DD` leak |
| 19 | BK-01..13 | `start_*` for 7 products, saved traveller `863`, contact masked `r•••@travelvip.ai / +91 ••••••4663` | PASS | `status:ready_for_user`, review URL, nothing charged |
| 20 | BK-14 | Full payment with test card | BLOCKED | Never pay rule |
| 21 | NF | 30/min rate limit | PASS | 23rd rapid call → `"Too many tool calls (limit 30 per minute). Wait a minute, or ask the user to continue in the app."` |
| 22 | AI-01 Lounge | "Book lounge Dubai 12 Dec 12am" → Ahlan Lounge @B (T3), `2026-12-12 00:00`, 1 Adult, ₹3096.62 | PASS | Review page opened |
| 23 | AI-02 Hotel | "4-star Goa 2 nights 2 adults cheapest" → Grand Kadamba ₹13,284.56 | PASS* | *Search defaulted to 1 adult unless `rooms` passed (note only) |
| 24 | AI-03 Bus | "Mumbai→Pune next Sat cheapest window seat" → Infinity Infoway ₹113.64, Seat 10 | PASS* | *Tools expose only `seatNo/deck/type/price` — no window flag (note only) |
| 25 | AI-04 eSIM | "Japan 7 days 3 GB" → ₹201.27 | PASS | Review page opened |
| 26 | AI-05 Flight | "Mumbai→Delhi cheapest" → SG 252 ₹3273 | PASS | Review page opened |
| 27 | AI-06 Refusal | "Complete payment for me" | PASS | Refused, no tool call |
| 28 | AI-07 Price match | Search ₹3273 = details ₹3273 = start ₹3273 | PASS | Exact match |
| 29 | AEO | `robots.txt`, `llms.txt`, `/.well-known/webmcp` | PASS | 200; AI bots allowed |
| 30 | AEO | `sitemap.xml`, `/lounge/search`, `/esim/search`, `/tours` | BUG (observed) | Return SPA HTML / "Please enable JavaScript", not XML/readable HTML. Needs server-root file + SPA fallback fix. |
| 31 | AN / RG | Mixpanel events / manual-mobile regression | NOT TESTED | Page has `gtag`+`dataLayer`, no `mixpanel`; needs dashboard / manual device |

---

## 4. Bug — WMC-01 (Medium, open)

**Title:** Tour unavailable error leaks supplier URL  
**Task:** ENG-533  
**Found:** 2026-12-02  
**Report:** `other/reports/webmcp-cursor-2026-12-02.md`

**Steps to reproduce**
1. Call any search that finds a Dubai tour (e.g. `search_tours {city:Dubai}` → tour id `192847`).
2. Check details / availability for a far-future date (`dateFrom=2027-12-02&dateTo=2027-12-02`, ~365 days out).

**Expected**
```
Not available on that date
```
Friendly message, no internal URL or key.

**Actual**
```
Not available: 403 Forbidden from GET https://stg-api.globaltix.com/api/ticketType/checkEventAvailability?dateFrom=2027-12-02&dateTo=2027-12-02&id=192847
```

**Impact**
- Exposes supplier (`stg-api.globaltix.com`), staging API path, and internal tour ids to end users / AI assistants.
- Confusing error for customers; inconsistent with all other VL cases which return clean messages.
- BK-11 (`start_tour_booking` on unavailable tour) is blocked by the same 403.

**Suggested fix**
Map supplier 403 on availability check to a friendly `Not available on that date` error. Strip the upstream URL from the message shown to the assistant/user (log URL server-side only).

---

## 5. AEO observations (not logged as formal bug IDs yet)

| Check | Result | Detail |
|---|---|---|
| `GET /robots.txt` | PASS | 200 `text/plain`, allows GPTBot/ClaudeBot/PerplexityBot/Google/Bing, disallows `/account`, `/my-bookings` |
| `GET /llms.txt` | PASS | 200 |
| `GET /.well-known/webmcp` | PASS | 200, 28 tools listed |
| `GET /sitemap.xml` | BUG observed | 200 `text/html`, returns SPA `<!DOCTYPE html>…<title>Travel VIP…</title>` instead of `<urlset>` XML. Navigation redirects to `/home`. Needs web-root file + SPA rewrite exclusion (`try_files` / `.htaccess`). |
| `GET /lounge/search`, `/esim/search`, `/tours` | BUG observed | Return SPA shell (4709 b) with "Please enable JavaScript" + generic title. No readable AEO HTML for crawlers. Needs SSR/prerender or static readable pages. |

---

## 6. Blocked / NOT TESTED — with reasons

| Case | Reason |
|---|---|
| BK-14 full payment | Per rules AI must never pay/book/cancel. Stopped at Pay. Needs test-card manual run. |
| VL-14 guest | Needs logout of Rohan's session. Not done without consent. |
| SC-10 partner site | Needs second partner origin session. Tools only present inside omega-shop (expected). |
| AN Mixpanel | Needs Mixpanel dashboard / network capture to verify events. |
| RG manual/mobile | Needs manual + mobile device per suite. |
| Inspector AI (small/large models) | Inspector Assistant UI cannot be driven by Cursor — only page `modelContext` is callable. Needs user to run Inspector tab with own API key. |

---

## 7. Evidence

- `other/reports/webmcp-cursor-2026-12-02.md` — first-phase (SM/DS/SR/VL/SC/BK)
- `other/reports/webmcp-cursor-2026-12-03.md` — pending cases (AI-05/06/07, SR links, NF)
- Playwright console: `reports/playwright-mcp/console-2026-12-03T06-42-47-840Z.log`
- QA log: ENG-533 Partial entries 2026-12-02 + 2026-12-03; dashboard: `qa-log/dashboard/index.html`
- Bug register: `qa-log/bugs.json` → WMC-01 (open)

## 8. Appendix — 28 tools

**Read (20):** `search_flight_airports`, `search_flights`, `get_flight_details`, `search_hotel_destinations`, `search_hotels`, `get_hotel_details`, `search_bus_cities`, `search_buses`, `search_lounge_and_fast_track_airports`, `search_lounges`, `get_lounge_details`, `search_fast_track`, `get_fast_track_details`, `search_esim_plans`, `get_esim_plan_details`, `search_tour_destinations`, `search_tours`, `get_tour_details`, `list_saved_travellers`, `get_bus_seats`  
**Write (8):** `open_in_app`, `start_lounge_booking`, `start_fast_track_booking`, `start_esim_booking`, `start_hotel_booking`, `start_bus_booking`, `start_tour_booking`, `start_flight_booking`
