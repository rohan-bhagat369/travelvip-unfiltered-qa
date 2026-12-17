# ENG-1095 — preprod-next-shop QA (no book)

**Date:** 2026-12-10  
**Env:** https://preprod-next-shop.travelvip.ai · API `https://preprod-next-api.travelvip.ai` · partner `smt`  
**Constraint:** Do **not** book  
**Tracker:** https://tracker.travelvip.ai/tasks/ENG-1095  
**Overall:** **Partial** (1096/1097/1099 Pass · 1098 Not tested without confirmation poll · stale-token note)  
**Update 2026-12-11:** ENG-1097 verified via cancel on existing `BR1796305798586925` (no new book).

---

## Scope (same as delta-shop)

| ID | Change | Result |
|----|--------|--------|
| **ENG-1096** | Partner signature headers on flight APIs (`X-Request-Id`, `X-Timestamp`, `X-Signature`, `X-Correlation-ID`) | **PASS** |
| **ENG-1097** | Cancel API sends `pnr` | **PASS** (2026-12-11 · existing BR; see below) |
| **ENG-1098** | Booking status polling on confirmation | **NOT TESTED** (no book) |
| **ENG-1099** | Clear past dates in flight search widget | **PASS** |

PHP `pid`/`key` on guest login tokens (fixes `MISSING_TOKEN_PID`): **PASS** for **fresh** guest tokens.

---

## Surfaces

| Surface | Path | ENG-1096 | ENG-1099 | Search |
|---------|------|----------|----------|--------|
| Normal Flight V2 | `/flights/search` | Pass | Pass | Pass (BOM–DEL 16 Dec) after fresh guest token |
| Flexicancel | `/flexicancel/search` | Pass | Pass | Pass (`fareType=flexi_cancel`) |
| JSP | `/jsp/search` | Widget/date Pass · search not re-hit (UI flake) | Pass | Partial |

---

## ENG-1096 — signature headers

Successful `POST /api/v2/flight/search` (after fresh guest token) included:

- `x-request-id`
- `x-timestamp`
- `x-signature`
- `x-correlation-id`
- `authorization: Bearer …`

Sample request id: `cfd352ee-15dc-4a70-9d6f-3629ae2695ef` → HTTP **200**, SRP listed IndiGo options (e.g. 6E 6704 ₹7,280.72).

Flexicancel: `POST /api/v2/flight/search?…&fareType=flexi_cancel` + offers → **200**, all four signature headers present.

---

## Guest token / `MISSING_TOKEN_PID`

| Token | Claims | Flight search |
|-------|--------|---------------|
| Stale `avpt` from **2026-12-02** | `userId` + `tokenDate` only (**no** `pid`/`key`) | **401** `MISSING_TOKEN_PID` → UI “No Flights Available” |
| Fresh guest via `GET /api/checkGuestLogin` | `type: guest`, `pid: smt`, `key: palsgcvgscvvs`, `tokenDate: 2026-12-10` | **200** |

**Note:** App did not auto-refresh the stale guest token when search returned `MISSING_TOKEN_PID`. Clearing `avpt` (and related auth keys) forced a new guest login with `pid`/`key`. Worth a follow-up so shop re-issues guest token on this error.

Early session also saw one `MISSING_REQUEST_ID` when signature headers were absent on the first search; after guest refresh, headers were consistently present.

Evidence screenshot: `ENG1096-srp-after-fresh-guest-token.png`

---

## ENG-1099 — past dates

- Calendar (today **2026-12-10**): Dec **1–9** not selectable; **10+** selectable; footer empty until a future day picked.
- Seeded `localStorage.flightSearchQuery` with `PreferredDepartureTime: 2026-12-01` → on `/flights/search`, `/flexicancel/search`, `/jsp/search` UI showed **Departure → Date** (empty), not 1 Dec. Past date not displayed.

---

## ENG-1097 — cancel sends `pnr` (2026-12-11)

Existing booking (no new book): `BR1796305798586925`, `pnr: S1EHMR`.

Body sent:

```json
{"bookingId":"BR1796305798586925","action":"CANCEL","pnr":"S1EHMR","remarks":"cancelled by user"}
```

Plus ENG-1096 headers (`X-Request-Id`, `X-Timestamp`, `X-Signature`, `X-Correlation-ID`).

| Attempt | Result |
|---------|--------|
| Replay of captured cURL (stale `X-Timestamp`) | **401** `TIMESTAMP_OUT_OF_WINDOW` (drift ~96s) |
| Re-signed fresh timestamp + same body | **200** · `data.pnr: "S1EHMR"` · `cancellationRequest.status: "Cancellation Requested"` · message: PNR already cancelled · `duplicate: true` (`createdAt: 2026-12-11T06:22:51Z`) |

**PASS:** cancel request includes `pnr` and API echoes/processes that PNR. Evidence: `ENG-1097-cancel-BR1796305798586925.json`.

## ENG-1098

Not tested — needs confirmation-page status polling during an in-flight book (no book this run).

---

## Verdict vs delta-shop (7 Dec)

Delta had 1096/1097/1099 Pass and 1098 open. On preprod-next (no book): **1096 + 1099 Pass**; **1097 + 1098 blocked by no-book**; watch **stale guest JWT without pid**.
