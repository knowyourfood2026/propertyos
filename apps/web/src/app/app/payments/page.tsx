'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface PaymentRow {
  id: string;
  leaseId: string;
  amountCents: number;
  paymentMethodType: string;
  status: string;
  stripePaymentIntentId: string | null;
  createdAt: string;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  async function load() {
    const res = await apiFetch<PaymentRow[]>('/payments');
    if (res.data) setPayments(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function simulateSettle(stripeId: string | null) {
    if (!stripeId) return;
    await apiFetch('/webhooks/stripe-connect', {
      method: 'POST',
      body: JSON.stringify({
        id: `evt_sim_${stripeId}_${Date.now()}`,
        type: 'payment_intent.succeeded',
        data: { object: { id: stripeId } },
      }),
    });
    load();
  }

  return (
    <AdminShell title="Rent & Payments (Stripe Connect)">
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Property Payment Intents</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Separated from SaaS billing. Settled payments automatically post balanced double-entry journal entries.
            </p>
          </div>
          <Badge tone="info">Idempotency + Webhook Deduplicated</Badge>
        </div>

        <div className="mt-4 space-y-2">
          {payments.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">No payment intents recorded yet.</p>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                <div>
                  <span className="font-mono-tabular text-sm font-bold">
                    ${(p.amountCents / 100).toLocaleString()}
                  </span>{' '}
                  <span className="text-xs text-[var(--ink-secondary)]">· {p.paymentMethodType}</span>
                  <p className="font-mono-tabular text-xs text-[var(--ink-muted)]">{p.stripePaymentIntentId}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={p.status === 'SUCCEEDED' ? 'success' : p.status === 'FAILED' ? 'danger' : 'warning'}>
                    {p.status}
                  </Badge>
                  {p.status === 'PROCESSING' && (
                    <Button size="sm" variant="secondary" onClick={() => simulateSettle(p.stripePaymentIntentId)}>
                      Simulate Webhook Settle
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </AdminShell>
  );
}
