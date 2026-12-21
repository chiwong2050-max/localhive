import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { Breadcrumbs } from '@/components/breadcrumbs';
import {
  Users,
  CalendarDays,
  Search,
  ShieldAlert,
  BookOpen,
  Info,
  FileText,
  Lock,
  Mail,
  HelpCircle,
} from 'lucide-react';

export const metadata = pageMetadata({
  title: 'Browse LocalHive — All sections',
  description:
    'Every section of LocalHive in one place: groups, events, people, safety advice, guidelines, FAQ and more.',
  path: '/browse',
});

const SECTIONS = [
  { href: '/groups', label: 'Groups', desc: 'Browse and join local interest groups.', icon: Users },
  {
    href: '/events',
    label: 'Events',
    desc: 'Browse and RSVP to small local events.',
    icon: CalendarDays,
  },
  {
    href: '/people',
    label: 'People nearby',
    desc: 'Find members with shared interests near you.',
    icon: Search,
  },
  {
    href: '/safety',
    label: 'Safety Centre',
    desc: 'Practical advice for meeting people safely.',
    icon: ShieldAlert,
  },
  {
    href: '/guidelines',
    label: 'Community Guidelines',
    desc: 'The rules of the community.',
    icon: BookOpen,
  },
  { href: '/faq', label: 'FAQ', desc: 'Answers to common questions.', icon: HelpCircle },
  {
    href: '/about',
    label: 'About',
    desc: 'What LocalHive is and what makes it different.',
    icon: Info,
  },
  { href: '/terms', label: 'Terms of Use', desc: 'The terms for using LocalHive.', icon: FileText },
  {
    href: '/privacy',
    label: 'Privacy Policy',
    desc: 'What we store and what we never show.',
    icon: Lock,
  },
  { href: '/contact', label: 'Contact', desc: 'How to reach the team.', icon: Mail },
];

export default function BrowsePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Browse', path: '/browse' },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Browse LocalHive</h1>
      <p className="mt-2 text-gray-700">Every section of the app in one place.</p>
      <p className="mt-2 text-gray-700">
        Use this page as a map of LocalHive: browse local groups and events, meet people nearby,
        and read the safety advice before you meet in person. Everything is free, for adults 18+,
        and shares only your suburb - never your exact address.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
            >
              <p className="flex items-center gap-2 font-bold text-[#0F6B5C]">
                <s.icon size={18} /> {s.label}
              </p>
              <p className="mt-1 text-sm text-gray-600">{s.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
