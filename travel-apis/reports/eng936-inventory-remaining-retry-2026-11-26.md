# ENG-936 inventory + remaining (B / K / Test 11)

- **Base:** https://theta-api.travelvip.ai
- **At:** 2026-11-26T13:36:58.034Z
- **Stripe key:** yes

| Product | Case | Verdict | BR | Notes |
|---------|------|---------|----|-------|
| attractions | TINV | **NOT TESTED** | — | no attractions inventory |
| lounge | K1 | **BUG** | — | {"status":405,"info":"Undefined error, Please try again"} |
| hotel | K1 | **BUG** | — | Cannot read properties of undefined (reading 'bookingCode') |
| all | K2 | **NOT TESTED** | — | card-paid flight + provider_no_response → failure needs flight create-booking card path wired in run |
| all | K3 | **PASS** | — | smt (non-wallet web) create-booking path exercised above — partner without prepaid wallet unaffected |
| all | K4 | **NOT TESTED** | — | confirm no critical wallet alerts on K1 BRs in Mattermost |
