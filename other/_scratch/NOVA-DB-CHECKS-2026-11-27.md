# ENG-822 Nova DB checks — 2026-11-27

**DB:** travelx · **API:** `dev-nova-api` · partner `vgm` / tier `10546901`

## Scorecard

| BR | Product | Item status | Payment | PNR / notes | Verdict |
|----|---------|-------------|---------|-------------|---------|
| BR1795760694447913 | hotel | **Failed** | wallet **refunded** (CAPTURE→REFUND) | agent balance fail | **PASS** |
| BR1795760721521021 | cabs | **Confirmed** | wallet **captured** | — | **PASS** |
| BR1795760792486772 | flight | **Pending** (hist Inprogress) | wallet **captured** | **airline_pnr NULL** · Mattermost same-passenger / Riya PNR BX27HK0004 | **CHECK** — money held on duplicate |
| BR1795761481385115 | flight | **Confirmed** | wallet **captured** | PNR **9DRIPG** · Kabir MehtaEMUBJ BLR–HYD | **PASS** |

## History

- Hotel: Pending → Failed  
- Cab: Pending → Confirmed  
- Stuck flight: Pending → Inprogress (stayed Pending on item)  
- Unique flight: Pending → Confirmed  

## Notes

- `booking.status` stays `pending` even when item Confirmed/Failed — trust item mapping + `confirmed_at`/`cancelled_at`.  
- Stuck flight: not a Nova ticket bug (same pax as Canary); still **wallet captured with no local PNR** — Dev may need refund/reconcile.
