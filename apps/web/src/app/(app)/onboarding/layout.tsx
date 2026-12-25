import type { Metadata } from 'next';

// Profile setup is a signed-in step and should never be indexed.
export const metadata: Metadata = {
  title: 'Set up your profile | LocalHive',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
