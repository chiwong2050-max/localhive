import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Community Guidelines | LocalHive',
  description:
    'The LocalHive community rules: be kind, no harassment or scams, adults 18+, public events, and honest profiles.',
  path: '/guidelines',
});

export default function GuidelinesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
