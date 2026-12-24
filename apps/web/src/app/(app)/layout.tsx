import type { Metadata } from 'next';
import { AppShell } from '@/components/app-shell';
import { pageMetadata } from '@/lib/seo';
import { getSisterApps } from '@/lib/sister-apps';

export const metadata: Metadata = pageMetadata({
  title: 'LocalHive — Find your people nearby',
  description:
    'Meet nearby people through shared interests, join local groups, and create small local events. Free, friendly and privacy-first. For adults 18+.',
  path: '/',
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sisters = await getSisterApps();
  return <AppShell sisters={sisters}>{children}</AppShell>;
}
