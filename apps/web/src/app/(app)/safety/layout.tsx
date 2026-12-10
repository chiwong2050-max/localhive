import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Safety Centre — Meet up safely | LocalHive',
  description:
    'Practical safety tips for meeting LocalHive members: public places, telling a friend, never sending money, and how to report and block.',
  path: '/safety',
});

export default function SafetyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
