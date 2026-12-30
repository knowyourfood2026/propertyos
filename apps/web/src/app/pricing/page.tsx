'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

const PLANS = [
  {
    code: 'STARTER',
    name: 'Starter',
    monthly: 149,
    annual: 124,
    props: 'Up to 50 properties',
    seats: '3 team members',
    features: ['Owner & Tenant Portals', 'Property Listings', 'Basic Maintenance & Accounting', 'Subdomain White-Label'],
  },
  {
    code: 'GROWTH',
    name: 'Growth',
    monthly: 349,
    annual: 290,
    props: 'Up to 250 properties',
    seats: '15 team members',
    popular: true,
    features: ['Everything in Starter', 'Vendor Portal & Invoices', 'Advanced Double-Entry Accounting', 'Custom Domain + Limited API'],
  },
  {
    code: 'ENTERPRISE',
    name: 'Enterprise',
    monthly: 899,
    annual: 749,
    props: 'Custom property limits',
    seats: 'Unlimited team members',
    features: ['Everything in Growth', 'Full REST API Access', 'Remove PropertyOS Badge', 'Dedicated Support & SLA'],
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Badge tone="success">Transparent SaaS Pricing</Badge>
            <h1 className="font-editorial mt-4 text-5xl">Simple plans that scale with your doors.</h1>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
            <button
              onClick={() => setAnnual(false)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${!annual ? 'bg-[var(--brand-primary)] text-white' : 'text-[var(--ink-secondary)]'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${annual ? 'bg-[var(--brand-primary)] text-white' : 'text-[var(--ink-secondary)]'}`}
            >
              Annual (Save 17%)
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <Card key={plan.code} className={plan.popular ? 'border-2 border-[var(--brand-primary)]' : ''}>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">{plan.name}</h2>
                {plan.popular && <Badge tone="info">Most Popular</Badge>}
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-mono-tabular text-4xl font-bold">
                  ${annual ? plan.annual : plan.monthly}
                </span>
                <span className="text-sm text-[var(--ink-secondary)]">/month</span>
              </div>
              <p className="mt-2 text-sm font-medium text-[var(--brand-accent)]">
                {plan.props} · {plan.seats}
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink-secondary)]">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Link href={`/signup?plan=${plan.code}`} className="mt-8 block">
                <Button className="w-full" variant={plan.popular ? 'primary' : 'secondary'}>
                  Start 14-Day Trial
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
