# Nova vs Canary — Live booking compare

**When:** 2026-11-27T06:27:36.052Z
**Auth:** native

| Product | Canary | Node | Verdict |
|---------|--------|------|---------|
| hotel | OK BR=BR1795760687346291 status=Failed | OK BR=BR1795760694447913 status=Failed | **PASS_BOTH_BOOKED** |
| cab | OK BR=BR1795760709994853 status=500 | OK BR=BR1795760721521021 status=Confirmed | **PASS_BOTH_BOOKED** |
| flight | OK BR=BR1795760765965435 status=Confirmed | OK BR=BR1795760792486772 status=Pending | **PASS_BOTH_BOOKED** |

## Details

### Hotel
- Canary: http=200 br=BR1795760687346291 status=Failed err=-
  - sample: `{"status":"Pending","statusCode":200,"bookingRefId":"BR1795760687346291","_meta":{"correlation_id":"book-1795760687698-xzmir"}}`
- Node: http=200 br=BR1795760694447913 status=Failed err=-
  - sample: `{"status":"Pending","statusCode":200,"bookingRefId":"BR1795760694447913","_meta":{"correlation_id":"book-1795760694177-vcwit"}}`
- Request keys: `bookingContext, bookingCode, requestId, checkin, checkout, rooms, contact`

### Cab
- Canary: http=200 br=BR1795760709994853 status=500 err=-
  - sample: `{"status":"PENDING","statusCode":200,"bookingRefId":"BR1795760709994853","_meta":{"correlation_id":"book-1795760709367-4oyj1"}}`
- Node: http=200 br=BR1795760721521021 status=Confirmed err=-
  - sample: `{"status":"Pending","statusCode":200,"bookingRefId":"BR1795760721521021","_meta":{"correlation_id":"book-1795760721215-w08is"}}`
- Request keys: `bookingReference, priceId, passengers, contact, otherDetails`

### Flight
- Canary: http=200 br=BR1795760765965435 status=Confirmed err=-
  - sample: `{"bookingReference":"BR1795760765965435","status":"pending","message":"Booking is processing","_meta":{"correlation_id":"book-1795760765889-dqrj4"}}`
- Node: http=200 br=BR1795760792486772 status=Pending err=-
  - sample: `{"bookingReference":"BR1795760792486772","status":"pending","message":"Booking is processing","_meta":{"correlation_id":"book-1795760792601-jngda"}}`
- Request keys: `type, currency, language, bookingReference, searchIds, journeyType, timezone, data`
