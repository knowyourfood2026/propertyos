'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface AccountRow {
  id: string;
  code: string;
  name: string;
  type: string;
  isTrustAccount: boolean;
}

interface JournalRow {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  sourceType: string;
  status: string;
  reversesEntryId: string | null;
  lines: Array<{ id: string; debitCents: number; creditCents: number; account: { code: string; name: string } }>;
}

export default function AdminAccountingPage() {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [entries, setEntries] = useState<JournalRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [aRes, eRes] = await Promise.all([
      apiFetch<AccountRow[]>('/accounting/accounts'),
      apiFetch<JournalRow[]>('/accounting/journal-entries'),
    ]);
    if (aRes.data) setAccounts(aRes.data);
    if (eRes.data) setEntries(eRes.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function initCoa() {
    await apiFetch('/accounting/accounts/init-defaults', { method: 'POST' });
    load();
  }

  async function reverseEntry(id: string) {
    setError(null);
    const res = await apiFetch(`/accounting/journal-entries/${id}/reverse`, { method: 'POST' });
    if (res.error) setError(res.error);
    else load();
  }

  function sumAccount(code: string) {
    const lines = entries.flatMap((e) => e.lines).filter((l) => l.account.code === code);
    return lines.reduce((s, l) => s + l.debitCents - l.creditCents, 0);
  }

  const trustCash = sumAccount('1010');
  const rentalIncome = -sumAccount('4100');
  const maintExpense = sumAccount('5100');
  const apVendors = -sumAccount('2300');

  return (
    <AdminShell title="Double-Entry Accounting">
      <div className="space-y-6">
        {error && <Card className="border-[var(--status-danger)]"><p className="text-sm text-[var(--status-danger)]">{error}</p></Card>}

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Trust / Escrow Cash (1010)</p>
            <p className="font-mono-tabular mt-1 text-2xl font-bold text-[var(--brand-primary)]">
              ${(trustCash / 100).toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Rental Income (4100)</p>
            <p className="font-mono-tabular mt-1 text-2xl font-bold">
              ${(rentalIncome / 100).toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Maintenance Expense (5100)</p>
            <p className="font-mono-tabular mt-1 text-2xl font-bold">
              ${(maintExpense / 100).toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--ink-secondary)]">Vendor Payables (2300)</p>
            <p className="font-mono-tabular mt-1 text-2xl font-bold">
              ${(apVendors / 100).toLocaleString()}
            </p>
          </Card>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Chart of Accounts ({accounts.length})</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Every rent payment, maintenance bill, and owner payout posts balanced Debit (DR) and Credit (CR) legs into these accounts.
              </p>
            </div>
            <Button size="sm" onClick={initCoa}>Initialize Default US PM Accounts</Button>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-3">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm">
                <div>
                  <span className="font-mono-tabular text-xs font-semibold text-[var(--brand-accent)]">{a.code}</span>{' '}
                  <span>{a.name}</span>
                </div>
                <Badge tone={a.isTrustAccount ? 'info' : 'neutral'}>{a.type}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Immutable General Ledger ({entries.length} Entries)</h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Posted entries cannot be edited or deleted—use &ldquo;Post Reversal&rdquo; to create an audited counter-entry.
          </p>
          <div className="mt-4 space-y-3">
            {entries.map((je) => (
              <div key={je.id} className="rounded-lg border border-[var(--border-hairline)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-bold">{je.entryNumber}</span>
                    <Badge tone={je.reversesEntryId ? 'warning' : 'success'}>{je.sourceType}</Badge>
                    <span className="text-sm font-medium">{je.description}</span>
                  </div>
                  {!je.reversesEntryId && (
                    <Button size="sm" variant="secondary" onClick={() => reverseEntry(je.id)}>
                      Post Reversal
                    </Button>
                  )}
                </div>
                <div className="mt-3 space-y-1 border-t border-[var(--border-hairline)] pt-2 text-xs">
                  {je.lines.map((l) => (
                    <div key={l.id} className="flex justify-between font-mono-tabular">
                      <span>{l.account.code} · {l.account.name}</span>
                      <span>
                        {l.debitCents > 0 ? `DR $${(l.debitCents / 100).toFixed(2)}` : `CR $${(l.creditCents / 100).toFixed(2)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminShell>
  );
}
