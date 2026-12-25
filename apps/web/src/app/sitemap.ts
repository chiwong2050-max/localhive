import type { MetadataRoute } from 'next';
import sql from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/seo';
import { INTERESTS } from '@/lib/constants';

const SITEMAP_URL_LIMIT = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/groups`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/events`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/safety`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/guidelines`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  try {
    const groupCategories =
      await sql`SELECT DISTINCT category FROM groups WHERE visibility = 'public' AND category IS NOT NULL`;
    const eventCategories =
      await sql`SELECT DISTINCT category FROM events WHERE status = 'published' AND start_at > NOW() AND category IS NOT NULL`;
    const activeInterests = new Set(
      [...groupCategories, ...eventCategories]
        .map((row) => String(row.category ?? ''))
        .filter(Boolean)
    );

    // Interest pages without any public groups or upcoming events are noindex,
    // so only list the ones that actually have content.
    const interestUrls: MetadataRoute.Sitemap = INTERESTS.filter((i) =>
      activeInterests.has(i)
    ).map((i) => ({
      url: `${SITE_URL}/interests/${encodeURIComponent(i)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }));

    const groups =
      await sql`SELECT slug, created_at FROM groups WHERE visibility = 'public' ORDER BY created_at DESC LIMIT 2000`;
    const events =
      await sql`SELECT slug, created_at FROM events WHERE status = 'published' ORDER BY created_at DESC LIMIT 2000`;

    const groupUrls: MetadataRoute.Sitemap = groups.map((g) => ({
      url: `${SITE_URL}/groups/${g.slug}`,
      lastModified: g.created_at,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
    const eventUrls: MetadataRoute.Sitemap = events.map((e) => ({
      url: `${SITE_URL}/events/${e.slug}`,
      lastModified: e.created_at,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

    return [...staticPages, ...interestUrls, ...groupUrls, ...eventUrls].slice(
      0,
      SITEMAP_URL_LIMIT
    );
  } catch {
    return staticPages.slice(0, SITEMAP_URL_LIMIT);
  }
}
