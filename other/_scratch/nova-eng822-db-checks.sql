-- ENG-822 Nova DB validation — paste in phpMyAdmin (travelx / Nova-dev DB)
-- API base: https://dev-nova-api.travelvip.ai · partner vgm · 2026-11-26
--
-- Expected from API:
--   Hotel  BR1795694125480271  Failed (agent balance)
--   Cab    BR1795694152851057  Confirmed  provider TVIPWE261126172552BXIQ
--   Flight BR1795694209673660  Pending (stuck)     ← NOVA-FLT-01
--   Flight BR1795694347587583  Confirmed (retry)

USE travelx;

SET @brs := 'BR1795694125480271,BR1795694152851057,BR1795694209673660,BR1795694347587583';

-- ========== 1) Overview — booking + item + mapped status ==========
SELECT
  b.id AS booking_id,
  b.booking_reference,
  b.partner_id,
  b.created_at,
  b.confirmed_at,
  b.cancelled_at,
  bi.id AS booking_item_id,
  bi.item_type,
  bi.service_type,
  bi.status AS item_status,
  m.status_code,
  m.backend_status,
  m.user_status
FROM booking b
LEFT JOIN booking_item bi ON bi.booking_id = b.id
LEFT JOIN booking_status_mapping m ON m.id = bi.current_status_mapping_id
WHERE FIND_IN_SET(b.booking_reference, @brs)
ORDER BY FIELD(b.booking_reference,
  'BR1795694125480271','BR1795694152851057','BR1795694209673660','BR1795694347587583'),
  bi.id;

-- ========== 2) Status history (Pending → Confirmed / Failed) ==========
SELECT
  b.booking_reference,
  his.id AS history_id,
  m.status_code,
  m.backend_status,
  m.user_status,
  his.provider_timestamp,
  his.occurred_at,
  his.created_at
FROM booking_item_status_history his
JOIN booking_item bi ON bi.id = his.booking_item_id
JOIN booking b ON b.id = bi.booking_id
LEFT JOIN booking_status_mapping m ON m.id = his.status_mapping_id
WHERE FIND_IN_SET(b.booking_reference, @brs)
ORDER BY b.booking_reference, his.id;

-- ========== 3) Payment + txns ==========
SELECT
  b.booking_reference,
  p.id AS payment_id,
  p.provider,
  p.status AS payment_status,
  p.total_amount,
  p.currency,
  p.created_at
FROM payment p
JOIN booking b ON b.id = p.booking_id
WHERE FIND_IN_SET(b.booking_reference, @brs)
ORDER BY b.booking_reference, p.id;

SELECT
  b.booking_reference,
  pt.id AS txn_id,
  p.provider,
  pt.transaction_type,
  pt.status,
  pt.amount,
  pt.created_at
FROM payment_transaction pt
JOIN payment p ON p.id = pt.payment_id
JOIN booking b ON b.id = p.booking_id
WHERE FIND_IN_SET(b.booking_reference, @brs)
ORDER BY b.booking_reference, pt.id;

-- ========== 4) Sales summary (Hotel + Flight; Cab often empty) ==========
SELECT
  b.booking_reference,
  ss.*
FROM booking_item_sales_summary ss
JOIN booking_item bi ON bi.id = ss.booking_item_id
JOIN booking b ON b.id = bi.booking_id
WHERE FIND_IN_SET(b.booking_reference, @brs);

-- ========== 5) Flight-only — journeys / PNR / passengers ==========
SELECT
  b.booking_reference,
  fj.*
FROM flight_journey fj
JOIN booking_item bi ON bi.id = fj.booking_item_id
JOIN booking b ON b.id = bi.booking_id
WHERE b.booking_reference IN ('BR1795694209673660', 'BR1795694347587583');

SELECT
  b.booking_reference,
  bp.id AS passenger_id,
  bp.pax_id,
  bp.first_name,
  bp.last_name,
  bp.type,
  bp.is_lead
FROM booking_passenger bp
JOIN booking b ON b.id = bp.booking_id
WHERE b.booking_reference IN ('BR1795694209673660', 'BR1795694347587583')
ORDER BY b.booking_reference, bp.id;

-- ========== 6) Hotel-only — hotel item detail (if table exists) ==========
-- If this errors, skip / SHOW TABLES LIKE 'booking_item_hotel%';
SELECT
  b.booking_reference,
  bi.id AS booking_item_id,
  bi.status,
  bih.*
FROM booking b
JOIN booking_item bi ON bi.booking_id = b.id
LEFT JOIN booking_item_hotel bih ON bih.booking_item_id = bi.id
WHERE b.booking_reference = 'BR1795694125480271';

-- ========== 7) Cab-only — cab item detail (if table exists) ==========
-- If this errors, skip / SHOW TABLES LIKE 'booking_item_cab%';
SELECT
  b.booking_reference,
  bi.id AS booking_item_id,
  bi.status,
  bic.*
FROM booking b
JOIN booking_item bi ON bi.booking_id = b.id
LEFT JOIN booking_item_cab bic ON bic.booking_item_id = bi.id
WHERE b.booking_reference = 'BR1795694152851057';

-- ========== 8) Refunds (Hotel Failed may have refund / credit) ==========
SELECT
  b.booking_reference,
  rt.id AS refund_id,
  rt.status,
  rt.amount,
  rt.destination,
  rt.created_at
FROM refund_transaction rt
LEFT JOIN cancellation_request cr ON cr.id = rt.cancellation_request_id
JOIN booking b ON b.id = COALESCE(cr.booking_id, rt.booking_id)
WHERE FIND_IN_SET(b.booking_reference, @brs)
ORDER BY b.booking_reference, rt.id;
