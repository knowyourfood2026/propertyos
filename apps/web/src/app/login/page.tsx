'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthUserSummary, RoleCode } from '@propertyos/types';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

const DEMO_ACCOUNTS = [
  { label: 'Company Admin', email: 'admin@abchomes.local', pass: 'DemoAdmin123!', badge: 'ABC Homes' },
  { label: 'SaaS Super Admin', email: 'superadmin@propertyos.local', pass: 'SuperAdmin123!', badge: 'Platform' },
  { label: 'Property Owner', email: 'owner@abchomes.local', pass: 'DemoOwner123!', badge: 'Owner' },
  { label: 'Tenant', email: 'tenant@abchomes.local', pass: 'DemoTenant123!', badge: 'Resident' },
  { label: 'Vendor', email: 'vendor@abchomes.local', pass: 'DemoVendor123!', badge: 'Contractor' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function routeByRole(roleCode: RoleCode | null, isSuperAdmin: boolean) {
    if (isSuperAdmin && !roleCode) return router.push('/super-admin');
    if (roleCode === RoleCode.OWNER) return router.push('/owner');
    if (roleCode === RoleCode.TENANT) return router.push('/tenant');
    if (roleCode === RoleCode.VENDOR) return router.push('/vendor');
    return router.push('/app');
  }

  async function doLogin(loginEmail: string, loginPass: string) {
    setLoading(true);
    setError(null);
    const res = await apiFetch<{ user: AuthUserSummary }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: loginEmail, password: loginPass }),
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    const loggedIn = res.data!.user;
    if (loggedIn.memberships.length > 1 || (loggedIn.isSuperAdmin && loggedIn.memberships.length > 0)) {
      setUser(loggedIn);
    } else {
      routeByRole(loggedIn.activeRoleCode, loggedIn.isSuperAdmin);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doLogin(email, password);
  }

  async function selectMembership(organizationId: string, membershipId: string, roleCode: RoleCode) {
    const res = await apiFetch<{ user: AuthUserSummary }>('/auth/switch-context', {
      method: 'POST',
      body: JSON.stringify({ organizationId, membershipId }),
    });
    if (!res.error) routeByRole(roleCode, false);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-6 py-14">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <Badge tone="info">Multi-Role Workspace Login</Badge>
            <h1 className="font-editorial mt-3 text-4xl">Sign in to PropertyOS.</h1>
            <div className="mt-6">
              {user ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Choose a workspace & role:</p>
                  {user.isSuperAdmin && (
                    <Button className="w-full justify-between" variant="secondary" onClick={() => router.push('/super-admin')}>
                      <span>PropertyOS Super-Admin Console</span>
                      <Badge tone="warning">Platform</Badge>
                    </Button>
                  )}
                  {user.memberships.map((m) => (
                    <Button
                      key={m.membershipId}
                      className="w-full justify-between"
                      variant="secondary"
                      onClick={() => selectMembership(m.organizationId, m.membershipId, m.roleCode)}
                    >
                      <span>{m.organizationName}</span>
                      <Badge>{m.roleName}</Badge>
                    </Button>
                  ))}
                </div>
              ) : (
                <form onSubmit={onSubmit} className="space-y-4">
                  {error && <p className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger)]">{error}</p>}
                  <input required type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>
              )}
            </div>
          </Card>

          <Card className="bg-[var(--bg-subtle)]">
            <Badge tone="success">Instant Local Preview</Badge>
            <h2 className="mt-3 text-xl font-semibold">1-Click Demo Login</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Jump directly into any role without typing credentials:
            </p>
            <div className="mt-5 space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <Button
                  key={acc.email}
                  variant="secondary"
                  className="w-full justify-between bg-white"
                  disabled={loading}
                  onClick={() => doLogin(acc.email, acc.pass)}
                >
                  <span className="font-medium">{acc.label}</span>
                  <Badge>{acc.badge}</Badge>
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
