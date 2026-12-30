'use client';

import { useEffect, useState } from 'react';
import { Badge, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface CalendarEvent {
  id: string;
  category: 'INSPECTION' | 'LEASE_EXPIRY' | 'SHOWING';
  title: string;
  date: string;
  status: string;
}

export default function AdminCalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<Array<{ id: string; type: string; scheduledAt: string; status: string }>>('/inspections'),
      apiFetch<Array<{ id: string; endDate: string; status: string; unit: { unitNumber: string; property: { name: string } } }>>('/leases'),
      apiFetch<Array<{ id: string; attendeeName: string; preferredDate: string; status: string }>>('/public/showings'),
    ]).then(([iRes, lRes, sRes]) => {
      const list: CalendarEvent[] = [];
      iRes.data?.forEach((i) =>
        list.push({ id: i.id, category: 'INSPECTION', title: `${i.type} Inspection`, date: i.scheduledAt, status: i.status }),
      );
      lRes.data?.forEach((l) =>
        list.push({
          id: l.id,
          category: 'LEASE_EXPIRY',
          title: `Lease End: ${l.unit.property.name} · ${l.unit.unitNumber}`,
          date: l.endDate,
          status: l.status,
        }),
      );
      sRes.data?.forEach((s) =>
        list.push({
          id: s.id,
          category: 'SHOWING',
          title: `Property Showing: ${s.attendeeName}`,
          date: s.preferredDate,
          status: s.status,
        }),
      );
      list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setEvents(list);
    });
  }, []);

  return (
    <AdminShell title="Calendar & Compliance Deadlines">
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Unified Operational Schedule</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Live feed of Scheduled Inspections, Lease Expirations (90/60/30d), and Booked Showings.
            </p>
          </div>
          <Badge tone="success">{events.length} Upcoming Events</Badge>
        </div>

        <div className="space-y-2">
          {events.map((ev) => (
            <div key={ev.id} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] p-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={ev.category === 'SHOWING' ? 'info' : ev.category === 'INSPECTION' ? 'warning' : 'neutral'}>
                    {ev.category}
                  </Badge>
                  <span className="text-sm font-medium">{ev.title}</span>
                </div>
                <p className="font-mono-tabular mt-1 text-xs text-[var(--ink-secondary)]">
                  {new Date(ev.date).toLocaleDateString()}
                </p>
              </div>
              <Badge tone="success">{ev.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </AdminShell>
  );
}
