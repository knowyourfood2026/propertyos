'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface VendorRow {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  w9OnFile: boolean;
  status?: 'ACTIVE' | 'PAUSED' | 'SUSPENDED';
}

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ companyName: '', contactName: '', email: '', phone: '', w9OnFile: true });

  async function load() {
    const res = await apiFetch<VendorRow[]>('/vendors');
    if (res.data) setVendors(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveVendor(e: React.FormEvent) {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/vendors/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
      setEditingId(null);
    } else {
      await apiFetch('/vendors', { method: 'POST', body: JSON.stringify(form) });
    }
    setForm({ companyName: '', contactName: '', email: '', phone: '', w9OnFile: true });
    load();
  }

  function startEdit(v: VendorRow) {
    setEditingId(v.id);
    setForm({ companyName: v.companyName, contactName: v.contactName, email: v.email, phone: v.phone, w9OnFile: v.w9OnFile });
  }

  async function setStatus(id: string, status: 'ACTIVE' | 'PAUSED' | 'SUSPENDED') {
    await apiFetch(`/vendors/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  }

  async function archiveVendor(id: string) {
    await apiFetch(`/vendors/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <AdminShell title="Vendors & 1099-NEC Compliance">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold">{editingId ? 'Edit Vendor' : 'Add Vendor'}</h2>
          <form onSubmit={saveVendor} className="mt-4 space-y-3">
            <input required placeholder="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <input required placeholder="Contact Name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <input type="checkbox" checked={form.w9OnFile} onChange={(e) => setForm({ ...form, w9OnFile: e.target.checked })} />
              W-9 Collected (1099-NEC Ready)
            </label>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">{editingId ? 'Update Vendor' : 'Add Vendor'}</Button>
              {editingId && (
                <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm({ companyName: '', contactName: '', email: '', phone: '', w9OnFile: true }); }}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold">Approved Vendors ({vendors.length})</h2>
          {vendors.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] p-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{v.companyName}</p>
                  <Badge tone={v.status === 'SUSPENDED' ? 'danger' : v.status === 'PAUSED' ? 'warning' : 'success'}>
                    {v.status || 'ACTIVE'}
                  </Badge>
                  <Badge tone={v.w9OnFile ? 'info' : 'warning'}>{v.w9OnFile ? 'W-9 On File' : 'Missing W-9'}</Badge>
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">{v.contactName} · {v.email} · {v.phone}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => startEdit(v)}>Edit</Button>
                {v.status !== 'PAUSED' ? (
                  <Button size="sm" variant="secondary" onClick={() => setStatus(v.id, 'PAUSED')}>Pause</Button>
                ) : (
                  <Button size="sm" onClick={() => setStatus(v.id, 'ACTIVE')}>Resume</Button>
                )}
                {v.status !== 'SUSPENDED' && (
                  <Button size="sm" variant="danger" onClick={() => setStatus(v.id, 'SUSPENDED')}>Suspend</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => archiveVendor(v.id)}>Archive</Button>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
