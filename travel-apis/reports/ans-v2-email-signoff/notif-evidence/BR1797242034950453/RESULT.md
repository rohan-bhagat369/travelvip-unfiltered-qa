# BR1797242034950453 — Preprod Benepik Flight Confirmed (page ↔ email)

**Env:** `https://preprod-benepik.travelvip.ai/flight-booking/v2/booking-details/BR1797242034950453`  
**Partner:** bnp · Checked **2026-12-14** · Page user: **Akash** (logged in)

## Channel receipt

| Channel | Result | Subject |
|---------|--------|---------|
| User | **PASS** | `[PREPROD] Benepik \| Flight Booking Confirmed \| PNR - F7HKWM` |
| Admin | **PASS** | `Benepik \| Flight Booking Confirmed \| PNR - F7HKWM` |
| CS CSV2 | **PASS** | `[TravelVIP CSV2] Flight Booking [BR…]` → Ticketed |

## Page ↔ User/Admin email match

| Field | Booking page | User / Admin email | Status |
|-------|--------------|--------------------|--------|
| Status | Confirmed | Confirmed / Ticket Confirmation | **PASS** |
| BR | BR1797242034950453 | (subject uses PNR; CS has BR) | **PASS** |
| Booking date | 14 Dec 2026 | 14/12/2026 | **PASS** |
| PNR | F7HKWM | F7HKWM | **PASS** |
| Route | IXA → GAU | IXA → GAU | **PASS** |
| Travel date | Thu 21 Jan 2027 | Thursday 21 Jan 2027 | **PASS** |
| Flight | Akasa Air QP 1324 | Akasa Air \| QP 1324 | **PASS** |
| Times | 03:15 PM → 04:20 PM | 15:15 → 16:20 | **PASS** |
| Duration | 1h 5m nonstop | 1h 5min | **PASS** |
| Cabin | ECONOMY · Refundable | ECONOMY · **SAVER** | Soft |
| Baggage | Cabin 7 Kg · Checked 15 Kg | Carry On 7 Kg · Check-In 15 KG | **PASS** |
| Seats | Rohan 32E · Akash 32B | same | **PASS** |
| Pax | Rohan Bhagat · Akash Tayde | same | **PASS** |
| Contact | +91 7219784663 · rohan@travelvip.ai | same | **PASS** |
| Base | ₹3,804.00 | INR 3804.00 | **PASS** |
| Tax | ₹4,011.38 | INR 4011.38 | **PASS** |
| Convenience | ₹1,500.00 | INR 1500.00 | **PASS** |
| Total | ₹9,315.38 | INR 9315.38 | **PASS** |

## Softs (not fail)

- Page cabin **Refundable** vs email fare brand **SAVER**.
- Admin subject missing `[PREPROD]` (User has it).
- CS chrome **TravelVIP CSV2** (not Benepik); early CS stages Origin/Dest **—**.

## Preprod Nexus (`preprod-nexus.travelvip.ai` · edit-flight/8057)

| Field | Nexus | Page / Email | Status |
|-------|-------|--------------|--------|
| Present | Yes · partner **bnp** · Confirmed | — | **PASS** |
| Route / flight | IXA→GAU · QP 1324 · 15:15–16:20 | same | **PASS** |
| PNR | F7HKWM | same | **PASS** |
| Pax / seats | Rohan 32E · Akash 32B | same | **PASS** |
| Price total | INR 9,315.38 | same | **PASS** |
| Contact | rohan@travelvip.ai · 7219784663 | same | **PASS** |
| Payments rollup | Captured **INR 18,630.76** (Wallet #4082 + benepik #4083, each 9,315.38) | Page/email total **9,315.38** | **Flag** — double capture display |

## Cancellation Requested (same day · ~4:43–4:44 PM)

### Nexus
- Banner: **Review cancellation request**
- **Request #722** · labelled Full cancellation · status **Requested** · Provider Pending
- Estimated refund **INR 3,907.69** · Charge/Refund —
- Booking header still **Confirmed** (pipeline not moved off Confirmed yet)

### Emails

| Channel | Result | Subject / notes |
|---------|--------|-----------------|
| User | **PASS** | `[PREPROD] Benepik \| Flight Cancellation Requested \| for - F7HKWM` |
| Admin | **PASS** | `Benepik \| Flight Cancellation Requested \| for - F7HKWM` |
| CS CSV2 | **PASS** | Stage **Cancellation Requested** · Request ID **722** · est. refund **3907.69** · penalty **750** · pax **Akash Tayde** |

### Page ↔ email ↔ Nexus match

| Field | Page / Email | Nexus / CS | Status |
|-------|--------------|------------|--------|
| Cancel requested | Yes (Akash Tayde Requested) | Request #722 Requested | **PASS** |
| Est. refund | Email **INR 3907.69** | Nexus / CS **3907.69** | **PASS** |
| Est. penalty | Email **INR 750.00** | CS **750.00** | **PASS** |
| Pax scope | Rohan **Confirmed** · Akash **Cancellation Requested** | CS passenger-wise: **Akash only** | Soft vs Nexus “Full cancellation” label |

## Cancellation settled + Cancelled emails (~4:48 PM)

### Nexus (`/cancellations/BR1797242034950453`)
- Booking status **Partially Cancelled** · OPEN REQUESTS **None** · **Nothing left to settle**
- Request **#722** settled 14 Dec 2026 · PAX2 Akash **Cancelled** · PAX1 Rohan **Confirmed / Travelling**
- Wallet credit **₹3,907.69** · penalty/fees kept **₹1,500** (statement) · Refund #722 PAX2

### Cancelled emails

| Channel | Result | Subject / content |
|---------|--------|-------------------|
| User | **PASS** | `[PREPROD] Benepik \| Flight Booking Cancelled \| for -F7HKWM` · body **Partially Cancelled** · Akash Cancelled · Rohan Confirmed · refund **3907.69** · penalty **750** |
| Admin | **PASS** | `Benepik \| Flight Booking Cancelled \| for -F7HKWM` · same amounts/pax |
| CS CSV2 | **PASS** | Stage **Booking Cancelled** · Req **722** · refund **3907.69** · penalty **750** · pax Akash |

### Match nexus ↔ email
Refund **3907.69** / penalty **750** / Akash cancelled / Rohan confirmed — **PASS**.

### Softs
- Subject says **Cancelled**; body banner **Partially Cancelled** (correct for 1/2 pax).
- Nexus copy “All 2 passengers are cancelled” while PAX1 still travelling.
- Nexus MONEY header “Refunded ₹7,815.38” vs actual wallet refund **₹3,907.69**.
- Prior: payment double-capture display (18,630.76).

## Verdict

**PASS** — Nexus cancellation **settled** (#722); User/Admin/CS **Cancelled** emails received and refund amounts match.

Evidence: `nexus-cancellation-settled.png` · `email/user-cancelled.png` · `email/admin-cancelled.png` · `email/cs-cancelled.png`
