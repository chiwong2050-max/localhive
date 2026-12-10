import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Use | LocalHive',
  description:
    'Plain-language terms for using LocalHive: who can join, expected conduct, meeting others, content, privacy and account deletion.',
  path: '/terms',
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
