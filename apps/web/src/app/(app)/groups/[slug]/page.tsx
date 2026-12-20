import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { getSessionUser } from '@/lib/server';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { GroupDetail, type GroupDetailData } from '@/components/group-detail';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

type GroupRow = {
  id: number;
  slug: string;
  name: string;
  description: string;
  suburb: string;
  category: string;
  visibility: string;
  owner_id: string;
  owner_name: string;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  try {
    const rows =
      await sql`SELECT name, description, suburb, category FROM groups WHERE slug = ${slug} AND visibility = 'public' LIMIT 1`;
    if (rows[0]) {
      const g = rows[0] as { name: string; description: string; suburb: string; category: string };
      return pageMetadata({
        title: `${g.name} — ${g.suburb} | LocalHive`,
        description: g.description
          ? `${g.name}: ${g.description}`.slice(0, 150)
          : `${g.name} is a ${g.category || 'local interest'} group in ${g.suburb}. Free to join, suburb-level privacy.`,
        path: `/groups/${slug}`,
      });
    }
  } catch {
    /* fall through */
  }
  return pageMetadata({
    title: 'Group | LocalHive',
    description: 'A local interest group on LocalHive — free to join, suburb-level privacy.',
    path: `/groups/${slug}`,
  });
}

export default async function GroupPage({ params }: Props) {
  const { slug } = await params;
  let group: GroupRow | null = null;
  try {
    const rows =
      await sql`SELECT g.id, g.slug, g.name, g.description, g.suburb, g.category, g.visibility, g.owner_id, p.display_name AS owner_name
        FROM groups g JOIN profiles p ON p.id = g.owner_id WHERE g.slug = ${slug} LIMIT 1`;
    group = (rows[0] as GroupRow | undefined) ?? null;
  } catch {
    /* not found */
  }

  if (!group) notFound();

  const user = await getSessionUser();

  // Private groups stay hidden from everyone except their owner and members.
  if (group.visibility !== 'public') {
    let canView = user?.id === group.owner_id;
    if (!canView && user) {
      const member =
        await sql`SELECT 1 FROM group_members WHERE group_id = ${group.id} AND user_id = ${user.id} LIMIT 1`;
      canView = member.length > 0;
    }
    if (!canView) notFound();
    return <GroupDetail />;
  }

  const events = (
    await sql`SELECT e.slug, e.title, e.start_at, e.venue_text FROM events e
      WHERE e.group_id = ${group.id} AND e.status = 'published' AND e.start_at > NOW()
      ORDER BY e.start_at LIMIT 20`
  ).map((e) => ({
    slug: String(e.slug),
    title: String(e.title),
    start_at: new Date(e.start_at as string | Date).toISOString(),
    venue_text: String(e.venue_text ?? ''),
  }));

  let isMember = false;
  let isOwner = false;
  let myRole: string | null = null;
  if (user) {
    isOwner = user.id === group.owner_id;
    const membership =
      await sql`SELECT role FROM group_members WHERE group_id = ${group.id} AND user_id = ${user.id} LIMIT 1`;
    if (membership[0]) {
      isMember = true;
      myRole = String(membership[0].role);
    }
  }

  const initialData: GroupDetailData = {
    group: {
      slug: group.slug,
      name: group.name,
      description: group.description,
      category: group.category,
      suburb: group.suburb,
      visibility: group.visibility,
      owner_name: group.owner_name,
    },
    events,
    isMember,
    isOwner,
    myRole,
    publicView: !user,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: group.name,
            description: group.description,
            address: { '@type': 'PostalAddress', addressLocality: group.suburb },
          }),
        }}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Groups', path: '/groups' },
          { name: group.name, path: `/groups/${slug}` },
        ]}
      />
      <GroupDetail initialData={initialData} />
    </>
  );
}
