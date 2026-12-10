import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await sql`
    SELECT e.*, p.display_name AS organiser_name, g.name AS group_name, g.slug AS group_slug
    FROM events e JOIN profiles p ON p.id = e.organiser_id LEFT JOIN groups g ON g.id = e.group_id
    WHERE e.slug = ${slug} AND e.status <> 'hidden'`;
  if (!rows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const event = rows[0];

  const going =
    await sql`SELECT COUNT(*)::int AS c FROM event_rsvps WHERE event_id = ${event.id} AND status = 'going' AND waitlisted = FALSE`;
  const maybe =
    await sql`SELECT COUNT(*)::int AS c FROM event_rsvps WHERE event_id = ${event.id} AND status = 'going' AND waitlisted = TRUE`;
  const me = await getFullUser();
  const myRsvpRow = me
    ? (
        await sql`SELECT status, waitlisted FROM event_rsvps WHERE event_id = ${event.id} AND user_id = ${me.user.id}`
      )[0]
    : null;

  const isOrganiser = me?.user.id === event.organiser_id;
  const isFull = event.capacity ? (going[0]?.c ?? 0) >= event.capacity : false;

  // Venue name is only shown to the organiser and to RSVPed members
  const showVenueName =
    isOrganiser || (myRsvpRow && myRsvpRow.status === 'going' && !myRsvpRow.waitlisted);

  return Response.json({
    event: {
      ...event,
      venue_name: showVenueName ? event.venue_name : '',
    },
    goingCount: going[0]?.c ?? 0,
    waitlistCount: maybe[0]?.c ?? 0,
    myRsvp: myRsvpRow?.status ?? null,
    myWaitlisted: myRsvpRow?.waitlisted ?? false,
    isOrganiser,
    isFull,
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const rows = await sql`SELECT * FROM events WHERE slug = ${slug}`;
  if (!rows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const event = rows[0];

  const b = await request.json();

  // Cancel by the organiser — notifies attendees inside the app
  if (b.action === 'cancel') {
    if (me.user.id !== event.organiser_id)
      return Response.json({ error: 'Only the organiser can cancel' }, { status: 403 });
    await sql`UPDATE events SET status = 'cancelled', cancelled_at = NOW() WHERE id = ${event.id}`;
    const attendees = await sql`SELECT user_id FROM event_rsvps WHERE event_id = ${event.id}`;
    for (const a of attendees) {
      await sql`INSERT INTO notifications (user_id, body, link, type) VALUES (${a.user_id}, ${'Event cancelled: ' + event.title}, ${'/events/' + event.slug}, 'event_changed')`;
    }
    return Response.json({ ok: true, cancelled: true });
  }

  const { status } = b;
  if (!['going', 'maybe', 'no'].includes(status))
    return Response.json({ error: 'Invalid RSVP' }, { status: 400 });

  if (status === 'no') {
    await sql`DELETE FROM event_rsvps WHERE event_id = ${event.id} AND user_id = ${me.user.id}`;
    return Response.json({ ok: true, status });
  }

  // Waitlist handling when the event is full
  let waitlisted = false;
  if (status === 'going' && event.capacity) {
    const c =
      await sql`SELECT COUNT(*)::int AS c FROM event_rsvps WHERE event_id = ${event.id} AND status = 'going' AND waitlisted = FALSE`;
    const already =
      await sql`SELECT 1 FROM event_rsvps WHERE event_id = ${event.id} AND user_id = ${me.user.id} AND status = 'going' AND waitlisted = FALSE`;
    if (!already.length && c[0].c >= event.capacity) {
      waitlisted = true;
    }
  }

  await sql`
    INSERT INTO event_rsvps (event_id, user_id, status, waitlisted) VALUES (${event.id}, ${me.user.id}, ${status}, ${waitlisted})
    ON CONFLICT (event_id, user_id) DO UPDATE SET status = ${status}, waitlisted = ${waitlisted}`;

  // Notify the organiser of a new RSVP
  if (event.organiser_id !== me.user.id) {
    await sql`INSERT INTO notifications (user_id, body, link, type) VALUES (${event.organiser_id}, ${me.profile.display_name + ' RSVPed ' + status + ' to ' + event.title}, ${'/events/' + event.slug}, 'event_rsvp')`;
  }

  return Response.json({ ok: true, status, waitlisted });
}
