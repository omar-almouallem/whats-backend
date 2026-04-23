# API structure (v1)

Base path: `/api/v1`

## Conventions (planned)

- **Versioning:** URI prefix `v1`; breaking changes bump version.
- **Auth:** Staff/dashboard routes use `Authorization: Bearer <JWT>` after `jwtAuth` + `tenantIsolation` + `rbac`.
- **Tenant context:** Resolved from JWT claim `restaurantId` (or membership) and enforced by `tenantIsolation` middleware; URL params must match token scope.
- **Integration (n8n):** Routes under `/integration` use service credentials (HMAC/JWT/mTLS — TBD), not staff JWT.

## Route map

| Area | Method | Path | Purpose |
|------|--------|------|---------|
| Auth | POST | `/auth/login` | Staff session (placeholder) |
| Auth | POST | `/auth/refresh` | Rotate tokens (placeholder) |
| Auth | POST | `/auth/logout` | Invalidate refresh (placeholder) |
| Restaurants | GET | `/restaurants/:restaurantId` | Tenant profile/settings |
| Restaurants | PATCH | `/restaurants/:restaurantId` | Update settings (RBAC) |
| Orders | GET | `/restaurants/:restaurantId/orders` | List orders (query filters) |
| Orders | GET | `/restaurants/:restaurantId/orders/:orderId` | Order detail |
| Orders | PATCH | `/restaurants/:restaurantId/orders/:orderId/status` | Status transition (RBAC) |
| State | GET | `/restaurants/:restaurantId/state` | WhatsApp session read (integration or staff) |
| State | PUT | `/restaurants/:restaurantId/state` | Upsert FSM / draft cart |
| Integration | POST | `/integration/whatsapp/ingest` | n8n → normalized ingest (idempotent) |

## Error shape (planned)

JSON: `{ "error": { "code", "message", "details?" } }` with appropriate HTTP status.
