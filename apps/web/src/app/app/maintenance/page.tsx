'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface MaintenanceRow {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  workOrders: Array<{ id: string; status: string; estimateAmountCents: number | null }>;
}

interface PropertyRow {
  id: string;
  name: string;
  units: Array<{ id: string; unitNumber: string }>;
}

export default function AdminMaintenancePage() {
  const [items, setItems] = useState<MaintenanceRow[]>([]);
  const [props, setProps] = useState<PropertyRow[]>([]);
  const [estimateInputs, setEstimateInputs] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    propertyId: '',
    unitId: '',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    title: '',
    description: '',
  });

  async function load() {
    const [mRes, pRes] = await Promise.all([
      apiFetch<MaintenanceRow[]>('/maintenance-requests'),
      apiFetch<PropertyRow[]>('/properties'),
    ]);
    if (mRes.data) {
      setItems(mRes.data);
      const map: Record<string, string> = {};
      mRes.data.forEach((m) =>
        m.workOrders.forEach((w) => {
          map[w.id] = w.estimateAmountCents ? String(w.estimateAmountCents / 100) : '325';
        }),
      );
      setEstimateInputs(map);
    }
    if (pRes.data) {
      setProps(pRes.data);
      if (pRes.data[0] && !form.propertyId) {
        setForm((f) => ({
          ...f,
          propertyId: pRes.data![0].id,
          unitId: pRes.data![0].units[0]?.id || '',
        }));
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createRequest(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/maintenance-requests', { method: 'POST', body: JSON.stringify(form) });
    setForm((f) => ({ ...f, title: '', description: '' }));
    load();
  }

  async function assignWorkOrder(id: string) {
    await apiFetch(`/maintenance-requests/${id}/work-orders`, { method: 'POST', body: JSON.stringify({}) });
    load();
  }

  async function saveEstimate(woId: string) {
    const dollars = Number(estimateInputs[woId] || 325);
    if (dollars <= 0) return;
    await apiFetch(`/work-orders/${woId}/estimate`, {
      method: 'POST',
      body: JSON.stringify({ estimateAmountCents: Math.round(dollars * 100) }),
    });
    load();
  }

  async function approveOwner(woId: string) {
    await apiFetch(`/work-orders/${woId}/approve-owner`, { method: 'POST' });
    load();
  }

  async function completeWo(woId: string) {
    await apiFetch(`/work-orders/${woId}/complete`, { method: 'POST' });
    load();
  }

  const activeProp = props.find((p) => p.id === form.propertyId);

  return (
    <AdminShell title="Maintenance & Work Orders">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold">New Maintenance Request</h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Price/quote is added after assigning a Work Order (so vendors or managers can quote accurately).
          </p>
          <form onSubmit={createRequest} className="mt-4 space-y-3">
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
            <select
              value={form.unitId}
              onChange={(e) => setForm({ ...form, unitId: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            >
              {activeProp?.units.map((u) => <option key={u.id} value={u.id}>{u.unitNumber}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-2 text-sm">
                <option value="PLUMBING">Plumbing</option>
                <option value="ELECTRICAL">Electrical</option>
                <option value="HVAC">HVAC</option>
                <option value="APPLIANCE">Appliance</option>
              </select>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-2 text-sm">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
            </div>
            <input required placeholder="Issue Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <textarea required rows={2} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <Button type="submit" className="w-full">Create Request</Button>
          </form>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {items.map((m) => {
            const wo = m.workOrders[0];
            return (
              <Card key={m.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={m.priority === 'EMERGENCY' ? 'danger' : m.priority === 'HIGH' ? 'warning' : 'info'}>
                        {m.priority}
                      </Badge>
                      <span className="font-medium">{m.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Category: {m.category} · Request: {m.status}
                      {wo && ` · Work Order: ${wo.status}`}
                      {wo?.estimateAmountCents ? ` ($${(wo.estimateAmountCents / 100).toLocaleString()})` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!wo && <Button size="sm" onClick={() => assignWorkOrder(m.id)}>Assign Work Order</Button>}
                    {wo?.status === 'ESTIMATE_SUBMITTED' && (
                      <Button size="sm" onClick={() => approveOwner(wo.id)}>Approve Estimate</Button>
                    )}
                    {wo && wo.status !== 'WORK_DONE' && (
                      <Button size="sm" variant="secondary" onClick={() => completeWo(wo.id)}>Mark Completed & Post Ledger</Button>
                    )}
                  </div>
                </div>

                {wo && wo.status !== 'WORK_DONE' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-2">
                    <label className="text-xs text-[var(--ink-secondary)]">Estimate ($):</label>
                    <input
                      type="number"
                      min={1}
                      value={estimateInputs[wo.id] ?? '325'}
                      onChange={(e) => setEstimateInputs({ ...estimateInputs, [wo.id]: e.target.value })}
                      className="w-28 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-mono-tabular"
                    />
                    <Button size="sm" variant="secondary" onClick={() => saveEstimate(wo.id)}>
                      {wo.estimateAmountCents ? 'Update Estimate' : 'Add Estimate'}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
