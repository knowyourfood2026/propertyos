'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

const SEGMENTS = [
  { key: 'small', name: 'Small Property Managers', scale: '10–100 properties', plan: 'Starter ($149/mo)', summary: 'Automate rent collection, maintenance tickets, and owner statements without enterprise bloat.', workflows: ['Online ACH rent & AutoPay', '6-Step Free Rent Analysis lead capture', 'Owner & Tenant portals'] },
  { key: 'growing', name: 'Growing Property Managers', scale: '100–1,000 properties', plan: 'Growth ($349/mo)', summary: 'Unlock the Vendor Portal, custom domain white-labeling, owner approval thresholds, and team RBAC.', workflows: ['Custom domain (www.yourcompany.com)', 'Vendor Portal & W-9/1099-NEC tracking', 'Double-entry General Ledger & Reversals'] },
  { key: 'large', name: 'Large Property Managers', scale: '1,000+ properties', plan: 'Enterprise (Custom)', summary: 'Full API access, custom limits, dedicated support, and multi-entity trust accounting.', workflows: ['Full REST API & webhook automation', 'Remove PropertyOS branding', 'Dedicated onboarding & SLA'] },
  { key: 'investors', name: 'Real Estate Investors', scale: 'Multi-property portfolios', plan: 'Starter / Growth', summary: 'Track consolidated cashflow, cap-ex approvals, and property-level ROI across your holdings.', workflows: ['Consolidated Owner Dashboard', 'Maintenance estimate approvals', 'Annual tax & 1099 summaries'] },
  { key: 'franchises', name: 'PM Franchises', scale: 'Multi-branch', plan: 'Enterprise (Custom)', summary: 'Isolated workspaces per branch with standardized lease templates and central SaaS governance.', workflows: ['Strict per-branch tenant isolation', 'Standardized Fair Housing criteria', 'Centralized Super-Admin metrics'] },
];

export default function SolutionsPage() {
  const [selected, setSelected] = useState(SEGMENTS[1]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <Badge tone="success">Built for Every US Portfolio Size</Badge>
        <h1 className="font-editorial mt-4 text-5xl">Solutions tailored to how you operate.</h1>

        <div className="mt-10 flex flex-wrap gap-2">
          {SEGMENTS.map((s) => (
            <Button key={s.key} size="sm" variant={selected.key === s.key ? 'primary' : 'secondary'} onClick={() => setSelected(s)}>
              {s.name}
            </Button>
          ))}
        </div>

        <Card className="mt-6 grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <div className="flex items-center gap-2">
              <Badge tone="info">{selected.scale}</Badge>
              <Badge tone="success">Recommended: {selected.plan}</Badge>
            </div>
            <h2 className="font-editorial text-3xl">{selected.name}</h2>
            <p className="text-sm text-[var(--ink-secondary)]">{selected.summary}</p>
            <ul className="space-y-2 text-sm">
              {selected.workflows.map((w) => <li key={w}>✓ {w}</li>)}
            </ul>
            <div className="flex gap-3 pt-2">
              <Link href="/signup"><Button>Start 14-Day Free Trial</Button></Link>
              <Link href="/login"><Button variant="secondary">Try 1-Click Demo</Button></Link>
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-6 md:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">Included Portals</p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Company Admin · Owner Portal · Tenant Portal · Vendor Portal · Branded Public Listings
            </p>
          </div>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
