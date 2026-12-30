'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { apiFetch } from '@/lib/api';

interface Metrics {
  totalOrganizations: number;
  activeSubscriptions: number;
  mrrCents: number;
  arrCents: number;
  totalUsers: number;
  totalProperties: number;
}

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  subscriptions: Array<{ plan: { name: string }; status: string }>;
  _count: { memberships: number; properties: number };
}

export default function SuperAdminPage() {
  const [section, setSection] = useState<'overview' | 'companies' | 'subscriptions' | 'audit'>('overview');
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [logs, setLogs] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [grantMsg, setGrantMsg] = useState<string | null>(null);

  async function load() {
    setError(null);
    const [mRes, cRes, lRes] = await Promise.all([
      apiFetch<Metrics>('/super-admin/metrics'),
      apiFetch<CompanyRow[]>('/super-admin/companies'),
      apiFetch<Array<{ id: string; action: string; entityType: string; createdAt: string }>>('/super-admin/audit-logs'),
    ]);
    if (mRes.error) setError(mRes.error);
    else if (mRes.data) setMetrics(mRes.data);
    if (cRes.data) setCompanies(cRes.data);
    if (lRes.data) setLogs(lRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function quickLoginSuperAdmin() {
    await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'superadmin@propertyos.local', password: 'SuperAdmin123!' }),
    });
    load();
  }

  async function requestSupport(organizationId: string, name: string) {
    const res = await apiFetch('/super-admin/support-grants', {
      method: 'POST',
      body: JSON.stringify({
        organizationId,
        reason: `Customer support investigation for ${name}`,
        durationMinutes: 120,
      }),
    });
    if (res.error) setError(res.error);
    else setGrantMsg(`Support access grant requested for ${name} (awaiting Company Admin approval in /app/settings).`);
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--ink-primary)] text-white md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-5 font-semibold">
          <span>PropertyOS</span>
          <Badge tone="warning">Super Admin</Badge>
        </div>
        <nav className="flex-1 space-y-1 p-3 text-sm">
          {[
            { id: 'overview', label: 'Platform Overview' },
            { id: 'companies', label: 'Subscribed Companies' },
            { id: 'subscriptions', label: 'Subscriptions & MRR' },
            { id: 'audit', label: 'Security & Audit Logs' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id as typeof section)}
              className={`block w-full rounded-lg px-3 py-2 text-left transition-colors ${
                section === item.id ? 'bg-white/15 font-medium text-white' : 'text-white/70 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4 text-xs text-white/70">
          <Link href="/" className="hover:text-white">← Back to SaaS Website</Link>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6">
          <span className="font-semibold">SaaS Super-Admin Console</span>
          <div className="flex gap-2">
            <Link href="/login"><Button size="sm" variant="secondary">Switch Account</Button></Link>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {error && (
            <Card className="flex flex-wrap items-center justify-between gap-4 border-[var(--status-danger)]">
              <p className="text-sm text-[var(--status-danger)]">
                {error} — Sign in as Super Admin to manage platform companies.
              </p>
              <Button size="sm" onClick={quickLoginSuperAdmin}>1-Click Sign In as Super Admin</Button>
            </Card>
          )}
          {grantMsg && (
            <Card className="border-[var(--status-info)]">
              <p className="text-sm text-[var(--status-info)]">{grantMsg}</p>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-4">
            <Card><p className="text-xs text-[var(--ink-secondary)]">MRR</p><p className="font-mono-tabular mt-1 text-2xl font-bold">${((metrics?.mrrCents ?? 0) / 100).toLocaleString()}</p></Card>
            <Card><p className="text-xs text-[var(--ink-secondary)]">ARR</p><p className="font-mono-tabular mt-1 text-2xl font-bold">${((metrics?.arrCents ?? 0) / 100).toLocaleString()}</p></Card>
            <Card><p className="text-xs text-[var(--ink-secondary)]">Subscribed Companies</p><p className="font-mono-tabular mt-1 text-2xl font-bold">{metrics?.totalOrganizations ?? 0}</p></Card>
            <Card><p className="text-xs text-[var(--ink-secondary)]">Total Managed Properties</p><p className="font-mono-tabular mt-1 text-2xl font-bold">{metrics?.totalProperties ?? 0}</p></Card>
          </div>

          {(section === 'overview' || section === 'companies' || section === 'subscriptions') && (
            <Card>
              <h2 className="text-lg font-semibold">Tenant Companies & Support Governance</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)]">
                    <tr>
                      <th className="py-2">Company</th>
                      <th className="py-2">Subdomain</th>
                      <th className="py-2">Plan</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Members / Props</th>
                      <th className="py-2 text-right">Support Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {companies.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 font-medium">{c.name}</td>
                        <td className="font-mono-tabular py-3 text-xs">{c.slug}.propertyos.com</td>
                        <td className="py-3">{c.subscriptions[0]?.plan.name ?? 'Trial'}</td>
                        <td className="py-3"><Badge tone={c.status === 'ACTIVE' ? 'success' : 'warning'}>{c.status}</Badge></td>
                        <td className="font-mono-tabular py-3 text-xs">{c._count.memberships} / {c._count.properties}</td>
                        <td className="py-3 text-right">
                          <Button size="sm" variant="secondary" onClick={() => requestSupport(c.id, c.name)}>
                            Request Support Access
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {section === 'audit' && (
            <Card>
              <h2 className="text-lg font-semibold">Platform Security & Audit Logs</h2>
              <div className="mt-4 space-y-2 text-xs">
                {logs.map((l) => (
                  <div key={l.id} className="flex justify-between rounded border border-[var(--border-hairline)] px-3 py-2">
                    <span className="font-mono-tabular font-semibold">{l.action} · {l.entityType}</span>
                    <span className="text-[var(--ink-secondary)]">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </main>

        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-3 text-xs text-[var(--ink-secondary)]">
          PropertyOS SaaS Control Plane · Support access requires explicit Company Admin approval.
        </footer>
      </div>
    </div>
  );
}
