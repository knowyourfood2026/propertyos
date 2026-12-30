# 03 — Complete Screens, Routes & Connected User Flows

Every page across all PropertyOS applications is specified below so that navigation, permissions, API calls, and cross-portal transitions stay 100% connected.

---

## Application A1: SaaS Public Website (`propertyos.com`)

| Route | Page | Key Interactive Elements & Connected Flows |
|---|---|---|
| `/` | **SaaS Homepage** | Editorial hero, interactive role-switcher preview (Admin / Owner / Tenant / Vendor), bento feature grid, live ROI/property-count estimator, trust/compliance strip (Fair Housing, FCRA, Double-Entry), CTA to `/signup` and `/demo`. |
| `/features` | **Feature Catalogue** | Tabbed deep-dive across Operations, Double-Entry Accounting, Portals, Maintenance & Vendors, Screening & E-Sign, and White-Labeling. |
| `/solutions` | **Solutions by Segment** | Interactive segment selector: *Small PMs (10–100)*, *Growing (100–1,000)*, *Large (1,000+)*, *Real Estate Investors*, *Franchises*, *Independent Landlords*. |
| `/pricing` | **Subscription Plans** | Monthly/Annual toggle (annual discount), Starter (\$ / 50 props / 3 seats), Growth (\$ / 250 props / 15 seats / Vendor Portal / Custom Domain), Enterprise (Custom). Interactive property/add-on estimator + FAQ. |
| `/integrations` | **Integration Directory** | Filterable cards: Stripe Billing & Connect, Plaid, DocuSign, SendGrid, Twilio, Google Maps, TransUnion/Checkr, QuickBooks/Xero (roadmap), AppFolio Migration Tool. |
| `/demo` | **Book a Demo** | Multi-field qualification form (portfolio size, current software, timeline) + calendar slot picker → creates SaaS sales lead & sends confirmation email. |
| `/signup` | **Register a Company** | **Workflow 1:** Company name, slug (`<slug>.propertyos.com`), admin user, plan selection → Stripe Checkout / Free Trial → email verification → guided 5-step Company Onboarding Wizard. |
| `/login` | **SaaS Customer Login** | Email + password + TOTP MFA → resolves memberships; if multiple orgs, shows Organization Picker → routes to `/app`, `/owner`, `/tenant`, `/vendor`, or `/super-admin`. |
| `/resources` | **Guides & Education** | Filterable US compliance guides (Fair Housing, FCRA, Trust Accounting), product changelog, and migration checklists (`/resources/:slug`). |
| `/contact` | **Sales & Support** | Categorized inquiry form (Sales, Partnership, Support, Security) with ticket reference generation. |

---

## Application A2: White-Label Company Public Site & Applicant Journey (`<slug>.propertyos.com` or `www.abchomes.com`)

Every subscribing company automatically gets a branded public site powered by their `Organization.branding` settings.

| Route | Page | Key Interactive Elements & Connected Flows |
|---|---|---|
| `/` | **Company Homepage** | Company logo/colors, hero with property search bar, management services overview (Keyrenter/Allen style), featured rental listings, **Free Rent Analysis CTA**, Owner/Tenant login links. |
| `/services` | **Management Services** | Configurable service tiers, fee transparency (e.g., % monthly management, placement fee), marketing/screening/inspection guarantees. |
| `/listings` | **Available Properties** | Map + split list view (Google Maps / Leaflet), filters (city/ZIP, rent range, beds, baths, property type, pet-friendly, move-in date). |
| `/listings/:id` | **Property Detail** | Photo/video gallery, unit specs, amenities, lease terms, neighborhood map, **"Book a Showing"** modal, and **"Apply Now"** button. |
| `/rent-analysis` | **Free 6-Step Rent Analysis** | **Royal Gate-inspired interactive wizard:** (1) Property address & type → (2) Beds/baths/sqft → (3) Property condition → (4) Target timeline & investment strategy → (5) Maintenance preference → (6) Contact info. **Result:** Instant estimated rent range + automatically creates a **CRM Lead** in Company Admin. |
| `/book-showing` | **Schedule Showing** | Pick available unit & time slot → creates `Appointment` in Admin Calendar + sends SMS/email confirmation. |
| `/apply/:listingId` | **Rental Application** | **Fair Housing & FCRA compliant:** Account creation/login → personal & co-applicant info → residence & employment history → document upload (ID, paystubs) → application fee payment (Stripe Connect) → **explicit FCRA Screening Consent** → submit. |
| `/applicant/status` | **Applicant Portal** | Live status tracker (`Submitted → Screening → Under Review → Approved / Adverse Action`), upload requested docs, view Adverse Action Notice if applicable, or **Sign Lease & Pay Move-In Deposit** upon approval. |
| `/login` | **Branded Portal Login** | Branded login for Owners, Tenants, Vendors, and Company Staff. |

---

## Application B: Company Admin Workspace (`/app/*`)

Sidebar navigation (14 modules) with `Cmd+K` global search, `+ Quick Create`, and Master-Detail slide-over drawers.

| Sidebar Module | Route | Key Screens, Sub-Tabs & Actions |
|---|---|---|
| **Dashboard** | `/app` | KPIs (Managed Properties, Occupancy %, Rent Collected vs. Due, Open Work Orders, Expiring Leases), Cashflow chart, Action Queue (pending approvals, overdue rent, unreviewed applications), Onboarding Checklist for new companies. |
| **Properties** | `/app/properties` | Property list/grid, **Add Property Wizard** (Property → Building → Unit hierarchy), `/app/properties/:id` tabbed detail (Overview, Units, Owners & Splits, Leases, Maintenance, Inspections, Ledger, Documents, Media). |
| **Owners & Tenants** | `/app/people` | **Owners tab:** Owner directory, portfolio, ownership %, management agreements, payout bank status, tax/W-9. **Tenants tab:** Active/past tenants, lease link, ledger balance, emergency contacts, move-in/out dates. **CRM Leads tab:** Rent analysis leads, pipeline stages (`New → Qualified → Proposal Sent → Signed → Onboarded`). |
| **Applications** | `/app/applications` | Application queue, configurable Fair Housing screening criteria template, side-by-side applicant review, trigger FCRA screening, **Approve** (triggers Lease Draft) or **Adverse Action** (requires documented reason + sends FCRA notice). |
| **Leases & Documents** | `/app/leases` | Lease list (Active, Expiring 30/60/90d, Draft, Ended), **Lease Builder** from templates (rent, deposit, late fee rules, pet policy, co-tenants/guarantors), **Send for E-Signature**, **Renewal Workflow**, Document Vault (versioned S3 files). |
| **Rent & Payments** | `/app/payments` | Rent roll, scheduled charges, manual payment recording (check/cash), online payment status (Initiated, Settled, Failed/NSF, Disputed), late-fee automation, security deposit collection & disposition tracker. |
| **Accounting** | `/app/accounting` | **Double-Entry Engine:** Chart of Accounts, General Ledger (expandable debit/credit legs), Journal Entries & Reversals, **Accounts Payable** (Vendor Bills), **Accounts Receivable**, **Owner Statements & Batch Payouts**, **Bank Reconciliation** workspace, 1099-NEC & Tax Exports. |
| **Maintenance** | `/app/maintenance` | Kanban + List view (`New → Assigned → Estimate Pending → Owner Approval → In Progress → Completed → Closed`), priority/SLA badges (Emergency 24/7), AI/rule-based category tagging, **Assign Vendor** or internal tech, **Request Owner Approval** (when cost > threshold). |
| **Vendors** | `/app/vendors` | Vendor directory (portal-enabled + offline vendors), service categories & ZIP coverage, COI/Insurance expiry tracking, W-9/TIN status, job history, ratings, vendor bills & payouts. |
| **Inspections** | `/app/inspections` | Calendar & list (Move-In, Move-Out, Annual/Periodic), room-by-room mobile checklist template, photo annotations, **Link Move-Out Deductions to Security Deposit Disposition**, shareable PDF report for Owners. |
| **Reports & Analytics** | `/app/reports` | Pre-built financial & operational reports: Owner Statement, Rent Roll, Delinquency Aging, Income Statement (P&L), Trust Account Balance, Security Deposit Liability, Vacancy & Leasing Velocity, Maintenance SLA. Export CSV/PDF. |
| **Communication** | `/app/messages` | Unified inbox (Email, SMS, In-App threads) linked to Property/Lease/Work Order; automated notification templates (rent due, late notice, lease expiry, maintenance update). |
| **Calendar & Tasks** | `/app/calendar` | Unified schedule: Showings, Inspections, Lease Expirations, Maintenance Appointments, Deposit Return Deadlines, and internal team tasks. |
| **Company Settings** | `/app/settings` | Company Profile, **White-Label Branding & Custom Domain**, **Team & RBAC/ABAC Permissions**, **SaaS Subscription & Billing** (Stripe Customer Portal), **Stripe Connect Onboarding**, Fee & Late-Charge Rules, Screening Criteria, **Support Access Grants** (approve/revoke Super-Admin access). |

---

## Application C1: Owner Portal (`/owner/*`) — Responsive + PWA

| Route | Screen | Required Functionality |
|---|---|---|
| `/owner` | **Dashboard** | Consolidated portfolio KPIs (Total Rent, Expenses, Net Cashflow, Occupancy), property selector, pending maintenance approvals. |
| `/owner/properties` | **My Properties** | Property/unit cards, occupancy status, active lease summary, valuation/rent metrics. |
| `/owner/income` | **Income** | Monthly rent collected, pending/late rent, other income broken down by property. |
| `/owner/expenses` | **Expenses** | Management fees, maintenance bills, utilities, and approved charges. |
| `/owner/statements` | **Statements** | Monthly & annual downloadable PDF/CSV owner statements and tax summaries. |
| `/owner/transactions` | **Transactions** | Full filterable ledger history + payout disbursement tracking. |
| `/owner/maintenance` | **Maintenance** | View open/past jobs, **Approve or Reject Estimates** above threshold, view before/after photos. |
| `/owner/inspections` | **Inspections** | View scheduled and completed inspection reports with photo galleries. |
| `/owner/documents` | **Documents** | Management agreements, signed leases, tax forms (1099/annual), insurance docs. |
| `/owner/messages` | **Communication** | Direct threaded messaging with assigned Property Manager. |
| `/owner/settings` | **Settings** | Profile, bank payout view, notification preferences, MFA. |

---

## Application C2: Tenant Portal (`/tenant/*`) — Responsive + PWA

| Route | Screen | Required Functionality |
|---|---|---|
| `/tenant` | **Dashboard** | Current rent balance, next due date, quick **"Pay Rent"** button, active maintenance status, announcements. |
| `/tenant/lease` | **My Lease** | Lease dates, rent/deposit breakdown, pet/late policies, co-tenants, download signed PDF. |
| `/tenant/payments` | **Payments** | One-time ACH/Card payment, **AutoPay setup**, split/partial payment (if allowed), saved payment methods (Stripe tokenized). |
| `/tenant/receipts` | **Receipts** | Complete payment history, ledger balance, downloadable PDF receipts. |
| `/tenant/maintenance` | **Maintenance** | Submit request (category, priority, entry permission, **photo/video upload**), live status timeline, comment thread. |
| `/tenant/documents` | **Documents** | Lease, addenda, move-in inspection checklist, notices. |
| `/tenant/renewal` | **Renewal** | View renewal offer terms, accept/counter/decline, **electronic signature** flow. |
| `/tenant/messages` | **Communication** | Direct messaging with Property Manager. |
| `/tenant/profile` | **Profile** | Contact info, emergency contact, vehicle/pet details, notification & MFA settings. |

---

## Application D: Vendor Portal (`/vendor/*`) — Responsive + PWA

| Route | Screen | Required Functionality |
|---|---|---|
| `/vendor` | **Dashboard** | New job invitations, active work orders, pending estimates, unpaid invoices. |
| `/vendor/jobs` | **Work Orders** | List & detail view: property address, tenant contact/entry notes, issue photos, **Accept / Reject Job**, **Schedule Appointment**. |
| `/vendor/estimates` | **Estimates** | Submit itemized labor/materials quote, expected completion date; see Owner approval status. |
| `/vendor/complete/:id` | **Job Completion** | Upload completion photos, technician notes, and submit **Vendor Invoice**. |
| `/vendor/invoices` | **Invoices & Payouts** | Invoice status (`Submitted → Approved → Scheduled → Paid`), payout history, annual 1099-NEC summary. |
| `/vendor/profile` | **Company & Compliance** | Business details, service categories, service ZIPs, **Insurance/COI upload & expiry**, **W-9 upload**. |

---

## Application E: SaaS Super-Admin Console (`/super-admin/*`)

| Route | Screen | Required Functionality |
|---|---|---|
| `/super-admin` | **Platform Overview** | MRR, ARR, Net Churn, Active Companies, Total Managed Units, API/Queue Health. |
| `/super-admin/companies` | **Companies** | Create, onboard, suspend, or configure companies; view plan limits & feature flags; **Request Time-Limited Support Access**. |
| `/super-admin/subscriptions` | **Subscriptions & Plans** | Manage Starter/Growth/Enterprise plan limits, custom enterprise overrides, invoices, failed SaaS payments. |
| `/super-admin/usage` | **Usage Telemetry** | Properties, storage (S3), active users, API calls per company vs. plan quota. |
| `/super-admin/support` | **Support & Access Grants** | Customer support tickets + active/historical `SupportAccessGrant` log (explicitly authorized, time-boxed, revocable). |
| `/super-admin/integrations` | **Platform Integrations** | Global Stripe Billing/Connect health, SendGrid/Twilio/DocuSign/Screening provider configs. |
| `/super-admin/security` | **Security & Audit** | Platform-wide immutable `audit_logs`, `access_logs`, suspicious login alerts. |
| `/super-admin/announcements` | **Announcements & Health** | Broadcast release notes/maintenance banners to companies; BullMQ queue depth, error rates (Sentry/logs). |
