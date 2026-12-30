'use client';

import { useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

export default function RentAnalysisPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    addressLine1: '',
    city: '',
    state: 'KS',
    zipCode: '',
    propertyType: 'SINGLE_FAMILY',
    bedrooms: 3,
    bathrooms: 2,
    sqft: 1600,
    condition: 'GOOD',
    strategy: 'LONG_TERM_RENTAL',
    maintenancePreference: 'FULL_SERVICE',
    ownerName: '',
    email: '',
    phone: '',
  });
  const [result, setResult] = useState<{
    leadId: string;
    estimatedRentMinCents: number;
    estimatedRentMaxCents: number;
    companyName: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const res = await apiFetch<typeof result>('/public/rent-analysis', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    if (res.error) setError(res.error);
    else if (res.data) setResult(res.data);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar isTenant brandName="Free Rent Analysis" />
      <main className="mx-auto max-w-2xl px-6 py-16">
        <Badge tone="info">6-Step Owner Qualification</Badge>
        <h1 className="font-editorial mt-3 text-4xl">Get your free rental market analysis.</h1>

        <Card className="mt-8">
          {result ? (
            <div className="space-y-4 text-center">
              <Badge tone="success">Instant Estimate Ready</Badge>
              <p className="font-mono-tabular text-4xl font-bold text-[var(--brand-primary)]">
                ${(result.estimatedRentMinCents / 100).toLocaleString()} – ${(result.estimatedRentMaxCents / 100).toLocaleString()}/mo
              </p>
              <p className="text-sm text-[var(--ink-secondary)]">
                Saved to {result.companyName} CRM (Lead ID: {result.leadId}). A property manager will follow up with comparable comps.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                <span>Step {step} of 6</span>
                <div className="h-2 w-48 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full bg-[var(--brand-primary)] transition-all" style={{ width: `${(step / 6) * 100}%` }} />
                </div>
              </div>

              {error && <p className="text-sm text-[var(--status-danger)]">{error}</p>}

              {step === 1 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">1. Property Address & Type</h2>
                  <input placeholder="Street Address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <div className="grid grid-cols-3 gap-2">
                    <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                    <input maxLength={2} placeholder="ST" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                    <input placeholder="ZIP" value={form.zipCode} onChange={(e) => setForm({ ...form, zipCode: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">2. Size & Layout</h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div><label className="text-xs">Beds</label><input type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" /></div>
                    <div><label className="text-xs">Baths</label><input type="number" step="0.5" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" /></div>
                    <div><label className="text-xs">Sqft</label><input type="number" value={form.sqft} onChange={(e) => setForm({ ...form, sqft: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" /></div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">3. Property Condition</h2>
                  <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                    <option value="TURNKEY">Turnkey / Recently Renovated</option>
                    <option value="GOOD">Good / Rent-Ready</option>
                    <option value="NEEDS_WORK">Needs Light Make-Ready</option>
                  </select>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">4. Investment Strategy</h2>
                  <select value={form.strategy} onChange={(e) => setForm({ ...form, strategy: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                    <option value="LONG_TERM_RENTAL">Long-Term Rental Yield</option>
                    <option value="PORTFOLIO_GROWTH">Portfolio Expansion</option>
                    <option value="ACCIDENTAL_LANDLORD">First-Time / Accidental Landlord</option>
                  </select>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">5. Maintenance Preference</h2>
                  <select value={form.maintenancePreference} onChange={(e) => setForm({ ...form, maintenancePreference: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                    <option value="FULL_SERVICE">Full-Service 24/7 Coordination</option>
                    <option value="OWNER_APPROVED_OVER_LIMIT">Approve Estimates Over $500</option>
                    <option value="SELF_MANAGED">Prefer Own Contractors</option>
                  </select>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold">6. Where should we send your report?</h2>
                  <input required placeholder="Full Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="secondary" disabled={step === 1} onClick={() => setStep(step - 1)}>Back</Button>
                {step < 6 ? (
                  <Button onClick={() => setStep(step + 1)}>Continue</Button>
                ) : (
                  <Button onClick={submit}>Calculate My Rent</Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
