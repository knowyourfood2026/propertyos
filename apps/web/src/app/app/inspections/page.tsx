'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface InspectionRow {
  id: string;
  type: string;
  status: string;
  scheduledAt: string;
}

interface PropertyRow {
  id: string;
  name: string;
  units: Array<{ id: string; unitNumber: string }>;
}

export default function AdminInspectionsPage() {
  const [items, setItems] = useState<InspectionRow[]>([]);
  const [props, setProps] = useState<PropertyRow[]>([]);
  const [tab, setTab] = useState<'SCHEDULED' | 'COMPLETED'>('SCHEDULED');
  const [form, setForm] = useState({
    propertyId: '',
    unitId: '',
    type: 'ANNUAL',
    scheduledAt: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  });

  async function load() {
    const [iRes, pRes] = await Promise.all([
      apiFetch<InspectionRow[]>('/inspections'),
      apiFetch<PropertyRow[]>('/properties'),
    ]);
    if (iRes.data) setItems(iRes.data);
    if (pRes.data) {
      setProps(pRes.data);
      if (pRes.data[0] && !form.propertyId) {
        setForm((f) => ({ ...f, propertyId: pRes.data![0].id, unitId: pRes.data![0].units[0]?.id || '' }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function schedule(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/inspections', { method: 'POST', body: JSON.stringify(form) });
    load();
  }

  async function complete(id: string) {
    await apiFetch(`/inspections/${id}/complete`, { method: 'POST' });
    setTab('COMPLETED');
    load();
  }

  const filtered = items.filter((i) => (tab === 'COMPLETED' ? i.status === 'COMPLETED' : i.status !== 'COMPLETED'));

  return (
    <AdminShell title="Inspections & Deposit Dispositions">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold">Schedule Inspection</h2>
          <form onSubmit={schedule} className="mt-4 space-y-3">
            <select
              value={form.propertyId}
              onChange={(e) => {
                const p = props.find((x) => x.id === e.target.value);
                setForm({ ...form, propertyId: e.target.value, unitId: p?.units[0]?.id || '' });
              }}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            >
              {props.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
              <option value="MOVE_IN">Move-In Inspection</option>
              <option value="MOVE_OUT">Move-Out Inspection</option>
              <option value="ANNUAL">Annual Inspection</option>
              <option value="DRIVE_BY">Drive-By</option>
            </select>
            <input type="date" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <Button type="submit" className="w-full">Schedule Inspection</Button>
          </form>
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          <div className="flex gap-2">
            <Button size="sm" variant={tab === 'SCHEDULED' ? 'primary' : 'secondary'} onClick={() => setTab('SCHEDULED')}>
              Scheduled ({items.filter((i) => i.status !== 'COMPLETED').length})
            </Button>
            <Button size="sm" variant={tab === 'COMPLETED' ? 'primary' : 'secondary'} onClick={() => setTab('COMPLETED')}>
              Completed Reports ({items.filter((i) => i.status === 'COMPLETED').length})
            </Button>
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">No {tab.toLowerCase()} inspections.</p>
          ) : (
            filtered.map((i) => (
              <div key={i.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                <div>
                  <p className="text-sm font-medium">{i.type} Inspection</p>
                  <p className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                    Date: {new Date(i.scheduledAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={i.status === 'COMPLETED' ? 'success' : 'info'}>{i.status}</Badge>
                  {i.status !== 'COMPLETED' && (
                    <Button size="sm" variant="secondary" onClick={() => complete(i.id)}>Mark Completed</Button>
                  )}
                </div>
              </div>
            ))
          )}
        </Card>
      </div>
    </AdminShell>
  );
}
