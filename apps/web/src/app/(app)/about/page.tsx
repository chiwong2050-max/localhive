import Link from 'next/link';
import { BreadcrumbJsonLd } from '@/components/json-ld';

const POINTS: { t: string; d: string }[] = [
  {
    t: 'Free, with no ads',
    d: 'LocalHive is free to use. There are no payments, subscriptions or advertising, and the app does not take payments of any kind.',
  },
  {
    t: 'For adults 18 and over',
    d: 'LocalHive is for adults. Everyone confirms they are 18 or older when they sign up.',
  },
  {
    t: 'Neighbourhood-scale, not worldwide',
    d: 'People, groups and events centre on your suburb, so you meet neighbours rather than strangers from far away.',
  },
  {
    t: 'Privacy first',
    d: 'Profiles show your suburb and an approximate distance only. Your exact address and exact location are never shown.',
  },
  {
    t: 'Built around shared interests',
    d: 'You choose up to 12 interests, then find nearby people, join local interest groups and take part in small local events.',
  },
  {
    t: 'Moderated and reportable',
    d: 'Every message thread, group post and event has a Report button, and blocking stops contact completely.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">About LocalHive</h1>
      <p className="mt-2 text-gray-700">
        LocalHive is a free neighbourhood community website that helps adults meet nearby people
        through shared interests. Join a local interest group, or create and join small local events
        close to home.
      </p>

      <h2 className="mt-6 text-lg font-bold text-[#0F6B5C]">What makes it different</h2>
      <div className="mt-3 flex flex-col gap-3">
        {POINTS.map((p) => (
          <div key={p.t} className="rounded-xl border border-[#eee2c8] bg-[#fffaf0] p-4">
            <h3 className="font-bold text-[#0F6B5C]">{p.t}</h3>
            <p className="mt-1 text-sm text-gray-700">{p.d}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-6 text-lg font-bold text-[#0F6B5C]">Where LocalHive works</h2>
      <p className="mt-2 text-gray-700">
        LocalHive covers neighbourhoods in Australia, New Zealand, the United Kingdom and the United
        States. When you join, you pick your suburb or postcode from a list, so the areas you see are
        always near you.
      </p>

      <h2 className="mt-6 text-lg font-bold text-[#0F6B5C]">How to get started</h2>
      <p className="mt-2 text-gray-700">
        Sign up with your email and password, confirm you are 18 or over, then set up a short profile:
        your name, your suburb and up to 12 interests. After that you can browse people nearby, join
        groups and join events.
      </p>

      <p className="mt-4 text-sm text-gray-700">
        Read the{' '}
        <Link href="/safety" className="font-semibold underline">
          Safety Centre
        </Link>{' '}
        and the{' '}
        <Link href="/guidelines" className="font-semibold underline">
          Community Guidelines
        </Link>{' '}
        to see how the community works. If you have a question, use the{' '}
        <Link href="/contact" className="font-semibold underline">
          Contact page
        </Link>
        .
      </p>
    </div>
  );
}
