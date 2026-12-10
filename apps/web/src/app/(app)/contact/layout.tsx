import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Contact LocalHive — Get help or report a problem',
  description:
    'How to reach the LocalHive team: report a member, report a safety concern, or send an idea. Moderators read every message.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
