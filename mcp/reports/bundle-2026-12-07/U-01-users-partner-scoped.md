# U-01 / U-02 — Users & roles (Account P)

**Date:** 2026-12-16  
**Env:** https://dev-nexus.travelvip.ai  
**Account:** Atul Ugale · role **Account P** · partner **Travel VIP**

| ID | Result | Notes |
|----|--------|-------|
| U-01 | **PASS** | Users list partner-scoped (agent) |
| U-02 | **PASS** | Add user roles partner-scoped (manual QA) |

---

## U-01 — Users list is partner-scoped

**Result:** **PASS**

## Steps
1. Signed in as Account P (`atul.ugale@gmail.com`).
2. Opened **Users** (`/users`).
3. Reviewed full list (pagination **1–3 of 3**).
4. Searched `vouchagram` (other-partner probe) → **No results found** / **0–0 of 0**.

## Observed users (Partner A only)
| ID | Name | Email | Role |
|----|------|-------|------|
| 118 | Rohan Test Roleh | rohan@travelvip.ai | Rohan Test |
| 123 | Atul Ugale | atul.ugale@gmail.com | Account P |
| 124 | Akash Tayade | akasht@scandid.in | Account P |

## Pass criteria
- Only Partner A (Travel VIP) users listed — **met**
- No Partner B users — **met** (full list = 3; other-partner search empty)

## Notes
- Menu shows **Partner Travel VIP** and **Signed in as Account P**.
- Grid columns: ID / Name / Email / Role / Action (no Partner column for this role).
- Explicit Account X identity was not provided by Dev; scoped list + empty cross-partner search used as evidence.
