# Claim Details missing Lounge QR and lounge details

**Date:** 2026-12-17  
**Environment:** DEV Nexus · customer Claim Details (mobile)  
**Tracker:** [ENG-1415](https://tracker.travelvip.ai/tasks/ENG-1415) · Assignee Saurabh Chawda · High · Bug · ENV DEV · Triage  
**QA bug id:** NEXUS-LB-CLAIM

## IDs

| Field | Value |
|---|---|
| Claim | DC26121792BAF667 |
| Flight | BR1797501690974464 · PNQ → DEL · SG 937 · Mon, 28 Dec |
| Lounge | BR1797502645805281 · Elysian Lounge FF · PNQ New Terminal · 28 Dec 2026 19:50 · Confirmed |
| Traveller | Mr Atul Ugale |
| Updates to | atul.ugale@gmail.com / +91 9665498686 |

## Result

| Rule | How tested | Status |
|---|---|---|
| After Benefit issued, Claim Details shows Lounge QR and lounge details | Customer Claim Details screenshot for settled claim DC26121792BAF667 after lounge BR1797502645805281 Confirmed | **FAIL** |

## Expected

Claim Details shows the Lounge QR / voucher plus lounge name, airport/terminal, visit date/time, and lounge booking ID.

## Actual

Status **Benefit issued** Thu, 17 Dec · 10:17. Copy: “Your claim has been approved and lounge access has been added to your booking!” Card: **DelayCare Benefit Added / Lounge Voucher**. No Lounge QR code, lounge name, airport/terminal, date/time, lounge booking ID, or pass details.

## Evidence

- `mcp/reports/bundle-2026-12-07/DC26121792BAF667-claim-details-no-qr.png`
- Tracker: https://tracker.travelvip.ai/tasks/ENG-1415
