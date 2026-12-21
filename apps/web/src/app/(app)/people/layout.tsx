import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in member areas are never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Meet people near you | LocalHive',
  description:
    'Find LocalHive members near you who share your interests. Send a connection request with a note, chat once they accept, and meet safely in public.',
  path: '/people',
  noindex: true,
});

export default function MemberNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
