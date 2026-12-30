# 01 — Technical Architecture & Compliance Blueprint

## 1. Architectural Overview: Modular Monolith + Multi-Tenant Edge

PropertyOS is built as a **Turborepo monorepo** with a **Next.js App Router frontend** (`apps/web`) and a **NestJS modular monolith backend** (`apps/api`) backed by **PostgreSQL 16 (with Row-Level Security)**, **Redis + BullMQ**, and **S3-compatible storage (MinIO locally)**.

```text
                    ┌──────────────────────────────────────────┐
                    │           DNS / Reverse Proxy            │
                    │  propertyos.com | *.propertyos.com |     │
                    │  www.abchomes.com (custom domains)       │
                    └────────────────────┬─────────────────────┘
                                         │ Host header
                    ┌────────────────────▼─────────────────────┐
                    │        apps/web (Next.js App Router)     │
                    │  Middleware resolves Host -> tenantMode  │
                    │  - SaaS Marketing & Signup               │
                    │  - SaaS Super-Admin (/super-admin)       │
                    │  - White-Label Public Site & Listings    │
                    │  - Company Admin (/app)                  │
                    │  - Owner (/owner), Tenant (/tenant),     │
                    │    Vendor (/vendor), Applicant (/apply)  │
                    └────────────────────┬─────────────────────┘
                                         │ HTTPS + JWT Cookie + X-Org-Id
                    ┌────────────────────▼─────────────────────┐
                    │      apps/api (NestJS Modular Monolith)  │
                    │  TenantGuard -> AuthGuard -> PolicyGuard │
                    │  Modules: Auth, Orgs, Billing, Property, │
                    │   Owners, Tenants, Leasing, Accounting,  │
                    │   Payments, Maintenance, Vendors, CRM,   │
                    │   Inspections, Docs, Audit, SuperAdmin   │
                    └──────┬─────────────┬──────────────┬──────┘
                           │             │              │
             ┌─────────────▼──┐   ┌──────▼─────┐   ┌────▼──────┐
             │ PostgreSQL 16  │   │   Redis    │   │ MinIO/S3  │
             │ Prisma + RLS   │   │  BullMQ    │   │ Presigned │
             │ (org_id scope) │   │  Sessions  │   │   URLs    │
             └────────────────┘   └────────────┘   └───────────┘
```

---

## 2. Multi-Tenant Host Resolution & White-Label Routing

Every incoming request to `apps/web` passes through Next.js `middleware.ts`, which inspects the `Host` header (stripping port in local dev):

| Host Pattern | Local Dev Equivalent | Resolved Mode | Behavior |
|---|---|---|---|
| `propertyos.com`, `www.propertyos.com` | `localhost:3000` | `SAAS_PUBLIC` | Serves SaaS Marketing site, `/pricing`, `/signup`, `/login`, and `/super-admin`. |
| `<slug>.propertyos.com` | `<slug>.localhost:3000` | `ORG_TENANT` | Resolves `Organization` by `slug`. Serves branded public site, listings, `/owner`, `/tenant`, `/vendor`, `/app`, `/apply`. |
| `www.abchomes.com` (Growth/Enterprise) | `abchomes.local:3000` | `ORG_TENANT` | Resolves `Organization` by verified `custom_domain`. Injects company branding CSS variables & metadata. |

### Custom Domain Lifecycle (Growth & Enterprise)
1. Company Admin enters `www.abchomes.com` in **Company Settings → Branding & Domain**.
2. System generates a DNS verification record (`TXT _propertyos-verify.abchomes.com` + `CNAME` target).
3. Background job verifies DNS propagation and provisions TLS (Cloudflare for SaaS / Caddy / Vercel Domains in production).
4. Once `domain_verified = true`, `Host` lookup maps `www.abchomes.com` → `organization_id`.

---

## 3. Authentication, Multi-Role Memberships & RBAC/ABAC

We use **self-hosted authentication** inside `apps/api` (Argon2id password hashing, short-lived JWT access tokens + rotating refresh tokens in `HttpOnly; Secure; SameSite=Lax` cookies, plus TOTP MFA) so there is zero vendor lock-in and full control over multi-domain / subdomain sessions.

### Why `Membership` + `ABAC` Instead of `User.role`
A single `User` (identified by email) can hold multiple relationships simultaneously:
- **Property Manager** at *ABC Property Management* (Org 1)
- **Property Owner** at *Summit Homes* (Org 2)
- **Tenant** renting a unit managed by *ABC Property Management* (Org 1)

Therefore:
1. `User` stores global identity (`id`, `email`, `password_hash`, `mfa_secret`, `is_super_admin`).
2. `Membership` links `(user_id, organization_id, role_type)` with status (`INVITED`, `ACTIVE`, `SUSPENDED`).
3. **RBAC:** Each role (`COMPANY_ADMIN`, `PROPERTY_MANAGER`, `ACCOUNTANT`, `LEASING_AGENT`, `OWNER`, `TENANT`, `VENDOR`) maps to granular permissions (`property:read`, `lease:sign`, `ledger:post`, `payout:approve`, `screening:view_raw`, etc.).
4. **ABAC (Resource Scoping):**
   - `PROPERTY_MANAGER`: scoped to assigned `properties` (unless `all_properties = true`).
   - `OWNER`: scoped strictly to properties where `property_owners.owner_id` matches.
   - `TENANT`: scoped strictly to their `lease_tenants` and unit.
   - `VENDOR`: scoped strictly to assigned `work_orders`.

### Cross-Domain Login Flow
When a user logs in on `www.abchomes.com/login` or `company.propertyos.com/login`:
- Auth API authenticates credentials + MFA, then checks `Membership` for the resolved `organization_id`.
- If the user has multiple roles in that org (e.g., Owner + Tenant), a role/workspace switcher lets them toggle context without re-authenticating.

---

## 4. Database Isolation & PostgreSQL Row-Level Security (RLS)

Defense in depth at two layers:
1. **Application Layer (Prisma Middleware / Tenant Context):** Every request sets `organizationId` from the authenticated membership (never blindly trusting a client-sent ID without membership verification).
2. **Database Layer (PostgreSQL RLS):** Before executing any tenant-scoped query, the API transaction executes:
   ```sql
   SET LOCAL app.current_organization_id = '<org-uuid>';
   ```
   Every tenant-owned table enforces:
   ```sql
   ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
   CREATE POLICY org_isolation ON properties
     USING (organization_id = current_setting('app.current_organization_id', true)::uuid);
   ```
   Even if a developer forgets a `WHERE organization_id = ...` clause in a query, PostgreSQL blocks cross-company reads and writes.

---

## 5. Dual Payment Architecture (Stripe Billing vs. Stripe Connect)

### Flow 1: SaaS Subscription Billing (Company → PropertyOS)
- Uses **Stripe Billing** (Checkout, Customer Portal, Subscriptions, Invoices).
- Plans: `STARTER` (50 properties, 3 team members), `GROWTH` (250 properties, 15 team members, Vendor Portal, Custom Branding, Limited API), `ENTERPRISE` (Custom limits, Full API, Dedicated Support).
- Webhook endpoint: `POST /api/v1/webhooks/stripe-billing` (verifies `STRIPE_BILLING_WEBHOOK_SECRET`, deduplicates by `stripe_event_id`).

### Flow 2: Property Money Movement (Tenant → Company → Owner/Vendor)
- Uses **Stripe Connect** (connected accounts per Property Management Company) + **ACH / Card** (with Plaid or Stripe Financial Connections for bank verification).
- **Critical Rule:** Tenant rent, late fees, and security deposits settle into the **management company's connected trust/operating configuration**, NEVER into PropertyOS's SaaS operating account.
- **Idempotency & Webhooks:**
  - Every payment initiation requires an `Idempotency-Key` header.
  - Webhook endpoint: `POST /api/v1/webhooks/stripe-connect` stores `stripe_event_id` in `webhook_events` with a unique constraint—duplicate events are acknowledged (`200 OK`) and ignored so ledger entries are never duplicated.
  - Handles `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.dispute.created` (chargebacks), `charge.refunded`, and ACH return codes (`R01`, `R02`, etc.) via automated reversal journal entries.

---

## 6. Double-Entry Accounting Engine

Every financial event posts a balanced `JournalEntry` (`SUM(debit) == SUM(credit)`) into the organization's `ChartOfAccounts`:
- **Assets:** Operating Cash, Trust/Escrow Cash, Security Deposit Trust Cash, Accounts Receivable (Rent/Fees).
- **Liabilities:** Security Deposit Liability, Owner Funds Payable, Accounts Payable (Vendors), Prepaid Rent.
- **Revenue:** Management Fee Income, Leasing/Placement Fee Income, Late Fee Income.
- **Pass-Through / Owner Equity:** Rental Income (Owner), Maintenance Expense (Owner), Owner Distributions.

**Immutability:** Once `status = POSTED`, a `JournalEntry` cannot be edited or deleted. Corrections create a new `JournalEntry` with `reverses_entry_id` pointing to the original entry.

---

## 7. US Legal, Compliance & Security Architecture

| Domain | Platform Implementation |
|---|---|
| **Fair Housing Act** | Standardized application criteria per property/org; no automated AI rejection; mandatory documented reason codes for adverse decisions; full decision audit trail; WCAG 2.2 AA UI targets. |
| **FCRA (Tenant Screening)** | Explicit timestamped applicant consent & disclosure before ordering report; raw credit/background PDFs restricted to `screening:view_raw` permission & purged per retention policy; built-in **Adverse Action Notice** generator logging delivery timestamp & dispute workflow. |
| **Security Deposits** | Tracked in separate Liability account; Move-Out Inspection links directly to itemized deduction workflow and state-configured statutory return deadline reminders (e.g., 14/21/30 days). |
| **E-Signatures** | Integrated via `ESignAdapter` (DocuSign in prod, local PDF-stamp + cryptographic SHA-256 hash & completion certificate in local dev). Preserves document version, signer IP, timestamp, consent, and audit certificate. |
| **Tax (1099-NEC / 1099-K)** | Collects Vendor W-9 (encrypted TIN/EIN) during onboarding; tracks annual vendor disbursements ≥ \$600 for 1099-NEC export; provides owner annual income/expense statements. |
| **Super-Admin Support Access** | Super Admins have **zero** default read access to tenant business tables. Support requires a `SupportAccessGrant` requested/approved by Company Admin (or emergency break-glass with dual log), time-boxed (e.g., 2 hours), revocable, and every viewed resource is logged in `access_logs`. |
| **Security & Storage** | Private MinIO/S3 buckets (no public bucket ACLs); access via short-lived presigned URLs; sensitive PII (SSN/TIN/EIN) encrypted at application layer (AES-256-GCM) before DB write; rate limiting & Zod validation on all routes. |
