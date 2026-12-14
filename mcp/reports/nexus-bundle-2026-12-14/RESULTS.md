# QA: Nexus bundle 2026-12-07 — executed on dev-nexus

**Date:** 2026-12-14  
**Env:** https://dev-nexus.travelvip.ai  
**Account used:** Superadmin Rohan Bhagat (`rohan@scandid.in`) — Account **S**  
**Fixture booking:** `BR1797253454242437` (smt · Confirmed · PNQ→DEL · 15 Jan 2027 · PNR `SIM-IZI8YA`)  
**Source plan:** Tracker doc [QA test plan: bundle 2026-12-07 (Nexus)](https://tracker.travelvip.ai/tasks/documents/e5ce87cb-b0ef-464d-8054-6be7e5c157a5)

**Overall:** **Partial** — UI pack largely Pass; Payment-link blocked by known due UI bug; Claims not in menu; Partner-admin user cases need Accounts P/O/X/H.

---

## Fixtures found / missing

| Need | Status |
| --- | --- |
| Account S (superadmin) | Available — Rohan |
| Accounts P / O / X / H / C | **Missing** — not provided; cannot run partner-admin isolation |
| Booking D (balance due + Settle) | **Not found** among 6 recent Confirmed smt books; creating due via SSR hit known issue |
| Booking F (seats/meals/baggage) | Used `BR1797253454242437` (SSR edit available; DelayCare Active). Native seat/meal/bag not pre-added |
| Claim L (approved Delay Care lounge) | **Missing** — no Claims menu / `/claims` → 404 |
| Test contact + PayU test pay | Not needed (PL blocked before pay) |

---

## 4. Laptop-friendly booking pages (UI)

Fixture: `BR1797253454242437` · Chrome viewports laptop 1360 / narrow 1000 / tablet 800.

| ID | Result | Notes |
| --- | --- | --- |
| UI-01 | **Pass** | No top AppBar. Account control is FAB bottom-right; menu opens **upwards** with Profile + Sign out |
| UI-02 | **Pass** | Partner **Travel VIP** under logo; Help visible for superadmin (cancellations access) |
| UI-03 | **Pass** | Nonsense search → `Nothing in the menu matches… search in Flight bookings or Offline cancellations` |
| UI-04 | **Pass** | Booking page readable; Passengers + Edit seats/meals/baggage + Price present; no cut-off in laptop shot |
| UI-05 | **Pass** | Passengers-by-PNR table fits (`scrollWidth == clientWidth`) |
| UI-06 | **Pass** | Narrow 1000px still readable |
| UI-07 | **Pass** | Burger present; drawer opens (`aside` x −248 → 0; `is-drawer-open`) |
| UI-08 | **Pass** | Sign out → `/login`; Sign in → `/recent-bookings` |

Evidence: `UI-laptop-booking.png`, `UI-01-account-menu.png`, `UI-narrow-booking.png`, `UI-07-after-burger.png`

---

## 2. Payment link (PL)

| ID | Result | Notes |
| --- | --- | --- |
| PL-01 | **Fail** (known issue) | No Balance due alert / Settle amount due on existing books (Balance INR 0.00). After SSR **Baggage → Add**, Price ₹500, Paid by **Customer pays**, Charge customer, remark saved — reload still **Paid in full / Balance 0** — matches plan known issue (14 Dec) |
| PL-02 … PL-14 | **Blocked** | Depends on Settle amount due (PL-01) |

Evidence: `PL-ssr-ready-save.png`, `PL-01-after-due-attempt.png`

Scanned also (all Balance 0):  
`BR1797253252170184`, `BR1797251043634452`, `BR1797250929336574`, `BR1797249563684123`, `BR1797247166613534`

---

## 3. Lounge from Delay Care claim (LB)

| ID | Result | Notes |
| --- | --- | --- |
| LB-01 … LB-11 | **Blocked** | No **Claims** item in sidebar (Work queues / Services / Admin). `/claims` → **404 Oops**. Cannot open Claim L |

---

## 1. Users and roles (U)

| ID | Account needed | Result | Notes |
| --- | --- | --- | --- |
| U-01 … U-08 | P (+ O/X/H) | **Blocked** | Only Superadmin session available |
| U-09 | S | **Partial** | `/create-user` opens **ADD NEW USER**; **Select PID** present; **superadmin** role shown. Could not confirm full role list / **CS Team** (PID picker options did not load in automation) |
| U-10 | S | **Blocked** | Need Account X to move partners end-to-end without risking live users |
| U-11 | S | **Blocked** | Need Account O + CS Team role visible |
| U-12 | S | **Blocked** | Skipped create/delete on Partner B without explicit QA test email |

Users list works (`/users`, cross-partner rows). Edit opens `/edit-user/4` (**UPDATE USER DETAILS**, roles incl. superadmin).  
**Add user** path: Admin → `/create-user` (not labeled on list page itself — link under Admin).

Evidence: `users-list.png`, `U-edit-user.png`, `U-09-create-user.png`

---

## Bugs / follow-ups

| Id | Severity | Title | Status |
| --- | --- | --- | --- |
| NEXUS-PL-DUE | High | SSR baggage “Customer pays” does not surface Balance due / Settle amount due on booking page | open (confirms plan known issue 14 Dec) |
| NEXUS-CLAIMS-404 | High | Claims UI missing on dev-nexus (`/claims` 404; no menu entry) — Delay Care lounge pack untestable | open |

Need from Akshay / team to finish pack:
1. Fix Balance due UI (or hand a booking that already shows Settle amount due)
2. Confirm Claims route / deploy on dev-nexus + Claim L fixture
3. Partner admin Account **P** (and O/X/H/C) for U-01..08 / LB-11

---

## Score

| Area | Pass | Fail | Partial | Blocked |
| --- | ---: | ---: | ---: | ---: |
| UI | 8 | 0 | 0 | 0 |
| PL | 0 | 1 | 0 | 13 |
| LB | 0 | 0 | 0 | 11 |
| U | 0 | 0 | 1 | 11 |
| **Total** | **8** | **1** | **1** | **35** |
