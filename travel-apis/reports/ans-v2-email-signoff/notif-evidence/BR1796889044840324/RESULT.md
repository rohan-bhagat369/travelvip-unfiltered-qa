# BR1796889044840324 — Benepik ANS V2 Flight emails

**Env:** `https://dev-benepik.travelvip.ai` · API status **Partially cancelled** (`dev-benepik-api`)  
**Trip:** RT DEL↔PNQ · 14 Jan / 19 Jan 2027 · AI 1730 / AI 1853 · 1 ADT · PNRs `SIM-D0VRE6` / `SIM-R7E055`  
**UI page:** Login Failed (session expired) — status from API + emails  
**Captured:** 2026-12-10

| Action | User | Admin | CS | Result |
|--------|------|-------|-----|--------|
| Confirmed | Yes | Yes | Yes (Ticketed) | **PASS** |
| Cancellation Requested | Yes | Yes | Yes | **PASS** |
| Partially Cancelled | Yes | Yes | Yes | **PASS** |

ANS V2 chrome: `[DEV] Benepik` / `CSV2 Benepik` on all checked mails.

**Amounts (from emails)**  
- Confirmed paid: **INR 24119.91** (base 18667 + tax 4652.91 + conv 800)  
- Partially Cancelled: charge **450** · refund **11209.96** · remaining total line **12909.95**

**Softs**  
- Benepik UI details page needs fresh SSO (Login Failed).  
- CS / partial-cancel fare block shows base+tax figures that don’t add to the “Total” line (same pattern as prior Benepik CS summaries).  
- Remaining total 12909.95 vs paid−(refund+charge)=12459.95 — **450** gap (equals cancel charge); worth a product glance, not blocking receipt of ANS V2 mails.

Evidence: `email/`
