import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

function csvEscape(v: unknown): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

/** CSV export of the attendee list — organiser only. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const eventRows = await sql`SELECT * FROM events WHERE slug = ${slug}`;
  if (!eventRows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  if (eventRows[0].organiser_id !== me.user.id)
    return Response.json({ error: 'Only the organiser can export' }, { status: 403 });

  const attendees = await sql`
    SELECT p.display_name, p.suburb, r.status, r.waitlisted, r.created_at
    FROM event_rsvps r JOIN profiles p ON p.id = r.user_id
    WHERE r.event_id = ${eventRows[0].id} ORDER BY r.created_at`;

  const headers = 'Name,Suburb,RSVP,Waitlisted,Created\n';
  const lines = attendees.map((a: Record<string, unknown>) =>
    [a.display_name, a.suburb, a.status, a.waitlisted ? 'yes' : 'no', a.created_at]
      .map(csvEscape)
      .join(',')
  );
  return new Response(headers + lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="attendees-${slug}.csv"`,
    },
  });
}
