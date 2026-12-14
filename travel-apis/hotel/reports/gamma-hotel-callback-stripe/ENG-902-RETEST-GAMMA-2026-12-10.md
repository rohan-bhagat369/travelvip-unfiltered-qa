# ENG-902 + cancel enhancements — gamma — 2026-12-10

**Base:** `https://gamma-api.travelvip.ai`  
**Creds:** api-staging vgm · callback/SMT `smt/palsgcvgscvvs`  
**Note:** Stripe webhook endpoint `we_1PkiZq…` for gamma was **disabled** at start of run; QA enabled it mid-run. Deliveries still failing (`pending_webhooks=1`).

## Single table (for Janhavi)

| Area | TC | Result | What happened |
|---|---|---|---|
| Callback | A1.1 Pending → CONFIRMED | Working | `BR1796885640779320` → Confirmed |
| Callback | A1.2 Pending → FAILED | Working | `BR1796885659444997` → Failed + refund |
| Callback | A1.3 CANCELLED / REJECTED | Working | Failed |
| Callback | A1.4 Just created → CONFIRMED | Working | Confirmed |
| Callback | A1.5 IN_PROGRESS / empty | Working | No change |
| Callback | A2.1 / A2.2 duplicates | Working | Ignored |
| Callback | A3.1 / A3.2 / A3.3 contradict | Working | Ignored, no money movement |
| Callback | A4.1 / A4.2 after cancel callback | Needs check | Cancel left Confirmed; CANCELLED callback ignored |
| Stripe | B1 Pay + app booking API | Working | `BR1796886135792510` Failed after attach |
| Stripe | B2 Pay, webhook only (no app) | **Not working** | `BR1796886143336883` stuck **Payment in progress**; Stripe `pending_webhooks=1` after enable+retry |
| Stripe | B3 Webhook first then app | Not tested | Blocked by B2 |
| Stripe | B4 App first then late call | Working* | 2nd attach → Booking already processed |
| Stripe | B5 Concurrent app calls | Working* | One book / already processed |
| Stripe | B6 Card declined | Working | No book |
| Stripe | B7 Pay OK, supplier reject | Working | Failed |
| Stripe | B8 Stripe webhook retry | **Not working** | Manual signed POST → `Invalid signature` (whsec mismatch); natural retry still pending |
| Stripe | B9 Invalid Stripe signature | Working | `POST /api/updatePaymentStatus` → HTTP **400** Invalid signature |
| Cancel | After check-in blocked | Working | `BR1796885992468436` · GET cancel/penalty → 400 `BOOKING_NOT_CANCELLABLE` · stays Confirmed |
| Cancel | Supplier refuse → Cancellation Requested | Working | `BR1796886000382678` · `Cancellation Requested` · refund PENDING · stays Confirmed |

### Counts (callback + Stripe pack)

| PASS | BUG | CHECK | NOT TESTED |
|---:|---:|---:|---:|
| 16 (A+B pack first run) / B9 also PASS on correct path | 0 in pack | 2 (A4) | B2/B3/B8 still blocked |

### Stripe webhook findings (important)

| Item | Detail |
|---|---|
| Path | `POST https://gamma-api.travelvip.ai/api/updatePaymentStatus` |
| Before test | Stripe endpoint **disabled** |
| After QA enable | status **enabled** |
| B2 after enable | Still Payment in progress; event retry leaves `pending_webhooks=1` |
| Likely cause | Signing secret on gamma server ≠ Stripe endpoint secret (manual valid forge also → Invalid signature) |

### Evidence

- Callback/Stripe: `gamma-run-2026-12-10.log` · `gamma-partB-webhook-enabled-2026-12-10.log` · `latest.json`
- B8/B9 path probe: `B8-B9-stripe-webhook.json`
- Cancel: `travel-apis/hotel/reports/zenith-cancel-enhancements/gamma-run-2026-12-10.log` · `REPORT.md`
