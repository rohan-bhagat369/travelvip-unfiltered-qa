# ENG-944 — Assisted booking v2 WhatsApp options · Quick flow (gamma)

**Date:** 2026-11-29 · **Env:** gamma-nexus + alpha-web + zenith-shop · partner `smt` · tier TravelxVIP Premium  
**Agent:** Rohan Bhagat (Nexus Superadmin) · **Customer phone:** +91 7219784663

## Booking

| Field | Value |
|-------|--------|
| **BR** | `BR1795952858383151` |
| **PNR** | `SIM-VN2AUN` |
| **Status** | Confirmed |
| **Route** | DEL → PNQ · 10 Dec 2026 · 1 adult |
| **Flight** | Air India Express IX 1057 + IX 2717 (1 stop BBI) |
| **Fare** | ₹5,920 |
| **Share link** | https://zenith-shop.travelvip.ai/shared-options/Clcz-JjCJ44Id4rbU7aO9A |

## Results

| Step | How tested | Status |
|------|------------|--------|
| 1 Nexus Book for customer → alpha-web signed in | smt / default / Premium → Book now | **PASS** |
| 2 Shortlist + Send options WhatsApp | 1 option (only inventory for DEL-PNQ); send to 7219784663 | **PASS** (1 option — inventory limit, not UI bug) |
| 3 Customer opens link, picks, confirms | Phone OTP login · Confirm this option | **PASS** |
| 4 Nexus My recommendations badge + choice + Book this | Customer selected → Booked + BR + Open booking | **PASS** |
| 5 Book this → book & pay | Actor session; Confirmed | **PASS** |
| 6 Assign owner | Suggested Rohan Bhagat #17678 (“matches number options were sent to”); email ticked; assigned | **PASS** |
| 7 WhatsApp confirmation | Phone prefilled 7219784663; message with BR + route + view link; Open WhatsApp ready | **PASS** (manual Send by QA) |

## Notes

- Earlier send to 9665498686 (Atul) also reached selected; primary quick-flow evidence is **7219784663**.
- Round trip / My options / edge cases E1–E16: **NOT TESTED** this run (quick flow only). E1 phone-mismatch seen once on wrong session → PASS incidental.
- Setup checklist (migrations, SMTP, route 162): assumed already on gamma (feature worked E2E).
