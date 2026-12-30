'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card } from '@propertyos/ui';
import { PublicFooter, PublicNavbar } from '@/components/PublicChrome';
import { apiFetch } from '@/lib/api';

interface ListingItem {
  id: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  marketRentCents: number;
  property: { name: string; addressLine1: string; city: string; state: string; zipCode: string; propertyType: string; imageUrl?: string };
}

export default function ListingsPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [city, setCity] = useState('');
  const [minBeds, setMinBeds] = useState('');

  async function search() {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (minBeds) params.set('minBeds', minBeds);
    const res = await apiFetch<ListingItem[]>(`/public/listings?${params.toString()}`);
    if (res.data) setListings(res.data);
  }

  useEffect(() => {
    search();
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <PublicNavbar isTenant brandName="Available Rentals" />
      <main className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="info">White-Label Rental Marketplace</Badge>
            <h1 className="font-editorial mt-3 text-4xl">Find your next home.</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <input placeholder="City..." value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm" />
            <select value={minBeds} onChange={(e) => setMinBeds(e.target.value)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm">
              <option value="">Any Beds</option>
              <option value="1">1+ Beds</option>
              <option value="2">2+ Beds</option>
              <option value="3">3+ Beds</option>
            </select>
            <Button onClick={search}>Search</Button>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {listings.length === 0 ? (
            <Card className="md:col-span-3">
              <p className="text-sm text-[var(--ink-secondary)]">
                No public listings match your filter yet. Property managers can publish units from <Link href="/app/properties" className="underline">/app/properties</Link>.
              </p>
            </Card>
          ) : (
            listings.map((u) => (
              <Card key={u.id} className="flex flex-col justify-between overflow-hidden p-0">
                {u.property.imageUrl && (
                  <img src={u.property.imageUrl} alt={u.property.name} className="h-48 w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge tone="success">Available</Badge>
                      <span className="font-mono-tabular text-lg font-bold">
                        ${(u.marketRentCents / 100).toLocaleString()}/mo
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-semibold">{u.property.name} · {u.unitNumber}</h2>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {u.property.addressLine1}, {u.property.city}, {u.property.state} {u.property.zipCode}
                    </p>
                    <p className="font-mono-tabular mt-3 text-xs text-[var(--ink-secondary)]">
                      {u.bedrooms} bd · {u.bathrooms} ba · {u.sqft} sqft
                    </p>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <Link href={`/listings/${u.id}`} className="flex-1">
                      <Button className="w-full" size="sm">View & Book Showing</Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
