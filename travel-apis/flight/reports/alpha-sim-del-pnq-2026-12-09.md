# Alpha simulation booking — DEL↔PNQ — 2026-12-09

**Base:** `https://alpha-api.travelvip.ai`  
**Creds:** staging vgm / TIER 10546901  
**Note:** Simulation enabled on alpha (SIM-* PNRs).

## Verdict

**PASS** for requested **DEL→PNQ** simulation book. OW + RT DEL↔PNQ Confirmed. RT **PNQ→DEL** issue blocked by mandatory meal validation.

## Results

| # | Case | Status | Evidence |
|---|------|--------|----------|
| 1 | OW DEL→PNQ | **PASS** Confirmed | **BR1796811646766773** · PNR `SIM-OOCTD4` · IX 1057 · ₹5983 · date 2026-12-23 |
| 2 | OW PNQ→DEL | **PASS** Confirmed | **BR1796811653158354** · PNR `SIM-D5KYX1` · SG 106 · ₹5184 |
| 3 | RT DEL↔PNQ | **PASS** Confirmed | **BR1796811656853833** · PNRs `SIM-JYKF7S` / `SIM-V6DLMN` · ₹9591 |
| 4 | RT PNQ↔DEL | **FAIL** issue | HTTP 400 `VALIDATION_ERROR` — meal mandatory for PNQ-DEL onward (meal attach still rejected in follow-up) |

JSON: `alpha-sim-del-pnq-2026-12-09.json` · meal retry: `alpha-sim-rt-pnq-del-meal-2026-12-09.json`
