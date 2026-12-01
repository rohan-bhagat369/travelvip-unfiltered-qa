# PREPROD Mattermost alert channels — retest (2026-11-30)

**Method:** verify by **URL slug**, not display name. Read-only.  
**Base:** Dev-provided PREPROD URL sheet + live Mattermost check after Dev deploy.  
**Latest alert sample:** ~16:36–16:47 IST (backend + flight channels).

## Overall

| Area | Result |
|------|--------|
| Dev URL slugs exist | **20/20 PASS** |
| Live alert routing (seen today) | **PASS** — `backend-alerts-preprod`, `flight-alerts-preprod` |
| Reported issues (channel/config) | **Mostly fixed / accepted** — no open product bug to chase today |
| Quiet channels (critical/vendor/provider/etc.) | **Monitor** next days |

---

## Updated status table (Dev sheet + retest)

| # | Display (sheet / live) | URL slug | Exists | You in? | Alert traffic (today / known) | Issue we raised | Status now |
|---|------------------------|----------|--------|---------|-------------------------------|-----------------|------------|
| 1 | PREPROD \| Alerts | `preprod--alerts` | Yes | Yes | None today | Double-hyphen looks odd | **Accepted** — mirrors `prod--alerts` (ANS). Won’t rename |
| 2 | PREPROD \| Backend Alerts | `backend-alerts-preprod` | Yes | Yes | **Yes** — RateHawk slow API @ 16:36 IST | Posts said `prod-api` | **Routing PASS**. `prod-api` text **monitor** (no hotels-not-found since deploy) |
| 3 | PREPROD \| Booking & Cancellation Requests | `flight-alerts-preprod` | Yes | Yes | **Yes** — SMT hotel Confirmed + Cancel `BR1796037392520141` @ 16:47 IST | Display name vs “Flight Alerts” | **Routing PASS**. Display cosmetic pending |
| 4 | PREPROD \| Bus Alerts | sheet: `infinity-bus-alerts-preprod` | Yes | Yes | None (joins only) | Duplicate with live bus | **Sheet wrong.** Live bus = `bus-alerts-preprod`. Infinity = archive candidate |
| 4b | PREPROD \| Bus Alerts (live) | `bus-alerts-preprod` | Yes | Yes | Last real: Nov 17 bus block | — | **Keep** (Dev). Not on Dev sheet URL |
| 5 | PREPROD \| Critical Alerts *(was Ciritical)* | `critical-alerts-preprod` | Yes | Yes | Rename only today — **no real alert yet** | Typo + silent drop (`preprod--critical-alerts`) | **Fixed** display + slug. Bad slug gone. **Monitor** for first real post |
| 6 | PREPROD \| Critical Developer Alerts | `critical-developer-alerts-preprod` | Yes | Yes | Quiet | — | OK / monitor |
| 7 | PREPROD \| Critical Partner Alerts | `critical-partner-alerts-preprod` | Yes | Yes | Quiet | — | OK / monitor |
| 8 | PREPROD \| Critical Vendor Alerts | `critical-vendor-alerts-preprod` | Yes | Yes | Quiet | — | OK / monitor |
| 9 | PREPROD \| Flight Search Alerts | `flight-search-alerts-preprod` | Yes | Yes | Quiet | — | OK / monitor |
| 10 | PREPROD \| Partner Alerts | sheet: `partner-alerts-preprod` | Yes | Yes | Quiet | Duplicate singular/plural | **Sheet wrong.** Archive plural; live = `partner-alert-preprod` |
| 10b | PREPROD \| Partner Alerts (live) | `partner-alert-preprod` | Yes | Yes | Quiet | — | **Keep** (Dev / Merit). Not on Dev sheet URL |
| 11 | PREPROD \| Provider Alerts | `provider-alerts-preprod` | Yes | Yes | Quiet | Infinity bus goes here | OK / monitor |
| 12 | PREPROD \| Riya Flights Pending Bookings | `riya-flights-pending-bookings-preprod` | Yes | Yes | Quiet | — | OK / monitor |
| 13 | PREPROD \| Vendor Alerts | `vendor-alerts-preprod` | Yes | Yes | Quiet today (last ~Nov 19) | — | OK / monitor |
| 14 | PREPROD \| Webhook Success Alerts | `preprod-webhook-success` | Yes | Yes | Quiet | — | OK |
| 15 | PREPROD \| TravelVIP Customer Success | `travelvip-customer-success-preprod` | Yes | Yes | Quiet | — | OK |
| 16 | PREPROD \| VouchaGram Customer Success | `vgm-customer-success-preprod` | Yes | Yes | Quiet | — | OK |
| 17 | PREPROD \| Bajaj Customer Success | `bajaj-customer-success-preprod` | Yes | Yes | Quiet | — | OK |
| 18 | PREPROD \| Benepik Customer Success | `benepik-customer-success-preprod` | Yes | Yes | Quiet | — | OK |
| 19 | PREPROD \| Entertainer Customer Success | `entertainer-customer-success-preprod` | Yes | Yes | Quiet | — | OK |
| 20 | PREPROD \| Invoice | `invoice-preprod` | Yes | Yes | Quiet | — | OK |

### Not on Dev sheet (still relevant)

| Display | Slug | Status |
|---------|------|--------|
| Alerts - Preprod | `alerts-preprod` | **Keep** — general alerts ≠ ANS `preprod--alerts` |
| PREPROD \| Merit Customer Success | `merit-custom-success-preprod` | **Won’t change** — matches prod; needs code ticket to rename |

---

## Issues we reported → current

| # | Issue | Verdict |
|---|-------|---------|
| 1 | Ciritical typo / wrong slug silent drop | **Fixed** |
| 2 | merit-custom-success slug | **Won’t change** (separate ticket) |
| 3 | Duplicate Bus | **Clarified** — keep `bus-alerts-preprod`; archive infinity (pending) |
| 4 | Duplicate Partner | **Clarified** — keep singular; archive plural (pending) |
| 5 | preprod--alerts double hyphen | **Accepted** |
| 6 | alerts-preprod leftover | **Not a leftover** — two destinations |
| 7 | flight-alerts display | **Cosmetic pending** |
| 8 | DEV vs PREPROD naming | **Cosmetic pending** |
| 9 | Message text `prod-api` | **Claimed fixed** — monitor on next hotels-not-found |
| 10 | TBO/IOLX shared bare backend-alerts | **Claimed fixed** — monitor |

---

## Bottom line

- **No open product bug to chase today.**
- Alerts **are triggering** on preprod for Backend + Booking/Cancellation.
- **Monitor** critical / vendor / provider / partner and next hotels-not-found for `prod-api` text.
- **Update Dev sheet URLs** for Bus → `bus-alerts-preprod` and Partner → `partner-alert-preprod`.
