'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Send, ListChecks, MessageSquare, ArrowLeft } from 'lucide-react';

type Attendee = {
  id: string;
  display_name: string;
  suburb: string;
  status: string;
  waitlisted: boolean;
};
type Checklist = {
  public_place: string;
  time_note: string;
  accessibility: string;
  contact_plan: string;
  weather_backup: string;
} | null;

export function OrganiserTools() {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'attendees' | 'message' | 'checklist'>('attendees');
  const [broadcast, setBroadcast] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checklist, setChecklist] = useState({
    public_place: '',
    time_note: '',
    accessibility: '',
    contact_plan: '',
    weather_backup: '',
  });

  const { data, isLoading } = useQuery<{
    isOrganiser: boolean;
    event: { slug: string; title: string; start_at: string; capacity: number | null };
    attendees: Attendee[];
    checklist: Checklist;
    broadcasts: { body: string; created_at: string }[];
  }>({
    queryKey: ['organiser', slug],
    queryFn: async () => {
      const res = await fetch(`/api/events/${slug}/organiser`);
      if (!res.ok) throw new Error('Could not load');
      return res.json();
    },
  });

  useState(() => {
    if (data?.checklist) {
      setChecklist({
        public_place: data.checklist.public_place || '',
        time_note: data.checklist.time_note || '',
        accessibility: data.checklist.accessibility || '',
        contact_plan: data.checklist.contact_plan || '',
        weather_backup: data.checklist.weather_backup || '',
      });
    }
  });

  const act = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await fetch(`/api/events/${slug}/organiser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Action failed');
      }
      return res.json();
    },
    onSuccess: (d) => {
      setError(null);
      setNotice(
        d.sent !== undefined
          ? `Message sent to ${d.sent} attendee${d.sent === 1 ? '' : 's'}.`
          : 'Saved.'
      );
      qc.invalidateQueries({ queryKey: ['organiser', slug] });
    },
    onError: (e) => {
      setNotice(null);
      setError(e.message);
    },
  });

  if (isLoading) return <p className="text-gray-500">Loading…</p>;
  if (!data?.isOrganiser) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Organiser tools</h1>
        <p className="mt-3 text-gray-700">Only the organiser of this event can use these tools.</p>
        <Link
          href={`/events/${slug}`}
          className="mt-3 inline-block font-semibold underline text-[#0F6B5C]"
        >
          Back to the event
        </Link>
      </div>
    );
  }

  const going = (data.attendees ?? []).filter((a) => a.status === 'going' && !a.waitlisted);
  const waitlisted = (data.attendees ?? []).filter((a) => a.waitlisted);

  return (
    <div>
      <Link
        href={`/events/${slug}`}
        className="flex items-center gap-1 text-sm font-semibold text-[#0F6B5C]"
      >
        <ArrowLeft size={15} /> Back to event
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold text-[#0F6B5C]">Organiser tools</h1>
      <p className="text-sm text-gray-600">{data.event.title}</p>

      <div className="mt-4 flex gap-1 border-b border-[#eee2c8]">
        {[
          { id: 'attendees' as const, label: `Attendees (${going.length})`, icon: Download },
          { id: 'message' as const, label: 'Message all', icon: MessageSquare },
          { id: 'checklist' as const, label: 'Checklist', icon: ListChecks },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1 border-b-2 px-3 py-2 text-sm font-bold ${tab === t.id ? 'border-[#F7B32B] text-[#0F6B5C]' : 'border-transparent text-gray-500'}`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {notice && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {tab === 'attendees' && (
        <section className="mt-4">
          <a
            href={`/api/events/${slug}/organiser-export`}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-4 py-2 text-sm font-bold text-[#0F6B5C]"
          >
            <Download size={15} /> Export CSV
          </a>
          {waitlisted.length > 0 && (
            <p className="mt-3 text-sm text-gray-600">{waitlisted.length} on the waitlist.</p>
          )}
          <ul className="mt-3 flex flex-col gap-2">
            {going.length === 0 && <li className="text-sm text-gray-500">No attendees yet.</li>}
            {going.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-[#eee2c8] p-3 text-sm"
              >
                <span className="font-semibold">{a.display_name}</span>
                <span className="text-gray-500">{a.suburb}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'message' && (
        <section className="mt-4">
          <p className="text-sm text-gray-700">
            Send a short message to everyone who RSVPed. It appears in their notifications inside
            the app.
          </p>
          <textarea
            value={broadcast}
            onChange={(e) => setBroadcast(e.target.value.slice(0, 1000))}
            rows={4}
            maxLength={1000}
            placeholder="e.g. Hi all — we are meeting at the front entrance at 2 pm."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-gray-500">{broadcast.length}/1000</span>
            <button
              onClick={() => {
                if (confirm('Send to all attendees?'))
                  act.mutate({ action: 'message-all', body: broadcast });
              }}
              disabled={!broadcast.trim() || act.isPending}
              className="flex items-center gap-1 rounded-full bg-[#F7B32B] px-5 py-2 font-bold text-[#3a2c00] disabled:opacity-50"
            >
              <Send size={15} /> {act.isPending ? 'Sending…' : 'Send'}
            </button>
          </div>
          {(data.broadcasts ?? []).length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-bold text-[#0F6B5C]">Recent messages</p>
              <ul className="mt-2 flex flex-col gap-1 text-sm text-gray-700">
                {(data.broadcasts ?? []).map((b, i) => (
                  <li key={i} className="rounded-lg bg-[#fffaf0] p-2">
                    {b.body}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {tab === 'checklist' && (
        <section className="mt-4">
          <p className="text-sm text-gray-700">
            A quick plan helps everyone feel safe and welcome. Only you and the attendees can see
            this.
          </p>
          {[
            { key: 'public_place' as const, label: 'Public place — where are you meeting?' },
            { key: 'time_note' as const, label: 'Time — start and finish time' },
            {
              key: 'accessibility' as const,
              label: 'Accessibility — step-free access, seating, parking?',
            },
            {
              key: 'contact_plan' as const,
              label: 'Contact plan — how will people find you on the day?',
            },
            { key: 'weather_backup' as const, label: 'Weather backup — what happens if it rains?' },
          ].map((f) => (
            <label key={f.key} className="mt-3 block text-sm font-semibold text-gray-700">
              {f.label}
              <textarea
                value={checklist[f.key]}
                onChange={(e) =>
                  setChecklist({ ...checklist, [f.key]: e.target.value.slice(0, 500) })
                }
                rows={2}
                maxLength={500}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base"
              />
            </label>
          ))}
          <button
            onClick={() => act.mutate({ action: 'save-checklist', ...checklist })}
            disabled={act.isPending}
            className="mt-3 rounded-full bg-[#F7B32B] px-6 py-2.5 font-extrabold text-[#3a2c00] disabled:opacity-50"
          >
            {act.isPending ? 'Saving…' : 'Save checklist'}
          </button>
        </section>
      )}
    </div>
  );
}
