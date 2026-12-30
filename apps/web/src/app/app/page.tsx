'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface PropertySummary {
  id: string;
  name: string;
  city: string;
  state: string;
  units: Array<{ id: string; status: string; isListed: boolean; marketRentCents: number }>;
}

export default function AdminDashboardPage() {
  const [properties, setProperties] = useState<PropertySummary[]>([]);
  const [leadCount, setLeadCount] = useState(0);

  useEffect(() => {
    apiFetch<PropertySummary[]>('/properties').then((r) => {
      if (r.data) setProperties(r.data);
    });
    apiFetch<unknown[]>('/crm/leads').then((r) => {
      if (r.data) setLeadCount(r.data.length);
    });
  }, []);

  const totalUnits = properties.reduce((sum, p) => sum + p.units.length, 0);
  const occupiedUnits = properties.reduce(
    (sum, p) => sum + p.units.filter((u) => u.status === 'OCCUPIED').length,
    0,
  );
  const listedUnits = properties.reduce(
    (sum, p) => sum + p.units.filter((u) => u.isListed).length,
    0,
  );

  return (
    <AdminShell title="Executive Dashboard">
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Managed Properties</p>
            <p className="font-mono-tabular mt-1 text-3xl font-bold">{properties.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Occupied / Total Units</p>
            <p className="font-mono-tabular mt-1 text-3xl font-bold">
              {occupiedUnits} / {totalUnits}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0}% occupancy
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Publicly Listed Units</p>
            <p className="font-mono-tabular mt-1 text-3xl font-bold">{listedUnits}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">CRM Rent Analysis Leads</p>
            <p className="font-mono-tabular mt-1 text-3xl font-bold">{leadCount}</p>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Workspace Onboarding Checklist</h2>
              <Badge tone="info">M2 Active</Badge>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--ink-secondary)]">
              <li>1. <Link href="/app/settings" className="text-[var(--brand-primary)] underline">Configure White-Label Branding & Custom Domain</Link></li>
              <li>2. <Link href="/app/properties" className="text-[var(--brand-primary)] underline">Add Properties & Units (Property → Building → Unit)</Link></li>
              <li>3. <Link href="/app/people" className="text-[var(--brand-primary)] underline">Add Owners, Tenants & Review CRM Rent Analysis Leads</Link></li>
              <li>4. <Link href="/rent-analysis" className="text-[var(--brand-primary)] underline">Test 6-Step Public Free Rent Analysis Wizard</Link></li>
            </ul>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent Properties</h2>
              <Link href="/app/properties">
                <Button size="sm" variant="secondary">Manage All</Button>
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {properties.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No properties yet. Click &ldquo;+ Add Property&rdquo; to begin.</p>
              ) : (
                properties.slice(0, 4).map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                    <div>
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-[var(--ink-secondary)]">{p.city}, {p.state}</p>
                    </div>
                    <Badge>{p.units.length} unit(s)</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
