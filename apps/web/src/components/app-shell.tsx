'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Header, Footer, BottomTabs } from '@/components/shell';
import { SkipLink } from '@/components/accessibility';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isSignedInArea = ['/people', '/connections', '/messages', '/profile', '/admin'].some((p) =>
    pathname.startsWith(p)
  );

  useEffect(() => {
    if (isSignedInArea) {
      document.title = 'LocalHive (signed in)';
    }
  }, [isSignedInArea, pathname]);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <SkipLink />
      <Header />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-6 pb-24 md:pb-6" role="main">
        {children}
      </main>
      <Footer page={pathname} />
      <BottomTabs />
    </div>
  );
}
