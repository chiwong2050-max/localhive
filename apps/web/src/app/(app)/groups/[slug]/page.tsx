import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { GroupDetail } from '@/components/group-detail';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

type GroupShape = { name: string; description: string; suburb: string; category: string };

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
  let group: GroupShape | null = null;
  try {
    const rows =
      await sql`SELECT name, description, suburb, category FROM groups WHERE slug = ${slug} AND visibility = 'public' LIMIT 1`;
    group = (rows[0] as GroupShape | undefined) ?? null;
  } catch {
    /* not found */
  }

  return (
    <>
      {group && (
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
        </>
      )}
      <GroupDetail />
    </>
  );
}
