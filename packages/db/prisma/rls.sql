-- ============================================================
-- PropertyOS PostgreSQL Row-Level Security & Ledger Immutability
-- Apply after Prisma migrations: npm run db:rls
-- ============================================================

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'subscriptions',
    'memberships',
    'support_access_grants',
    'properties',
    'buildings',
    'units',
    'owners',
    'property_owners',
    'tenants',
    'applications',
    'screening_records',
    'leases',
    'lease_tenants',
    'accounts',
    'journal_entries',
    'ledger_lines',
    'payment_intents',
    'vendors',
    'maintenance_requests',
    'work_orders',
    'inspections',
    'crm_leads',
    'documents'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS org_isolation ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY org_isolation ON %I USING (organization_id = current_setting(''app.current_organization_id'', true)::uuid) WITH CHECK (organization_id = current_setting(''app.current_organization_id'', true)::uuid);',
      tbl
    );
  END LOOP;
END $$;

-- Enforce immutability of POSTED journal entries
CREATE OR REPLACE FUNCTION prevent_posted_journal_mutation()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'POSTED' THEN
    RAISE EXCEPTION 'Posted journal entries are immutable. Create a reversal entry instead.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_journal_entries ON journal_entries;
CREATE TRIGGER trg_immutable_journal_entries
  BEFORE UPDATE OR DELETE ON journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION prevent_posted_journal_mutation();
