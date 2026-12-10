import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const eventRows = await sql`SELECT * FROM events WHERE slug = ${slug}`;
  if (!eventRows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const event = eventRows[0];
  const isOrganiser = event.organiser_id === me.user.id;

  const attendees = await sql`
    SELECT p.id, p.display_name, p.suburb, r.status, r.waitlisted, r.created_at
    FROM event_rsvps r JOIN profiles p ON p.id = r.user_id
    WHERE r.event_id = ${event.id} ORDER BY r.created_at`;

  const checklist =
    (await sql`SELECT * FROM event_checklists WHERE event_id = ${event.id}`)[0] ?? null;
  const broadcasts =
    await sql`SELECT body, created_at FROM organiser_broadcasts WHERE event_id = ${event.id} ORDER BY created_at DESC LIMIT 10`;

  return Response.json({
    isOrganiser,
    event: {
      slug: event.slug,
      title: event.title,
      start_at: event.start_at,
      capacity: event.capacity,
    },
    attendees,
    checklist,
    broadcasts,
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const eventRows = await sql`SELECT * FROM events WHERE slug = ${slug}`;
  if (!eventRows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const event = eventRows[0];
  if (event.organiser_id !== me.user.id)
    return Response.json({ error: 'Only the organiser can do this' }, { status: 403 });

  const b = await request.json();

  if (b.action === 'save-checklist') {
    await sql`
      INSERT INTO event_checklists (event_id, public_place, time_note, accessibility, contact_plan, weather_backup)
      VALUES (${event.id}, ${String(b.public_place || '').slice(0, 500)}, ${String(b.time_note || '').slice(0, 500)}, ${String(b.accessibility || '').slice(0, 500)}, ${String(b.contact_plan || '').slice(0, 500)}, ${String(b.weather_backup || '').slice(0, 500)})
      ON CONFLICT (event_id) DO UPDATE SET
        public_place = EXCLUDED.public_place, time_note = EXCLUDED.time_note,
        accessibility = EXCLUDED.accessibility, contact_plan = EXCLUDED.contact_plan,
        weather_backup = EXCLUDED.weather_backup, updated_at = NOW()`;
    return Response.json({ ok: true });
  }

  if (b.action === 'message-all') {
    // Gentle rate limit: 5 broadcasts per hour per organiser
    const recent =
      await sql`SELECT COUNT(*)::int AS c FROM organiser_broadcasts WHERE sender_id = ${me.user.id} AND created_at > NOW() - interval '1 hour'`;
    if ((recent[0]?.c ?? 0) >= 5) {
      return Response.json(
        { error: 'You have sent a few messages recently. Please wait a little while.' },
        { status: 429 }
      );
    }
    const body = String(b.body || '')
      .trim()
      .slice(0, 1000);
    if (!body) return Response.json({ error: 'Message is empty' }, { status: 400 });
    await sql`INSERT INTO organiser_broadcasts (event_id, sender_id, body) VALUES (${event.id}, ${me.user.id}, ${body})`;
    const attendees =
      await sql`SELECT user_id FROM event_rsvps WHERE event_id = ${event.id} AND user_id <> ${me.user.id}`;
    for (const a of attendees) {
      await sql`INSERT INTO notifications (user_id, body, link, type) VALUES (${a.user_id}, ${'Message from organiser of ' + event.title + ': ' + body.slice(0, 80)}, ${'/events/' + event.slug}, 'event_changed')`;
    }
    return Response.json({ ok: true, sent: attendees.length });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
