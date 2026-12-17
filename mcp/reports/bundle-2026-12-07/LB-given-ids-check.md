# Bundle 2026-12-07 — given IDs check (Delay Care)

**Date:** 2026-12-17  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Superadmin (`atulu@scandid.in`)  
**Action:** Read-only check. No booking, withdraw, or settle performed in this pass.

## IDs checked

| ID | What it is | Status now |
|----|------------|------------|
| BR1797501690974464 | RT DEL↔PNQ · SG 186 / SG 937 · 2 pax · Confirmed · Paid in full · Balance INR 0.00 | Flight booking |
| DC261217A97892DA | Atul Ugale · DEL SG186 · Lounge access | **Withdrawn** · “Lounge not available on DEL” · settlement cancelled · lounge not booked |
| DC26121768B087C0 | Saurabh Chawda · DEL SG186 | **Settled** · Cash payout INR 500.00 · UTR 25215375327573 |
| DC26121792BAF667 | Atul Ugale · PNQ SG937 | **Settled** · Lounge booked |
| BR1797502645805281 | Lounge ref for DC26121792BAF667 | **Confirmed** · Elysian Lounge FF · PNQ New Terminal · 28 Dec 2026 19:50 |

## LB pack against these IDs

| ID | Result | Notes |
|----|--------|-------|
| LB-01 | **PASS** | Earlier on CLM-DC-261204-89B66C: Approved, Not booked yet, Book lounge |
| LB-02 | **PASS** | Submitted DC26120914412EB9: no Book lounge |
| LB-03 | **FAIL** | Book lounge opened alpha-web signed in as **Atul Ugale (Nexus)**; date filled; airport empty |
| LB-04 | **FAIL** | Home still offers flights, hotels, bus, eSIM and other services |
| LB-05 | **PASS** | Checkout defaulted to TravelVIP house wallet; claim banner present |
| LB-06 | **PASS** | Manual book BR1797502645805281 Confirmed |
| LB-07 | **PASS** | DC26121792BAF667 Settled; lounge linked; Book lounge gone |
| LB-08 | **FAIL** | Lounge owner email/phone are CS (`atulu@scandid.in` / 7588557324), not traveller (`atul.ugale@gmail.com` / 9665498686) |
| LB-09 | **PASS** | Trail: atulu booked lounge; System settled; approval time 10:16 unchanged |
| LB-10 | **NOT TESTED** | Link lounge booking flow not run on these IDs |
| LB-11 | **NOT TESTED** | No remaining approved lounge claim + no-permission user |

## Earlier lounge (agent book, still open)

CLM-DC-261204-89B66C still **Approved · awaiting settlement**. Lounge BR1797500441377953 still **Pending** (BOM). Not used for LB-06/07/08 pass.

## Bugs

- **NEXUS-LB-03** — Book lounge does not fill departure airport; session is Nexus CS, not traveller
- **NEXUS-LB-04** — Claim lounge tab can reach full Home catalog
- **NEXUS-LB-08** — Confirmed claim lounge stores CS email/phone

## Evidence

- `DC261217A97892DA-withdrawn.png`
- `LB-07-DC26121792BAF667-settled.png`
- `LB-08-email-cs.png`
- `LB-03-lounge-search-airport-empty.png`
- `LB-04-home-other-services.png`
- `LB-05-checkout-wallet.png`
