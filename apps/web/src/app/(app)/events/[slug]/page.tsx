import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { EventDetail } from '@/components/event-detail';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

type EventShape = {
  title: string;
  description: string;
  start_at: string;
  end_at: string | null;
  venue_text: string;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  try {
    const rows =
      await sql`SELECT title, description, start_at, venue_text, category FROM events WHERE slug = ${slug} AND status = 'published' LIMIT 1`;
    if (rows[0]) {
      const e = rows[0] as {
        title: string;
        description: string;
        start_at: string;
        venue_text: string;
        category: string;
      };
      const when = new Date(e.start_at).toLocaleDateString('en-AU', { dateStyle: 'medium' });
      return pageMetadata({
        title: `${e.title} — ${when} | LocalHive`,
        description: e.description
          ? `${e.title}: ${e.description}`.slice(0, 150)
          : `${e.title} on ${when} in ${e.venue_text || 'your area'}. Free, adults 18+, meet in public places.`,
        path: `/events/${slug}`,
      });
    }
  } catch {
    /* fall through */
  }
  return pageMetadata({
    title: 'Event | LocalHive',
    description: 'A small local event on LocalHive — free, adults 18+, meet in public places.',
    path: `/events/${slug}`,
  });
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  let event: EventShape | null = null;
  try {
    const rows =
      await sql`SELECT title, description, start_at, end_at, venue_text FROM events WHERE slug = ${slug} AND status = 'published' LIMIT 1`;
    event = (rows[0] as EventShape | undefined) ?? null;
  } catch {
    /* not found */
  }

  return (
    <>
      {event && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Event',
                name: event.title,
                description: event.description,
                startDate: event.start_at,
                endDate: event.end_at,
                eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                location: {
                  '@type': 'Place',
                  name: event.venue_text || 'Suburb level only',
                  address: { '@type': 'PostalAddress', addressLocality: event.venue_text },
                },
              }),
            }}
          />
          <BreadcrumbJsonLd
            items={[
              { name: 'Home', path: '/' },
              { name: 'Events', path: '/events' },
              { name: event.title, path: `/events/${slug}` },
            ]}
          />
        </>
      )}
      <EventDetail />
    </>
  );
}
