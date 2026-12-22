import type { Metadata } from 'next';
import Link from 'next/link';
import { INTERESTS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Page not found | LocalHive',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-medium text-gray-900">Page not found</h1>
      <p className="text-gray-500">The page you are looking for doesn&apos;t exist.</p>
      <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm font-semibold text-[#0F6B5C]">
        <Link href="/groups" className="underline">
          Groups
        </Link>
        <Link href="/events" className="underline">
          Events
        </Link>
      </nav>
      <div className="max-w-lg">
        <p className="text-sm text-gray-500">Or explore an interest:</p>
        <ul className="mt-2 flex flex-wrap justify-center gap-2">
          {INTERESTS.map((interest) => (
            <li key={interest}>
              <Link
                href={`/interests/${encodeURIComponent(interest)}`}
                className="inline-block rounded-full border border-[#eee2c8] px-3 py-1.5 text-sm font-semibold text-[#0F6B5C] hover:border-[#F7B32B]"
              >
                {interest}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link href="/" className="rounded-md bg-black px-4 py-2 text-white">
        Go to the home page
      </Link>
    </div>
  );
}
