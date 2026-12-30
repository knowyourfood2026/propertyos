import { Badge, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

const GUIDES = [
  { tag: 'Fair Housing', title: 'Standardizing Rental Screening Criteria Without Bias', summary: 'How configurable objective rules and logged decision codes protect property managers under the Fair Housing Act.' },
  { tag: 'FCRA Compliance', title: 'Adverse Action Notices: Timing, Consent & Retention', summary: 'Step-by-step checklist for pre-screening authorization and post-decision FCRA disclosures.' },
  { tag: 'Trust Accounting', title: 'Separating Owner Funds, Security Deposits & Operating Cash', summary: 'Why double-entry sub-ledgers and immutable reversals matter for state real estate audits.' },
];

export default function ResourcesPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <Badge tone="warning">US Compliance & Operations Library</Badge>
        <h1 className="font-editorial mt-4 text-5xl">Guides for modern US property operators.</h1>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {GUIDES.map((g) => (
            <Card key={g.title}>
              <Badge>{g.tag}</Badge>
              <h2 className="mt-3 text-xl font-semibold">{g.title}</h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">{g.summary}</p>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
