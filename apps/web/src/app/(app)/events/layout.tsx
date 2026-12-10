import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Local events near you | LocalHive',
  description:
    'Browse small local events near you — park walks, board game nights, community picnics. RSVP free, suburb-level privacy.',
  path: '/events',
});

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
