'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@propertyos/ui';
import { apiFetch } from '@/lib/api';

interface FeaturedListing {
  id: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  marketRentCents: number;
  property: {
    name: string;
    city: string;
    state: string;
    propertyType: string;
    imageUrl?: string;
  };
}

const PORTAL_TABS = [
  {
    key: 'admin',
    label: 'Company Admin',
    href: '/app',
    demoEmail: 'admin@abchomes.local',
    demoPass: 'DemoAdmin123!',
    headline: '14-Module Operations & Double-Entry Accounting',
    bullets: ['Property → Building → Unit hierarchy', 'Balanced General Ledger & Reversals', 'FCRA Screening & Lease E-Signatures'],
  },
  {
    key: 'owner',
    label: 'Owner Portal',
    href: '/owner',
    demoEmail: 'owner@abchomes.local',
    demoPass: 'DemoOwner123!',
    headline: 'Real-Time Portfolio Visibility & Approvals',
    bullets: ['Consolidated multi-property cashflow', '1-click maintenance estimate approvals', 'Monthly & annual downloadable statements'],
  },
  {
    key: 'tenant',
    label: 'Tenant Portal',
    href: '/tenant',
    demoEmail: 'tenant@abchomes.local',
    demoPass: 'DemoTenant123!',
    headline: 'Frictionless Rent Pay & Repair Tracking',
    bullets: ['ACH / Card rent & AutoPay', 'Photo/video maintenance requests', 'Digital lease & renewal e-signing'],
  },
  {
    key: 'vendor',
    label: 'Vendor Portal',
    href: '/vendor',
    demoEmail: 'vendor@abchomes.local',
    demoPass: 'DemoVendor123!',
    headline: 'Work Orders, Estimates & 1099-NEC Ready',
    bullets: ['Accept or reject assigned jobs', 'Submit itemized estimates for approval', 'Track invoices & W-9 / COI compliance'],
  },
  {
    key: 'super',
    label: 'SaaS Super Admin',
    href: '/super-admin',
    demoEmail: 'superadmin@propertyos.local',
    demoPass: 'SuperAdmin123!',
    headline: 'Multi-Company Governance & MRR Telemetry',
    bullets: ['MRR, ARR & active tenant tracking', 'Plan quotas & company lifecycle', 'Time-limited, audited Support Access Grants'],
  },
];

export function LandingShowcase({ isTenant }: { isTenant: boolean }) {
  const router = useRouter();
  const [listings, setListings] = useState<FeaturedListing[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [activePortal, setActivePortal] = useState(PORTAL_TABS[0]);
  const [doors, setDoors] = useState(120);
  const [avgRent, setAvgRent] = useState(2200);

  useEffect(() => {
    apiFetch<FeaturedListing[]>('/public/listings').then((r) => {
      if (r.data) setListings(r.data);
    });
  }, []);

  const monthlyVolume = doors * avgRent;
  const estMgmtRevenue = Math.round(monthlyVolume * 0.085);
  const recommendedPlan = doors <= 50 ? 'Starter ($149/mo)' : doors <= 250 ? 'Growth ($349/mo)' : 'Enterprise (Custom)';

  const activeListing = listings[slideIdx % Math.max(listings.length, 1)];

  return (
    <div className="space-y-24">
      {/* HERO SECTION */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="animate-fade-up lg:col-span-7">
          <Badge tone="warning">
            {isTenant ? 'White-Label Resident & Owner Experience' : 'US Multi-Tenant Property Management SaaS'}
          </Badge>
          <h1 className="font-editorial mt-5 text-5xl leading-[1.06] tracking-tight md:text-6xl">
            {isTenant
              ? 'Full-service residential management, built for modern owners & residents.'
              : 'One operating system. Every property company, portal, and trust ledger.'}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-[var(--ink-secondary)]">
            Combining AppFolio-grade operations, Keyrenter-scale white-label branding, and Royal Gate-style digital journeys—with strict PostgreSQL tenant isolation and US Fair Housing / FCRA compliance.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login">
              <Button size="lg">1-Click Demo Login</Button>
            </Link>
            <Link href="/listings">
              <Button size="lg" variant="secondary">Explore Live Listings</Button>
            </Link>
            <Link href="/rent-analysis">
              <Button size="lg" variant="ghost">6-Step Free Rent Analysis →</Button>
            </Link>
          </div>
        </div>

        <div className="relative lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80"
              alt="Modern residential architecture"
              className="h-80 w-full object-cover transition-transform duration-700 hover:scale-105"
            />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
                  Live Connected Workspace
                </span>
                <Badge tone="success">98.4% Occupied</Badge>
              </div>
              <p className="mt-1 font-semibold">ABC Property Management · #001</p>
              <p className="font-mono-tabular mt-1 text-xs text-[var(--ink-secondary)]">
                Trust Cash: $142,850.00 · Balanced Double-Entry Ledger
              </p>
            </div>
          </div>

          <div className="animate-float-slow absolute -bottom-5 -left-5 hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 p-4 shadow-lg backdrop-blur md:block">
            <p className="text-xs text-[var(--ink-secondary)]">Rent Collected (MTD)</p>
            <p className="font-mono-tabular text-xl font-bold text-[var(--brand-primary)]">$486,200</p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PROPERTY SHOWCASE SLIDER */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="info">Connected White-Label Marketplace</Badge>
            <h2 className="font-editorial mt-2 text-4xl">Featured Managed Properties</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSlideIdx((i) => (i - 1 + Math.max(listings.length, 1)) % Math.max(listings.length, 1))}
            >
              ← Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSlideIdx((i) => (i + 1) % Math.max(listings.length, 1))}
            >
              Next →
            </Button>
            <Link href="/listings">
              <Button size="sm">View All Rentals</Button>
            </Link>
          </div>
        </div>

        {activeListing ? (
          <Card className="grid items-center gap-8 overflow-hidden p-0 md:grid-cols-12">
            <div className="md:col-span-6">
              <img
                src={
                  activeListing.property.imageUrl ||
                  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80'
                }
                alt={activeListing.property.name}
                className="h-72 w-full object-cover md:h-80"
              />
            </div>
            <div className="space-y-4 p-6 md:col-span-6">
              <div className="flex items-center justify-between">
                <Badge tone="success">Available Now</Badge>
                <span className="font-mono-tabular text-2xl font-bold text-[var(--brand-primary)]">
                  ${(activeListing.marketRentCents / 100).toLocaleString()}/mo
                </span>
              </div>
              <h3 className="font-editorial text-3xl">
                {activeListing.property.name} · {activeListing.unitNumber}
              </h3>
              <p className="text-sm text-[var(--ink-secondary)]">
                {activeListing.property.city}, {activeListing.property.state} · {activeListing.bedrooms} Beds · {activeListing.bathrooms} Baths · {activeListing.sqft} sqft
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href={`/listings/${activeListing.id}`}>
                  <Button>View & Book Showing</Button>
                </Link>
                <Link href={`/apply/${activeListing.id}`}>
                  <Button variant="secondary">Apply Online</Button>
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            <p className="text-sm text-[var(--ink-secondary)]">Loading featured listings...</p>
          </Card>
        )}
      </section>

      {/* INTERACTIVE 5-PORTAL EXPLORER */}
      <section className="space-y-6">
        <div>
          <Badge tone="success">All 5 Portals Connected</Badge>
          <h2 className="font-editorial mt-2 text-4xl">Explore every workspace from one system.</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {PORTAL_TABS.map((tab) => (
            <Button
              key={tab.key}
              size="sm"
              variant={activePortal.key === tab.key ? 'primary' : 'secondary'}
              onClick={() => setActivePortal(tab)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <Card className="grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <h3 className="text-2xl font-semibold">{activePortal.headline}</h3>
            <ul className="space-y-2 text-sm text-[var(--ink-secondary)]">
              {activePortal.bullets.map((b) => (
                <li key={b}>✓ {b}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                onClick={async () => {
                  await apiFetch('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email: activePortal.demoEmail, password: activePortal.demoPass }),
                  });
                  router.push(activePortal.href);
                }}
              >
                Launch {activePortal.label} (1-Click Demo) →
              </Button>
              <Link href={activePortal.href}>
                <Button variant="secondary">Open Route</Button>
              </Link>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 md:col-span-5">
            <p className="font-mono-tabular text-xs uppercase text-[var(--brand-accent)]">Route</p>
            <p className="font-mono-tabular mt-1 text-lg font-bold">{activePortal.href}</p>
            <p className="mt-2 text-xs text-[var(--ink-secondary)]">
              Backed by multi-role Membership RBAC/ABAC and PostgreSQL Row-Level Security.
            </p>
          </div>
        </Card>
      </section>

      {/* INTERACTIVE ROI & PORTFOLIO SLIDER */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 shadow-sm">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="space-y-5">
            <Badge tone="info">Interactive Portfolio Estimator</Badge>
            <h2 className="font-editorial text-4xl">Model your property management scale.</h2>
            <div>
              <div className="flex justify-between text-sm font-medium">
                <span>Managed Units / Doors</span>
                <span className="font-mono-tabular">{doors} doors</span>
              </div>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={doors}
                onChange={(e) => setDoors(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--brand-primary)]"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm font-medium">
                <span>Average Monthly Rent</span>
                <span className="font-mono-tabular">${avgRent.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={4500}
                step={100}
                value={avgRent}
                onChange={(e) => setAvgRent(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--brand-accent)]"
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-xl bg-[var(--bg-subtle)] p-6">
            <div>
              <p className="text-xs text-[var(--ink-secondary)]">Monthly Rent Processed</p>
              <p className="font-mono-tabular text-3xl font-bold text-[var(--ink-primary)]">
                ${monthlyVolume.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--ink-secondary)]">Est. Management Fee Revenue (8.5%)</p>
              <p className="font-mono-tabular text-2xl font-bold text-[var(--brand-primary)]">
                ${estMgmtRevenue.toLocaleString()}/mo
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
              <span className="text-sm font-medium">Recommended: {recommendedPlan}</span>
              <Link href="/signup"><Button size="sm">Start Free Trial</Button></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
