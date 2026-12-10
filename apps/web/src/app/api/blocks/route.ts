import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

export async function POST(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { blockedId } = await request.json();
  if (!blockedId || blockedId === me.user.id)
    return Response.json({ error: 'Invalid user' }, { status: 400 });
  await sql`INSERT INTO blocks (blocker_id, blocked_id) VALUES (${me.user.id}, ${blockedId}) ON CONFLICT DO NOTHING`;
  // Remove any existing connection so messaging stops
  await sql`DELETE FROM connections WHERE (requester_id = ${me.user.id} AND receiver_id = ${blockedId}) OR (requester_id = ${blockedId} AND receiver_id = ${me.user.id})`;
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const blockedId = searchParams.get('with');
  if (!blockedId) return Response.json({ error: 'Missing user' }, { status: 400 });
  await sql`DELETE FROM blocks WHERE blocker_id = ${me.user.id} AND blocked_id = ${blockedId}`;
  return Response.json({ ok: true });
}
