import type { Metadata } from 'next';

// Admin area is never indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
