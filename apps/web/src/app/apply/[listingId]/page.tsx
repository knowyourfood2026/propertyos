'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

export default function ApplyPage() {
  const params = useParams<{ listingId: string }>();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    incomeMonthlyDollars: 6500,
    moveInDate: '2027-02-01',
    fcraConsentSigned: false,
  });
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await apiFetch<{ id: string }>('/public/applications', {
      method: 'POST',
      body: JSON.stringify({
        unitId: params.listingId,
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        incomeMonthlyCents: form.incomeMonthlyDollars * 100,
        moveInDate: form.moveInDate,
        fcraConsentSigned: form.fcraConsentSigned,
      }),
    });
    if (res.error) setError(res.error);
    else if (res.data) setSubmittedId(res.data.id);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar isTenant brandName="Rental Application" />
      <main className="mx-auto max-w-2xl px-6 py-12">
        <Badge tone="info">Fair Housing & FCRA Compliant</Badge>
        <h1 className="font-editorial mt-3 text-4xl">Submit your rental application.</h1>
        <Card className="mt-6">
          {submittedId ? (
            <div className="space-y-3 text-center">
              <Badge tone="success">Application Submitted</Badge>
              <p className="font-mono-tabular text-sm">Application ID: {submittedId}</p>
              <p className="text-sm text-[var(--ink-secondary)]">
                Your FCRA consent has been recorded. The property management team will review and notify you.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              {error && <p className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger)]">{error}</p>}
              <input required placeholder="Full Legal Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <div className="grid gap-3 md:grid-cols-2">
                <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs text-[var(--ink-secondary)]">Gross Monthly Income ($)</label>
                  <input required type="number" value={form.incomeMonthlyDollars} onChange={(e) => setForm({ ...form, incomeMonthlyDollars: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs text-[var(--ink-secondary)]">Desired Move-In Date</label>
                  <input required type="date" value={form.moveInDate} onChange={(e) => setForm({ ...form, moveInDate: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                </div>
              </div>
              <label className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
                <input type="checkbox" checked={form.fcraConsentSigned} onChange={(e) => setForm({ ...form, fcraConsentSigned: e.target.checked })} className="mt-0.5" />
                <span>
                  I authorize the property management company to obtain a consumer credit, eviction, and background report in accordance with the Fair Credit Reporting Act (FCRA).
                </span>
              </label>
              <Button type="submit" className="w-full">Submit Application</Button>
            </form>
          )}
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
