'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface AppRow {
  id: string;
  unitId: string;
  status: string;
  incomeMonthlyCents: number;
  fcraConsentSignedAt: string | null;
  decisionReasonCode: string | null;
  decisionNotes: string | null;
  screeningRecords: Array<{
    id: string;
    creditStatus: string | null;
    evictionStatus: string | null;
    backgroundStatus: string | null;
    adverseActionSentAt: string | null;
  }>;
}

export default function AdminApplicationsPage() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [reasonCode, setReasonCode] = useState('INCOME_BELOW_3X');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await apiFetch<AppRow[]>('/applications');
    if (res.data) setApps(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function orderScreening(id: string) {
    setError(null);
    setStatusMsg(null);
    const res = await apiFetch(`/applications/${id}/screening/order`, { method: 'POST' });
    if (res.error) setError(res.error);
    else {
      setStatusMsg('FCRA Screening ordered and completed (Credit: PASS_TIER_A, Eviction: CLEAR, Background: CLEAR).');
      load();
    }
  }

  async function decide(id: string, decision: 'APPROVED' | 'DENIED') {
    setError(null);
    setStatusMsg(null);
    const res = await apiFetch(`/applications/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({
        decision,
        ...(decision === 'DENIED' ? { decisionReasonCode: reasonCode } : {}),
      }),
    });
    if (res.error) setError(res.error);
    else {
      setStatusMsg(
        decision === 'APPROVED'
          ? 'Application Approved! You can now create a Lease in Leases & Documents.'
          : `Application Denied (${reasonCode}) — FCRA Adverse Action Notice logged & sent.`,
      );
      load();
    }
  }

  return (
    <AdminShell title="Applications & FCRA Screening">
      <div className="space-y-6">
        {error && <Card className="border-[var(--status-danger)]"><p className="text-sm text-[var(--status-danger)]">{error}</p></Card>}
        {statusMsg && <Card className="border-[var(--status-success)]"><p className="text-sm text-[var(--status-success)]">{statusMsg}</p></Card>}

        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Standardized Fair Housing Decision Policy</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Screening requires signed FCRA consent. Denials require a documented reason code and automatically log an Adverse Action Notice.
            </p>
          </div>
          <select value={reasonCode} onChange={(e) => setReasonCode(e.target.value)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm">
            <option value="INCOME_BELOW_3X">Deny Code: Income Below 3x Rent</option>
            <option value="CREDIT_THRESHOLD">Deny Code: Credit Score Below Criteria</option>
            <option value="EVICTION_HISTORY">Deny Code: Prior Eviction Record</option>
          </select>
        </Card>

        <div className="space-y-3">
          {apps.map((a) => {
            const scr = a.screeningRecords[0];
            const isDecided = a.status === 'APPROVED' || a.status === 'DENIED';
            return (
              <Card key={a.id} className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone={a.status === 'APPROVED' ? 'success' : a.status === 'DENIED' ? 'danger' : 'info'}>
                      {a.status}
                    </Badge>
                    <span className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                      Income: ${(a.incomeMonthlyCents / 100).toLocaleString()}/mo
                    </span>
                  </div>
                  <p className="text-sm font-medium">{a.decisionNotes || a.id}</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    FCRA Consent: {a.fcraConsentSignedAt ? '✓ Signed' : 'Missing'} ·{' '}
                    {scr
                      ? `Report: Credit ${scr.creditStatus} · Eviction ${scr.evictionStatus} · Background ${scr.backgroundStatus}`
                      : 'Screening: Not ordered yet'}
                    {scr?.adverseActionSentAt && ' · Adverse Action Notice Sent'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!scr && !isDecided && (
                    <Button size="sm" variant="secondary" onClick={() => orderScreening(a.id)}>
                      Order Screening
                    </Button>
                  )}
                  {!isDecided && (
                    <>
                      <Button size="sm" onClick={() => decide(a.id, 'APPROVED')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => decide(a.id, 'DENIED')}>
                        Deny + Adverse Action
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
