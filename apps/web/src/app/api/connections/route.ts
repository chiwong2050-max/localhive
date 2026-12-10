import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

export async function GET() {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const rows = await sql`
    SELECT c.id, c.status, c.requester_id, c.receiver_id, c.note, c.created_at,
      CASE WHEN c.requester_id = ${me.user.id} THEN p2.display_name ELSE p1.display_name END AS other_name,
      CASE WHEN c.requester_id = ${me.user.id} THEN p2.suburb ELSE p1.suburb END AS other_suburb,
      CASE WHEN c.requester_id = ${me.user.id} THEN c.receiver_id ELSE c.requester_id END AS other_id
    FROM connections c
    JOIN profiles p1 ON p1.id = c.requester_id
    JOIN profiles p2 ON p2.id = c.receiver_id
    WHERE c.requester_id = ${me.user.id} OR c.receiver_id = ${me.user.id}
    ORDER BY c.created_at DESC`;
  return Response.json({ connections: rows });
}

export async function POST(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { userId, note } = await request.json();
  if (!userId || userId === me.user.id)
    return Response.json({ error: 'Invalid user' }, { status: 400 });

  const blocked =
    await sql`SELECT 1 FROM blocks WHERE (blocker_id = ${userId} AND blocked_id = ${me.user.id}) OR (blocker_id = ${me.user.id} AND blocked_id = ${userId})`;
  if (blocked.length) return Response.json({ error: 'Not available' }, { status: 403 });

  const noteText = String(note || '')
    .trim()
    .slice(0, 200);

  const existing =
    await sql`SELECT * FROM connections WHERE (requester_id = ${me.user.id} AND receiver_id = ${userId}) OR (requester_id = ${userId} AND receiver_id = ${me.user.id})`;
  if (existing[0]) {
    if (existing[0].status === 'declined' && existing[0].receiver_id === me.user.id) {
      await sql`UPDATE connections SET status = 'accepted' WHERE id = ${existing[0].id}`;
      return Response.json({ ok: true, status: 'accepted' });
    }
    return Response.json({ ok: true, status: existing[0].status });
  }
  await sql`INSERT INTO connections (requester_id, receiver_id, status, note) VALUES (${me.user.id}, ${userId}, 'pending', ${noteText})`;
  await sql`INSERT INTO notifications (user_id, body, link) VALUES (${userId}, ${me.profile.display_name + ' sent you a connection request.'}, '/connections')`;
  return Response.json({ ok: true, status: 'pending' });
}

export async function PATCH(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { connectionId, status } = await request.json();
  if (!['accepted', 'declined'].includes(status))
    return Response.json({ error: 'Invalid status' }, { status: 400 });
  const rows =
    await sql`SELECT * FROM connections WHERE id = ${connectionId} AND receiver_id = ${me.user.id}`;
  if (!rows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  await sql`UPDATE connections SET status = ${status} WHERE id = ${connectionId}`;
  if (status === 'accepted') {
    await sql`INSERT INTO notifications (user_id, body, link) VALUES (${rows[0].requester_id}, ${me.profile.display_name + ' accepted your connection request.'}, '/connections')`;
  }
  return Response.json({ ok: true });
}

/** End a connection (either side). Messages stay but no new ones can be sent. */
export async function DELETE(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const otherId = searchParams.get('with');
  if (!otherId) return Response.json({ error: 'Missing user' }, { status: 400 });
  await sql`DELETE FROM connections WHERE (requester_id = ${me.user.id} AND receiver_id = ${otherId}) OR (requester_id = ${otherId} AND receiver_id = ${me.user.id})`;
  return Response.json({ ok: true });
}
