'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, CalendarDays } from 'lucide-react';
import { PlacePicker, SearchBar } from '@/components/search';
import { EVENT_CATEGORIES } from '@/lib/constants';

export type Event = {
  slug: string;
  title: string;
  description: string;
  start_at: string;
  venue_text: string;
  category: string;
  going_count: number;
  distance_km: number | null;
  capacity: number | null;
};

export type EventsData = {
  total: number;
  page: number;
  pageSize: number;
  events: Event[];
};

const DATE_FILTERS = [
  { v: '', label: 'Any date' },
  { v: 'today', label: 'Today' },
  { v: 'weekend', label: 'This weekend' },
  { v: 'week', label: 'This week' },
  { v: 'month', label: 'This month' },
];

export function EventsClient({
  initialData,
  initialDateTexts,
  initialQ,
  initialNear,
}: {
  initialData: EventsData;
  initialDateTexts: Record<string, string>;
  initialQ: string;
  initialNear: string;
}) {
  const qc = useQueryClient();
  const [q, _setQ] = useState(initialQ);
  const [near, setNear] = useState(initialNear);
  const [category, setCategory] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sort, setSort] = useState('nearest');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    venue_text: '',
    venue_name: '',
    start_at: '',
    capacity: '',
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [dateTexts, setDateTexts] = useState<Record<string, string>>(initialDateTexts);

  const isInitialQuery =
    page === 1 &&
    sort === 'nearest' &&
    category === '' &&
    dateFilter === '' &&
    q === initialQ &&
    near === initialNear;

  const { data, isLoading, error } = useQuery<EventsData>({
    queryKey: ['events', q, near, category, dateFilter, sort, page],
    initialData: isInitialQuery ? initialData : undefined,
    queryFn: async () => {
      const res = await fetch(
        `/api/events?q=${encodeURIComponent(q)}&near=${encodeURIComponent(near)}&category=${encodeURIComponent(category)}&date=${dateFilter}&sort=${sort}&page=${page}`
      );
      if (!res.ok) throw new Error('Could not load events');
      return res.json();
    },
  });

  useEffect(() => {
    if (!data?.events) return;
    const map: Record<string, string> = {};
    for (const e of data.events) {
      map[e.slug] = new Date(e.start_at).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    }
    setDateTexts(map);
  }, [data]);

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, capacity: form.capacity ? Number(form.capacity) : null }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not create event');
      }
      return res.json();
    },
    onSuccess: (d) => {
      window.location.href = `/events/${d.slug}`;
    },
    onError: (e) => setCreateError(e.message),
  });

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 20)));

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Events</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1 rounded-full border-2 border-[#0F6B5C] px-4 py-2 text-sm font-bold text-[#0F6B5C]"
        >
          <Plus size={16} /> {showCreate ? 'Close' : 'Create an event'}
        </button>
      </div>

      <p className="mt-2 max-w-2xl text-gray-700">
        LocalHive events are small, real-world gatherings - a park walk, a board game night, a
        picnic or a coffee catch-up - created by members near you. Each listing shows the suburb and
        start time; RSVP going or maybe, and the venue name is shared once you are going. Create
        your own in a minute: pick a time, a public place and a category. It is all free and for
        adults 18+. Looking for a regular crowd? Browse{' '}
        <Link
          href="/groups"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          local groups
        </Link>
        . Meet in public, tell a friend where you are going, and read the{' '}
        <Link
          href="/safety"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Safety Centre
        </Link>{' '}
        and{' '}
        <Link
          href="/guidelines"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Community Guidelines
        </Link>
        .
      </p>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            create.mutate();
          }}
          className="mt-4 flex flex-col gap-3 rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4"
        >
          <p className="font-bold text-[#0F6B5C]">Create an event</p>
          {createError && (
            <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{createError}</p>
          )}
          <label className="text-sm font-semibold text-gray-700">
            Event title
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            What will happen?
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Starts at
            <input
              required
              type="datetime-local"
              value={form.start_at}
              onChange={(e) => setForm({ ...form, start_at: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <PlacePicker
            value={form.venue_text}
            onChange={(v) => setForm({ ...form, venue_text: v })}
            label="Where (suburb only — no street address)"
          />
          <label className="text-sm font-semibold text-gray-700">
            Venue name (optional — only shown to people who RSVP Going)
            <input
              value={form.venue_name}
              onChange={(e) => setForm({ ...form, venue_name: e.target.value })}
              placeholder="e.g. The Corner Café"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Choose one…</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Capacity (optional)
            <input
              type="number"
              min={2}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <p className="rounded-lg bg-white p-2 text-xs text-gray-600">
            Meet in public places — cafés, parks, libraries. Tell a friend where you are going.
          </p>
          <button
            type="submit"
            disabled={create.isPending}
            className="self-start rounded-full bg-[#F7B32B] px-6 py-2.5 font-extrabold text-[#3a2c00] disabled:opacity-50"
          >
            {create.isPending ? 'Creating…' : 'Create event'}
          </button>
        </form>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <SearchBar
          onSearch={() => {
            setPage(1);
            qc.invalidateQueries({ queryKey: ['events'] });
          }}
          placeholder="Search events"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <PlacePicker
            value={near}
            onChange={(v) => {
              setNear(v);
              setPage(1);
            }}
            placeholder="Type a city, neighbourhood or postcode (e.g. London, Austin, Melbourne)"
          />
          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Date filter"
          >
            {DATE_FILTERS.map((d) => (
              <option key={d.v} value={d.v}>
                {d.label}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Category filter"
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            aria-label="Sort"
          >
            <option value="nearest">Nearest</option>
            <option value="az">A to Z</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-gray-700">
        {total} {total === 1 ? 'event' : 'events'} found
      </p>
      {isLoading && <p className="mt-2 text-gray-500">Loading…</p>}
      {error && (
        <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          Could not load events. Please try again.
        </p>
      )}
      {!isLoading && !error && total === 0 && (
        <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          No events match yet. Create the first one with the button above.
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {data?.events?.map((e) => (
          <Link
            key={e.slug}
            href={`/events/${e.slug}`}
            className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
          >
            <p className="font-bold text-[#0F6B5C]">{e.title}</p>
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
              <CalendarDays size={13} /> {dateTexts[e.slug] || ''}
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
              <MapPin size={13} /> {e.venue_text || 'Suburb level only'}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {e.going_count} going
              {e.capacity ? ` · ${e.capacity} places` : ''}
            </p>
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label="Pages">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setPage(n)}
              className={`h-9 w-9 rounded-full text-sm font-bold ${n === page ? 'bg-[#0F6B5C] text-white' : 'border border-gray-300 text-gray-700'}`}
            >
              {n}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
