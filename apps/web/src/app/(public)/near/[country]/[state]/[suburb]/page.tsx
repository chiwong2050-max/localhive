import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { PAGE_SIZE } from '@/lib/constants';

export const revalidate = 300;

type Props = { params: Promise<{ country: string; state: string; suburb: string }> };

export async function generateMetadata({ params }: Props) {
  const { country, state, suburb } = await params;
  const c = decodeURIComponent(country);
  const s = decodeURIComponent(state);
  const sub = decodeURIComponent(suburb);
  return pageMetadata({
    title: `Groups and events near ${sub} | LocalHive`,
    description: `Public groups and upcoming events near ${sub}, ${s}, ${c}. Free to join, suburb-level privacy, adults 18+.`,
    path: `/near/${encodeURIComponent(c.toLowerCase())}/${encodeURIComponent(s.toLowerCase())}/${encodeURIComponent(sub.toLowerCase())}`,
  });
}

export default async function AreaPage({ params }: Props) {
  const { country, state, suburb } = await params;
  const c = decodeURIComponent(country);
  const s = decodeURIComponent(state);
  const sub = decodeURIComponent(suburb);
  const cPath = encodeURIComponent(c.toLowerCase());
  const sPath = encodeURIComponent(s.toLowerCase());
  const subPath = encodeURIComponent(sub.toLowerCase());

  let groups: { slug: string; name: string; member_count: number }[] = [];
  let events: { slug: string; title: string; start_at: string; going_count: number }[] = [];
  let groupTotal = 0;
  let eventTotal = 0;
  try {
    const gCount =
      await sql`SELECT COUNT(*)::int AS c FROM groups WHERE visibility = 'public' AND lower(suburb) = lower(${sub})`;
    groupTotal = gCount[0]?.c ?? 0;
    groups = (await sql`
      SELECT g.slug, g.name,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
      FROM groups g WHERE g.visibility = 'public' AND lower(suburb) = lower(${sub})
      ORDER BY g.created_at DESC LIMIT ${PAGE_SIZE}`) as typeof groups;

    const eCount =
      await sql`SELECT COUNT(*)::int AS c FROM events WHERE status = 'published' AND start_at > NOW() AND lower(venue_text) LIKE ${'%' + sub + '%'}`;
    eventTotal = eCount[0]?.c ?? 0;
    events = (await sql`
      SELECT e.slug, e.title, e.start_at,
        (SELECT COUNT(*)::int FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going' AND r.waitlisted = FALSE) AS going_count
      FROM events e WHERE e.status = 'published' AND e.start_at > NOW() AND lower(venue_text) LIKE ${'%' + sub + '%'}
      ORDER BY e.start_at ASC LIMIT ${PAGE_SIZE}`) as typeof events;
  } catch {
    /* empty state below */
  }

  const empty = groupTotal === 0 && eventTotal === 0;

  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: c, path: `/near/${cPath}` },
          { name: s, path: `/near/${cPath}/${sPath}` },
          { name: sub, path: `/near/${cPath}/${sPath}/${subPath}` },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">Groups and events near {sub}</h1>
      <p className="mt-2 text-gray-700">
        {sub}, {s}, {c} — {groupTotal} public group{groupTotal === 1 ? '' : 's'} and {eventTotal}{' '}
        upcoming event{eventTotal === 1 ? '' : 's'}.
      </p>

      {empty && (
        <>
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
            Nothing listed near {sub} yet. Sign up and start the first group or event — it is free.
          </p>
          <meta name="robots" content="noindex" />
        </>
      )}

      {groupTotal > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">
            Groups near {sub} ({groupTotal})
          </h2>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/groups/${g.slug}`}
                  className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
                >
                  <p className="font-bold text-[#0F6B5C]">{g.name}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {g.member_count} member{g.member_count === 1 ? '' : 's'}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {eventTotal > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">
            Upcoming events near {sub} ({eventTotal})
          </h2>
          <ul className="mt-2 flex flex-col gap-3">
            {events.map((e) => (
              <li key={e.slug}>
                <Link
                  href={`/events/${e.slug}`}
                  className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
                >
                  <p className="font-bold text-[#0F6B5C]">{e.title}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {new Date(e.start_at).toLocaleString('en-AU', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">{e.going_count} going</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
