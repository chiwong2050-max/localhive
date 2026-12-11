'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserPlus, Users, CalendarDays, MapPin } from 'lucide-react';
import { PlacePicker, SearchBar } from '@/components/search';

type GroupRow = {
  slug: string;
  name: string;
  category: string;
  suburb: string;
  member_count: number;
};
type EventRow = {
  slug: string;
  title: string;
  start_at: string;
  venue_text: string;
  going_count: number;
};

export default function HomePage() {
  const [near, setNear] = useState('');
  const [groupQ, _setGroupQ] = useState('');
  const [eventQ, _setEventQ] = useState('');

  const { data: groupData } = useQuery<{ groups: GroupRow[]; total: number }>({
    queryKey: ['home-groups', near],
    queryFn: async () => {
      const res = await fetch(`/api/groups?near=${encodeURIComponent(near)}`);
      if (!res.ok) throw new Error('Failed to load groups');
      return res.json();
    },
  });
  const { data: eventData } = useQuery<{ events: EventRow[]; total: number }>({
    queryKey: ['home-events', near],
    queryFn: async () => {
      const res = await fetch(`/api/events?near=${encodeURIComponent(near)}`);
      if (!res.ok) throw new Error('Failed to load events');
      return res.json();
    },
  });

  const groups = groupData?.groups?.slice(0, 3) ?? [];
  const events = eventData?.events?.slice(0, 3) ?? [];
  const [formattedDates, setFormattedDates] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!eventData?.events) return;
    const map: Record<string, string> = {};
    for (const e of eventData.events.slice(0, 3)) {
      map[e.slug] = new Date(e.start_at).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    }
    setFormattedDates(map);
  }, [eventData]);

  return (
    <div className="flex flex-col gap-10">
      <section className="rounded-2xl bg-[#0F6B5C] px-5 py-8 text-white sm:px-8">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Find your people nearby</h1>
        <p className="mt-3 max-w-xl text-lg text-white/90">
          LocalHive is a free, friendly way for adults to meet neighbours through shared interests —
          walking groups, book clubs, board games, gardening and more. Privacy first: we show your
          suburb and approximate distance, never your address.
        </p>
        <Link
          href="/account/signup"
          className="mt-5 inline-block rounded-full bg-[#F7B32B] px-8 py-3 text-lg font-extrabold text-[#3a2c00]"
        >
          Join free
        </Link>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0F6B5C]">How it works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: UserPlus,
              title: '1. Make a profile',
              text: 'Pick your interests and your suburb. You choose what others see.',
            },
            {
              icon: Users,
              title: '2. Find your people nearby',
              text: 'Search people and groups near you by interest, and send a connection request.',
            },
            {
              icon: CalendarDays,
              title: '3. Meet in public places',
              text: 'Create or join small local events. Meet in cafés, parks and libraries.',
            },
          ].map((s) => (
            <div key={s.title} className="rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
              <s.icon className="text-[#F7B32B]" size={28} />
              <h3 className="mt-2 font-bold text-[#0F6B5C]">{s.title}</h3>
              <p className="mt-1 text-sm text-gray-700">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0F6B5C]">Search near you</h2>
        <div className="mt-3 rounded-xl border border-[#eee2c8] p-4">
          <PlacePicker
            value={near}
            onChange={setNear}
            label="Your area"
            placeholder="Type a city, neighbourhood or postcode (e.g. London, Austin, Melbourne)"
          />
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <p className="mb-1 text-sm font-semibold text-gray-700">Find a group</p>
              <SearchBar
                onSearch={() => {
                  window.location.href = `/groups?near=${encodeURIComponent(near)}&q=${encodeURIComponent(groupQ)}`;
                }}
                placeholder="e.g. book club, walking"
              />
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold text-gray-700">Find an event</p>
              <SearchBar
                onSearch={() => {
                  window.location.href = `/events?near=${encodeURIComponent(near)}&q=${encodeURIComponent(eventQ)}`;
                }}
                placeholder="e.g. park walk, board games"
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#0F6B5C]">Groups {near ? `near ${near}` : ''}</h2>
          <Link href="/groups" className="text-sm font-semibold text-[#0F6B5C] underline">
            See all
          </Link>
        </div>
        {groups.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
            No groups to show yet. Be the first —{' '}
            <Link href="/account/signup" className="underline font-semibold">
              join free
            </Link>{' '}
            and create one.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {groups.map((g) => (
              <Link
                key={g.slug}
                href={`/groups/${g.slug}`}
                className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
              >
                <p className="font-bold text-[#0F6B5C]">{g.name}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                  <MapPin size={14} /> {g.suburb}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  {g.member_count} member{g.member_count === 1 ? '' : 's'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#0F6B5C]">
            Upcoming events {near ? `near ${near}` : ''}
          </h2>
          <Link href="/events" className="text-sm font-semibold text-[#0F6B5C] underline">
            See all
          </Link>
        </div>
        {events.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
            No events to show yet.{' '}
            <Link href="/account/signup" className="underline font-semibold">
              Join free
            </Link>{' '}
            and create the first one.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {events.map((e) => (
              <Link
                key={e.slug}
                href={`/events/${e.slug}`}
                className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
              >
                <p className="font-bold text-[#0F6B5C]">{e.title}</p>
                <p className="mt-1 text-sm text-gray-600">{formattedDates[e.slug] || null}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                  <MapPin size={14} /> {e.venue_text || 'Suburb level only'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
