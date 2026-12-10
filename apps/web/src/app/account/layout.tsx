import type { Metadata } from 'next';

// Signed-in and account areas are never indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
