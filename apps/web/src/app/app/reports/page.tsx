'use client';

import { useEffect, useState } from 'react';
import { Badge, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface TrialBalance {
  rows: Array<{ accountId: string; code: string; name: string; type: string; debitCents: number; creditCents: number }>;
  totalDebitsCents: number;
  totalCreditsCents: number;
  balanced: boolean;
}

export default function AdminReportsPage() {
  const [tb, setTb] = useState<TrialBalance | null>(null);

  useEffect(() => {
    apiFetch<TrialBalance>('/reports/trial-balance').then((r) => {
      if (r.data) setTb(r.data);
    });
  }, []);

  return (
    <AdminShell title="Financial Reports & Statements">
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Trial Balance</h2>
          <Badge tone={tb?.balanced ? 'success' : 'danger'}>
            {tb?.balanced ? 'Balanced (Debits == Credits)' : 'Checking...'}
          </Badge>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)]">
              <tr>
                <th className="py-2">Code</th>
                <th className="py-2">Account</th>
                <th className="py-2">Type</th>
                <th className="py-2 text-right">Debits</th>
                <th className="py-2 text-right">Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tabular">
              {tb?.rows.map((r) => (
                <tr key={r.accountId}>
                  <td className="py-2 text-xs">{r.code}</td>
                  <td className="py-2 font-sans">{r.name}</td>
                  <td className="py-2 font-sans text-xs">{r.type}</td>
                  <td className="py-2 text-right">${(r.debitCents / 100).toFixed(2)}</td>
                  <td className="py-2 text-right">${(r.creditCents / 100).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminShell>
  );
}
