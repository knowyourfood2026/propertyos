import { Badge, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

const INTEGRATIONS = [
  { name: 'Stripe Billing & Connect', category: 'Payments', status: 'Core', desc: 'Separate SaaS subscription billing and connected-account rent/payout flows.' },
  { name: 'Plaid', category: 'Banking', status: 'Supported', desc: 'Instant bank account verification for ACH rent and owner disbursements.' },
  { name: 'DocuSign', category: 'E-Signatures', status: 'Supported', desc: 'Tamper-evident lease, renewal, and management agreement signing.' },
  { name: 'SendGrid & Twilio', category: 'Communications', status: 'Core', desc: 'Automated rent reminders, late notices, and SMS maintenance updates.' },
  { name: 'TransUnion / Checkr', category: 'Screening (FCRA)', status: 'Supported', desc: 'Consent-gated credit, eviction, and background checks.' },
  { name: 'Google Maps Platform', category: 'Listings', status: 'Supported', desc: 'Address autocomplete and interactive rental map search.' },
  { name: 'QuickBooks & Xero', category: 'Accounting', status: 'Roadmap', desc: 'Two-way chart-of-accounts sync and tax export.' },
  { name: 'AppFolio CSV Importer', category: 'Migration', status: 'Core', desc: 'Guided property, owner, tenant, and lease onboarding from existing PM tools.' },
];

export default function IntegrationsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <Badge tone="info">Integration Ecosystem</Badge>
        <h1 className="font-editorial mt-4 text-5xl">Best-in-class US infrastructure, pre-wired.</h1>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {INTEGRATIONS.map((item) => (
            <Card key={item.name}>
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-xs text-[var(--ink-secondary)]">{item.category}</span>
                <Badge tone={item.status === 'Core' ? 'success' : item.status === 'Roadmap' ? 'warning' : 'info'}>
                  {item.status}
                </Badge>
              </div>
              <h2 className="mt-3 text-lg font-semibold">{item.name}</h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">{item.desc}</p>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
