import { AppShell } from '@/components/app-shell';

/** Public SEO pages share the same shell as the rest of the app. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
