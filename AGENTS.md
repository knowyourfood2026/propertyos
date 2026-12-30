# AGENTS.md — AI-Native Operating Manual for PropertyOS

> **Purpose:** This file is the mandatory entry point for every AI coding agent, architect, or developer working in this repository. PropertyOS is a multi-tenant, white-label US Property Management SaaS platform. Because every module touches strict tenant isolation, financial ledgers, or US housing compliance, **no change may be made in isolation**.

---

## 1. Mandatory Orientation (Read Before Editing)

Before proposing or implementing any change, read the relevant source-of-truth documents in `docs/`:

1. [`docs/01_ARCHITECTURE.md`](docs/01_ARCHITECTURE.md) — Multi-tenancy, `Host`-header routing, auth/RBAC/ABAC, RLS, Stripe Billing vs. Stripe Connect, local-first stack.
2. [`docs/02_DESIGN_SYSTEM.md`](docs/02_DESIGN_SYSTEM.md) — "Fintech Precision + Architectural Warmth" tokens, typography, white-label CSS variables, layout shells.
3. [`docs/03_SCREENS_AND_FLOWS.md`](docs/03_SCREENS_AND_FLOWS.md) — Every screen, route, modal, and end-to-end user journey across all portals.
4. [`docs/04_DATABASE_SCHEMA.md`](docs/04_DATABASE_SCHEMA.md) — Tables, `organization_id` scoping, RLS policies, immutable double-entry ledger.
5. [`docs/05_API_CONTRACTS.md`](docs/05_API_CONTRACTS.md) — `/api/v1` endpoints, permission guards, idempotency, webhook handling.
6. [`docs/06_DOMAIN_MAP.md`](docs/06_DOMAIN_MAP.md) — **Cross-reference dependency matrix** (Entity ↔ API ↔ UI ↔ Permissions ↔ Ledger ↔ Jobs).
7. [`docs/07_ROADMAP_AND_ACCEPTANCE.md`](docs/07_ROADMAP_AND_ACCEPTANCE.md) — Delivery milestones and non-negotiable acceptance tests.

---

## 2. Non-Negotiable System Invariants

Never violate these rules under any circumstance:

1. **Strict Tenant Isolation (`organization_id`):**
   - Every company-owned table MUST carry `organization_id` (UUID) and a PostgreSQL Row-Level Security (RLS) policy.
   - Every API query/mutation MUST run inside a tenant-scoped database context (`app.current_organization_id`).
   - Company A must NEVER be able to read, infer, or mutate Company B's data—even by guessing UUIDs.
2. **Multi-Role Membership Auth (No Single-Role Column):**
   - A `User` has global identity only. Roles and permissions live on `Membership` (`user_id`, `organization_id`, `role_id`, scoped resources).
   - One person can simultaneously be an Owner in Company A, a Tenant in Company B, and a Property Manager in Company C.
3. **Immutable Financial Ledger:**
   - Posted `journal_entries` and `ledger_lines` are **append-only**. Never `UPDATE` or `DELETE` posted financial records.
   - Corrections MUST be recorded as explicit reversal or adjustment entries with an audit reason.
   - Every journal entry MUST balance (`SUM(debits) === SUM(credits)`).
4. **Separation of Money Flows:**
   - **SaaS Subscription Billing** (Company → PropertyOS via Stripe Billing) and **Property Money Movement** (Tenant → Company Trust/Operating → Owner/Vendor via Stripe Connect) MUST remain completely separate in code, webhooks, and ledgers.
   - Never pool tenant rent or security deposits into PropertyOS's SaaS operating account.
5. **US Legal & Compliance Guardrails:**
   - **Fair Housing:** No automated AI rejection of applicants; all screening criteria and adverse decisions must be configurable, logged, and explainable.
   - **FCRA:** Require explicit applicant consent before screening; restrict raw report access; log and send Adverse Action Notices when denying/conditioning.
   - **PCI DSS:** Never store raw card numbers, CVVs, or bank credentials. Use Stripe hosted/tokenized elements only.
   - **Support Access:** SaaS Super Admins CANNOT browse private company/tenant data without an explicit, time-limited, revocable, and audited `SupportAccessGrant`.
6. **Soft Delete & Audit Trail:**
   - Business records (properties, leases, owners, tenants, vendors, documents) use `deleted_at` archival, never hard `DELETE`.
   - All sensitive mutations (permissions, lease terms, payouts, screening decisions, support access) emit an immutable `AuditLog` record.

---

## 3. AI-Native Change-Control Protocol

Whenever the user requests a feature addition, modification, or bug fix—no matter how small—follow this 4-step protocol:

### Step 1: Impact Trace (`docs/06_DOMAIN_MAP.md`)
Look up the affected domain in `docs/06_DOMAIN_MAP.md` and list **every** connected layer:
- Database tables & RLS policies
- API endpoints & DTOs/validators
- RBAC/ABAC permissions
- UI screens across all affected portals (Public, White-label, Admin, Owner, Tenant, Vendor, Super-Admin)
- Financial ledger impact (accounts, journal templates, statements)
- Background jobs / notifications (BullMQ, email/SMS)
- Audit logs & tests

### Step 2: Update Contracts First
If the change alters data, endpoints, permissions, or UI flows:
1. Update the relevant spec in `docs/` (`04_DATABASE_SCHEMA.md`, `05_API_CONTRACTS.md`, `03_SCREENS_AND_FLOWS.md`, `06_DOMAIN_MAP.md`) in the same change set.
2. Never leave docs and code out of sync.

### Step 3: Implement Across All Connected Layers
- Update shared types/schemas (`packages/types`, `packages/db`) before `apps/api` and `apps/web`.
- Ensure white-label CSS variables and responsive states (desktop + mobile) are respected in UI changes.

### Step 4: Verify Invariants & Zero-Loose-Ends Checklist
Before reporting any task complete:
- **Both Data Modes Stay in Sync:** Any new field, endpoint, or mutation MUST work in **both** `Prisma/PostgreSQL` (`LOCAL_DEMO_MODE=false`) AND `DemoStoreService` (`LOCAL_DEMO_MODE=true`). Never implement only one side.
- **Close Every Loop:** Every Create/Update/Delete/Approve/Reject action MUST: (1) validate cleanly with Zod, (2) persist, (3) emit an `AuditLog` (and balanced `JournalEntry` if financial), and (4) return clear UI feedback + updated state (never vanish silently).
- **Run Full Verification:** Run `npm run db:generate` (if schema changed), `npm run test`, `npm run build`, and `npm run typecheck` with zero errors.
- Verify tenant isolation (cross-org access returns `403`/`404`), permission boundaries, and ledger balance (`debits == credits`) for any touched flow.
