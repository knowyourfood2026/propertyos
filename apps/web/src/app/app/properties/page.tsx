'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface UnitRow {
  id: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  marketRentCents: number;
  isListed: boolean;
  status: string;
}

interface PropertyRow {
  id: string;
  code: string;
  name: string;
  propertyType: string;
  addressLine1: string;
  city: string;
  state: string;
  zipCode: string;
  description?: string;
  images?: string[];
  units: UnitRow[];
}

export default function PropertiesPage() {
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [selected, setSelected] = useState<PropertyRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    propertyType: 'SINGLE_FAMILY',
    addressLine1: '',
    city: '',
    state: 'KS',
    zipCode: '',
    description: '',
    imageUrlsText: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  });
  const [unitForm, setUnitForm] = useState({
    unitNumber: 'Unit 1',
    bedrooms: 3,
    bathrooms: 2,
    sqft: 1500,
    marketRentCents: 210000,
    securityDepositCents: 210000,
    isListed: true,
  });

  async function load(selectId?: string) {
    const res = await apiFetch<PropertyRow[]>('/properties');
    if (res.error) setError(res.error);
    else if (res.data) {
      setProperties(res.data);
      const targetId = selectId || selected?.id || res.data[0]?.id;
      if (targetId) {
        setSelected(res.data.find((p) => p.id === targetId) || null);
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createProperty(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const images = form.imageUrlsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await apiFetch<PropertyRow>('/properties', {
      method: 'POST',
      body: JSON.stringify({ ...form, images }),
    });
    if (res.error) setError(res.error);
    else if (res.data) {
      setForm({
        code: '',
        name: '',
        propertyType: 'SINGLE_FAMILY',
        addressLine1: '',
        city: '',
        state: 'KS',
        zipCode: '',
        description: '',
        imageUrlsText: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      });
      setNotice(`Created "${res.data.name}" — add units below!`);
      await load(res.data.id);
    }
  }

  async function addUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError(null);
    setNotice(null);
    const res = await apiFetch(`/properties/${selected.id}/units`, {
      method: 'POST',
      body: JSON.stringify(unitForm),
    });
    if (res.error) setError(res.error);
    else {
      setNotice(`Added ${unitForm.unitNumber} to ${selected.name}!`);
      load(selected.id);
    }
  }

  async function toggleListing(propertyId: string, unit: UnitRow) {
    const res = await apiFetch(`/properties/${propertyId}/units/${unit.id}/listing`, {
      method: 'PATCH',
      body: JSON.stringify({ isListed: !unit.isListed }),
    });
    if (res.error) setError(res.error);
    else load(propertyId);
  }

  return (
    <AdminShell title="Properties & Units">
      <div className="space-y-6">
        {error && <Card className="border-[var(--status-danger)]"><p className="text-sm text-[var(--status-danger)]">{error}</p></Card>}
        {notice && <Card className="border-[var(--status-success)]"><p className="text-sm text-[var(--status-success)]">{notice}</p></Card>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <h2 className="text-base font-semibold">Add New Property</h2>
            <form onSubmit={createProperty} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Code (OAK-01)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
                  <option value="SINGLE_FAMILY">Single Family</option>
                  <option value="MULTI_FAMILY">Multi Family</option>
                  <option value="CONDO">Condo</option>
                  <option value="TOWNHOUSE">Townhouse</option>
                </select>
              </div>
              <input required placeholder="Property Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <input required placeholder="Street Address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required maxLength={2} placeholder="ST" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                <input required placeholder="ZIP" value={form.zipCode} onChange={(e) => setForm({ ...form, zipCode: e.target.value })} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              </div>
              <textarea rows={2} placeholder="Property description for listings..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
              <div>
                <label className="text-xs text-[var(--ink-secondary)]">Image URLs (comma-separated for slider)</label>
                <input placeholder="https://..." value={form.imageUrlsText} onChange={(e) => setForm({ ...form, imageUrlsText: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs" />
              </div>
              <Button type="submit" className="w-full">Create Property</Button>
            </form>
          </Card>

          <Card className="lg:col-span-2">
            <h2 className="text-base font-semibold">Portfolio ({properties.length}) — Click a property to manage units</h2>
            <div className="mt-4 space-y-3">
              {properties.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                    selected?.id === p.id
                      ? 'border-[var(--brand-primary)] bg-[var(--bg-subtle)]'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-tabular text-xs text-[var(--brand-accent)]">{p.code}</span>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {p.addressLine1}, {p.city}, {p.state} {p.zipCode}
                      </p>
                    </div>
                    <Badge>{p.units.length} Unit(s)</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {selected && (
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Units for {selected.name}</h2>
              <Badge tone="info">{selected.propertyType}</Badge>
            </div>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div className="space-y-2">
                {selected.units.length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)]">No units yet — add your first unit on the right.</p>
                ) : (
                  selected.units.map((u) => (
                    <div key={u.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
                      <div>
                        <p className="text-sm font-medium">{u.unitNumber} · {u.bedrooms}bd / {u.bathrooms}ba · {u.sqft} sqft</p>
                        <p className="font-mono-tabular text-xs text-[var(--ink-secondary)]">${(u.marketRentCents / 100).toLocaleString()}/mo</p>
                      </div>
                      <Button size="sm" variant={u.isListed ? 'primary' : 'secondary'} onClick={() => toggleListing(selected.id, u)}>
                        {u.isListed ? 'Listed Publicly' : 'Publish Listing'}
                      </Button>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={addUnit} className="space-y-3 rounded-lg bg-[var(--bg-subtle)] p-4">
                <p className="text-sm font-semibold">Add Unit to {selected.name}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-[var(--ink-secondary)]">Unit # / Name</label>
                    <input required placeholder="Unit 1" value={unitForm.unitNumber} onChange={(e) => setUnitForm({ ...unitForm, unitNumber: e.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--ink-secondary)]">Square Feet (Sqft)</label>
                    <input required type="number" placeholder="1500" value={unitForm.sqft} onChange={(e) => setUnitForm({ ...unitForm, sqft: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--ink-secondary)]">Bedrooms</label>
                    <input required type="number" placeholder="3" value={unitForm.bedrooms} onChange={(e) => setUnitForm({ ...unitForm, bedrooms: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--ink-secondary)]">Market Rent ($/mo)</label>
                    <input required type="number" placeholder="2100" value={unitForm.marketRentCents / 100} onChange={(e) => setUnitForm({ ...unitForm, marketRentCents: Number(e.target.value) * 100 })} className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-1.5 text-sm" />
                  </div>
                </div>
                <Button type="submit" size="sm">Save Unit</Button>
              </form>
            </div>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
