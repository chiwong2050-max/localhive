import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';

export const NOTIFICATION_TYPES = [
  'connection_request',
  'connection_accepted',
  'new_message',
  'event_rsvp',
  'event_changed',
  'group_join',
  'report_outcome',
] as const;

export async function GET(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const rows = await sql`
    SELECT n.id, n.type, n.body, n.link, n.read_at, n.created_at
    FROM notifications n
    LEFT JOIN notification_prefs np ON np.user_id = n.user_id AND np.type = n.type
    WHERE n.user_id = ${me.user.id} AND (np.enabled IS NULL OR np.enabled = TRUE)
    ORDER BY n.created_at DESC
    LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`;

  const unread =
    await sql`SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = ${me.user.id} AND read_at IS NULL`;
  const total =
    await sql`SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = ${me.user.id}`;

  const prefs =
    await sql`SELECT type, enabled FROM notification_prefs WHERE user_id = ${me.user.id}`;

  return Response.json({
    notifications: rows,
    unread: unread[0]?.c ?? 0,
    total: total[0]?.c ?? 0,
    page,
    pageSize: PAGE_SIZE,
    prefs,
  });
}

/** Mark all as read. */
export async function POST() {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  await sql`UPDATE notifications SET read_at = NOW() WHERE user_id = ${me.user.id} AND read_at IS NULL`;
  return Response.json({ ok: true });
}

/** Update notification type preferences. */
export async function PATCH(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { type, enabled } = await request.json();
  if (!NOTIFICATION_TYPES.includes(type))
    return Response.json({ error: 'Invalid type' }, { status: 400 });
  await sql`
    INSERT INTO notification_prefs (user_id, type, enabled) VALUES (${me.user.id}, ${type}, ${enabled === true})
    ON CONFLICT (user_id, type) DO UPDATE SET enabled = ${enabled === true}`;
  return Response.json({ ok: true });
}
