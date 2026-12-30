'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface OwnerRow { id: string; legalName: string; email: string; entityType: string; payoutMethodStatus: string; }
interface TenantRow { id: string; fullName: string; email: string; phone?: string; identityVerified: boolean; }
interface LeadRow {
  id: string;
  ownerName: string;
  email: string;
  phone?: string;
  propertyAddress: string;
  estimatedRentMinCents: number | null;
  estimatedRentMaxCents: number | null;
  stage: string;
}

export default function PeoplePage() {
  const [tab, setTab] = useState<'owners' | 'tenants' | 'leads'>('owners');
  const [owners, setOwners] = useState<OwnerRow[]>([]);
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [ownerForm, setOwnerForm] = useState({ legalName: '', email: '', entityType: 'INDIVIDUAL' });
  const [tenantForm, setTenantForm] = useState({ fullName: '', email: '', phone: '' });

  async function load() {
    const [o, t, l] = await Promise.all([
      apiFetch<OwnerRow[]>('/owners'),
      apiFetch<TenantRow[]>('/tenants'),
      apiFetch<LeadRow[]>('/crm/leads'),
    ]);
    if (o.data) setOwners(o.data);
    if (t.data) setTenants(t.data);
    if (l.data) setLeads(l.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addOwner(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await apiFetch('/owners', { method: 'POST', body: JSON.stringify(ownerForm) });
    if (!res.error) {
      setOwnerForm({ legalName: '', email: '', entityType: 'INDIVIDUAL' });
      setNotice('Owner added (Pending verification — click Approve/Verify on the card).');
      load();
    }
  }

  async function verifyOwner(id: string) {
    await apiFetch(`/owners/${id}`, { method: 'PATCH', body: JSON.stringify({ payoutMethodStatus: 'VERIFIED' }) });
    setNotice('Owner verified & approved for payouts!');
    load();
  }

  async function addTenant(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await apiFetch('/tenants', { method: 'POST', body: JSON.stringify(tenantForm) });
    if (!res.error) {
      setTenantForm({ fullName: '', email: '', phone: '' });
      setNotice('Tenant added (Pending ID verification — click Verify Tenant on the card).');
      load();
    }
  }

  async function verifyTenant(id: string) {
    await apiFetch(`/tenants/${id}`, { method: 'PATCH', body: JSON.stringify({ identityVerified: true }) });
    setNotice('Tenant ID verified & approved!');
    load();
  }

  async function changeLeadStage(id: string, stage: string) {
    setNotice(null);
    const res = await apiFetch(`/crm/leads/${id}/stage`, { method: 'PATCH', body: JSON.stringify({ stage }) });
    if (!res.error) {
      setNotice(`Lead stage saved as ${stage}`);
      load();
    }
  }

  async function convertLeadToOwner(lead: LeadRow) {
    await apiFetch('/owners', {
      method: 'POST',
      body: JSON.stringify({ legalName: lead.ownerName, email: lead.email, entityType: 'INDIVIDUAL' }),
    });
    await apiFetch(`/crm/leads/${lead.id}/stage`, { method: 'PATCH', body: JSON.stringify({ stage: 'SIGNED' }) });
    setNotice(`Converted ${lead.ownerName} to an Owner!`);
    setTab('owners');
    load();
  }

  return (
    <AdminShell title="Owners, Tenants & CRM Leads">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(['owners', 'tenants', 'leads'] as const).map((t) => (
              <Button key={t} size="sm" variant={tab === t ? 'primary' : 'secondary'} onClick={() => setTab(t)}>
                {t === 'owners' ? `Owners (${owners.length})` : t === 'tenants' ? `Tenants (${tenants.length})` : `CRM Leads (${leads.length})`}
              </Button>
            ))}
          </div>
          {notice && <Badge tone="success">{notice}</Badge>}
        </div>

        {tab === 'owners' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <h2 className="text-base font-semibold">Add Owner</h2>
              <form onSubmit={addOwner} className="mt-4 space-y-3">
                <input required placeholder="Legal Name / LLC" value={ownerForm.legalName} onChange={(e) => setOwnerForm({ ...ownerForm, legalName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required type="email" placeholder="Email" value={ownerForm.email} onChange={(e) => setOwnerForm({ ...ownerForm, email: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <select value={ownerForm.entityType} onChange={(e) => setOwnerForm({ ...ownerForm, entityType: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="LLC">LLC</option>
                  <option value="TRUST">Trust</option>
                </select>
                <Button type="submit" className="w-full">Add Owner</Button>
              </form>
            </Card>
            <Card className="lg:col-span-2 space-y-2">
              {owners.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] p-3">
                  <div>
                    <p className="font-medium">{o.legalName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">{o.email} · {o.entityType}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={o.payoutMethodStatus === 'VERIFIED' ? 'success' : 'warning'}>
                      {o.payoutMethodStatus}
                    </Badge>
                    {o.payoutMethodStatus !== 'VERIFIED' && (
                      <Button size="sm" onClick={() => verifyOwner(o.id)}>Approve / Verify Owner</Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === 'tenants' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <h2 className="text-base font-semibold">Add Tenant</h2>
              <form onSubmit={addTenant} className="mt-4 space-y-3">
                <input required placeholder="Full Name" value={tenantForm.fullName} onChange={(e) => setTenantForm({ ...tenantForm, fullName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required type="email" placeholder="Email" value={tenantForm.email} onChange={(e) => setTenantForm({ ...tenantForm, email: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input placeholder="Phone" value={tenantForm.phone} onChange={(e) => setTenantForm({ ...tenantForm, phone: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <Button type="submit" className="w-full">Add Tenant</Button>
              </form>
            </Card>
            <Card className="lg:col-span-2 space-y-2">
              {tenants.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] p-3">
                  <div>
                    <p className="font-medium">{t.fullName}</p>
                    <p className="text-xs text-[var(--ink-secondary)]">{t.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={t.identityVerified ? 'success' : 'warning'}>
                      {t.identityVerified ? 'ID Verified' : 'Pending Verification'}
                    </Badge>
                    {!t.identityVerified && (
                      <Button size="sm" onClick={() => verifyTenant(t.id)}>Approve / Verify ID</Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === 'leads' && (
          <Card className="space-y-3">
            <div>
              <h2 className="text-base font-semibold">Rent Analysis & Owner Leads Pipeline</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Track owner leads from 6-Step Rent Analysis. Convert signed deals to Owners or mark lost deals.
              </p>
            </div>
            {leads.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{l.ownerName} · {l.email}</p>
                    <Badge tone={l.stage === 'SIGNED' ? 'success' : l.stage === 'LOST' ? 'danger' : 'info'}>{l.stage}</Badge>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)]">{l.propertyAddress}</p>
                  {l.estimatedRentMinCents && (
                    <p className="font-mono-tabular mt-1 text-xs text-[var(--brand-primary)]">
                      Est. ${(l.estimatedRentMinCents / 100).toLocaleString()} – ${((l.estimatedRentMaxCents ?? 0) / 100).toLocaleString()}/mo
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={l.stage}
                    onChange={(e) => changeLeadStage(l.id, e.target.value)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm"
                  >
                    <option value="NEW">New</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="PROPOSAL_SENT">Proposal Sent</option>
                    <option value="SIGNED">Signed</option>
                    <option value="LOST">Deal Lost</option>
                  </select>
                  {l.stage !== 'SIGNED' && l.stage !== 'LOST' && (
                    <>
                      <Button size="sm" onClick={() => convertLeadToOwner(l)}>Convert to Owner</Button>
                      <Button size="sm" variant="danger" onClick={() => changeLeadStage(l.id, 'LOST')}>Mark Lost</Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
