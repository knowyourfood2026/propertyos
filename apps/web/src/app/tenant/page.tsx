'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { apiFetch } from '@/lib/api';

interface TenantOverview {
  tenant: { id: string; fullName: string; email: string } | null;
  leases: Array<{
    id: string;
    status: string;
    startDate: string;
    endDate: string;
    monthlyRentCents: number;
    securityDepositCents: number;
    unit: { id: string; propertyId: string; unitNumber: string; property: { name: string } };
  }>;
  maintenanceRequests: Array<{ id: string; title: string; status: string; priority: string }>;
}

export default function TenantPortalPage() {
  const [tab, setTab] = useState<'dashboard' | 'lease' | 'receipts' | 'maintenance'>('dashboard');
  const [data, setData] = useState<TenantOverview | null>(null);
  const [payments, setPayments] = useState<Array<{ id: string; amountCents: number; status: string; createdAt: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [paidMsg, setPaidMsg] = useState<string | null>(null);
  const [repairTitle, setRepairTitle] = useState('');

  async function load() {
    setError(null);
    const [tRes, pRes] = await Promise.all([
      apiFetch<TenantOverview>('/portal/tenant/overview'),
      apiFetch<Array<{ id: string; amountCents: number; status: string; createdAt: string }>>('/payments'),
    ]);
    if (tRes.error) setError(tRes.error);
    else if (tRes.data) setData(tRes.data);
    if (pRes.data) setPayments(pRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function quickLoginTenant() {
    await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'tenant@abchomes.local', password: 'DemoTenant123!' }),
    });
    load();
  }

  async function payRentNow() {
    if (!data?.leases[0] || !data.tenant) return;
    const lease = data.leases[0];
    const res = await apiFetch('/payments/intents', {
      method: 'POST',
      headers: { 'Idempotency-Key': `rent-${Date.now()}` },
      body: JSON.stringify({
        leaseId: lease.id,
        payerTenantId: data.tenant.id,
        amountCents: lease.monthlyRentCents,
        paymentMethodType: 'ACH',
      }),
    });
    if (!res.error) {
      setPaidMsg(`Rent payment of $${(lease.monthlyRentCents / 100).toLocaleString()} settled via ACH!`);
      load();
    }
  }

  async function submitRepair(e: React.FormEvent) {
    e.preventDefault();
    const lease = data?.leases[0];
    await apiFetch('/maintenance-requests', {
      method: 'POST',
      body: JSON.stringify({
        propertyId: lease?.unit?.propertyId || 'prop-3',
        unitId: lease?.unit?.id || 'unit-301',
        category: 'PLUMBING',
        priority: 'MEDIUM',
        title: repairTitle,
        description: repairTitle,
        entryPermission: true,
      }),
    });
    setRepairTitle('');
    load();
  }

  const activeLease = data?.leases[0];

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-[var(--border-hairline)] px-5 font-semibold">
          <span>Tenant Portal</span>
          <Badge tone="info">Resident</Badge>
        </div>
        <nav className="flex-1 space-y-1 p-3 text-sm">
          {[
            { id: 'dashboard', label: 'Dashboard & Pay Rent' },
            { id: 'lease', label: 'My Lease & Terms' },
            { id: 'receipts', label: `Receipts (${payments.length})` },
            { id: 'maintenance', label: `Repairs (${data?.maintenanceRequests.length ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`block w-full rounded-lg px-3 py-2 text-left transition-colors ${
                tab === item.id ? 'bg-[var(--brand-primary)] font-medium text-white' : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-[var(--border-hairline)] p-4 text-xs text-[var(--ink-secondary)]">
          <Link href="/" className="hover:underline">← Back to Home</Link>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6">
          <span className="font-semibold">{data?.tenant?.fullName || 'Resident Portal'}</span>
          <Link href="/login"><Button size="sm" variant="secondary">Switch Role</Button></Link>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {error ? (
            <Card className="flex flex-wrap items-center justify-between gap-4 border-[var(--status-warning)]">
              <p className="text-sm">Sign in as a Tenant to pay rent, view your lease, download receipts, and submit repairs.</p>
              <Button onClick={quickLoginTenant}>1-Click Demo Login as Tenant</Button>
            </Card>
          ) : (
            <>
              {paidMsg && <Card className="border-[var(--status-success)]"><p className="text-sm text-[var(--status-success)]">{paidMsg}</p></Card>}

              {(tab === 'dashboard' || tab === 'lease') && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <p className="text-xs text-[var(--ink-secondary)]">Current Monthly Rent</p>
                    <p className="font-mono-tabular mt-1 text-3xl font-bold">${((activeLease?.monthlyRentCents ?? 0) / 100).toLocaleString()}</p>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      {activeLease ? `${activeLease.unit.property.name} · ${activeLease.unit.unitNumber}` : 'No active lease linked'}
                    </p>
                    <div className="mt-4">
                      <Button size="sm" onClick={payRentNow} disabled={!activeLease}>Pay Rent Online (ACH)</Button>
                    </div>
                  </Card>

                  <Card>
                    <p className="text-xs text-[var(--ink-secondary)]">Lease Agreement Summary</p>
                    {activeLease ? (
                      <div className="mt-2 space-y-1 text-sm">
                        <p>Status: <Badge tone="success">{activeLease.status}</Badge></p>
                        <p className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                          Term: {new Date(activeLease.startDate).toLocaleDateString()} – {new Date(activeLease.endDate).toLocaleDateString()}
                        </p>
                        <p className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                          Security Deposit Held: ${(activeLease.securityDepositCents / 100).toLocaleString()}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-[var(--ink-muted)]">No active lease.</p>
                    )}
                  </Card>
                </div>
              )}

              {(tab === 'dashboard' || tab === 'receipts') && (
                <Card className="space-y-3">
                  <h2 className="text-lg font-semibold">Payment History &amp; Receipts</h2>
                  {payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
                      <div>
                        <span className="font-mono-tabular font-semibold">${(p.amountCents / 100).toLocaleString()}</span>
                        <span className="ml-2 text-xs text-[var(--ink-secondary)]">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </div>
                      <Badge tone="success">{p.status}</Badge>
                    </div>
                  ))}
                </Card>
              )}

              {(tab === 'dashboard' || tab === 'maintenance') && (
                <Card className="space-y-4">
                  <h2 className="text-lg font-semibold">Maintenance Requests</h2>
                  <form onSubmit={submitRepair} className="flex gap-2">
                    <input required placeholder="Describe repair issue..." value={repairTitle} onChange={(e) => setRepairTitle(e.target.value)} className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                    <Button size="sm" type="submit">Submit Request</Button>
                  </form>
                  <div className="space-y-2">
                    {data?.maintenanceRequests.map((m) => (
                      <div key={m.id} className="flex justify-between rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm">
                        <span>{m.title}</span>
                        <Badge>{m.status}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
