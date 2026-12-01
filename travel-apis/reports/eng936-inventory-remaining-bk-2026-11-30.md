# ENG-936 inventory + remaining (B / K / Test 11)

- **Base:** https://theta-api.travelvip.ai
- **At:** 2026-11-30T09:30:19.621Z
- **Stripe key:** yes

| Product | Case | Verdict | BR | Notes |
|---------|------|---------|----|-------|
| all | B | **BLOCKED** | — | vgm available ₹1298268.15 ≥ cab ₹640.5; need Dev to lower wallet (prior PASS 2026-11-19 when avail ₹ |
| lounge | K1 | **BUG** | — | {"status":405,"info":"Undefined error, Please try again"} |
| hotel | K1 | **BUG** | — | {"status":404,"info":"Page not found"} |
| all | K2 | **NOT TESTED** | — | card-paid flight + provider_no_response → failure needs flight create-booking card path wired in run |
| all | K3 | **PASS** | — | smt (non-wallet web) create-booking path exercised above — partner without prepaid wallet unaffected |
| all | K4 | **NOT TESTED** | — | confirm no critical wallet alerts on K1 BRs in Mattermost |
