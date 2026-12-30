# 04 — Complete Database Schema & Isolation Rules

Target database: **PostgreSQL 16** managed via **Prisma ORM** (`packages/db`).

---

## 1. Global Non-Negotiable Rules

1. **Tenant Scoping:** Every company-owned table includes `organization_id UUID NOT NULL REFERENCES organizations(id)`.
2. **Row-Level Security (RLS):** Enabled on all company-owned tables using `current_setting('app.current_organization_id', true)::uuid`.
3. **Soft Delete:** Business entities include `deleted_at TIMESTAMPTZ NULL`. Never hard-delete financial, lease, or compliance records.
4. **Immutability:** `journal_entries` (once `POSTED`), `ledger_lines`, `audit_logs`, `access_logs`, and `webhook_events` are append-only.
5. **Sensitive PII Encryption:** `ssn_encrypted`, `tin_ein_encrypted`, and `bank_account_last4` use application-level AES-256-GCM encryption before persistence; raw card numbers/CVVs are **never** stored.

---

## 2. Entity Catalogue (16 Domains)

### A. SaaS Platform & Billing (Global, No `organization_id` RLS)
- **`plans`**: `id`, `code` (`STARTER`, `GROWTH`, `ENTERPRISE`), `name`, `monthly_price_cents`, `annual_price_cents`, `max_properties`, `max_team_members`, `features_json` (vendor_portal, custom_domain, api_access, remove_badge).
- **`organizations`**: `id`, `name`, `slug` (unique, used for `<slug>.propertyos.com`), `custom_domain` (unique, nullable), `domain_verified` (bool), `status` (`TRIAL`, `ACTIVE`, `PAST_DUE`, `SUSPENDED`), `branding_json` (`primary_color`, `accent_color`, `logo_url`, `favicon_url`), `stripe_customer_id`, `stripe_connect_account_id`, `stripe_connect_status`, `created_at`, `deleted_at`.
- **`subscriptions`**: `id`, `organization_id`, `plan_id`, `stripe_subscription_id`, `status`, `billing_cycle` (`MONTHLY`, `ANNUAL`), `current_period_start`, `current_period_end`, `cancel_at_period_end`.
- **`saas_invoices`**: `id`, `organization_id`, `subscription_id`, `stripe_invoice_id`, `amount_cents`, `status`, `hosted_invoice_url`, `paid_at`.

### B. Identity, Memberships & Support Governance
- **`users`**: `id`, `email` (unique), `password_hash` (Argon2id), `full_name`, `phone`, `mfa_enabled`, `mfa_secret_encrypted`, `is_super_admin`, `email_verified_at`, `created_at`.
- **`roles`**: `id`, `organization_id` (nullable for system defaults), `code` (`COMPANY_ADMIN`, `PROPERTY_MANAGER`, `ACCOUNTANT`, `LEASING_AGENT`, `OWNER`, `TENANT`, `VENDOR`), `name`, `permissions_json` (string array).
- **`memberships`**: `id`, `user_id`, `organization_id`, `role_id`, `status` (`INVITED`, `ACTIVE`, `SUSPENDED`), `all_properties` (bool), `assigned_property_ids` (UUID[]), `invited_by`, `joined_at`. *(Unique on `user_id, organization_id, role_id`)*
- **`support_access_grants`**: `id`, `organization_id`, `super_admin_user_id`, `approved_by_user_id`, `reason`, `status` (`PENDING`, `ACTIVE`, `EXPIRED`, `REVOKED`), `expires_at`, `revoked_at`, `created_at`.

### C. Property Hierarchy (`Property → Building → Unit`)
- **`properties`**: `id`, `organization_id`, `code`, `name`, `property_type` (`SINGLE_FAMILY`, `MULTI_FAMILY`, `CONDO`, `TOWNHOUSE`, `COMMERCIAL`), `address_line1`, `address_line2`, `city`, `state`, `zip_code`, `lat`, `lng`, `manager_membership_id`, `status` (`ACTIVE`, `INACTIVE`, `ARCHIVED`), `created_at`, `deleted_at`.
- **`buildings`**: `id`, `organization_id`, `property_id`, `name`, `floors`, `year_built`.
- **`units`**: `id`, `organization_id`, `property_id`, `building_id` (nullable), `unit_number`, `bedrooms`, `bathrooms`, `sqft`, `market_rent_cents`, `security_deposit_cents`, `status` (`VACANT_READY`, `VACANT_TURN`, `OCCUPIED`, `OFF_MARKET`), `available_date`, `amenities_json`, `is_listed` (bool), `created_at`, `deleted_at`.

### D. Ownership
- **`owners`**: `id`, `organization_id`, `membership_id` (nullable), `entity_type` (`INDIVIDUAL`, `LLC`, `TRUST`), `legal_name`, `email`, `phone`, `tax_id_encrypted`, `w9_document_id`, `payout_method_status`, `created_at`, `deleted_at`.
- **`property_owners`**: `id`, `organization_id`, `property_id`, `owner_id`, `ownership_pct` (decimal 5,2), `management_fee_pct`, `placement_fee_pct`, `maintenance_approval_limit_cents`, `management_agreement_doc_id`.

### E. Tenants, Applicants & FCRA Screening
- **`tenants`**: `id`, `organization_id`, `membership_id` (nullable), `full_name`, `email`, `phone`, `emergency_contact_json`, `identity_verified` (bool), `created_at`, `deleted_at`.
- **`applications`**: `id`, `organization_id`, `unit_id`, `applicant_user_id` (nullable), `status` (`DRAFT`, `SUBMITTED`, `FEE_PAID`, `SCREENING`, `UNDER_REVIEW`, `APPROVED`, `DENIED`, `WITHDRAWN`), `application_fee_payment_id`, `income_monthly_cents`, `move_in_date`, `fcra_consent_signed_at`, `fcra_consent_ip`, `decision_reason_code`, `decision_notes`, `decided_by`, `decided_at`.
- **`application_co_applicants`**: `id`, `organization_id`, `application_id`, `full_name`, `email`, `relationship` (`CO_APPLICANT`, `GUARANTOR`, `OCCUPANT`), `screening_status`.
- **`screening_records`**: `id`, `organization_id`, `application_id`, `provider` (`TRANSUNION`, `CHECKR`, `SANDBOX`), `external_report_id`, `credit_status`, `eviction_status`, `background_status`, `adverse_action_sent_at`, `adverse_action_method`, `dispute_status`, `purge_after_at`.

### F. Leasing & E-Signatures
- **`lease_templates`**: `id`, `organization_id`, `name`, `state_code`, `body_html`, `default_terms_json`.
- **`leases`**: `id`, `organization_id`, `unit_id`, `template_id` (nullable), `status` (`DRAFT`, `PENDING_SIGNATURES`, `ACTIVE`, `RENEWING`, `ENDED`, `TERMINATED`), `start_date`, `end_date`, `monthly_rent_cents`, `security_deposit_cents`, `late_fee_rule_json`, `pet_policy_json`, `auto_renew` (bool), `previous_lease_id` (nullable), `created_at`, `deleted_at`.
- **`lease_tenants`**: `id`, `organization_id`, `lease_id`, `tenant_id`, `role` (`PRIMARY`, `CO_TENANT`, `GUARANTOR`), `rent_share_pct`.
- **`signatures`**: `id`, `organization_id`, `entity_type` (`LEASE`, `MANAGEMENT_AGREEMENT`, `VENDOR_CONTRACT`, `RENEWAL`), `entity_id`, `signer_user_id`, `provider`, `external_envelope_id`, `status` (`PENDING`, `SIGNED`, `DECLINED`), `signed_at`, `signer_ip`, `certificate_document_id`, `document_sha256`.

### G. Double-Entry Accounting Engine
- **`accounts`** (Chart of Accounts): `id`, `organization_id`, `code`, `name`, `type` (`ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`), `is_system` (bool), `is_trust_account` (bool).
- **`journal_entries`**: `id`, `organization_id`, `entry_number`, `entry_date`, `accounting_period` (`YYYY-MM`), `description`, `source_type` (`RENT_CHARGE`, `PAYMENT`, `OWNER_PAYOUT`, `VENDOR_BILL`, `DEPOSIT_DISPOSITION`, `MANUAL`, `REVERSAL`), `source_id`, `status` (`DRAFT`, `POSTED`), `reverses_entry_id` (nullable), `posted_by`, `posted_at`.
- **`ledger_lines`**: `id`, `organization_id`, `journal_entry_id`, `account_id`, `property_id` (nullable), `owner_id` (nullable), `lease_id` (nullable), `vendor_id` (nullable), `debit_cents` (bigint >= 0), `credit_cents` (bigint >= 0). *(Check constraint: `(debit_cents > 0 AND credit_cents = 0) OR (credit_cents > 0 AND debit_cents = 0)`)*
- **`bank_reconciliations`**: `id`, `organization_id`, `account_id`, `statement_date`, `statement_ending_balance_cents`, `reconciled_balance_cents`, `status` (`IN_PROGRESS`, `COMPLETED`), `completed_by`, `completed_at`.

### H. Property Payments & Payouts (Stripe Connect)
- **`payment_intents`**: `id`, `organization_id`, `lease_id`, `payer_tenant_id`, `idempotency_key` (unique per org), `stripe_payment_intent_id`, `amount_cents`, `payment_method_type` (`ACH`, `CARD`), `status` (`INITIATED`, `PROCESSING`, `SUCCEEDED`, `FAILED`, `DISPUTED`, `REFUNDED`), `failure_code`, `settled_at`.
- **`owner_payouts`**: `id`, `organization_id`, `owner_id`, `period_start`, `period_end`, `gross_income_cents`, `management_fee_cents`, `expenses_cents`, `net_payout_cents`, `stripe_transfer_id`, `status` (`PENDING`, `PROCESSING`, `PAID`, `FAILED`), `statement_document_id`.
- **`webhook_events`**: `id`, `provider` (`STRIPE_BILLING`, `STRIPE_CONNECT`, `DOCUSIGN`), `external_event_id` (unique), `event_type`, `payload_json`, `processed_at`.

### I. Maintenance, Vendors & Inspections
- **`maintenance_requests`**: `id`, `organization_id`, `property_id`, `unit_id`, `lease_id` (nullable), `reported_by_user_id`, `category`, `priority` (`LOW`, `MEDIUM`, `HIGH`, `EMERGENCY`), `title`, `description`, `entry_permission` (bool), `status` (`NEW`, `TRIAGED`, `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`, `CANCELLED`), `created_at`.
- **`work_orders`**: `id`, `organization_id`, `maintenance_request_id`, `vendor_id` (nullable), `assigned_staff_membership_id` (nullable), `status` (`OPEN`, `ACCEPTED`, `REJECTED`, `ESTIMATE_SUBMITTED`, `OWNER_APPROVED`, `SCHEDULED`, `WORK_DONE`, `INVOICED`, `PAID`), `scheduled_at`, `completed_at`.
- **`work_order_estimates`**: `id`, `organization_id`, `work_order_id`, `amount_cents`, `notes`, `status` (`PENDING`, `APPROVED`, `REJECTED`), `approved_by_user_id`, `approved_at`.
- **`vendors`**: `id`, `organization_id`, `membership_id` (nullable — supports offline vendors), `company_name`, `contact_name`, `email`, `phone`, `service_categories` (text[]), `service_zips` (text[]), `coi_expiry_date`, `w9_on_file` (bool), `tin_ein_encrypted`, `rating_avg`, `deleted_at`.
- **`vendor_invoices`**: `id`, `organization_id`, `work_order_id`, `vendor_id`, `invoice_number`, `amount_cents`, `status` (`SUBMITTED`, `APPROVED`, `SCHEDULED`, `PAID`), `journal_entry_id`, `paid_at`.
- **`inspections`**: `id`, `organization_id`, `property_id`, `unit_id`, `lease_id` (nullable), `type` (`MOVE_IN`, `MOVE_OUT`, `ANNUAL`, `DRIVE_BY`), `status` (`SCHEDULED`, `IN_PROGRESS`, `COMPLETED`), `scheduled_at`, `completed_at`, `report_document_id`.
- **`inspection_items`**: `id`, `organization_id`, `inspection_id`, `room`, `item_name`, `condition` (`GOOD`, `FAIR`, `DAMAGED`), `notes`, `estimated_deduction_cents`, `photo_document_ids`.
- **`deposit_dispositions`**: `id`, `organization_id`, `lease_id`, `inspection_id` (nullable), `deposit_held_cents`, `deductions_cents`, `refund_cents`, `statutory_due_date`, `sent_at`, `journal_entry_id`.

### J. CRM, Listings, Comms, Documents & Audit
- **`crm_leads`**: `id`, `organization_id`, `source` (`RENT_ANALYSIS`, `CONTACT_FORM`, `REFERRAL`), `owner_name`, `email`, `phone`, `property_address`, `beds`, `baths`, `condition`, `strategy`, `estimated_rent_min_cents`, `estimated_rent_max_cents`, `stage` (`NEW`, `QUALIFIED`, `PROPOSAL_SENT`, `SIGNED`, `LOST`), `assigned_to_membership_id`.
- **`appointments`**: `id`, `organization_id`, `type` (`SHOWING`, `CONSULTATION`, `INSPECTION`), `unit_id` (nullable), `lead_id` (nullable), `attendee_name`, `attendee_email`, `starts_at`, `ends_at`, `status`.
- **`messages` & `notifications`**: Threaded in-app/email/SMS records linked to `entity_type` + `entity_id`.
- **`documents`**: `id`, `organization_id`, `entity_type`, `entity_id`, `s3_key`, `filename`, `mime_type`, `size_bytes`, `sha256`, `version`, `uploaded_by`, `created_at`, `deleted_at`.
- **`audit_logs` & `access_logs`**: `id`, `organization_id` (nullable for super-admin), `actor_user_id`, `support_grant_id` (nullable), `action`, `entity_type`, `entity_id`, `before_json`, `after_json`, `ip_address`, `created_at`.
