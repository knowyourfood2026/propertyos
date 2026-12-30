'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { apiFetch } from '@/lib/api';

interface VendorWorkOrder {
  id: string;
  status: string;
  estimateAmountCents: number | null;
  maintenanceRequest: { title: string; priority: string; category: string };
}

export default function VendorPortalPage() {
  const [tab, setTab] = useState<'jobs' | 'invoices' | 'compliance'>('jobs');
  const [workOrders, setWorkOrders] = useState<VendorWorkOrder[]>([]);
  const [estimates, setEstimates] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await apiFetch<{ workOrders: VendorWorkOrder[] }>('/portal/vendor/overview');
    if (res.error) setError(res.error);
    else if (res.data) {
      setWorkOrders(res.data.workOrders);
      const map: Record<string, string> = {};
      res.data.workOrders.forEach((w) => {
        map[w.id] = w.estimateAmountCents ? String(w.estimateAmountCents / 100) : '350';
      });
      setEstimates(map);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function quickLoginVendor() {
    await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'vendor@abchomes.local', password: 'DemoVendor123!' }),
    });
    load();
  }

  async function act(id: string, action: 'accept' | 'reject' | 'complete') {
    await apiFetch(`/work-orders/${id}/${action}`, { method: 'POST' });
    load();
  }

  async function submitEstimate(id: string) {
    const dollars = Number(estimates[id] || 350);
    await apiFetch(`/work-orders/${id}/estimate`, {
      method: 'POST',
      body: JSON.stringify({ estimateAmountCents: Math.round(dollars * 100) }),
    });
    load();
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-[var(--border-hairline)] px-5 font-semibold">
          <span>Vendor Portal</span>
          <Badge tone="info">Contractor</Badge>
        </div>
        <nav className="flex-1 space-y-1 p-3 text-sm">
          {[
            { id: 'jobs', label: `Assigned Jobs (${workOrders.length})` },
            { id: 'invoices', label: 'Invoices & Payouts' },
            { id: 'compliance', label: 'W-9 & Insurance (COI)' },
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
          <span className="font-semibold">Apex Plumbing &amp; HVAC</span>
          <Link href="/login"><Button size="sm" variant="secondary">Switch Role</Button></Link>
        </header>

        <main className="flex-1 space-y-4 p-6">
          {error ? (
            <Card className="flex flex-wrap items-center justify-between gap-4 border-[var(--status-warning)]">
              <p className="text-sm">Sign in as a Vendor to view assigned work orders, submit quotes, and track invoices.</p>
              <Button onClick={quickLoginVendor}>1-Click Demo Login as Vendor</Button>
            </Card>
          ) : (
            <>
              {tab === 'jobs' && (
                <div className="space-y-3">
                  {workOrders.map((wo) => (
                    <Card key={wo.id} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge tone={wo.status === 'WORK_DONE' ? 'success' : wo.status === 'REJECTED' ? 'danger' : 'info'}>{wo.status}</Badge>
                            <span className="font-medium">{wo.maintenanceRequest.title}</span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                            {wo.maintenanceRequest.category} · Priority: {wo.maintenanceRequest.priority}
                            {wo.estimateAmountCents ? ` · Quoted: $${(wo.estimateAmountCents / 100).toLocaleString()}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {wo.status === 'OPEN' && (
                            <>
                              <Button size="sm" onClick={() => act(wo.id, 'accept')}>Accept Job</Button>
                              <Button size="sm" variant="danger" onClick={() => act(wo.id, 'reject')}>Reject</Button>
                            </>
                          )}
                          {(wo.status === 'OWNER_APPROVED' || wo.status === 'ACCEPTED') && (
                            <Button size="sm" onClick={() => act(wo.id, 'complete')}>Mark Work Done &amp; Invoice</Button>
                          )}
                        </div>
                      </div>
                      {wo.status !== 'WORK_DONE' && wo.status !== 'REJECTED' && (
                        <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2">
                          <label className="text-xs text-[var(--ink-secondary)]">Quote ($):</label>
                          <input
                            type="number"
                            value={estimates[wo.id] ?? '350'}
                            onChange={(e) => setEstimates({ ...estimates, [wo.id]: e.target.value })}
                            className="w-28 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-mono-tabular"
                          />
                          <Button size="sm" variant="secondary" onClick={() => submitEstimate(wo.id)}>Submit Estimate</Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}

              {tab === 'invoices' && (
                <Card className="space-y-3">
                  <h2 className="text-lg font-semibold">Completed Work &amp; Invoices</h2>
                  {workOrders.filter((w) => w.status === 'WORK_DONE').length === 0 ? (
                    <p className="text-sm text-[var(--ink-muted)]">Complete a work order to generate an invoice.</p>
                  ) : (
                    workOrders
                      .filter((w) => w.status === 'WORK_DONE')
                      .map((w) => (
                        <div key={w.id} className="flex justify-between rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
                          <span>{w.maintenanceRequest.title}</span>
                          <span className="font-mono-tabular font-semibold">${((w.estimateAmountCents ?? 0) / 100).toLocaleString()} · Posted to AP</span>
                        </div>
                      ))
                  )}
                </Card>
              )}

              {tab === 'compliance' && (
                <Card className="space-y-3">
                  <h2 className="text-lg font-semibold">Vendor Compliance (W-9 &amp; Insurance)</h2>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
                    <span>IRS Form W-9 (1099-NEC Ready)</span>
                    <Badge tone="success">Verified On File</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
                    <span>General Liability Insurance (COI)</span>
                    <Badge tone="success">Active · Expires Dec 2027</Badge>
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
