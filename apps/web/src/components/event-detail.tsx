'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, CalendarDays, Users, Download, ShieldAlert, XCircle } from 'lucide-react';
import { ReportDialog } from '@/components/report-dialog';
import { ShareButton } from '@/components/share-button';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SITE_URL } from '@/lib/seo';

export type EventDetailData = {
  event: {
    id: number;
    slug: string;
    title: string;
    description: string;
    start_at: string;
    end_at: string | null;
    venue_text: string;
    venue_name: string;
    category: string;
    organiser_name: string;
    group_name: string | null;
    group_slug: string | null;
    capacity: number | null;
    status: string;
  };
  goingCount: number;
  waitlistCount: number;
  myRsvp: string | null;
  myWaitlisted: boolean;
  isOrganiser: boolean;
  isFull: boolean;
};

export function EventDetail({ initialData }: { initialData?: EventDetailData }) {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [whenLabel, setWhenLabel] = useState('');
  const [icsUrl, setIcsUrl] = useState('');

  const {
    data,
    isLoading,
    error: loadError,
  } = useQuery<EventDetailData>({
    queryKey: ['event', slug],
    placeholderData: initialData,
    queryFn: async () => {
      const res = await fetch(`/api/events/${slug}`);
      if (!res.ok) throw new Error('Could not load event');
      return res.json();
    },
  });

  useEffect(() => {
    if (!data?.event) return;
    const ev = data.event;
    const start = new Date(ev.start_at);
    setWhenLabel(start.toLocaleString('en-AU', { dateStyle: 'full', timeStyle: 'short' }));
    const pad = (n: number) => String(n).padStart(2, '0');
    const end = ev.end_at ? new Date(ev.end_at) : null;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${ev.title}`,
      `DTSTART:${start.getUTCFullYear()}${pad(start.getUTCMonth() + 1)}${pad(start.getUTCDate())}T${pad(start.getUTCHours())}${pad(start.getUTCMinutes())}00Z`,
      end
        ? `DTEND:${end.getUTCFullYear()}${pad(end.getUTCMonth() + 1)}${pad(end.getUTCDate())}T${pad(end.getUTCHours())}${pad(end.getUTCMinutes())}00Z`
        : '',
      `LOCATION:${ev.venue_text || 'Suburb level only'}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .filter(Boolean)
      .join('\r\n');
    setIcsUrl(`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`);
  }, [data]);

  const rsvp = useMutation({
    mutationFn: async (status: string) => {
      const res = await fetch(`/api/events/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not save RSVP');
      }
      return res.json();
    },
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ['event', slug] });
    },
    onError: (e) => setError(e.message),
  });

  const cancel = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/events/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (!res.ok) throw new Error('Could not cancel');
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event', slug] }),
  });

  if (isLoading) return <p className="text-gray-500">Loading…</p>;
  if (loadError || !data)
    return (
      <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">Could not load this event.</p>
    );

  const e = data.event;
  const cancelled = e.status === 'cancelled';
  const shareUrl =
    typeof window === 'undefined' ? `${SITE_URL}/events/${e.slug}` : window.location.href;

  return (
    <div>
      {cancelled && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">
          This event has been cancelled by the organiser.
        </p>
      )}
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Events', path: '/events' },
          { name: e.title, path: `/events/${e.slug}` },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{e.title}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
        {e.category && (
          <Link
            href={`/interests/${encodeURIComponent(e.category)}`}
            className="rounded-full bg-[#F7B32B]/25 px-2 py-0.5 font-semibold text-[#6b4e00]"
          >
            {e.category}
          </Link>
        )}
        <span className="flex items-center gap-1">
          <CalendarDays size={14} /> {whenLabel}
        </span>
      </div>
      <p className="mt-2 flex items-center gap-1 text-sm text-gray-600">
        <MapPin size={14} /> {e.venue_text || 'Suburb level only'}
        {e.venue_name && <span className="text-gray-800"> · {e.venue_name}</span>}
        {!e.venue_name && (
          <span className="text-gray-500"> — venue name is shared with attendees</span>
        )}
      </p>
      <p className="mt-1 text-sm text-gray-600">
        Organised by {e.organiser_name}
        {e.group_name && (
          <>
            {' '}
            ·{' '}
            <Link href={`/groups/${e.group_slug}`} className="underline text-[#0F6B5C]">
              {e.group_name}
            </Link>
          </>
        )}
      </p>
      {e.description && <p className="mt-3 text-gray-800">{e.description}</p>}

      <p className="mt-4 flex items-center gap-1 font-semibold text-gray-800">
        <Users size={16} className="text-[#0F6B5C]" /> {data.goingCount} going
        {e.capacity ? ` of ${e.capacity} places` : ''}
        {data.waitlistCount > 0 && `, ${data.waitlistCount} waitlisted`}
      </p>
      {data.isFull && !cancelled && (
        <p className="mt-2 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
          This event is full. You can still RSVP Going to join the waitlist — we will let you know
          if a place opens up.
        </p>
      )}
      {data.myWaitlisted && (
        <p className="mt-2 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
          You are on the waitlist for this event.
        </p>
      )}

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      {!cancelled && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => rsvp.mutate('going')}
            className={`rounded-full px-6 py-2.5 font-extrabold ${data.myRsvp === 'going' && !data.myWaitlisted ? 'bg-[#0F6B5C] text-white' : 'bg-[#F7B32B] text-[#3a2c00]'}`}
          >
            I&apos;m going
          </button>
          <button
            onClick={() => rsvp.mutate('maybe')}
            className={`rounded-full border-2 px-5 py-2 text-sm font-bold ${data.myRsvp === 'maybe' ? 'border-[#0F6B5C] bg-[#0F6B5C]/10 text-[#0F6B5C]' : 'border-gray-300 text-gray-600'}`}
          >
            Maybe
          </button>
          {data.myRsvp && data.myRsvp !== 'no' && (
            <button
              onClick={() => rsvp.mutate('no')}
              className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-600"
            >
              Not going
            </button>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <a
          href={icsUrl}
          download={`${e.slug}.ics`}
          className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-4 py-2 font-bold text-[#0F6B5C]"
        >
          <Download size={15} /> Add to calendar
        </a>
        <ShareButton url={shareUrl} title={e.title} />
        {data.isOrganiser && !cancelled && (
          <button
            onClick={() => {
              if (confirm('Cancel this event? Everyone who RSVPed will be told inside the app.'))
                cancel.mutate();
            }}
            className="flex items-center gap-1 rounded-full border border-red-300 px-4 py-2 font-semibold text-red-600"
          >
            <XCircle size={15} /> Cancel event
          </button>
        )}
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm text-gray-600">
        <ReportDialog targetType="event" targetId={String(e.id)} label="Report this event" />
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#fffaf0] p-3 text-xs text-gray-700">
        <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[#F7B32B]" />
        <p>
          <strong>Safety tip:</strong> meet in public places, tell a friend where you are going, and
          never send money. See the{' '}
          <Link href="/safety" className="font-semibold underline">
            Safety Centre
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
