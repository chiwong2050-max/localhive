import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { maskProfanity, hasProfanity } from '@/lib/moderation';

const POST_MAX = 1000;

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows =
    await sql`SELECT g.*, p.display_name AS owner_name FROM groups g JOIN profiles p ON p.id = g.owner_id WHERE g.slug = ${slug}`;
  if (!rows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const group = rows[0];

  const me = await getFullUser();

  // Public group pages show info and event dates but no member list or posts
  if (!me) {
    const events = await sql`
      SELECT e.slug, e.title, e.start_at, e.venue_text FROM events e WHERE e.group_id = ${group.id} AND e.status = 'published' AND e.start_at > NOW() ORDER BY e.start_at LIMIT 20`;
    return Response.json({
      group: {
        slug: group.slug,
        name: group.name,
        description: group.description,
        category: group.category,
        suburb: group.suburb,
        visibility: group.visibility,
        owner_name: group.owner_name,
      },
      events,
      isMember: false,
      isOwner: false,
      myRole: null,
      publicView: true,
    });
  }

  const isMember =
    (
      await sql`SELECT 1 FROM group_members WHERE group_id = ${group.id} AND user_id = ${me.user.id}`
    ).length > 0;

  if (group.visibility === 'members-only' && !isMember) {
    return Response.json({
      group: {
        slug: group.slug,
        name: group.name,
        description: group.description,
        category: group.category,
        suburb: group.suburb,
        visibility: group.visibility,
        owner_name: group.owner_name,
      },
      events: [],
      isMember: false,
      isOwner: false,
      myRole: null,
      publicView: true,
      membersOnly: true,
    });
  }

  const members = await sql`
    SELECT p.id, p.display_name, p.suburb, p.avatar_url, gm.role FROM group_members gm JOIN profiles p ON p.id = gm.user_id
    WHERE gm.group_id = ${group.id} ORDER BY gm.joined_at LIMIT 100`;
  const posts = await sql`
    SELECT gp.id, gp.body, gp.created_at, p.display_name AS author_name FROM group_posts gp JOIN profiles p ON p.id = gp.author_id
    WHERE gp.group_id = ${group.id} ORDER BY gp.created_at DESC LIMIT 50`;
  const events = await sql`
    SELECT e.slug, e.title, e.start_at, e.venue_text FROM events e WHERE e.group_id = ${group.id} AND e.status = 'published' AND e.start_at > NOW() ORDER BY e.start_at LIMIT 20`;

  const myRoleRow = members.find((m) => m.id === me.user.id);
  const myRole = myRoleRow ? (myRoleRow as { role: string }).role : null;

  return Response.json({
    group: {
      slug: group.slug,
      name: group.name,
      description: group.description,
      category: group.category,
      suburb: group.suburb,
      visibility: group.visibility,
      owner_name: group.owner_name,
    },
    members,
    posts,
    events,
    isMember,
    isOwner: me.user.id === group.owner_id,
    myRole,
    publicView: false,
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const rows = await sql`SELECT * FROM groups WHERE slug = ${slug}`;
  if (!rows[0]) return Response.json({ error: 'Not found' }, { status: 404 });
  const group = rows[0];

  const b = await request.json();

  if (b.action === 'join') {
    await sql`INSERT INTO group_members (group_id, user_id, role) VALUES (${group.id}, ${me.user.id}, 'member') ON CONFLICT DO NOTHING`;
    return Response.json({ ok: true, member: true });
  }
  if (b.action === 'leave') {
    if (group.owner_id === me.user.id)
      return Response.json(
        { error: 'Owners cannot leave their own group. Delete the group instead.' },
        { status: 400 }
      );
    await sql`DELETE FROM group_members WHERE group_id = ${group.id} AND user_id = ${me.user.id}`;
    return Response.json({ ok: true, member: false });
  }
  if (b.action === 'post') {
    const isMember =
      (
        await sql`SELECT 1 FROM group_members WHERE group_id = ${group.id} AND user_id = ${me.user.id}`
      ).length > 0;
    if (!isMember) return Response.json({ error: 'Join the group to post' }, { status: 403 });
    const raw = String(b.body || '')
      .trim()
      .slice(0, POST_MAX);
    if (!raw) return Response.json({ error: 'Post is empty' }, { status: 400 });
    // Mask rude words and flag for admin review
    const body = maskProfanity(raw);
    const flagged = hasProfanity(raw);
    await sql`INSERT INTO group_posts (group_id, author_id, body) VALUES (${group.id}, ${me.user.id}, ${body})`;
    if (flagged) {
      await sql`INSERT INTO reports (reporter_id, target_type, target_id, reason, note, auto_flagged) VALUES (${me.user.id}, 'group_post', ${String(group.id)}, 'Spam', 'Automatic flag: rude language in a post', TRUE)`;
    }
    return Response.json({ ok: true });
  }
  // Owner tools: change a member's role, or remove a member or a post
  if (b.action === 'set-role') {
    if (group.owner_id !== me.user.id)
      return Response.json({ error: 'Only the owner can do this' }, { status: 403 });
    if (!['helper', 'member'].includes(b.role))
      return Response.json({ error: 'Invalid role' }, { status: 400 });
    await sql`UPDATE group_members SET role = ${b.role} WHERE group_id = ${group.id} AND user_id = ${b.userId}`;
    return Response.json({ ok: true });
  }
  if (b.action === 'remove-member') {
    if (group.owner_id !== me.user.id)
      return Response.json({ error: 'Only the owner can do this' }, { status: 403 });
    if (b.userId === group.owner_id)
      return Response.json({ error: 'The owner cannot be removed' }, { status: 400 });
    await sql`DELETE FROM group_members WHERE group_id = ${group.id} AND user_id = ${b.userId}`;
    return Response.json({ ok: true });
  }
  if (b.action === 'remove-post') {
    const isOwner = group.owner_id === me.user.id;
    const isHelper =
      (
        await sql`SELECT 1 FROM group_members WHERE group_id = ${group.id} AND user_id = ${me.user.id} AND role = 'helper'`
      ).length > 0;
    if (!isOwner && !isHelper)
      return Response.json({ error: 'Only the owner or a helper can do this' }, { status: 403 });
    await sql`DELETE FROM group_posts WHERE id = ${Number(b.postId)} AND group_id = ${group.id}`;
    return Response.json({ ok: true });
  }
  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
