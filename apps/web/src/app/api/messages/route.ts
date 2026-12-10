import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { maskProfanity, hasProfanity } from '@/lib/moderation';
import { MESSAGES_ENABLED } from '@/lib/features';

const MESSAGE_MAX = 1000;
/** Gentle rate limit: max 30 messages per 10 minutes per sender. */
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MIN = 10;

/** Simple link detector for first-message holding. */
function hasLink(text: string): boolean {
  return /https?:\/\/|www\.|\.(com|net|org|io|co|au|nz|uk|us)\b/i.test(text);
}

async function assertConnected(a: string, b: string) {
  const rows =
    await sql`SELECT 1 FROM connections WHERE status = 'accepted' AND ((requester_id = ${a} AND receiver_id = ${b}) OR (requester_id = ${b} AND receiver_id = ${a}))`;
  return rows.length > 0;
}

export async function GET(request: Request) {
  if (!MESSAGES_ENABLED)
    return Response.json({ error: 'Messages are turned off' }, { status: 404 });
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const withUser = searchParams.get('with');

  if (withUser) {
    if (!(await assertConnected(me.user.id, withUser)))
      return Response.json({ error: 'Not connected' }, { status: 403 });
    const rows = await sql`
      SELECT m.id, m.sender_id, m.body, m.created_at, m.held_for_review, p.display_name AS sender_name
      FROM messages m JOIN profiles p ON p.id = m.sender_id
      WHERE (m.sender_id = ${me.user.id} AND m.receiver_id = ${withUser}) OR (m.sender_id = ${withUser} AND m.receiver_id = ${me.user.id})
      ORDER BY m.created_at ASC LIMIT 200`;
    await sql`UPDATE messages SET read_at = NOW() WHERE sender_id = ${withUser} AND receiver_id = ${me.user.id} AND read_at IS NULL`;
    return Response.json({ messages: rows });
  }

  // Thread list
  const rows = await sql`
    SELECT other_id, other_name, other_suburb, last_body, last_at, unread FROM (
      SELECT DISTINCT ON (other_id) *
      FROM (
        SELECT CASE WHEN m.sender_id = ${me.user.id} THEN m.receiver_id ELSE m.sender_id END AS other_id,
          p.display_name AS other_name, p.suburb AS other_suburb, m.body AS last_body, m.created_at AS last_at,
          (SELECT COUNT(*)::int FROM messages u WHERE u.sender_id = m.sender_id AND u.receiver_id = ${me.user.id} AND u.read_at IS NULL) AS unread
        FROM messages m JOIN profiles p ON p.id = CASE WHEN m.sender_id = ${me.user.id} THEN m.receiver_id ELSE m.sender_id END
        WHERE m.sender_id = ${me.user.id} OR m.receiver_id = ${me.user.id}
        ORDER BY m.created_at DESC
      ) t
      ORDER BY other_id, last_at DESC
    ) threads ORDER BY last_at DESC`;
  const unread =
    await sql`SELECT COUNT(*)::int AS c FROM messages WHERE receiver_id = ${me.user.id} AND read_at IS NULL`;
  return Response.json({ threads: rows, unread: unread[0]?.c ?? 0 });
}

export async function POST(request: Request) {
  if (!MESSAGES_ENABLED)
    return Response.json({ error: 'Messages are turned off' }, { status: 404 });
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { to, body } = await request.json();
  const text = String(body || '')
    .trim()
    .slice(0, MESSAGE_MAX);
  if (!to || !text) return Response.json({ error: 'Missing message' }, { status: 400 });
  if (!(await assertConnected(me.user.id, to)))
    return Response.json({ error: 'You can only message accepted connections' }, { status: 403 });

  // Gentle rate limit
  const recent = await sql`
    SELECT COUNT(*)::int AS c FROM messages
    WHERE sender_id = ${me.user.id} AND created_at > NOW() - (${RATE_LIMIT_WINDOW_MIN} || ' minutes')::interval`;
  if ((recent[0]?.c ?? 0) >= RATE_LIMIT_MAX) {
    return Response.json(
      { error: 'You are sending messages quite quickly. Please wait a few minutes and try again.' },
      { status: 429 }
    );
  }

  // Links in a first message are held for admin review
  const prior = await sql`
    SELECT 1 FROM messages WHERE (sender_id = ${me.user.id} AND receiver_id = ${to}) LIMIT 1`;
  const isFirstMessage = prior.length === 0;
  const held = isFirstMessage && hasLink(text);

  // Mask rude words and flag for admin review
  const clean = maskProfanity(text);
  const flagged = hasProfanity(text);
  if (flagged) {
    await sql`INSERT INTO reports (reporter_id, target_type, target_id, reason, note, auto_flagged) VALUES (${me.user.id}, 'message', ${me.user.id}, 'Spam', 'Automatic flag: rude language in a message', TRUE)`;
  }

  await sql`INSERT INTO messages (sender_id, receiver_id, body, held_for_review) VALUES (${me.user.id}, ${to}, ${clean}, ${held || flagged})`;
  return Response.json({ ok: true, held: held || flagged });
}
