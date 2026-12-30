'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

type SignupMode = 'COMPANY' | 'OWNER' | 'TENANT' | 'VENDOR';

export default function SignupPage() {
  const router = useRouter();
  const [mode, setMode] = useState<SignupMode>('COMPANY');
  const [form, setForm] = useState({
    companyName: '',
    slug: '',
    fullName: '',
    email: '',
    password: '',
    planCode: 'GROWTH',
    billingCycle: 'MONTHLY',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updateCompanyName(name: string) {
    const autoSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36);
    setForm({ ...form, companyName: name, slug: form.slug || autoSlug });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (mode === 'COMPANY') {
      const res = await apiFetch('/auth/register-org', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setLoading(false);
      if (res.error) setError(res.error);
      else router.push('/app/settings');
    } else {
      const res = await apiFetch('/auth/register-member', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          roleCode: mode,
          companySlug: 'abc-homes',
        }),
      });
      setLoading(false);
      if (res.error) setError(res.error);
      else if (mode === 'OWNER') router.push('/owner');
      else if (mode === 'TENANT') router.push('/tenant');
      else router.push('/vendor');
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-xl px-6 py-14">
        <Badge tone="success">14-Day Free Trial · Multi-Role Signup</Badge>
        <h1 className="font-editorial mt-4 text-4xl">Create your PropertyOS account.</h1>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'COMPANY', label: 'Property Mgmt Company' },
            { id: 'OWNER', label: 'Property Owner' },
            { id: 'TENANT', label: 'Tenant / Resident' },
            { id: 'VENDOR', label: 'Service Vendor' },
          ].map((m) => (
            <Button key={m.id} size="sm" variant={mode === m.id ? 'primary' : 'secondary'} onClick={() => setMode(m.id as SignupMode)}>
              {m.label}
            </Button>
          ))}
        </div>

        <Card className="mt-6">
          <form onSubmit={onSubmit} className="space-y-4">
            {error && <p className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger)]">{error}</p>}
            {mode === 'COMPANY' && (
              <>
                <div>
                  <label className="text-xs font-medium text-[var(--ink-secondary)]">Company Name</label>
                  <input required placeholder="ABC Property Management" value={form.companyName} onChange={(e) => updateCompanyName(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--ink-secondary)]">Workspace Subdomain</label>
                  <div className="mt-1 flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                    <input required pattern="[a-z0-9-]+" placeholder="abc-homes" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} className="w-full bg-transparent outline-none" />
                    <span className="font-mono-tabular text-xs text-[var(--ink-secondary)]">.propertyos.com</span>
                  </div>
                </div>
              </>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            </div>
            <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />

            {mode === 'COMPANY' && (
              <div className="grid gap-4 md:grid-cols-2">
                <select value={form.planCode} onChange={(e) => setForm({ ...form, planCode: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                  <option value="STARTER">Starter (50 props)</option>
                  <option value="GROWTH">Growth (250 props)</option>
                  <option value="ENTERPRISE">Enterprise (Custom)</option>
                </select>
                <select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                  <option value="MONTHLY">Monthly Billing</option>
                  <option value="ANNUAL">Annual Billing (Save 17%)</option>
                </select>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating Account...' : mode === 'COMPANY' ? 'Create Company Workspace' : `Register as ${mode}`}
            </Button>
          </form>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
