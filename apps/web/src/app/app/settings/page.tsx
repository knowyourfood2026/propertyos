'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface OrgSettings {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  domainVerified: boolean;
  status: string;
  brandingJson: { primaryColor?: string; accentColor?: string; displayName?: string };
}

interface SupportGrant {
  id: string;
  reason: string;
  status: string;
  expiresAt: string;
}

export default function CompanySettingsPage() {
  const [org, setOrg] = useState<OrgSettings | null>(null);
  const [grants, setGrants] = useState<SupportGrant[]>([]);
  const [customDomain, setCustomDomain] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0F3D2E');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [oRes, gRes] = await Promise.all([
      apiFetch<OrgSettings>('/settings/organization'),
      apiFetch<SupportGrant[]>('/support-grants'),
    ]);
    if (oRes.error) setError(oRes.error);
    else if (oRes.data) {
      setOrg(oRes.data);
      setCustomDomain(oRes.data.customDomain || '');
      setPrimaryColor(oRes.data.brandingJson?.primaryColor || '#0F3D2E');
    }
    if (gRes.data) setGrants(gRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    const res = await apiFetch('/settings/organization', {
      method: 'PATCH',
      body: JSON.stringify({
        customDomain: customDomain || null,
        brandingJson: { ...org?.brandingJson, primaryColor },
      }),
    });
    if (!res.error) {
      setSaved(true);
      load();
    }
  }

  async function actOnGrant(id: string, action: 'approve' | 'revoke') {
    await apiFetch(`/support-grants/${id}/${action}`, { method: 'POST' });
    load();
  }

  return (
    <AdminShell title="Company Settings" orgName={org?.name || 'Company Workspace'}>
      <div className="space-y-6">
        {error && (
          <Card className="border-[var(--status-danger)]">
            <p className="text-sm text-[var(--status-danger)]">
              {error} — Please sign in at <Link href="/login" className="underline">/login</Link>.
            </p>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <h2 className="text-lg font-semibold">White-Label Branding & Custom Domain</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Default URL: <span className="font-mono-tabular">{org?.slug || 'abc-homes'}.propertyos.com</span>
            </p>
            <form onSubmit={saveBranding} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--ink-secondary)]">Custom Domain (Growth/Enterprise)</label>
                <input
                  placeholder="www.abchomes.com"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--ink-secondary)]">Primary Brand Color</label>
                <div className="mt-1 flex items-center gap-3">
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-9 w-12 rounded border" />
                  <span className="font-mono-tabular text-sm">{primaryColor}</span>
                </div>
              </div>
              <Button type="submit">Save Branding</Button>
              {saved && <span className="ml-3 text-xs text-[var(--status-success)]">Saved & audited!</span>}
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold">Support Access Governance</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              PropertyOS Super Admins cannot view your data unless you approve a time-limited grant below.
            </p>
            <div className="mt-4 space-y-3">
              {grants.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No support access requests.</p>
              ) : (
                grants.map((g) => (
                  <div key={g.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                    <div>
                      <p className="text-sm font-medium">{g.reason}</p>
                      <Badge tone={g.status === 'ACTIVE' ? 'success' : g.status === 'PENDING' ? 'warning' : 'neutral'}>
                        {g.status}
                      </Badge>
                    </div>
                    <div className="flex gap-2">
                      {g.status === 'PENDING' && (
                        <Button size="sm" onClick={() => actOnGrant(g.id, 'approve')}>Approve</Button>
                      )}
                      {g.status === 'ACTIVE' && (
                        <Button size="sm" variant="danger" onClick={() => actOnGrant(g.id, 'revoke')}>Revoke</Button>
                      )}
                    </div>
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
