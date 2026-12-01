# ENG-822 — Nova (Node) status for Dev

**Env:** `https://dev-nova-api.travelvip.ai`  
**Creds:** api-staging partner `vgm` / tier `10546901`  
**Compare:** Canary where noted  
**Last retest:** 2026-11-27 · Tracker [ENG-822](https://tracker.travelvip.ai/tasks/ENG-822)

---

## 1) What we tested

| # | Area | How tested | Result |
|---|------|------------|--------|
| 1 | Auth (`/auth/partner/token` + `/v1/auth/session`) | Native on Nova | **Working** — session 200 |
| 2 | Flight meta (airports, airlines, citySearch) | Sanity + full payload | **Working** |
| 3 | Flight search → details → fareRules → pricing → SSR | Full payload + live chain | **Working** (when inventory present) |
| 4 | Flight issue-ticket → status | Live book | **Working E2E** (with unique pax) |
| 5 | Hotel autocomplete / search / details / prebook | Sanity + full payload | **Working** |
| 6 | Hotel finalize → status | Live book | **API Working** — finalize 200 + BR; Confirmed blocked by supplier balance |
| 7 | Hotel bookings history / status / detail | Full payload | **Working** (prior 500 fixed) |
| 8 | Cab locations / search / fare | Sanity + full payload | **Working** |
| 9 | Cab finalize → status | Live book | **Working E2E** — Confirmed |
| 10 | Full Postman route pack (43 endpoints) | Node vs Canary | **36 PASS / 1 WARN / 2 DIFF / 4 SKIP** (skip = no flight inventory for chain) |
| 11 | DB (`travelx`) for live BRs | Overview + history + payment + PNR | **3/4 PASS** · 1 CHECK (see issues) |

**Not tested yet (Dev ask):** beta-shop UI (`https://beta-shop.travelvip.ai/home`)

---

## 2) End-to-end live books (Nova) — latest

| Product | BR | API outcome | DB outcome | E2E? |
|---------|----|-------------|------------|------|
| **Cab** | BR1795760721521021 | **Confirmed** | item Confirmed · wallet captured | **YES** |
| **Flight** | BR1795761481385115 | **Confirmed** | item Confirmed · wallet captured · PNR `9DRIPG` | **YES** |
| **Hotel** | BR1795760694447913 | finalize **200** → status **Failed** | Failed · CAPTURE→**REFUND** | **Partial** — API OK; vendor rejected (agent balance) |
| Flight (duplicate pax) | BR1795760792486772 | stuck **Pending** | Pending · wallet **captured** · no local PNR | **No** — see Issue A |

---

## 3) Issues for Dev

| ID | Severity | Issue | Evidence | Ask |
|----|----------|-------|----------|-----|
| **A** | Medium | Flight issue can stay Pending with wallet captured when Riya returns “ticket already for passenger” | BR `BR1795760792486772` · Mattermost critical: *Ticket booked already… Riya PNR BX27HK0004* · DB: captured, `airline_pnr` NULL | Prefer map to Failed + refund (don’t leave Pending/charged). Reconcile this BR. |
| **B** | High (env) | Hotel Confirmed blocked — Riya agent balance insufficient | BR `BR1795760694447913` · Mattermost + API message · DB refunded correctly | Top up hotel agent balance so we can sign off Confirmed hotel E2E |
| **C** | Low | `POST /v1/hotels/booking/request-action` Node **401** vs Canary **404** | Full payload pack | Ops-only (`X-Api-Key`) — confirm intended code. **Not** B2B partner book path |
| **D / NOVA-DB-01** | **wontfix** | `booking.status` stays `pending` even when item is Confirmed/Failed | **Same on Canary + Nova** — not a Node regression. API item status OK | Left alone for ENG-822 Nova signoff |

**Closed (fixes hold):** Hotel finalize HTTP 500 · Hotel bookings history HTTP 500 · Auth Invalid tierId

---

## 4) One-line summary for Dev

> Nova B2B API for **Cab and Flight is working end-to-end** (Confirmed + DB). **Hotel API path works** (finalize + refund on fail) but **Confirmed hotel needs agent balance**. One flight Pending was **same-passenger collision** — please improve fail/refund handling. **beta-shop UI** still not QA’d.

---

## Evidence

- `other/_scratch/NOVA-FULL-RETEST-2026-11-27.md`
- `other/_scratch/NOVA-DB-CHECKS-2026-11-27.md`
- `other/_scratch/NOVA-LIVE-BOOK-REPORT.md`
- `other/_scratch/nova-flight-retry-unique.json`
