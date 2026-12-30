'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@propertyos/ui';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';

interface MessageRow {
  id: string;
  channel: 'EMAIL' | 'SMS' | 'PORTAL';
  recipient: string;
  subject: string;
  body: string;
  createdAt: string;
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [form, setForm] = useState({ channel: 'EMAIL', recipient: 'tenant@abchomes.local', subject: '', body: '' });
  const [sent, setSent] = useState(false);

  async function load() {
    const res = await apiFetch<MessageRow[]>('/messages');
    if (res.data) setMessages(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    setSent(false);
    const res = await apiFetch('/messages', { method: 'POST', body: JSON.stringify(form) });
    if (!res.error) {
      setSent(true);
      setForm((f) => ({ ...f, subject: '', body: '' }));
      load();
    }
  }

  return (
    <AdminShell title="Unified Communication Inbox">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-base font-semibold">Send Message</h2>
          <form onSubmit={sendMessage} className="mt-4 space-y-3">
            <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm">
              <option value="EMAIL">Email (SendGrid / Mailpit)</option>
              <option value="SMS">SMS (Twilio)</option>
              <option value="PORTAL">In-App Portal Notification</option>
            </select>
            <input required placeholder="Recipient Email / Phone" value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <textarea required rows={3} placeholder="Message..." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm" />
            <Button type="submit" className="w-full">Send Message</Button>
            {sent && <p className="text-xs text-[var(--status-success)]">Message dispatched & logged!</p>}
          </form>
        </Card>

        <Card className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold">Communication Log ({messages.length})</h2>
          {messages.map((m) => (
            <div key={m.id} className="rounded-lg border border-[var(--border-hairline)] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone="info">{m.channel}</Badge>
                  <span className="font-medium text-sm">{m.subject}</span>
                </div>
                <span className="text-xs text-[var(--ink-secondary)]">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">To: {m.recipient}</p>
              <p className="mt-2 text-sm">{m.body}</p>
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
