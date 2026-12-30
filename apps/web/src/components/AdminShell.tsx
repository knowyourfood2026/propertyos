'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge, Button } from '@propertyos/ui';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/app' },
  { label: 'Properties', href: '/app/properties' },
  { label: 'Owners & Tenants', href: '/app/people' },
  { label: 'Applications', href: '/app/applications' },
  { label: 'Leases & Documents', href: '/app/leases' },
  { label: 'Rent & Payments', href: '/app/payments' },
  { label: 'Accounting', href: '/app/accounting' },
  { label: 'Maintenance', href: '/app/maintenance' },
  { label: 'Vendors', href: '/app/vendors' },
  { label: 'Inspections', href: '/app/inspections' },
  { label: 'Reports & Analytics', href: '/app/reports' },
  { label: 'Communication', href: '/app/messages' },
  { label: 'Calendar & Tasks', href: '/app/calendar' },
  { label: 'Company Settings', href: '/app/settings' },
];

export function AdminShell({
  title,
  children,
  orgName = 'Company Workspace',
}: {
  title: string;
  children: React.ReactNode;
  orgName?: string;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <aside className="hidden w-62 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-hairline)] px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand-primary)] text-xs font-bold text-white">
            P
          </div>
          <span className="truncate text-sm font-semibold">{orgName}</span>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/app' ? pathname === '/app' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                  active
                    ? 'bg-[var(--brand-primary)] font-medium text-white'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[var(--border-hairline)] p-3">
          <Link href="/listings" className="block text-xs text-[var(--ink-secondary)] hover:underline">
            View Public Listings →
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-semibold">{title}</h1>
            <Badge tone="success">Active</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/app/properties">
              <Button size="sm">+ Add Property</Button>
            </Link>
            <Link href="/login">
              <Button size="sm" variant="secondary">Switch Role</Button>
            </Link>
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
