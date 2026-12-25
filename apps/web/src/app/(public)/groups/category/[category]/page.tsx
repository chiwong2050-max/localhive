import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { PAGE_SIZE, GROUP_CATEGORIES } from '@/lib/constants';

export const revalidate = 300;

type Props = { params: Promise<{ category: string }> };

function canonicalCategoryLabel(raw: string): string {
  const label = decodeURIComponent(raw);
  return GROUP_CATEGORIES.find((i) => i.toLowerCase() === label.toLowerCase()) || label;
}

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const label = canonicalCategoryLabel(category);

  return pageMetadata({
    title: `${label} groups near you | LocalHive`,
    description: `Browse ${label.toLowerCase()} groups near you. Free to join, suburb-level privacy, adults 18+.`,
    path: `/groups/category/${encodeURIComponent(label)}`,
  });
}

export default async function GroupCategoryPage({ params }: Props) {
  const { category } = await params;
  const label = canonicalCategoryLabel(category);

  let groups: { slug: string; name: string; suburb: string; member_count: number }[] = [];
  let total = 0;
  try {
    const countRows =
      await sql`SELECT COUNT(*)::int AS c FROM groups WHERE visibility = 'public' AND category = ${label}`;
    total = countRows[0]?.c ?? 0;
    groups = (await sql`
      SELECT g.slug, g.name, g.suburb,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
      FROM groups g WHERE g.visibility = 'public' AND g.category = ${label}
      ORDER BY g.created_at DESC LIMIT ${PAGE_SIZE}`) as typeof groups;
  } catch {
    /* empty state below */
  }

  if (total === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{label} groups</h1>
        <p className="mt-3 rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          No {label.toLowerCase()} groups yet. Sign up and start the first one — it is free.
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
          { name: 'Groups', path: '/groups' },
          { name: label, path: `/groups/category/${encodeURIComponent(label)}` },
        ]}
      />
      <h1 className="text-2xl font-extrabold text-[#0F6B5C]">{label} groups</h1>
      <p className="mt-2 text-gray-700">
        {total} {label.toLowerCase()} group{total === 1 ? '' : 's'} near you.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <Link
            key={g.slug}
            href={`/groups/${g.slug}`}
            className="rounded-xl border border-[#eee2c8] p-4 hover:border-[#F7B32B]"
          >
            <p className="font-bold text-[#0F6B5C]">{g.name}</p>
            <p className="mt-1 text-sm text-gray-600">{g.suburb}</p>
            <p className="mt-1 text-sm text-gray-600">
              {g.member_count} member{g.member_count === 1 ? '' : 's'}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
