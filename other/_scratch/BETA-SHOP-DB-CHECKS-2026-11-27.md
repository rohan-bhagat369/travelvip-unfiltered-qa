# beta-shop DB checks — 2026-11-27

**Shop:** `https://beta-shop.travelvip.ai`  
**DB:** `travelx` · partner **smt** / tier **11001202**

## Scorecard

| UI ref | Product | Where found | Item / booking status | Payment | Verdict |
|--------|---------|-------------|----------------------|---------|---------|
| BR1795770438815203 | lounge | `booking` | **Confirmed** | stripe captured · AUTH | **PASS** |
| BR1795771986566264 | eSIM | `booking` | **Confirmed** | stripe captured · AUTH | **PASS** |
| BR1795772146338395 | fast track | `booking` | **Confirmed** | stripe captured · AUTH | **PASS** |
| BR1795770745199822 | flight | `booking` + `booking_item_flight` | **Failed** (`reason=REBOOK`) · no PNR | AUTH + **REFUND** | **PASS fail-path** |
| BR1795771893715543 | attractions | `booking` | **Failed** | AUTH + **REFUND** | **PASS fail-path** |
| SR1795771802181117 | porter (service) | `service_requests` only | status/payment_status/booking_status all **pending** · `booking_payment_status=payment_success` | paid (final 1635 USD) · **no `v2_booking_id`** | **BUG / CHECK** |
| SR1795772035610402 | porter (service) | `service_requests` only | same as above | same | **BUG / CHECK** |
| FB1795770611576504 | flight v2 confirmation | absent from `booking` / flight payload (UI confirmation id only) | — | — | **Expected — not an issue** |

## SR detail (porter)

| request_id | booking_payment_status | status | payment_status | booking_status | v2_booking_id | booking_pnr |
|------------|------------------------|--------|----------------|----------------|---------------|-------------|
| SR1795771802181117 | payment_success | pending | pending | pending | NULL | NULL |
| SR1795772035610402 | payment_success | pending | pending | pending | NULL | NULL |

Money side shows payment success; booking never linked to v2 `booking` row and never confirmed.

## Flight Failed detail

- BR1795770745199822 · BOM→HDO · `booking_item_flight.reason = REBOOK` · PNRs NULL · Stripe refunded.
