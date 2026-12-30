import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar />
      <main className="mx-auto max-w-2xl px-6 py-16">
        <Badge tone="info">Sales & Support</Badge>
        <h1 className="font-editorial mt-4 text-5xl">Talk with the PropertyOS team.</h1>
        <Card className="mt-8 space-y-4">
          <input placeholder="Your Name" className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
          <input type="email" placeholder="Email Address" className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
          <select className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
            <option>Sales & Enterprise Pricing</option>
            <option>Customer Support</option>
            <option>Security & Compliance Inquiry</option>
            <option>Data Migration (AppFolio / Buildium)</option>
          </select>
          <textarea rows={4} placeholder="How can we help?" className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
          <Button>Send Message</Button>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
