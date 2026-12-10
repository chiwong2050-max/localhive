import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Groups near you | LocalHive',
  description:
    'Browse local interest groups near you — walking, books, board games, gardening and more. Free to join, suburb-level privacy.',
  path: '/groups',
});

export default function GroupsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
