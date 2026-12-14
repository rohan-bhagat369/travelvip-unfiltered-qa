# Alpha sim mandatory-meal bookings — 2026-12-09

**Base:** `https://alpha-api.travelvip.ai`  
**Creds:** staging vgm

## Verdict

**Partial.** Meal-attached OW PNQ→DEL Confirmed. RT PNQ↔DEL cannot be issued: ONWARD meal is mandatory but SSR only returns RETURN (DEL→PNQ) meals (sim gap, all fare/date variants scanned).

## Results

| # | Case | Result | Evidence |
|---|------|--------|----------|
| 1 | RT PNQ↔DEL + meal | **FAIL** | Issue 400 `VALIDATION_ERROR` — meal mandatory for PNQ-DEL ONWARD; SSR segments only `DEL-PNQ/Arrival` (11 meals). Remap + OW-borrowed meal refs rejected. Bug **FLT-ALPHA-SIM-MEAL-01** |
| 2 | OW PNQ→DEL + meal | **PASS** Confirmed | **BR1796812022732712** · PNR `SIM-SC6QI7` · meal `Vegetable biryani with mirch ka salan` (ssrId 9558) |
| 3 | RT PNQ↔DXB | **PASS** Confirmed | **BR1796812023354406** · PNRs `SIM-59AG01` / `SIM-59AG01` · meal not mandatory / SSR empty |

## Scan (RT PNQ-DEL SSR)

| Variant | mandatory ONWARD | SSR has PNQ-DEL meals |
|---------|------------------|------------------------|
| NORMAL +14/17 | true | no (DEL-PNQ only) |
| NORMAL +45/52 | true | no |
| CORPORATE +14/17 | true | no |
| 6E / SG / AI filter | no onward inventory | — |

## Notes

Same gap as prior delta/Benepik sim packs: RT PNQ-DEL blocked by ONWARD mandatory meal with RETURN-only SSR catalog.
