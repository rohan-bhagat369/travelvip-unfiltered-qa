# BR1796973801150037 — Benepik Flight Cancel lifecycle (DEV) · 1 pax

| Channel | File | Subject / stage | Time | Verdict |
|---------|------|-----------------|------|---------|
| User | `user-confirmed.png` | `[DEV] Benepik \| Your Flight Booking Confirmed \| BR…` | 12:54 PM | PASS |
| Admin | `admin-confirmed.png` | same as User | 12:54 PM | PASS |
| CS CSV2 | `cs-ticketed.png` | `[DEV] CSV2 Benepik \| Your Flight Booking \| BR…` Ticketed | 12:54 PM | PASS |
| User | — | Cancellation Requested | — | **NOT RECEIVED** |
| User | `user-partially-cancelled.png` | Partially Cancelled | 1:00 PM | PASS |
| Admin | `admin-partially-cancelled.png` | Partially Cancelled | 1:00 PM | PASS |
| CS CSV2 | `cs-partially-cancelled.png` | Partially Cancelled · charge 6400 · refund 1010 | 1:00 PM | PASS |
| User | `user-cancelled.png` | Cancelled · charge 14600 · refund 1355 | 1:02 PM | PASS |
| Admin | `admin-cancelled.png` | Cancelled · same | 1:02 PM | PASS |
| CS CSV2 | `cs-cancelled.png` | Booking Cancelled · charge 14600 · refund 1355 | 1:02 PM | PASS |

**Inboxes:** User `rohan@travelvip.ai` · Admin/CS `rohan@scandid.in` (CS To: `devcs@travelvip.ai`)  
**API:** Cancelled · onward `SIM-0TWI83` 6400/1010 · return `SIM-KMB6JT` 8200/345 · totals **14600 / 1355**  
**Amount paid (email):** **INR 17054.54** (original; not reduced by refund) · ECONOMY · both PNRs in chrome header · Template Benepik ANS V2
