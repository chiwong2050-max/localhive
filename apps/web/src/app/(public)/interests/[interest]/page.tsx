import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { pieSlug, pieSideUrl, pieOgUrl, getPieManifest } from '@/lib/pie';
import { PieSideImage } from '@/components/pie-side-image';
import { BreadcrumbJsonLd, CollectionPageJsonLd } from '@/components/json-ld';
import { INTERESTS, PAGE_SIZE } from '@/lib/constants';

export const revalidate = 300;

type Props = { params: Promise<{ interest: string }> };

export async function generateMetadata({ params }: Props) {
  const { interest } = await params;
  const label = decodeURIComponent(interest);

  // Canonicalize to the properly-cased interest name from the constants list.
  // This ensures Google selects one canonical URL and does not flag
  // "Duplicate without user-selected canonical" for case-variant paths.
  const canonicalInterest = INTERESTS.find(
    (i) => i.toLowerCase() === label.toLowerCase()
  );
  const canonicalLabel = canonicalInterest || label;

  const path = `/interests/${encodeURIComponent(canonicalInterest || label)}`;
  const slug = pieSlug(`/interests/${canonicalInterest || label}`);
  const manifest = await getPieManifest();
  const hasCard = Boolean(manifest && slug in manifest);
  return pageMetadata({
    title: `${canonicalLabel} groups and events | LocalHive`,
    description: `Find ${canonicalLabel.toLowerCase()} groups and events near you on LocalHive. Free to join, suburb-level privacy, adults 18+.`,
    path,
    ogImage: hasCard
      ? {
          url: pieOgUrl(slug),
          width: 1200,
          height: 630,
          alt: `${canonicalLabel} groups and events on LocalHive`,
        }
      : undefined,
  });
}

export default async function InterestPage({ params }: Props) {
  const { interest } = await params;
  const label = decodeURIComponent(interest);
  const path = `/interests/${encodeURIComponent(label)}`;

  // Server-rendered illustrated header image, only when its card exists.
  const slug = pieSlug(`/interests/${interest}`);
  const manifest = await getPieManifest();
  const card = manifest?.[slug];

  let groups: { slug: string; name: string; suburb: string; member_count: number }[] = [];
  let events: { slug: string; title: string; start_at: string; going_count: number }[] = [];
  let groupTotal = 0;
  let eventTotal = 0;
  try {
    const gCount =
      await sql`SELECT COUNT(*)::int AS c FROM groups WHERE visibility = 'public' AND category = ${label}`;
    groupTotal = gCount[0]?.c ?? 0;
    groups = (await sql`
      SELECT g.slug, g.name, g.suburb,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
      FROM groups g WHERE g.visibility = 'public' AND g.category = ${label}
      ORDER BY g.created_at DESC LIMIT ${PAGE_SIZE}`) as typeof groups;

    const eCount =
      await sql`SELECT COUNT(*)::int AS c FROM events WHERE status = 'published' AND category = ${label} AND start_at > NOW()`;
    eventTotal = eCount[0]?.c ?? 0;
    events = (await sql`
      SELECT e.slug, e.title, e.start_at,
        (SELECT COUNT(*)::int FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going' AND r.waitlisted = FALSE) AS going_count
      FROM events e WHERE e.status = 'published' AND e.category = ${label} AND e.start_at > NOW()
      ORDER BY e.start_at ASC LIMIT ${PAGE_SIZE}`) as typeof events;
  } catch {
    /* empty state below */
  }

  const empty = groupTotal === 0 && eventTotal === 0;

  const listedItems = [
    ...groups.map((g) => ({ name: g.name, path: `/groups/${g.slug}` })),
    ...events.map((e) => ({ name: e.title, path: `/events/${e.slug}` })),
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: label, path },
        ]}
      />
      <CollectionPageJsonLd
        name={`${label} groups and events`}
        description={`Find ${label.toLowerCase()} groups and events near you on LocalHive. Free to join, suburb-level privacy, adults 18+.`}
        path={path}
        items={listedItems}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{label} near you</h1>
      {card && (
        <PieSideImage
          src={pieSideUrl(slug)}
          alt={card.alt || `${label} - illustrated header image`}
        />
      )}
      <p className="mt-2 text-gray-700">
        {groupTotal} {label.toLowerCase()} group{groupTotal === 1 ? '' : 's'} and {eventTotal}{' '}
        upcoming {label.toLowerCase()} event{eventTotal === 1 ? '' : 's'}.
      </p>

      <p className="mt-2 text-gray-700">
        Meeting people who share your interest in {label.toLowerCase()} starts close to home. Join
        a nearby group or event, chat in the app first, then meet in a public place such as a
        café, park or library. Tell a friend where you are going, and never send money to someone
        you met online - read the{' '}
        <Link
          href="/safety"
          className="font-semibold text-[#0F6B5C] underline-offset-2 hover:underline"
        >
          Safety Centre
        </Link>{' '}
        before you meet in person.
      </p>

      {empty && (
        <>
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
            Nothing listed for {label.toLowerCase()} yet. Sign up and start something — it is free.
          </p>
          <meta name="robots" content="noindex" />
        </>
      )}

      {groupTotal > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-[#0F6B5C]">
            {label} groups ({groupTotal})
          </h2>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/groups/${g.slug}`}
                  className="block rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
                >
                  <p className="font-bold text-[#0F6B5C]">{g.name}</p>
                  <p className="mt-1 text-sm text-gray-600">{g.suburb}</p>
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
            Upcoming {label.toLowerCase()} events ({eventTotal})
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

      <section aria-labelledby="explore-interests" className="mt-8 border-t border-[#eee2c8] pt-6">
        <h2 id="explore-interests" className="text-lg font-bold text-[#0F6B5C]">
          Explore other interests
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {INTERESTS.filter((i) => i.toLowerCase() !== label.toLowerCase()).map((i) => (
            <li key={i}>
              <Link
                href={`/interests/${encodeURIComponent(i)}`}
                className="inline-block rounded-full border border-[#eee2c8] px-3 py-1.5 text-sm font-semibold text-[#0F6B5C] hover:border-[#F7B32B]"
              >
                {i}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
