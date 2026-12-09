# REL1207-TIMELINE-01 — My bookings Timeline empty

**Bug id:** REL1207-TIMELINE-01  
**Severity:** Medium  
**Status:** open  
**Booking:** **BR1796652917847659** (PNR K8IWGV · GAU→IXA · Confirmed)  
**Checked:** 2026-12-09 · Nexus prod · partner Travel VIP · Atul Ugale superadmin  

## Steps
1. Assisted booking → **My bookings**
2. On row BR1796652917847659 click **Timeline**

## Actual
- Dialog opens: “Timeline · BR1796652917847659” / “Who did what on this booking.”
- Event list is **empty** (no rows)

## Expected
- Same ownership / status / payment events as booking detail timeline

## Contrast
- Flight detail `/bookings/edit-flight/BR1796652917847659` → **What happened → Timeline (4)**:
  - System → Confirmed
  - Provider → Confirmed · PNR K8IWGV
  - System → Pending
  - Partner wallet → Captured INR 3,219.00 (#1007)

## Notes
Not required for TIER-04; found while on My bookings for assign flow.
