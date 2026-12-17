# LB-10 / LB-11 — blocked (no second approved lounge claim)

**Date:** 2026-12-17  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Superadmin (`atulu@scandid.in`)  
**Action:** Read-only. Link dialog opened and cancelled. No Link and settle, no Book lounge, no approve.

## Plan

| ID | Steps | Expected |
|----|-------|----------|
| LB-10 | On **another** approved lounge claim, use **Link lounge booking…**: choose a lounge booking made for this traveller, add a note and click **Link and settle**. | Claim settles with that lounge linked. |
| LB-11 | With a user who cannot settle cancellations, open an approved lounge claim and click **Book lounge**. | Refused with a message about needing the permission to settle cancellations. |

## What was checked

1. Claims **Awaiting settlement** = **1** row only: `CLM-DC-261204-89B66C` · BR1796298661182872 · Atul Ugale · DEL SG 476 · Lounge access · **Approved · awaiting settlement** · Lounge booked · `BR1797500441377953`.
2. Claim page: Book lounge is gone. Lounge `BR1797500441377953` still **Pending** (Adani Lounge T2 BOM · 23 Dec 2026 09:30 · CS status Order Pending). Copy: claim settles by itself when the lounge is confirmed.
3. **Link lounge booking…** dialog: lounge `BR1797500441377953` · Booked for this claim · Pending · Note required · **Link and settle**. Dialog cancelled. Claim still Approved · awaiting settlement.
4. This claim is the original Book-lounge claim, not **another** approved lounge claim with a separate traveller lounge booking to link. Linking the still-Pending booking would not match LB-10.
5. LB-11 needs an approved lounge claim that still shows **Book lounge**. None is open. Superadmin can settle, so it cannot stand in for the permission check.

## Results

| ID | Result | Notes |
|----|--------|-------|
| LB-10 | **BLOCKED** | No second approved lounge claim. Remaining claim already booked via Book lounge; lounge still Pending. |
| LB-11 | **BLOCKED** | No approved lounge claim with Book lounge still available; no no-permission login used. |

## Unblock

1. **LB-10:** Approve one more Delay Care claim with Lounge access. Book a lounge for that traveller **outside** Book lounge (or send an existing confirmed lounge BR for that traveller). Send claim id + lounge BR. Do not use Book lounge on that claim.
2. **LB-11:** Approve one more lounge claim and **do not** book it. Send the claim id and a Nexus login that cannot settle cancellations.
3. **PL-01…14:** Send a confirmed smt flight BR with Balance due.

## Evidence

- `mcp/reports/bundle-2026-12-07/LB-10-link-lounge-dialog.png`
