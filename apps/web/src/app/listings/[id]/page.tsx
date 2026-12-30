'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

interface ListingDetail {
  id: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  marketRentCents: number;
  securityDepositCents: number;
  property: {
    name: string;
    addressLine1: string;
    city: string;
    state: string;
    zipCode: string;
    description?: string;
    imageUrl?: string;
    images?: string[];
  };
}

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const today = new Date().toISOString().split('T')[0];
  const [unit, setUnit] = useState<ListingDetail | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [showing, setShowing] = useState({ attendeeName: '', attendeeEmail: '', preferredDate: today });
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      apiFetch<ListingDetail>(`/public/listings/${params.id}`).then((r) => {
        if (r.data) setUnit(r.data);
      });
    }
  }, [params.id]);

  async function bookShowing(e: React.FormEvent) {
    e.preventDefault();
    setDateError(null);
    if (!unit) return;
    if (showing.preferredDate < today) {
      setDateError('Please select today or a future date for your showing.');
      return;
    }
    const res = await apiFetch<{ appointmentId: string }>('/public/showings', {
      method: 'POST',
      body: JSON.stringify({ unitId: unit.id, ...showing }),
    });
    if (res.error) setDateError(res.error);
    else if (res.data) setConfirmedId(res.data.appointmentId);
  }

  const gallery =
    unit?.property.images && unit.property.images.length > 0
      ? unit.property.images
      : unit?.property.imageUrl
        ? [unit.property.imageUrl]
        : [];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar isTenant brandName="Rental Detail" />
      <main className="mx-auto max-w-5xl px-6 py-12">
        {!unit ? (
          <Card><p className="text-sm text-[var(--ink-secondary)]">Loading listing details...</p></Card>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <Card className="lg:col-span-2 space-y-4 overflow-hidden p-0">
              {gallery.length > 0 && (
                <div className="relative">
                  <img src={gallery[imgIdx % gallery.length]} alt={unit.property.name} className="h-72 w-full object-cover md:h-80" />
                  {gallery.length > 1 && (
                    <div className="absolute inset-x-0 bottom-3 flex items-center justify-between px-4">
                      <Button size="sm" variant="secondary" onClick={() => setImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}>
                        ← Prev Photo
                      </Button>
                      <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                        {(imgIdx % gallery.length) + 1} / {gallery.length}
                      </span>
                      <Button size="sm" variant="secondary" onClick={() => setImgIdx((i) => (i + 1) % gallery.length)}>
                        Next Photo →
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {gallery.length > 1 && (
                <div className="flex gap-2 px-6 pt-2">
                  {gallery.map((src, i) => (
                    <button key={src + i} onClick={() => setImgIdx(i)} className={`overflow-hidden rounded-md border-2 ${i === imgIdx ? 'border-[var(--brand-primary)]' : 'border-transparent'}`}>
                      <img src={src} alt="Thumbnail" className="h-14 w-20 object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-4 p-6">
                <Badge tone="success">Available for Lease</Badge>
                <h1 className="font-editorial text-4xl">{unit.property.name} — {unit.unitNumber}</h1>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {unit.property.addressLine1}, {unit.property.city}, {unit.property.state} {unit.property.zipCode}
                </p>
                {unit.property.description && <p className="text-sm text-[var(--ink-secondary)]">{unit.property.description}</p>}
                <div className="grid grid-cols-3 gap-4 rounded-lg bg-[var(--bg-subtle)] p-4">
                  <div><p className="text-xs text-[var(--ink-secondary)]">Rent</p><p className="font-mono-tabular font-bold">${(unit.marketRentCents / 100).toLocaleString()}/mo</p></div>
                  <div><p className="text-xs text-[var(--ink-secondary)]">Deposit</p><p className="font-mono-tabular font-bold">${(unit.securityDepositCents / 100).toLocaleString()}</p></div>
                  <div><p className="text-xs text-[var(--ink-secondary)]">Layout</p><p className="font-mono-tabular font-bold">{unit.bedrooms}bd / {unit.bathrooms}ba · {unit.sqft} sqft</p></div>
                </div>
                <Link href={`/apply/${unit.id}`} className="inline-block">
                  <Button size="lg">Apply Online (FCRA Compliant)</Button>
                </Link>
              </div>
            </Card>

            <Card>
              <h2 className="text-lg font-semibold">Book a Showing</h2>
              {confirmedId ? (
                <p className="mt-4 text-sm text-[var(--status-success)]">Showing confirmed! Ref: {confirmedId}</p>
              ) : (
                <form onSubmit={bookShowing} className="mt-4 space-y-3">
                  {dateError && <p className="rounded bg-[var(--status-danger-bg)] p-2 text-xs text-[var(--status-danger)]">{dateError}</p>}
                  <input required placeholder="Your Name" value={showing.attendeeName} onChange={(e) => setShowing({ ...showing, attendeeName: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <input required type="email" placeholder="Email" value={showing.attendeeEmail} onChange={(e) => setShowing({ ...showing, attendeeEmail: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <input required type="date" min={today} value={showing.preferredDate} onChange={(e) => setShowing({ ...showing, preferredDate: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
                  <Button type="submit" className="w-full" variant="secondary">Schedule Tour</Button>
                </form>
              )}
            </Card>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
