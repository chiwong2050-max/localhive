import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'About LocalHive — Free, friendly, privacy-first',
  description:
    'What LocalHive is, what makes it different, and the areas it covers. Free, no ads, adults 18+, suburb-level privacy.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
