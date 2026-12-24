import { AppShell } from '@/components/app-shell';
import { getSisterApps } from '@/lib/sister-apps';

/** Public SEO pages share the same shell as the rest of the app. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const sisters = await getSisterApps();
  return <AppShell sisters={sisters}>{children}</AppShell>;
}
