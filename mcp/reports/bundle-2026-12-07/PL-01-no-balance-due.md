# PL-01 — Balance due booking not found

**Date:** 2026-12-17  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Superadmin (`atulu@scandid.in`)  
**Result:** **BLOCKED** (Booking D missing)

## What was checked
1. Flight bookings search `due` → **0 bookings**
2. Known confirmed BRs all **Paid in full / Balance INR 0.00**, no **Settle amount due**:
   - BR1797426741371867
   - BR1797414199814344
   - BR1796812687545856
   - BR1797484856194439 (17 Dec · smt · Confirmed · Balance 0)

## Unblock
- Send a BR that already has **Balance due**, or
- Say **create due** on a confirmed future smt BR (baggage Change · Customer pays). Plan note: UI may not show Settle until Dev fix.
