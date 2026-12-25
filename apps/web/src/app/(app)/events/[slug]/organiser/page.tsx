import type { Metadata } from 'next';
import { OrganiserTools } from '@/components/organiser-tools';

export const metadata: Metadata = {
  title: 'Organiser tools | LocalHive',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function OrganiserPage() {
  return <OrganiserTools />;
}
