-- ENG-936 Test 6 DB checks (theta / travelx)
-- Expect: payment.provider=wallet status=captured; refund_transaction rows = 0
-- (wallet credited via atomic undo — no refund_txn)

USE travelx;

-- Swap @br for each:
-- Flight  BR1795697995732418
-- Hotel   BR1795698173266930
-- Cab     BR1795698064622157
-- Lounge  BR1795700132421007
-- FT      BR1795700154483497
-- eSIM    BR1795700174252653

SET @br := 'BR1795698173266930';

SELECT b.booking_reference, bi.id AS booking_item_id, bi.status AS item_status
FROM booking b
JOIN booking_item bi ON bi.booking_id = b.id
WHERE b.booking_reference = @br;

SELECT p.id, p.provider, p.status, p.total_amount, p.created_at
FROM payment p
JOIN booking_item bi ON bi.id = p.booking_item_id
JOIN booking b ON b.id = bi.booking_id
WHERE b.booking_reference = @br AND p.provider = 'wallet';

SELECT pt.id, pt.transaction_type, pt.status, pt.amount
FROM payment_transaction pt
JOIN payment p ON p.id = pt.payment_id
JOIN booking_item bi ON bi.id = p.booking_item_id
JOIN booking b ON b.id = bi.booking_id
WHERE b.booking_reference = @br
ORDER BY pt.id;

SELECT COUNT(rt.id) AS refund_rows,
       GROUP_CONCAT(CONCAT(rt.id, ':', rt.status, ':', rt.amount) SEPARATOR ' | ') AS refunds
FROM booking b
JOIN booking_item bi ON bi.booking_id = b.id
JOIN payment p ON p.booking_item_id = bi.id AND p.provider = 'wallet'
JOIN payment_transaction pt ON pt.payment_id = p.id
LEFT JOIN refund_transaction rt ON rt.payment_transaction_id = pt.id
WHERE b.booking_reference = @br;
