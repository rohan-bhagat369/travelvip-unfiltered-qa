# Bundle 2026-12-07 — Users & roles (U-*) results

**Date:** 2026-12-16  
**Env:** https://dev-nexus.travelvip.ai  
**Partner A:** Travel VIP (smt)

## Casting used
| Letter | Person / note |
|--------|----------------|
| P | Atul Ugale (`atul.ugale@gmail.com`) · Account P |
| O | Akash Tayade (`akasht@scandid.in`) · Account P (edited then reverted) |
| S | `atulu@scandid.in` · **Superadmin** (login OK after password fix 2026-12-16) |
| H | N/A — no smt+superadmin assignable pattern for P tests |
| X | `atul.ugale1008@gmail.com` · role Account X · user id **127** (Partner B / bfl) |

## Results

| ID | Result | Notes |
|----|--------|-------|
| U-01 | **PASS** | As P, Users list = 3 smt users only; vouchagram search empty |
| U-02 | **PASS** | Add user (`/create-user`): Partner A roles only; no superadmin / CS Team / Partner field |
| U-03 | **PASS** | Created **QA Nexus U03** id **126** · `qa.nexus.u03.1216@travelvip.test` · View only orders |
| U-04 | **PASS** | Edited Akash → name `Akash Tayade QA`, role View only orders; list updated. **Reverted** to Akash Tayade / Account P |
| U-05 | **PASS** | As P, opened `/edit-user/127` → redirected to `/users`; X email/role not shown; Partner A list only (3 users) |
| U-06 | **N/A** | No Account H fixture (smt user with superadmin) in this env |
| U-07 | **N/A** | Same as U-06 |
| U-08 | **PASS** | Deleted QA Nexus U03 (126); list back to 1–3 of 3 |
| U-09 | **PARTIAL** | As S Add user: **Select PID** (Partner) shown; **superadmin** role offered. **CS Team** role **not found** on any PID (trx/vip/viv/esd/hom/smt/chn/mrt/bfl/tmck) |
| U-10 | **PASS** | Manual QA: as S, moved X to Partner A then back; both saves OK; X on Partner B |
| U-11 | **BLOCKED** | As S on Akash (`edit-user/124`, PID smt): no **CS Team** checkbox — cannot assign/revert that role |
| U-12 | **PASS** | As S created **QA Nexus U12** on PID **bfl** (Account X role), then deleted; search empty after |

## Help needed
1. Confirm whether **CS Team** role was renamed/removed — blocks full **U-09** / **U-11**.
2. Remaining plan areas: UI-04…06 (booking F), PL-*, LB-*.
