'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserPlus, Users, CalendarDays, MapPin } from 'lucide-react';
import { PlacePicker, SearchBar } from '@/components/search';
import { FaqJsonLd } from '@/components/json-ld';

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

const HOME_FAQS: { q: string; a: string }[] = [
  {
    q: 'Is LocalHive free?',
    a: 'Yes. LocalHive is free to use, and no payment or subscription is needed to join.',
  },
  {
    q: 'Who can join LocalHive?',
    a: 'Adults aged 18 and over. Everyone confirms they are 18 or older when they sign up.',
  },
  {
    q: 'Which areas does LocalHive cover?',
    a: 'LocalHive works in neighbourhoods worldwide. You choose your city, neighbourhood or postcode when you join, so the people and groups you see are near you.',
  },
  {
    q: 'What can I do on LocalHive?',
    a: 'Find nearby people who share your interests, join local groups, create or join small local events, and share tips with neighbours.',
  },
  {
    q: 'What does LocalHive show about my location?',
    a: 'Other members see your suburb and, if you turn it on, an approximate distance. Your exact address and exact location are never shown to anyone.',
  },
  {
    q: 'How do I stay safe when I meet someone?',
    a: 'Meet in a public place such as a caf\u00e9, park or library, tell a friend where you are going, and never send money to someone you met online. The Safety Centre has more tips.',
  },
];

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

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
        <Link
          href="/browse"
          className="rounded-2xl border border-[#eee2c8] bg-white p-4 hover:border-[#0F6B5C] transition-colors"
        >
          <h3 className="font-bold text-[#0F6B5C]">Browse</h3>
          <p className="mt-1 text-sm text-gray-600">All sections in one place: groups, events, people, guidelines, FAQ and more.</p>
        </Link>
        <Link
          href="/interests"
          className="rounded-2xl border border-[#eee2c8] bg-white p-4 hover:border-[#0F6B5C] transition-colors"
        >
          <h3 className="font-bold text-[#0F6B5C]">Interests</h3>
          <p className="mt-1 text-sm text-gray-600">Choose from 20 interests to find groups and events you love.</p>
        </Link>
      </section>

      <section className="rounded-2xl border border-[#eee2c8] bg-[#fffaf0] p-6 sm:p-8">
        <h2 className="text-2xl font-bold text-[#0F6B5C]">What is LocalHive?</h2>
        <p className="mt-2 text-sm text-gray-700">
          LocalHive is a free neighbourhood community website that helps adults meet the people who
          live nearby. Instead of scrolling past strangers from far away, you start with your own
          area and your own interests — walking, books, board games, gardening, music, sport,
          cooking or anything else you enjoy. You pick up to 12 interests, then find nearby people,
          join groups and take part in small local events. It is built for adults aged 18 and over.
        </p>

        <h3 className="mt-5 font-bold text-[#0F6B5C]">
          Finding and sharing local help, events and tips
        </h3>
        <p className="mt-2 text-sm text-gray-700">
          LocalHive is a two-way place, not just a noticeboard. You can:
        </p>
        <ul className="mt-2 list-disc pl-5 text-sm text-gray-700">
          <li className="mt-1">
            Find nearby people who share an interest, and send a friendly connection request.
          </li>
          <li className="mt-1">
            Join a local interest group, where members post questions, share tips and organise
            meet-ups — for example a gardening group swapping seasonal advice, or a walkers&rsquo;
            group sharing a new route.
          </li>
          <li className="mt-1">
            Create a small local event with a title, time and suburb, and let neighbours RSVP, so a
            caf&eacute; catch-up, a park walk, a skill-share or a book-club evening is easy to
            arrange.
          </li>
          <li className="mt-1">
            Share practical know-how: recommendations, local tips and answers to everyday questions,
            the way you would with a neighbour over a fence.
          </li>
        </ul>

        <h3 className="mt-5 font-bold text-[#0F6B5C]">How to use LocalHive, step by step</h3>
        <ol className="mt-2 list-decimal pl-5 text-sm text-gray-700">
          <li className="mt-1">
            Sign up free with your email and a password, and confirm you are 18 or over.
          </li>
          <li className="mt-1">
            Set up a short profile: your name, your suburb and up to 12 interests.
          </li>
          <li className="mt-1">
            Choose what you share and who can see you, then browse people, groups and events near
            your area.
          </li>
          <li className="mt-1">
            Send a connection request to someone, or join a group. You can only message people who
            have accepted your request.
          </li>
          <li className="mt-1">
            Create or join a small local event and meet in a public place such as a caf&eacute;,
            park or library.
          </li>
        </ol>

        <h3 className="mt-5 font-bold text-[#0F6B5C]">Safety and privacy</h3>
        <p className="mt-2 text-sm text-gray-700">
          LocalHive is private by design. Your exact address and exact location are never shown to
          other members — they see your suburb and, if you turn it on, an approximate distance only.
          You choose whether your profile is visible to everyone, to your connections, or to nobody.
          Every message thread, group post and event has a Report button, and blocking someone stops
          them contacting you completely. When you meet, choose a public place and tell a friend
          where you are going. The{' '}
          <Link href="/safety" className="font-semibold underline">
            Safety Centre
          </Link>{' '}
          has the full list of tips, and our approach to data is set out in the{' '}
          <Link href="/privacy" className="font-semibold underline">
            Privacy Policy
          </Link>
          .
        </p>

        <FaqJsonLd faqs={HOME_FAQS} />
        <h2 className="mt-8 text-2xl font-bold text-[#0F6B5C]">
          Frequently asked questions about LocalHive
        </h2>
        <div className="mt-3 flex flex-col gap-3">
          {HOME_FAQS.map((f) => (
            <div key={f.q} className="rounded-xl border border-[#eee2c8] bg-white p-4">
              <h3 className="font-bold text-[#0F6B5C]">{f.q}</h3>
              <p className="mt-1 text-sm text-gray-700">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
