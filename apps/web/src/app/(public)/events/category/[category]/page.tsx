import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { PAGE_SIZE, EVENT_CATEGORIES } from '@/lib/constants';

export const revalidate = 300;

type Props = { params: Promise<{ category: string }> };

function canonicalCategoryLabel(raw: string): string {
  const label = decodeURIComponent(raw);
  return EVENT_CATEGORIES.find((i) => i.toLowerCase() === label.toLowerCase()) || label;
}

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const label = canonicalCategoryLabel(category);

  return pageMetadata({
    title: `${label} events near you | LocalHive`,
    description: `Browse ${label.toLowerCase()} events near you. RSVP free, meet in public places, adults 18+.`,
    path: `/events/category/${encodeURIComponent(label)}`,
  });
}

export default async function EventCategoryPage({ params }: Props) {
  const { category } = await params;
  const label = canonicalCategoryLabel(category);

  let events: {
    slug: string;
    title: string;
    start_at: string;
    suburb: string;
    going_count: number;
  }[] = [];
  let total = 0;
  try {
    const countRows =
      await sql`SELECT COUNT(*)::int AS c FROM events WHERE status = 'published' AND category = ${label} AND start_at > NOW()`;
    total = countRows[0]?.c ?? 0;
    events = (await sql`
      SELECT e.slug, e.title, e.start_at, e.venue_text AS suburb,
        (SELECT COUNT(*)::int FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going' AND r.waitlisted = FALSE) AS going_count
      FROM events e WHERE e.status = 'published' AND e.category = ${label} AND e.start_at > NOW()
      ORDER BY e.start_at ASC LIMIT ${PAGE_SIZE}`) as typeof events;
  } catch {
    /* empty state below */
  }

  if (total === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{label} events</h1>
        <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          No upcoming {label.toLowerCase()} events yet. Sign up and create the first one.
        </p>
        <meta name="robots" content="noindex" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Events', path: '/events' },
          { name: label, path: `/events/category/${encodeURIComponent(label)}` },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{label} events</h1>
      <p className="mt-2 text-gray-700">
        {total} upcoming {label.toLowerCase()} event{total === 1 ? '' : 's'}.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {events.map((e) => (
          <Link
            key={e.slug}
            href={`/events/${e.slug}`}
            className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
          >
            <p className="font-bold text-[#0F6B5C]">{e.title}</p>
            <p className="mt-1 text-sm text-gray-600">
              {new Date(e.start_at).toLocaleString('en-AU', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
            <p className="mt-1 text-sm text-gray-600">{e.suburb}</p>
            <p className="mt-1 text-sm text-gray-600">{e.going_count} going</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
