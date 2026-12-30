'use client';

import { useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

export default function DemoPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    companyName: '',
    portfolioSize: '51-250',
    currentSoftware: 'AppFolio',
    notes: '',
  });
  const [refId, setRefId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiFetch<{ referenceId: string }>('/public/demo-requests', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (res.error) setError(res.error);
    else if (res.data) setRefId(res.data.referenceId);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <Badge tone="info">Book a Guided Walkthrough</Badge>
        <h1 className="font-editorial mt-4 text-5xl">See PropertyOS tailored to your portfolio.</h1>
        <Card className="mt-8">
          {refId ? (
            <div className="space-y-3 py-6 text-center">
              <Badge tone="success">Request Confirmed</Badge>
              <h2 className="text-2xl font-semibold">We&apos;ll reach out shortly</h2>
              <p className="font-mono-tabular text-sm text-[var(--ink-secondary)]">Reference: {refId}</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              {error && <p className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger)]">{error}</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required type="email" placeholder="Work Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <input required placeholder="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <select value={form.portfolioSize} onChange={(e) => setForm({ ...form, portfolioSize: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                  <option value="1-50">1–50 properties</option>
                  <option value="51-250">51–250 properties</option>
                  <option value="251-1000">251–1,000 properties</option>
                  <option value="1000+">1,000+ properties</option>
                </select>
              </div>
              <input placeholder="Current Software (e.g. AppFolio, Buildium, Spreadsheets)" value={form.currentSoftware} onChange={(e) => setForm({ ...form, currentSoftware: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <textarea rows={3} placeholder="What workflows matter most to your team?" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <Button type="submit" disabled={loading}>{loading ? 'Submitting...' : 'Request Demo'}</Button>
            </form>
          )}
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
