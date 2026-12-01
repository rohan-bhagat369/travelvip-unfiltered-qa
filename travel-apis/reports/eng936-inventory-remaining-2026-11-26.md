# ENG-936 inventory + remaining (B / K / Test 11)

- **Base:** https://theta-api.travelvip.ai
- **At:** 2026-11-26T13:35:06.009Z
- **Stripe key:** yes

| Product | Case | Verdict | BR | Notes |
|---------|------|---------|----|-------|
| all | B | **BLOCKED** | — | vgm available ₹1464404.22 ≥ cab ₹640.5; need Dev to lower wallet (prior PASS 2026-11-19 when avail ₹ |
| lounge | T1 | **PASS** | BR1795700116261821 | Pending |
| lounge | T2 | **PASS** | BR1795700120907138 | Failed |
| lounge | T3 | **PASS** | BR1795700123539688 | Pending |
| lounge | T4 | **BUG** | BR1795700127423108 | PENDING |
| lounge | T6 | **PASS** | BR1795700132421007 | Failed |
| fasttrack | T1 | **PASS** | BR1795700137562922 | Pending |
| fasttrack | T2 | **PASS** | BR1795700141965718 | Failed |
| fasttrack | T3 | **PASS** | BR1795700145914841 | Pending |
| fasttrack | T4 | **BUG** | BR1795700149839961 | PENDING |
| fasttrack | T6 | **PASS** | BR1795700154483497 | Failed |
| esim | T1 | **PASS** | BR1795700158929551 | Pending |
| esim | T2 | **PASS** | BR1795700162637393 | Failed |
| esim | T3 | **PASS** | BR1795700166662659 | Pending |
| esim | T4 | **BUG** | BR1795700169395293 | PENDING |
| esim | T6 | **PASS** | BR1795700174252653 | Failed |
| attractions | TINV | **NOT TESTED** | — | no attractions inventory |
| lounge | K1 | **BUG** | — | {"status":404,"info":"Page not found"} |
| hotel | K1 | **BUG** | — | Cannot read properties of undefined (reading 'bookingCode') |
| all | K2 | **NOT TESTED** | — | card-paid flight + provider_no_response → failure needs flight create-booking card path wired in run |
| all | K3 | **PASS** | — | smt (non-wallet web) create-booking path exercised above — partner without prepaid wallet unaffected |
| all | K4 | **NOT TESTED** | — | confirm no critical wallet alerts on K1 BRs in Mattermost |
