'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface LeaseRow {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  monthlyRentCents: number;
  unit: { unitNumber: string; property: { name: string } };
  leaseTenants: Array<{ tenant: { fullName: string } }>;
}

interface PropertyRow {
  id: string;
  name: string;
  units: Array<{ id: string; unitNumber: string; marketRentCents: number }>;
}

interface TenantRow {
  id: string;
  fullName: string;
}

export default function AdminLeasesPage() {
  const [leases, setLeases] = useState<LeaseRow[]>([]);
  const [units, setUnits] = useState<Array<{ id: string; label: string; rent: number }>>([]);
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [form, setForm] = useState({
    unitId: '',
    tenantId: '',
    startDate: '2027-01-01',
    endDate: '2027-12-31',
    monthlyRentDollars: 2250,
    securityDepositDollars: 2250,
  });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [lRes, pRes, tRes] = await Promise.all([
      apiFetch<LeaseRow[]>('/leases'),
      apiFetch<PropertyRow[]>('/properties'),
      apiFetch<TenantRow[]>('/tenants'),
    ]);
    if (lRes.data) setLeases(lRes.data);
    if (pRes.data) {
      const flat = pRes.data.flatMap((p) =>
        p.units.map((u) => ({ id: u.id, label: `${p.name} · ${u.unitNumber}`, rent: u.marketRentCents / 100 })),
      );
      setUnits(flat);
      if (flat[0] && !form.unitId) setForm((f) => ({ ...f, unitId: flat[0].id, monthlyRentDollars: flat[0].rent }));
    }
    if (tRes.data) {
      setTenants(tRes.data);
      if (tRes.data[0] && !form.tenantId) setForm((f) => ({ ...f, tenantId: tRes.data![0].id }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createLease(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await apiFetch('/leases', {
      method: 'POST',
      body: JSON.stringify({
        unitId: form.unitId,
        tenantId: form.tenantId,
        startDate: form.startDate,
        endDate: form.endDate,
        monthlyRentCents: form.monthlyRentDollars * 100,
        securityDepositCents: form.securityDepositDollars * 100,
        autoRenew: false,
      }),
    });
    if (res.error) setError(res.error);
    else load();
  }

  async function action(id: string, path: 'send-signature' | 'sign' | 'renew') {
    await apiFetch(`/leases/${id}/${path}`, { method: 'POST' });
    load();
  }

  return (
    <AdminShell title="Leases & E-Signatures">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold">Create New Lease</h2>
          {error && <p className="mt-2 text-xs text-[var(--status-danger)]">{error}</p>}
          <form onSubmit={createLease} className="mt-4 space-y-3">
            <div>
              <label className="text-xs text-[var(--ink-secondary)]">Property & Unit</label>
              <select value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--ink-secondary)]">Tenant</label>
              <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                {tenants.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-xs">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-sm" /></div>
              <div><label className="text-xs">End Date</label><input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-sm" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-xs">Rent ($/mo)</label><input type="number" value={form.monthlyRentDollars} onChange={(e) => setForm({ ...form, monthlyRentDollars: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-sm" /></div>
              <div><label className="text-xs">Deposit ($)</label><input type="number" value={form.securityDepositDollars} onChange={(e) => setForm({ ...form, securityDepositDollars: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-sm" /></div>
            </div>
            <Button type="submit" className="w-full">Create Draft Lease</Button>
          </form>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {leases.map((l) => (
            <Card key={l.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={l.status === 'ACTIVE' ? 'success' : 'warning'}>{l.status}</Badge>
                  <span className="font-medium">{l.unit.property.name} · {l.unit.unitNumber}</span>
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Tenant: {l.leaseTenants.map((t) => t.tenant.fullName).join(', ')} ·{' '}
                  <span className="font-mono-tabular">${(l.monthlyRentCents / 100).toLocaleString()}/mo</span> ·{' '}
                  {new Date(l.startDate).toLocaleDateString()} → {new Date(l.endDate).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                {l.status === 'DRAFT' && (
                  <Button size="sm" onClick={() => action(l.id, 'send-signature')}>Send for E-Sign</Button>
                )}
                {l.status === 'PENDING_SIGNATURES' && (
                  <Button size="sm" onClick={() => action(l.id, 'sign')}>Record Signature & Activate</Button>
                )}
                {l.status === 'ACTIVE' && (
                  <Button size="sm" variant="secondary" onClick={() => action(l.id, 'renew')}>Offer Renewal</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
