# Bundle 2026-12-07 — Laptop UI (UI-*) results

**Date:** 2026-12-16  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Atul Ugale · Account P  

## Results

| ID | Result | Notes |
|----|--------|-------|
| UI-01 | **PASS** | 1440×900; no usable top bar; account control bottom-right (~836px top); menu opens upward (menu bottom 828 ≤ account top 836) |
| UI-02 | **PASS** | Logo Travel VIP; partner control **Partner Travel VIP**; Help **absent** (Account P has no cancellations access — expected) |
| UI-03 | **PASS** | Menu search `zzzznonmatch999` → hint: search in Flight bookings or Offline cancellations |
| UI-04 | **PASS*** | As Superadmin on BR1797414199814344 — see `UI-04-06-booking-layout.md` (*seat/meal None, not paid ancillaries) |
| UI-05 | **PASS** | Passengers/PNR section OK; no page sideways scroll |
| UI-06 | **PASS** | Narrow 1000px — no overflowX |
| UI-07 | **PASS** | 800×900; Open menu drawer; opens (aria-expanded true) and closes (expanded false, drawer off-screen) |
| UI-08 | **PASS** | Sign out → login → Sign In back to Users as Account P |

## Help needed
Optional: a BR with **paid** seat + meal + bag for stricter Booking F recheck. Layout pack otherwise complete.
