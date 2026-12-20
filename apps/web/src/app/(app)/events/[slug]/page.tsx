import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import { pageMetadata } from '@/lib/seo';
import { getSessionUser } from '@/lib/server';
import { BreadcrumbJsonLd } from '@/components/json-ld';
import { EventDetail, type EventDetailData } from '@/components/event-detail';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

type EventRow = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  start_at: string | Date;
  end_at: string | Date | null;
  venue_text: string | null;
  venue_name: string | null;
  category: string | null;
  capacity: number | null;
  status: string;
  organiser_id: string;
  organiser_name: string;
  group_name: string | null;
  group_slug: string | null;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  try {
    const rows =
      await sql`SELECT title, description, start_at, venue_text, category FROM events WHERE slug = ${slug} AND status <> 'hidden' LIMIT 1`;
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
  let event: EventRow | null = null;
  try {
    const rows = await sql`
      SELECT e.*, p.display_name AS organiser_name, g.name AS group_name, g.slug AS group_slug
      FROM events e JOIN profiles p ON p.id = e.organiser_id LEFT JOIN groups g ON g.id = e.group_id
      WHERE e.slug = ${slug} AND e.status <> 'hidden' LIMIT 1`;
    event = (rows[0] as EventRow | undefined) ?? null;
  } catch {
    /* not found */
  }

  if (!event) notFound();

  const going =
    await sql`SELECT COUNT(*)::int AS c FROM event_rsvps WHERE event_id = ${event.id} AND status = 'going' AND waitlisted = FALSE`;
  const waitlist =
    await sql`SELECT COUNT(*)::int AS c FROM event_rsvps WHERE event_id = ${event.id} AND status = 'going' AND waitlisted = TRUE`;
  const goingCount = Number(going[0]?.c ?? 0);
  const waitlistCount = Number(waitlist[0]?.c ?? 0);

  const user = await getSessionUser();
  const myRsvpRow = user
    ? (
        await sql`SELECT status, waitlisted FROM event_rsvps WHERE event_id = ${event.id} AND user_id = ${user.id} LIMIT 1`
      )[0]
    : null;
  const myRsvp = myRsvpRow ? String(myRsvpRow.status) : null;
  const myWaitlisted = Boolean(myRsvpRow?.waitlisted);
  const isOrganiser = user?.id === event.organiser_id;
  const isFull = event.capacity ? goingCount >= event.capacity : false;
  // Venue name is only shown to the organiser and to RSVPed members.
  const showVenueName = isOrganiser || (myRsvp === 'going' && !myWaitlisted);

  const initialData: EventDetailData = {
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      description: event.description ?? '',
      start_at: new Date(event.start_at).toISOString(),
      end_at: event.end_at ? new Date(event.end_at).toISOString() : null,
      venue_text: event.venue_text ?? '',
      venue_name: showVenueName ? (event.venue_name ?? '') : '',
      category: event.category ?? '',
      organiser_name: event.organiser_name,
      group_name: event.group_name,
      group_slug: event.group_slug,
      capacity: event.capacity,
      status: event.status,
    },
    goingCount,
    waitlistCount,
    myRsvp,
    myWaitlisted,
    isOrganiser,
    isFull,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Event',
            name: event.title,
            description: event.description,
            startDate: initialData.event.start_at,
            endDate: initialData.event.end_at,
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
      <EventDetail initialData={initialData} />
    </>
  );
}
