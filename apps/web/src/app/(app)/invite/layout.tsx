import type { Metadata } from 'next';

// Invite links are personal to a signed-in member and should never be indexed.
export const metadata: Metadata = {
  title: 'Invite a friend | LocalHive',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
