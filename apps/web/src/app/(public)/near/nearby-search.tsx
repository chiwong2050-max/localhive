'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PlacePicker } from '@/components/search';

type Group = {
  slug: string;
  name: string;
  suburb: string;
  distance_km: number | null;
  member_count: number;
};

type Event = {
  slug: string;
  title: string;
  start_at: string;
  venue_text: string;
  distance_km: number | null;
  going_count: number;
};

export function NearbySearch() {
  const [place, setPlace] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [groups, setGroups] = useState<Group[]>([]);
  const [events, setEvents] = useState<Event[]>([]);

  const find = async () => {
    const near = place.trim();
    if (near.length < 2) return;
    setState('loading');
    try {
      const q = encodeURIComponent(near);
      const [gRes, eRes] = await Promise.all([
        fetch(`/api/groups?near=${q}&sort=nearest`),
        fetch(`/api/events?near=${q}&sort=nearest`),
      ]);
      if (!gRes.ok || !eRes.ok) throw new Error('lookup failed');
      const gData = (await gRes.json()) as { groups: Group[] };
      const eData = (await eRes.json()) as { events: Event[] };
      setGroups(gData.groups ?? []);
      setEvents(eData.events ?? []);
      setState('done');
    } catch {
      setState('error');
    }
  };

  const empty = state === 'done' && groups.length === 0 && events.length === 0;

  return (
    <div>
      <PlacePicker value={place} onChange={setPlace} label="Where are you looking?" />
      <button
        type="button"
        onClick={find}
        disabled={state === 'loading' || place.trim().length < 2}
        className="mt-3 rounded-full bg-[#0F6B5C] px-5 py-2 font-bold text-white disabled:opacity-50"
      >
        {state === 'loading' ? 'Searching…' : 'Show nearby'}
      </button>

      {state === 'error' && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          Sorry, we could not load nearby groups and events. Please try again.
        </p>
      )}

      {empty && (
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          Nothing listed near {place} yet. Browse{' '}
          <Link href="/groups" className="font-semibold underline">
            all groups
          </Link>{' '}
          or{' '}
          <Link href="/events" className="font-semibold underline">
            all events
          </Link>
          , or sign up and start the first one — it is free.
        </p>
      )}

      {groups.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">Groups nearby ({groups.length})</h2>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/groups/${g.slug}`}
                  className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
                >
                  <p className="font-bold text-[#0F6B5C]">{g.name}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {g.suburb} · {g.member_count} member{g.member_count === 1 ? '' : 's'}
                    {g.distance_km !== null && <> · about {g.distance_km} km away</>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {events.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">Events nearby ({events.length})</h2>
          <ul className="mt-2 flex flex-col gap-3">
            {events.map((e) => (
              <li key={e.slug}>
                <Link
                  href={`/events/${e.slug}`}
                  className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
                >
                  <p className="font-bold text-[#0F6B5C]">{e.title}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {new Date(e.start_at).toLocaleString('en-AU', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                    {e.venue_text ? <> · {e.venue_text}</> : null}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    {e.going_count} going
                    {e.distance_km !== null && <> · about {e.distance_km} km away</>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
