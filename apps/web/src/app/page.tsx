import { headers } from 'next/headers';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { LandingShowcase } from '@/components/LandingShowcase';

export default async function HomePage() {
  const hdrs = await headers();
  const tenantMode = hdrs.get('x-tenant-mode') || 'SAAS_PUBLIC';
  const tenantSlug = hdrs.get('x-tenant-slug');
  const tenantDomain = hdrs.get('x-tenant-domain');
  const isTenant = tenantMode === 'ORG_TENANT';
  const brandName = isTenant ? `${tenantSlug || tenantDomain} Homes` : 'PropertyOS';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar isTenant={isTenant} brandName={brandName} />
      <main className="mx-auto max-w-7xl px-6 py-12">
        <LandingShowcase isTenant={isTenant} />
      </main>
      <PublicFooter />
    </div>
  );
}
