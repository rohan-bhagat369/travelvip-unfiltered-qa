# ENG-1095 — three surfaces changelog (no book)

**Date:** 2026-12-11  
**Env:** https://preprod-next-shop.travelvip.ai · API `preprod-next-api` · partner `smt`  
**Constraint:** Do **not** book  
**Tracker:** https://tracker.travelvip.ai/tasks/ENG-1095  

| Login | Surface |
|-------|---------|
| `9665498686` / OTP `4343` | `/flights/search`, `/flexicancel/search` |
| `7588557324` / OTP `4343` | `/jsp/search` |

**Overall:** **Partial** — 1096/1097/1099 Pass on tested surfaces; **1098** still not tested (no book); UI OTP broken (workaround: API verify).

---

## Changelog matrix

| ID | Change | Flights | Flexicancel | JSP |
|----|--------|---------|-------------|-----|
| **ENG-1096** | Signature headers on flight APIs | **PASS** | **PASS** | **PASS** (APIs) |
| **ENG-1097** | Cancel sends `pnr` | **PASS** (earlier today, existing BR) | — | — |
| **ENG-1098** | Status polling on confirmation | **NOT TESTED** | **NOT TESTED** | **NOT TESTED** |
| **ENG-1099** | Clear past dates | **PASS** | **PASS** | **PASS** |

Registered JWT claims (both numbers): `type=registered`, `pid=smt`, `key=palsgcvgscvvs` — no `MISSING_TOKEN_PID`.

---

## Surface details

### 1) Normal Flight V2 — `/flights/search` (9665498686)

- Logged-in search BOM–DEL → SRP with IndiGo + prices.
- `POST /api/v2/flight/search` + `GET …/offers` → **200**, all four headers: `X-Request-Id`, `X-Timestamp`, `X-Signature`, `X-Correlation-ID`.
- Past date not shown as selected; calendar Dec present.
- Evidence: `flights-loggedin-srp.png`

### 2) Flexicancel — `/flexicancel/search` (9665498686)

- Seeded past date `2026-12-01` → **not** displayed.
- Search BOM–DEL 18 Dec → SRP (Akasa) with prices.
- APIs use flexi path (`fareType=flexi_cancel` / `FLEXI_CANCEL_FLIGHT`) → **200** + all signature headers.
- Evidence: `flexicancel-loggedin-srp.png`

### 3) JSP — `/jsp/search` (7588557324)

- Page loads **Journey Select Plus Pack Flights** (pack usage #1 / 12 remaining).
- Past date cleared on widget.
- Search succeeds with signature headers, but navigates to **`/flexicancel/search-results`** and calls **`fareType=flexi_cancel`** (same as Flexicancel). SRP shows flights/prices.
- Direct `/jsp/search-results;…` redirected to `/home` earlier.
- Evidence: `jsp-search-to-flexicancel-srp.png`  
- **Note:** Confirm with eng whether JSP→flexicancel routing/fareType is intentional for Journey Select Plus.

---

## Blockers / bugs

### UI OTP login (shop) — Fail

Shop `GET /api/verifyOtp?...&msgId=undefined&otpId=undefined&otp=4343` → **HTTP 500**.  
`sendOtp` returns only `{status:0,message:Success}` (no ids).  

API OTP **works** when `msgId`/`otpId` are omitted: `verifyOtp` → status 0 + registered token.  
Used API login inject for changelog checks.

**Bug id:** `ENG1095-PREPROD-02`

### ENG-1098

Opened confirmation for `BR1796305798586925` → “No bookings found”; no status poll calls. Needs a live book to confirmation (user said do not book).

### Prior open

`ENG1095-PREPROD-01` — stale guest JWT without pid (from 10 Dec).

---

## Verdict

| Item | Status |
|------|--------|
| ENG-1096 all 3 surfaces | Pass |
| ENG-1097 | Pass (existing BR cancel earlier) |
| ENG-1099 all 3 surfaces | Pass |
| ENG-1098 | Not tested (no book) |
| Shop OTP UI | Fail → ENG1095-PREPROD-02 |
