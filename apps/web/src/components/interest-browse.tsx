import Link from 'next/link';
import { INTERESTS } from '@/lib/constants';

const SECTIONS = [
  { href: '/groups', label: 'Groups' },
  { href: '/events', label: 'Events' },
  { href: '/people', label: 'People' },
];

/**
 * Server-rendered browse block for the public listing pages. Interest links
 * use the same encoding as sitemap.xml so they resolve to the existing
 * /interests/... pages.
 */
export function InterestBrowse({ current }: { current: 'groups' | 'events' }) {
  return (
    <section aria-labelledby="browse-by-interest" className="mt-10 border-t border-[#eee2c8] pt-6">
      <h2 id="browse-by-interest" className="text-lg font-bold text-[#0F6B5C]">
        Browse by interest
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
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
      <nav aria-label="Browse LocalHive" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            aria-current={current === section.href.slice(1) ? 'page' : undefined}
            className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
          >
            {section.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
