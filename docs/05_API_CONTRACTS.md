# 05 — Versioned API Contracts (`/api/v1`)

All endpoints are served by `apps/api` (NestJS) with OpenAPI/Swagger generated at `/api/docs`, Zod/class-validator request validation, rate limiting, and `TenantGuard -> AuthGuard -> PolicyGuard`.

---

## 1. Standard Conventions

- **Base Path:** `/api/v1`
- **Tenant Context:** Resolved from `Host` header (or `X-Organization-Id` header verified against the user's active `Membership`).
- **Response Envelope:**
  ```json
  { "data": { ... }, "meta": { "page": 1, "limit": 25, "total": 142 } }
  ```
- **Error Envelope:**
  ```json
  { "error": { "code": "FORBIDDEN_CROSS_TENANT", "message": "...", "requestId": "..." } }
  ```
- **Idempotency:** All `POST` payment, payout, and journal-posting routes require `Idempotency-Key: <uuid>`.

---

## 2. Endpoint Map by Module

### Auth & Memberships
- `POST /api/v1/auth/register-org` — SaaS Company signup + initial Admin user + Stripe Checkout session
- `POST /api/v1/auth/login` — Email/password + MFA challenge → sets `HttpOnly` JWT cookies
- `POST /api/v1/auth/mfa/verify` — TOTP verification
- `POST /api/v1/auth/refresh` — Rotate refresh token
- `POST /api/v1/auth/logout` — Revoke session
- `GET  /api/v1/auth/me` — Current user + all `memberships` across organizations
- `POST /api/v1/auth/switch-context` — Switch active `(organization_id, role_id)`

### Public & White-Label (Unauthenticated, Host-Scoped)
- `GET  /api/v1/public/tenant-config` — Returns branding, colors, logo, plan badge rules for resolved `Host`
- `GET  /api/v1/public/listings` — Search/filter listed units (`city`, `zip`, `minRent`, `maxRent`, `beds`, `baths`, `type`)
- `GET  /api/v1/public/listings/:unitId` — Unit + property + media gallery
- `POST /api/v1/public/rent-analysis` — 6-step wizard submission → returns estimate + creates `crm_lead`
- `POST /api/v1/public/showings` — Book showing `Appointment`
- `POST /api/v1/public/demo-requests` — SaaS marketing `/demo` lead

### Properties, Buildings & Units
- `GET/POST       /api/v1/properties`
- `GET/PATCH/DEL  /api/v1/properties/:id` *(soft delete)*
- `POST           /api/v1/properties/:id/buildings`
- `GET/POST       /api/v1/properties/:id/units`
- `GET/PATCH      /api/v1/units/:unitId`

### Owners, Tenants & CRM
- `GET/POST       /api/v1/owners`
- `GET/PATCH      /api/v1/owners/:id`
- `POST           /api/v1/properties/:id/owners` *(assign ownership % & fee rules)*
- `GET/POST       /api/v1/tenants`
- `GET/PATCH      /api/v1/tenants/:id`
- `GET/PATCH      /api/v1/crm/leads` & `POST /api/v1/crm/leads/:id/convert`

### Applications & FCRA Screening
- `POST           /api/v1/applications` — Submit rental application
- `GET            /api/v1/applications` — Admin queue (filtered by status/property)
- `POST           /api/v1/applications/:id/pay-fee` — Stripe Connect application fee
- `POST           /api/v1/applications/:id/screening/order` — Requires `fcra_consent_signed_at`
- `GET            /api/v1/applications/:id/screening` — Restricted by `screening:view_raw`
- `POST           /api/v1/applications/:id/decide` — Approve or Deny (Deny requires `decision_reason_code` + triggers FCRA Adverse Action Notice)

### Leases & E-Signatures
- `GET/POST       /api/v1/leases`
- `GET/PATCH      /api/v1/leases/:id`
- `POST           /api/v1/leases/:id/send-signature` — Dispatches via `ESignAdapter`
- `POST           /api/v1/leases/:id/renew` — Creates linked renewal lease offer

### Payments & Double-Entry Accounting
- `POST           /api/v1/payments/intents` *(requires `Idempotency-Key`)* — Tenant rent/deposit payment
- `GET            /api/v1/payments` — Payment history & statuses
- `POST           /api/v1/payments/:id/refund` — Triggers refund + reversal journal entry
- `GET/POST       /api/v1/accounting/accounts` — Chart of Accounts
- `GET/POST       /api/v1/accounting/journal-entries` — Post balanced entry
- `POST           /api/v1/accounting/journal-entries/:id/reverse` — Immutable reversal
- `POST           /api/v1/accounting/owner-payouts/run` — Calculate & initiate Stripe Connect transfers
- `GET/POST       /api/v1/accounting/reconciliations` — Bank reconciliation
- `GET            /api/v1/reports/:type` — `owner-statement`, `rent-roll`, `delinquency`, `pnl`, `deposit-liability`, `1099-nec`

### Maintenance, Vendors & Inspections
- `GET/POST       /api/v1/maintenance-requests`
- `PATCH          /api/v1/maintenance-requests/:id`
- `POST           /api/v1/maintenance-requests/:id/work-orders`
- `POST           /api/v1/work-orders/:id/accept` / `reject`
- `POST           /api/v1/work-orders/:id/estimates` & `POST /api/v1/estimates/:id/approve` *(Owner or Admin)*
- `POST           /api/v1/work-orders/:id/invoices` & `POST /api/v1/vendor-invoices/:id/approve`
- `GET/POST       /api/v1/vendors`
- `GET/POST       /api/v1/inspections` & `POST /api/v1/inspections/:id/complete`
- `POST           /api/v1/leases/:id/deposit-disposition`

### Company Settings, SaaS Billing & Webhooks
- `GET/PATCH      /api/v1/settings/organization` *(branding, custom domain, fee defaults)*
- `POST           /api/v1/settings/domain/verify`
- `GET/POST       /api/v1/settings/members` & `PATCH /api/v1/settings/members/:id`
- `GET            /api/v1/billing/subscription` & `POST /api/v1/billing/portal-session`
- `POST           /api/v1/support-grants/:id/approve` / `revoke` *(Company Admin controls Super-Admin access)*
- `POST           /api/v1/webhooks/stripe-billing`
- `POST           /api/v1/webhooks/stripe-connect`
- `POST           /api/v1/webhooks/esign`

### SaaS Super-Admin (`/api/v1/super-admin/*`)
- `GET/POST/PATCH /api/v1/super-admin/companies`
- `GET            /api/v1/super-admin/metrics` *(MRR, ARR, churn, usage)*
- `POST           /api/v1/super-admin/support-grants` *(request time-limited access)*
- `GET            /api/v1/super-admin/audit-logs`
