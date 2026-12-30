'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { apiFetch } from '@/lib/api';

interface OwnerOverview {
  owner: { legalName: string; email: string } | null;
  properties: Array<{ id: string; name: string; city: string; state: string; units: Array<{ id: string; unitNumber: string; marketRentCents: number; status: string }> }>;
  pendingApprovals: Array<{ id: string; status: string; estimateAmountCents: number | null; maintenanceRequest: { title: string; category: string; priority: string } }>;
}

export default function OwnerPortalPage() {
  const [tab, setTab] = useState<'overview' | 'properties' | 'approvals' | 'statements'>('overview');
  const [data, setData] = useState<OwnerOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await apiFetch<OwnerOverview>('/portal/owner/overview');
    if (res.error) setError(res.error);
    else if (res.data) setData(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function quickLoginOwner() {
    await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'owner@abchomes.local', password: 'DemoOwner123!' }),
    });
    load();
  }

  async function decideEstimate(woId: string, action: 'approve-owner' | 'reject-owner') {
    setNotice(null);
    const res = await apiFetch(`/work-orders/${woId}/${action}`, { method: 'POST' });
    if (res.error) setError(res.error);
    else {
      setNotice(action === 'approve-owner' ? 'Estimate approved & logged!' : 'Estimate rejected & logged!');
      load();
    }
  }

  const pendingList = data?.pendingApprovals.filter((w) => w.status === 'ESTIMATE_SUBMITTED') ?? [];
  const historyList = data?.pendingApprovals.filter((w) => w.status !== 'ESTIMATE_SUBMITTED') ?? [];

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-[var(--border-hairline)] px-5 font-semibold">
          <span>Owner Portal</span>
          <Badge tone="success">Investor</Badge>
        </div>
        <nav className="flex-1 space-y-1 p-3 text-sm">
          {[
            { id: 'overview', label: 'Portfolio Overview' },
            { id: 'properties', label: `My Properties (${data?.properties.length ?? 0})` },
            { id: 'approvals', label: `Approvals (${pendingList.length})` },
            { id: 'statements', label: 'Statements & Tax' },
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
          <span className="font-semibold">{data?.owner?.legalName || 'Owner Portfolio'}</span>
          <Link href="/login"><Button size="sm" variant="secondary">Switch Role</Button></Link>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {error ? (
            <Card className="flex flex-wrap items-center justify-between gap-4 border-[var(--status-warning)]">
              <p className="text-sm">Sign in as a Property Owner to view your properties, statements, and approvals.</p>
              <Button onClick={quickLoginOwner}>1-Click Demo Login as Owner</Button>
            </Card>
          ) : (
            <>
              {notice && <Card className="border-[var(--status-success)]"><p className="text-sm text-[var(--status-success)]">{notice}</p></Card>}

              <div className="grid gap-4 md:grid-cols-3">
                <Card><p className="text-xs text-[var(--ink-secondary)]">My Properties</p><p className="font-mono-tabular mt-1 text-3xl font-bold">{data?.properties.length ?? 0}</p></Card>
                <Card><p className="text-xs text-[var(--ink-secondary)]">Pending Approvals</p><p className="font-mono-tabular mt-1 text-3xl font-bold">{pendingList.length}</p></Card>
                <Card><p className="text-xs text-[var(--ink-secondary)]">Reviewed Decisions</p><p className="font-mono-tabular mt-1 text-3xl font-bold">{historyList.length}</p></Card>
              </div>

              {(tab === 'overview' || tab === 'approvals') && (
                <Card className="space-y-4">
                  <h2 className="text-lg font-semibold">Pending Maintenance Estimate Approvals</h2>
                  {pendingList.length === 0 ? (
                    <p className="text-sm text-[var(--ink-muted)]">No pending estimates right now.</p>
                  ) : (
                    pendingList.map((wo) => (
                      <div key={wo.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] p-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge tone="warning">{wo.maintenanceRequest.priority}</Badge>
                            <span className="font-medium">{wo.maintenanceRequest.title}</span>
                          </div>
                          <p className="font-mono-tabular mt-1 text-xs text-[var(--ink-secondary)]">
                            Quoted Estimate: ${((wo.estimateAmountCents ?? 0) / 100).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => decideEstimate(wo.id, 'approve-owner')}>Approve</Button>
                          <Button size="sm" variant="danger" onClick={() => decideEstimate(wo.id, 'reject-owner')}>Reject</Button>
                        </div>
                      </div>
                    ))
                  )}

                  {historyList.length > 0 && (
                    <div className="border-t border-[var(--border-hairline)] pt-4">
                      <h3 className="text-sm font-semibold text-[var(--ink-secondary)]">Approval & Work Order History</h3>
                      <div className="mt-2 space-y-2">
                        {historyList.map((wo) => (
                          <div key={wo.id} className="flex items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                            <span>{wo.maintenanceRequest.title} · <span className="font-mono-tabular text-xs">${((wo.estimateAmountCents ?? 0) / 100).toLocaleString()}</span></span>
                            <Badge tone={wo.status === 'REJECTED' ? 'danger' : 'success'}>{wo.status}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}

              {(tab === 'overview' || tab === 'properties') && (
                <Card className="space-y-3">
                  <h2 className="text-lg font-semibold">Portfolio Properties</h2>
                  {data?.properties.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-[var(--ink-secondary)]">{p.city}, {p.state}</p>
                      </div>
                      <Badge>{p.units.length} unit(s)</Badge>
                    </div>
                  ))}
                </Card>
              )}

              {tab === 'statements' && (
                <Card className="space-y-3">
                  <h2 className="text-lg font-semibold">Owner Monthly & Annual Statements</h2>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-4">
                    <div>
                      <p className="font-medium">December 2026 Owner Statement</p>
                      <p className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                        Gross Rent: $3,450.00 · Mgmt Fee (8.5%): -$293.25 · Net Distribution: $3,156.75
                      </p>
                    </div>
                    <Badge tone="success">Reconciled</Badge>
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
