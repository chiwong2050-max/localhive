import type { Metadata } from 'next';

// Signed-in member areas are never indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function MemberNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
