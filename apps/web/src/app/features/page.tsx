'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

const CATEGORIES = [
  {
    key: 'operations',
    label: 'Property & Lease Ops',
    title: 'Property → Building → Unit → Lease Hierarchy',
    desc: 'Track single-family, multi-family, and commercial units with owner fee splits, automated renewal reminders, and tamper-evident e-signatures.',
    tryHref: '/app/properties',
    highlights: ['Multi-unit & single-family support', 'Lease templates & SHA-256 e-sign tracking', 'Move-in / Move-out digital inspections'],
  },
  {
    key: 'accounting',
    label: 'Double-Entry Ledger',
    title: 'Immutable Trust Accounting & Stripe Connect',
    desc: 'Every rent payment and vendor bill posts balanced Debit/Credit legs. SaaS subscription billing stays 100% separate from client trust funds.',
    tryHref: '/app/accounting',
    highlights: ['Balanced General Ledger & Trial Balance', 'Immutable posted entries with reversals', '1099-NEC vendor W-9 & payout tracking'],
  },
  {
    key: 'compliance',
    label: 'Fair Housing & FCRA',
    title: 'US Housing Compliance Built Into Every Flow',
    desc: 'Objective screening criteria, explicit applicant FCRA consent before ordering reports, and automated Adverse Action Notice logging.',
    tryHref: '/app/applications',
    highlights: ['Zero automated AI rejections', 'Mandatory reason codes on denials', 'Time-limited Super-Admin support grants'],
  },
  {
    key: 'portals',
    label: 'White-Label Portals',
    title: 'Custom Domains, Listings & 6-Step Rent Analysis',
    desc: 'Give every company a branded public site, rental marketplace, and PWA-ready Owner, Tenant, and Vendor portals.',
    tryHref: '/rent-analysis',
    highlights: ['6-Step Free Rent Analysis → CRM Lead', 'Online showing scheduler & application', '1-Click Owner approvals & Tenant ACH'],
  },
];

export default function FeaturesPage() {
  const [active, setActive] = useState(CATEGORIES[0]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <Badge tone="info">Complete Platform Catalogue</Badge>
        <h1 className="font-editorial mt-4 text-5xl">Every module your portfolio needs, connected.</h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--ink-secondary)]">
          Explore each pillar interactively below and jump straight into the live workspace.
        </p>

        <div className="mt-10 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Button key={c.key} size="sm" variant={active.key === c.key ? 'primary' : 'secondary'} onClick={() => setActive(c)}>
              {c.label}
            </Button>
          ))}
        </div>

        <Card className="mt-6 grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <Badge tone="success">{active.label}</Badge>
            <h2 className="font-editorial text-3xl">{active.title}</h2>
            <p className="text-sm text-[var(--ink-secondary)]">{active.desc}</p>
            <ul className="space-y-2 text-sm">
              {active.highlights.map((h) => <li key={h}>✓ {h}</li>)}
            </ul>
            <div className="flex gap-3 pt-2">
              <Link href={active.tryHref}><Button>Try {active.label} Live →</Button></Link>
              <Link href="/signup"><Button variant="secondary">Start Free Trial</Button></Link>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 md:col-span-5">
            <p className="font-mono-tabular text-xs uppercase text-[var(--brand-accent)]">Live Module Route</p>
            <p className="font-mono-tabular mt-1 text-lg font-bold">{active.tryHref}</p>
            <p className="mt-2 text-xs text-[var(--ink-secondary)]">
              Protected by PostgreSQL Row-Level Security and granular RBAC/ABAC memberships.
            </p>
          </div>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
