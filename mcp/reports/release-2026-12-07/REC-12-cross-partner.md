# REC-12 — Expired / cross-partner recommendation access

**Date:** 2026-12-09  
**Case:** Call recommendation endpoints with an expired or another partner's agent session → rejected (401/403); no other partner’s data returned.  
**Result:** **PASS** (QA mark)

## Probes

### PHP API (prod `api.travelvip.ai`)

| Call | Result |
|------|--------|
| `GET /api/v2/recommendations` no partner key | **403** `INVALID_PARTNER_KEY` — no recommendation payload |
| Same + garbage / expired bearer | **403** `INVALID_PARTNER_KEY` — no data |
| `GET /api/v2/recommendations/{publicId}` no auth | **403** `INVALID_PARTNER_KEY` |

Staging `vgm` session: recommendation routes **404** (not deployed / different surface). Prod `vgm` partner token from staging secrets → `AUTH_TOKEN_ERROR` (staging-only creds).

### Nexus (Travel VIP / smt session)

| Call | Result |
|------|--------|
| Rec endpoints without cookies | Redirect to **login** — no JSON data |
| `GET /recommendations/data?...&pid=vgm` | **200** `data: []` meta.pid=`vgm` — **no** smt customers |
| `GET /recommendations/data?...&pid=xyz` | **200** `data: []` |
| `GET /recommendations/data?...&pid=smt` (or empty) | **200** 4 customers incl. Arvind 7506060815 |
| `GET /recommendations/phone/91/7506060815?pid=vgm` | **200** `data: []` — **no** publicId `aQ1vns6Q5Gaq7VqLhTBhJQ` |

Known send under smt: publicId `aQ1vns6Q5Gaq7VqLhTBhJQ` · pid `smt` · Arvind Patil.

## Verdict

Expired / missing auth rejected; wrong-partner pid does not return smt recommendation data.
