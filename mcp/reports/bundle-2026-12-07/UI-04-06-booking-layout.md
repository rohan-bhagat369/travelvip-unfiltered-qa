# UI-04…06 — Flight booking layout

**Date:** 2026-12-16  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Superadmin (`atulu@scandid.in`)  
**Booking used:** BR1797414199814344 · Confirmed · BOM→DEL · PNR 9K7N7K  
**URL:** `/bookings/edit-flight/BR1797414199814344`

| ID | Result | Notes |
|----|--------|-------|
| UI-04 | **PASS*** | 1440×900: scrolled full page; no horizontal overflow; services / Add services / baggage / passengers visible; no cut-off observed |
| UI-05 | **PASS** | Passengers (1) / PNR section present; page scrollWidth = viewport; no sideways page scroll |
| UI-06 | **PASS** | 1000×900: no overflowX; page still readable |

\\* **Caveat:** Plan asked for booking F with seats+meals+baggage **added**. This BR shows baggage allowance and seat/meal slots as **None** (not purchased). Layout still verified. Prefer a BR with paid seat/meal for strict F if available.
