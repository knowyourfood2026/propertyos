import Link from 'next/link';
import { Badge, Button } from '@propertyos/ui';

export function PublicNavbar({
  isTenant = false,
  brandName = 'PropertyOS',
}: {
  isTenant?: boolean;
  brandName?: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
      <div className="border-b border-[var(--border-hairline)] bg-[var(--ink-primary)] px-6 py-1.5 text-xs text-white/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>
            Quick Jump:
            <Link href="/listings" className="ml-2 underline hover:text-white">Listings</Link> ·
            <Link href="/rent-analysis" className="ml-1 underline hover:text-white">6-Step Rent Analysis</Link> ·
            <Link href="/app" className="ml-1 underline hover:text-white">Company Admin</Link> ·
            <Link href="/owner" className="ml-1 underline hover:text-white">Owner</Link> ·
            <Link href="/tenant" className="ml-1 underline hover:text-white">Tenant</Link> ·
            <Link href="/vendor" className="ml-1 underline hover:text-white">Vendor</Link> ·
            <Link href="/super-admin" className="ml-1 underline hover:text-white">Super Admin</Link>
          </span>
          <Link href="/login" className="font-medium text-emerald-300 hover:underline">
            1-Click Demo Login →
          </Link>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-sm font-bold text-white shadow-sm">
            P
          </div>
          <span className="text-lg font-semibold tracking-tight">{brandName}</span>
          <Badge tone={isTenant ? 'info' : 'success'}>
            {isTenant ? 'White-Label Site' : 'US SaaS Platform'}
          </Badge>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-[var(--ink-secondary)] md:flex">
          <Link href="/listings" className="hover:text-[var(--ink-primary)]">Listings</Link>
          <Link href="/rent-analysis" className="hover:text-[var(--ink-primary)]">Rent Analysis</Link>
          <Link href="/features" className="hover:text-[var(--ink-primary)]">Features</Link>
          <Link href="/solutions" className="hover:text-[var(--ink-primary)]">Solutions</Link>
          <Link href="/pricing" className="hover:text-[var(--ink-primary)]">Pricing</Link>
          <Link href="/login">
            <Button size="sm" variant="secondary">Log in</Button>
          </Link>
          <Link href={isTenant ? '/rent-analysis' : '/signup'}>
            <Button size="sm">{isTenant ? 'Free Rent Analysis' : 'Start Free Trial'}</Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-24 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 md:grid-cols-4">
        <div>
          <p className="text-base font-semibold">PropertyOS</p>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Multi-tenant, white-label operating system for US property management companies.
          </p>
        </div>
        <div className="space-y-2 text-sm text-[var(--ink-secondary)]">
          <p className="font-semibold text-[var(--ink-primary)]">SaaS Platform</p>
          <div className="flex flex-col gap-1.5">
            <Link href="/features" className="hover:text-[var(--ink-primary)]">Features</Link>
            <Link href="/solutions" className="hover:text-[var(--ink-primary)]">Solutions</Link>
            <Link href="/pricing" className="hover:text-[var(--ink-primary)]">Pricing</Link>
            <Link href="/integrations" className="hover:text-[var(--ink-primary)]">Integrations</Link>
          </div>
        </div>
        <div className="space-y-2 text-sm text-[var(--ink-secondary)]">
          <p className="font-semibold text-[var(--ink-primary)]">White-Label Portals</p>
          <div className="flex flex-col gap-1.5">
            <Link href="/listings" className="hover:text-[var(--ink-primary)]">Browse Rentals</Link>
            <Link href="/rent-analysis" className="hover:text-[var(--ink-primary)]">6-Step Rent Analysis</Link>
            <Link href="/app" className="hover:text-[var(--ink-primary)]">Company Admin</Link>
            <Link href="/owner" className="hover:text-[var(--ink-primary)]">Owner / Tenant / Vendor</Link>
          </div>
        </div>
        <div className="space-y-2 text-sm text-[var(--ink-secondary)]">
          <p className="font-semibold text-[var(--ink-primary)]">Access</p>
          <div className="flex flex-col gap-1.5">
            <Link href="/signup" className="hover:text-[var(--ink-primary)]">Register Company</Link>
            <Link href="/login" className="hover:text-[var(--ink-primary)]">1-Click Demo Login</Link>
            <Link href="/super-admin" className="hover:text-[var(--ink-primary)]">SaaS Super Admin</Link>
            <Link href="/contact" className="hover:text-[var(--ink-primary)]">Contact Sales</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
