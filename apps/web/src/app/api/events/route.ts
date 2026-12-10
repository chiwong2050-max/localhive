import sql from '@/app/api/utils/sql';
import { getFullUser, haversineKm } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const category = (searchParams.get('category') || '').trim();
  const near = (searchParams.get('near') || '').trim();
  const dateFilter = (searchParams.get('date') || '').trim();
  const sort = searchParams.get('sort') || 'nearest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const where: string[] = [`e.status = 'published'`, `e.start_at > NOW() - interval '2 hours'`];
  const vals: unknown[] = [];
  let n = 1;
  if (q) {
    where.push(`(e.title ILIKE $${n} OR e.description ILIKE $${n})`);
    vals.push(`%${q}%`);
    n++;
  }
  if (category) {
    where.push(`e.category = $${n}`);
    vals.push(category);
    n++;
  }
  if (dateFilter === 'today') {
    where.push(`e.start_at::date = CURRENT_DATE`);
  } else if (dateFilter === 'weekend') {
    where.push(`EXTRACT(DOW FROM e.start_at) IN (0, 6) AND e.start_at > NOW()`);
  } else if (dateFilter === 'week') {
    where.push(`e.start_at < date_trunc('week', NOW()) + interval '1 week' + interval '2 hours'`);
  } else if (dateFilter === 'month') {
    where.push(`e.start_at < date_trunc('month', NOW()) + interval '1 month'`);
  }

  let lat: number | null = null;
  let lng: number | null = null;
  if (near) {
    const parts = near.split(' ');
    const pc = parts[parts.length - 1];
    const place =
      await sql`SELECT * FROM places WHERE postcode = ${pc} OR suburb ILIKE ${'%' + near + '%'} LIMIT 1`;
    if (place[0]) {
      lat = place[0].latitude;
      lng = place[0].longitude;
    }
  }

  const dist =
    lat !== null && lng !== null ? haversineKm(lat, lng, 'e.latitude', 'e.longitude') : 'NULL';
  const whereSql = where.join(' AND ');

  const countRows = await sql(`SELECT COUNT(*)::int AS c FROM events e WHERE ${whereSql}`, vals);
  const total = countRows[0]?.c ?? 0;

  const orderBy =
    sort === 'az'
      ? 'e.title ASC'
      : sort === 'newest'
        ? 'e.created_at DESC'
        : 'distance_km ASC NULLS LAST, e.start_at ASC';

  const rows = await sql(
    `SELECT e.id, e.slug, e.title, e.description, e.start_at, e.end_at, e.venue_text, e.category, e.capacity,
      ${dist} AS distance_km,
      (SELECT COUNT(*)::int FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going' AND r.waitlisted = FALSE) AS going_count
    FROM events e WHERE ${whereSql}
    ORDER BY ${orderBy} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    vals
  );

  return Response.json({
    total,
    page,
    pageSize: PAGE_SIZE,
    events: rows.map((r: Record<string, unknown>) => ({
      ...r,
      distance_km: r.distance_km !== null ? Math.max(1, Math.round(Number(r.distance_km))) : null,
    })),
  });
}

export async function POST(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const title = String(b.title || '')
    .trim()
    .slice(0, 120);
  const startAt = new Date(b.start_at);
  if (!title || Number.isNaN(startAt.getTime())) {
    return Response.json({ error: 'Title and a valid start time are required' }, { status: 400 });
  }

  let lat: number | null = null;
  let lng: number | null = null;
  let venue = String(b.venue_text || '').slice(0, 160);
  if (venue) {
    const parts = venue.split(' ');
    const pc = parts[parts.length - 1];
    const place =
      await sql`SELECT * FROM places WHERE postcode = ${pc} OR suburb ILIKE ${'%' + venue + '%'} LIMIT 1`;
    if (place[0]) {
      lat = place[0].latitude;
      lng = place[0].longitude;
      venue = `${place[0].suburb} ${place[0].postcode}`;
    }
  }

  const slug = slugify(title);
  const rows = await sql`
    INSERT INTO events (slug, title, description, start_at, end_at, venue_text, venue_name, latitude, longitude, category, group_id, organiser_id, capacity)
    VALUES (${slug}, ${title}, ${String(b.description || '').slice(0, 2000)}, ${startAt.toISOString()},
      ${b.end_at ? new Date(b.end_at).toISOString() : null}, ${venue}, ${String(b.venue_name || '').slice(0, 160)}, ${lat}, ${lng},
      ${String(b.category || '').slice(0, 60)}, ${b.group_id ? Number(b.group_id) : null}, ${me.user.id},
      ${b.capacity ? Number(b.capacity) : null})
    RETURNING slug`;
  return Response.json({ ok: true, slug: rows[0].slug });
}
