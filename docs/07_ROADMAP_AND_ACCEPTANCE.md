# 07 — Delivery Roadmap & Non-Negotiable Acceptance Criteria

## 1. Local-First Free/OSS Development Setup (Milestone 0)

All infrastructure runs locally via Docker Compose at zero cost:
- **PostgreSQL 16** (port `5432`) with RLS enabled
- **Redis 7** (port `6379`) for sessions & BullMQ
- **MinIO** (ports `9000` / `9001`) for S3-compatible private document storage
- **Mailpit** (ports `1025` / `8025`) for local SMTP email inspection
- **Stripe CLI** for local webhook forwarding (`stripe listen --forward-to localhost:4000/api/v1/webhooks/...`)
- **Local Subdomain Testing:** `localhost:3000` (SaaS) and `abc.localhost:3000` (White-Label Tenant) work out of the box in modern browsers without `/etc/hosts` edits.

---

## 2. Structured Milestones (Full Scope, Zero Cut Modules)

| Milestone | Scope Included | Key Deliverables |
|---|---|---|
| **M0: Monorepo & Infra** | Turborepo, `apps/web`, `apps/api`, `packages/db`, `packages/types`, `packages/ui`, Docker Compose | Running local stack, Prisma schema + RLS migrations, Design System tokens & shells |
| **M1: SaaS Core & Multi-Tenancy** | Auth (Argon2id + JWT + TOTP MFA), `Memberships`, RBAC/ABAC, `Host`-header routing, SaaS Public Site (`/`, `/pricing`, `/signup`, `/login`), Stripe Billing, Super-Admin (`/super-admin`) + `SupportAccessGrant` | Company signup → Stripe test subscription → branded `<slug>.localhost:3000` workspace active |
| **M2: Property, CRM & White-Label** | White-Label Public Site, Listings, 6-Step Free Rent Analysis, Showings, Admin Properties (`Property → Building → Unit`), Owners, Tenants, CRM Leads | End-to-end public lead → CRM → Property/Owner/Tenant setup |
| **M3: Applications, FCRA & Leasing** | Rental Application (`/apply`), FCRA consent & Sandbox/TransUnion Screening, Adverse Action Notices, Lease Templates, `ESignAdapter`, Tenant/Owner/Applicant Portals | Applicant → Screening → Decision → E-Signed Lease → Active Tenant Portal |
| **M4: Payments & Double-Entry Ledger** | Stripe Connect onboarding, Tenant Rent/Deposit payments (`Idempotency-Key`), Webhook deduplication, Chart of Accounts, Immutable Journal Entries & Reversals, Owner Statements & Payouts, Bank Reconciliation, 1099-NEC & Reports | Balanced double-entry ledger, rent collection, owner payout, and reconciliation |
| **M5: Maintenance, Vendors & Inspections** | Maintenance Requests, Work Orders, Vendor Portal (`/vendor/*`), W-9/COI tracking, Estimates & Owner Approval flow, Vendor Invoices, Move-In/Move-Out Inspections & Security Deposit Disposition | Full request → vendor quote → owner approval → invoice → accounting → inspection & deposit close |
| **M6: Custom Domains, PWA & Hardening** | Custom domain CNAME + TLS verification, PWA manifests for Owner/Tenant/Vendor portals, full automated test suite, security & performance audit | Production-ready multi-tenant SaaS |

---

## 3. Non-Negotiable Acceptance Tests (Must Pass Before Release)

1. **Cross-Tenant Isolation:** Automated integration tests prove Company A's JWT cannot read, list, update, or delete Company B's properties, leases, ledgers, or documents (both API guard and PostgreSQL RLS verified).
2. **Multi-Role Membership:** A single user email acting as Owner in Org A and Tenant in Org B sees only Org A owner data in Org A and only Org B tenancy data in Org B.
3. **Ledger Balance & Immutability:** Every `POSTED` journal entry satisfies `SUM(debit_cents) === SUM(credit_cents)`; attempting `UPDATE`/`DELETE` on a posted entry is rejected; reversals create a linked counter-entry.
4. **Webhook Idempotency:** Replaying the same `stripe_event_id` 3 times produces exactly **one** payment confirmation and **one** journal entry.
5. **Failed Payment / NSF Reversal:** A failed ACH or chargeback reverses the provisional credit and updates tenant balance + notifications.
6. **FCRA & Fair Housing:** Ordering screening without `fcra_consent_signed_at` is rejected (`400`); denying an application without `decision_reason_code` is rejected; Adverse Action Notice delivery is logged.
7. **Super-Admin Support Governance:** Super Admin cannot query tenant PII without an active, non-expired `SupportAccessGrant`, and revoking the grant immediately returns `403`.
8. **End-to-End Lifecycles:**
   - SaaS signup → company workspace → property → listing → application → signed lease → rent payment → owner statement → payout.
   - Maintenance request → vendor estimate → owner approval → completion photos → vendor invoice → ledger posting.
