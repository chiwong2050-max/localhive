import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

/** Request a profile review ("Reviewed" badge) or an Organisation label. */
export async function POST(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const kind = b.kind === 'organisation' ? 'organisation' : 'profile';
  const note = String(b.note || '')
    .trim()
    .slice(0, 500);

  // One pending request at a time per kind
  const existing =
    await sql`SELECT 1 FROM review_requests WHERE user_id = ${me.user.id} AND kind = ${kind} AND status = 'pending'`;
  if (existing.length)
    return Response.json({ error: 'You already have a review pending.' }, { status: 400 });

  await sql`INSERT INTO review_requests (user_id, kind, note) VALUES (${me.user.id}, ${kind}, ${note})`;
  return Response.json({ ok: true });
}

export async function GET() {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const rows =
    await sql`SELECT kind, status, created_at FROM review_requests WHERE user_id = ${me.user.id} ORDER BY created_at DESC LIMIT 5`;
  return Response.json({ requests: rows });
}
