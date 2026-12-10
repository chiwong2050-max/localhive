import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const groupRows = await sql`SELECT * FROM groups WHERE slug = ${slug}`;
  if (!groupRows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const group = groupRows[0];

  const polls =
    await sql`SELECT * FROM date_polls WHERE group_id = ${group.id} ORDER BY created_at DESC LIMIT 10`;
  const result = [];
  for (const poll of polls) {
    const options = await sql`
      SELECT o.id, o.option_date,
        (SELECT COUNT(*)::int FROM date_poll_votes v WHERE v.option_id = o.id) AS votes
      FROM date_poll_options o WHERE o.poll_id = ${poll.id} ORDER BY o.option_date`;
    result.push({ ...poll, options });
  }
  return Response.json({ polls: result, isOwner: group.owner_id === me.user.id });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const groupRows = await sql`SELECT * FROM groups WHERE slug = ${slug}`;
  if (!groupRows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const group = groupRows[0];
  const isMember =
    (
      await sql`SELECT 1 FROM group_members WHERE group_id = ${group.id} AND user_id = ${me.user.id}`
    ).length > 0;

  const b = await request.json();

  if (b.action === 'create-poll') {
    if (group.owner_id !== me.user.id)
      return Response.json({ error: 'Only the group owner can create a poll' }, { status: 403 });
    const dates: string[] = Array.isArray(b.dates) ? b.dates : [];
    if (dates.length < 2 || dates.length > 5)
      return Response.json({ error: 'Pick between 2 and 5 date options' }, { status: 400 });
    const poll =
      await sql`INSERT INTO date_polls (group_id, title, created_by) VALUES (${group.id}, ${String(b.title || '').slice(0, 120)}, ${me.user.id}) RETURNING id`;
    for (const d of dates) {
      const dt = new Date(d);
      if (Number.isNaN(dt.getTime())) continue;
      await sql`INSERT INTO date_poll_options (poll_id, option_date) VALUES (${poll[0].id}, ${dt.toISOString()})`;
    }
    return Response.json({ ok: true, pollId: poll[0].id });
  }

  if (b.action === 'vote') {
    if (!isMember) return Response.json({ error: 'Join the group to vote' }, { status: 403 });
    const optionRows = await sql`SELECT * FROM date_poll_options WHERE id = ${Number(b.optionId)}`;
    if (!optionRows[0]) return Response.json({ error: 'Option not found' }, { status: 404 });
    await sql`INSERT INTO date_poll_votes (poll_id, option_id, user_id) VALUES (${optionRows[0].poll_id}, ${optionRows[0].id}, ${me.user.id}) ON CONFLICT DO NOTHING`;
    return Response.json({ ok: true });
  }

  if (b.action === 'pick-winner') {
    if (group.owner_id !== me.user.id)
      return Response.json({ error: 'Only the group owner can pick the winner' }, { status: 403 });
    const optionRows = await sql`SELECT * FROM date_poll_options WHERE id = ${Number(b.optionId)}`;
    if (!optionRows[0]) return Response.json({ error: 'Option not found' }, { status: 404 });
    await sql`UPDATE date_polls SET status = 'closed', winning_option_id = ${optionRows[0].id} WHERE id = ${optionRows[0].poll_id}`;
    return Response.json({ ok: true, date: optionRows[0].option_date });
  }

  if (b.action === 'create-event-from-poll') {
    if (group.owner_id !== me.user.id)
      return Response.json({ error: 'Only the group owner can do this' }, { status: 403 });
    const pollRows =
      await sql`SELECT * FROM date_polls WHERE id = ${Number(b.pollId)} AND group_id = ${group.id}`;
    if (!pollRows[0]) return Response.json({ error: 'Poll not found' }, { status: 404 });
    if (!pollRows[0].winning_option_id)
      return Response.json({ error: 'Pick a winning date first' }, { status: 400 });
    const winOption =
      await sql`SELECT * FROM date_poll_options WHERE id = ${pollRows[0].winning_option_id}`;
    if (!winOption[0]) return Response.json({ error: 'Winning date not found' }, { status: 404 });

    const title = String(b.title || pollRows[0].title || 'Group event').slice(0, 120);
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) +
      '-' +
      Math.random().toString(36).slice(2, 6);
    const rows = await sql`
      INSERT INTO events (slug, title, description, start_at, venue_text, latitude, longitude, category, group_id, organiser_id)
      VALUES (${slug}, ${title}, ${'Created from a group date poll.'}, ${winOption[0].option_date.toISOString()}, ${group.suburb}, ${group.latitude}, ${group.longitude}, ${group.category}, ${group.id}, ${me.user.id})
      RETURNING slug`;
    return Response.json({ ok: true, slug: rows[0].slug });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
