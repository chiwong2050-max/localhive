import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';

async function requireStaff() {
  const me = await getFullUser();
  if (!me || !['admin', 'moderator'].includes(me.profile.role)) return null;
  return me;
}

function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = rows.map((r) => headers.map((h) => csvEscape(r[h])).join(','));
  return [headers.join(','), ...lines].join('\n');
}

export async function GET(request: Request) {
  const me = await requireStaff();
  if (!me) return Response.json({ authorised: false }, { status: 403 });
  const { searchParams } = new URL(request.url);
  const isAdmin = me.profile.role === 'admin';
  const view = searchParams.get('view') || 'stats';
  const q = (searchParams.get('q') || '').trim();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const format = searchParams.get('format');

  if (view === 'stats') {
    const [members] = await sql`SELECT COUNT(*)::int AS c FROM profiles WHERE is_suspended = FALSE`;
    const [newWeek] =
      await sql`SELECT COUNT(*)::int AS c FROM profiles WHERE created_at > NOW() - interval '7 days'`;
    const [suspended] =
      await sql`SELECT COUNT(*)::int AS c FROM profiles WHERE is_suspended = TRUE`;
    const [groups] = await sql`SELECT COUNT(*)::int AS c FROM groups`;
    const [eventsUpcoming] =
      await sql`SELECT COUNT(*)::int AS c FROM events WHERE status = 'published' AND start_at > NOW()`;
    const [reportsOpen] = await sql`SELECT COUNT(*)::int AS c FROM reports WHERE status = 'open'`;
    const [feedbackUnread] =
      await sql`SELECT COUNT(*)::int AS c FROM feedback WHERE status = 'new'`;
    return Response.json({
      authorised: true,
      role: me.profile.role,
      stats: {
        members: members.c,
        newThisWeek: newWeek.c,
        suspended: suspended.c,
        groups: groups.c,
        eventsUpcoming: eventsUpcoming.c,
        reportsOpen: reportsOpen.c,
        feedbackUnread: feedbackUnread.c,
      },
    });
  }

  if (view === 'members') {
    const like = `%${q}%`;
    const where = q ? `WHERE p.display_name ILIKE $1 OR p.suburb ILIKE $1 OR u.email ILIKE $1` : '';
    const vals = q ? [like] : [];
    const totalRows = await sql(
      `SELECT COUNT(*)::int AS c FROM profiles p JOIN "user" u ON u.id = p.id ${where}`,
      vals
    );
    const rows = await sql(
      `SELECT p.id, p.display_name, u.email, p.suburb, p.role, p.verification_level, p.is_suspended, p.is_paused, p.created_at
       FROM profiles p JOIN "user" u ON u.id = p.id ${where}
       ORDER BY p.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      vals
    );
    if (format === 'csv' && isAdmin) {
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="members.csv"',
        },
      });
    }
    return Response.json({ total: totalRows[0]?.c ?? 0, page, pageSize: PAGE_SIZE, rows });
  }

  if (view === 'groups') {
    const like = `%${q}%`;
    const where = q ? `WHERE g.name ILIKE $1 OR g.suburb ILIKE $1` : '';
    const vals = q ? [like] : [];
    const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM groups g ${where}`, vals);
    const rows = await sql(
      `SELECT g.id, g.slug, g.name, g.suburb, g.category, g.visibility, g.status, p.display_name AS owner_name,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
       FROM groups g JOIN profiles p ON p.id = g.owner_id ${where}
       ORDER BY g.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      vals
    );
    if (format === 'csv' && isAdmin) {
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="groups.csv"',
        },
      });
    }
    return Response.json({ total: totalRows[0]?.c ?? 0, page, pageSize: PAGE_SIZE, rows });
  }

  if (view === 'events') {
    const like = `%${q}%`;
    const where = q ? `WHERE e.title ILIKE $1 OR e.venue_text ILIKE $1` : '';
    const vals = q ? [like] : [];
    const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM events e ${where}`, vals);
    const rows = await sql(
      `SELECT e.id, e.slug, e.title, e.start_at, e.venue_text, e.category, e.status, p.display_name AS organiser_name
       FROM events e JOIN profiles p ON p.id = e.organiser_id ${where}
       ORDER BY e.start_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      vals
    );
    if (format === 'csv' && isAdmin) {
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="events.csv"',
        },
      });
    }
    return Response.json({ total: totalRows[0]?.c ?? 0, page, pageSize: PAGE_SIZE, rows });
  }

  if (view === 'reports') {
    const where = q ? `WHERE r.reason ILIKE $1 OR r.note ILIKE $1` : '';
    const vals = q ? [`%${q}%`] : [];
    const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM reports r ${where}`, vals);
    const rows = await sql(
      `SELECT r.id, r.reporter_id, r.target_type, r.target_id, r.reason, r.note, r.status, r.created_at
       FROM reports r ${where}
       ORDER BY r.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      vals
    );
    if (format === 'csv' && isAdmin) {
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="reports.csv"',
        },
      });
    }
    return Response.json({ total: totalRows[0]?.c ?? 0, page, pageSize: PAGE_SIZE, rows });
  }

  if (view === 'feedback') {
    const rows = await sql`SELECT * FROM feedback ORDER BY created_at DESC LIMIT 100`;
    return Response.json({ rows });
  }

  if (view === 'audit') {
    if (!isAdmin) return Response.json({ error: 'Admins only' }, { status: 403 });
    const like = `%${q}%`;
    const where = q ? `WHERE a.action ILIKE $1 OR a.detail ILIKE $1` : '';
    const vals = q ? [like] : [];
    const totalRows = await sql(`SELECT COUNT(*)::int AS c FROM audit_log a ${where}`, vals);
    const rows = await sql(
      `SELECT a.id, a.actor_id, a.action, a.detail, a.created_at FROM audit_log a ${where}
       ORDER BY a.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      vals
    );
    return Response.json({ total: totalRows[0]?.c ?? 0, page, pageSize: PAGE_SIZE, rows });
  }

  return Response.json({ error: 'Unknown view' }, { status: 400 });
}

export async function PATCH(request: Request) {
  const me = await requireStaff();
  if (!me) return Response.json({ error: 'Forbidden' }, { status: 403 });
  const isAdmin = me.profile.role === 'admin';
  const b = await request.json();
  const action = String(b.action || '');

  // Staff (admin + moderator) actions
  if (action === 'resolve-report') {
    await sql`UPDATE reports SET status = ${String(b.status || 'resolved').slice(0, 20)}, handled_by = ${me.user.id} WHERE id = ${Number(b.id)}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'resolve-report', ${'report ' + b.id})`;
    return Response.json({ ok: true });
  }
  if (action === 'release-message') {
    await sql`UPDATE messages SET held_for_review = FALSE, released_at = NOW() WHERE id = ${Number(b.id)}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'release-message', ${'message ' + b.id})`;
    return Response.json({ ok: true });
  }
  if (action === 'hide-group') {
    await sql`UPDATE groups SET visibility = 'members-only' WHERE id = ${Number(b.id)}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'hide-group', ${'group ' + b.id})`;
    return Response.json({ ok: true });
  }
  if (action === 'hide-event') {
    await sql`UPDATE events SET status = 'hidden' WHERE id = ${Number(b.id)}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'hide-event', ${'event ' + b.id})`;
    return Response.json({ ok: true });
  }
  if (action === 'feedback-done') {
    await sql`UPDATE feedback SET status = 'done' WHERE id = ${Number(b.id)}`;
    return Response.json({ ok: true });
  }

  // Admin-only actions
  if (!isAdmin) return Response.json({ error: 'Admins only' }, { status: 403 });

  if (action === 'set-role') {
    if (!['member', 'moderator', 'admin'].includes(b.role))
      return Response.json({ error: 'Invalid role' }, { status: 400 });
    await sql`UPDATE profiles SET role = ${b.role} WHERE id = ${b.userId}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'set-role', ${b.userId + ' -> ' + b.role})`;
    return Response.json({ ok: true });
  }
  if (action === 'set-verification') {
    if (!['new', 'email-verified', 'reviewed'].includes(b.level))
      return Response.json({ error: 'Invalid level' }, { status: 400 });
    await sql`UPDATE profiles SET verification_level = ${b.level} WHERE id = ${b.userId}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'set-verification', ${b.userId + ' -> ' + b.level})`;
    return Response.json({ ok: true });
  }
  if (action === 'suspend') {
    await sql`UPDATE profiles SET is_suspended = TRUE, suspension_reason = ${String(b.reason || '').slice(0, 500)} WHERE id = ${b.userId}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'suspend', ${b.userId})`;
    return Response.json({ ok: true });
  }
  if (action === 'unsuspend') {
    await sql`UPDATE profiles SET is_suspended = FALSE, suspension_reason = NULL WHERE id = ${b.userId}`;
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'unsuspend', ${b.userId})`;
    return Response.json({ ok: true });
  }
  if (action === 'bulk-suspend') {
    const ids: string[] = Array.isArray(b.userIds) ? b.userIds : [];
    for (const id of ids) {
      await sql`UPDATE profiles SET is_suspended = TRUE, suspension_reason = ${String(b.reason || '').slice(0, 500)} WHERE id = ${id}`;
    }
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'bulk-suspend', ${ids.join(',')})`;
    return Response.json({ ok: true });
  }
  if (action === 'bulk-verify') {
    const ids: string[] = Array.isArray(b.userIds) ? b.userIds : [];
    for (const id of ids) {
      await sql`UPDATE profiles SET verification_level = 'reviewed' WHERE id = ${id}`;
    }
    await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'bulk-verify', ${ids.join(',')})`;
    return Response.json({ ok: true });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
