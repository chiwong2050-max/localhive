import sql from '@/app/api/utils/sql';
import { haversineKm } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';
import { hasProfanity } from '@/lib/moderation';

export type GroupRow = {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  suburb: string;
  visibility: string;
  created_at: string;
  distance_km: number | null;
  member_count: number;
};

export type EventRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  start_at: string;
  end_at: string | null;
  venue_text: string;
  category: string;
  capacity: number | null;
  distance_km: number | null;
  going_count: number;
};

export type GroupListing = {
  total: number;
  page: number;
  pageSize: number;
  groups: GroupRow[];
  rude?: boolean;
};

export type EventListing = {
  total: number;
  page: number;
  pageSize: number;
  events: EventRow[];
};

/**
 * Public group search, shared by GET /api/groups and the server-rendered
 * /groups page. Only public groups are listed: members-only groups stay
 * private to their members.
 */
export async function listGroups(searchParams: URLSearchParams): Promise<GroupListing> {
  const q = (searchParams.get('q') || '').trim();
  const category = (searchParams.get('category') || '').trim();
  const near = (searchParams.get('near') || '').trim();
  const sort = searchParams.get('sort') || 'nearest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  // Rude search text: return no matches, never repeat the text back
  if (q && hasProfanity(q)) {
    return { total: 0, page, pageSize: PAGE_SIZE, groups: [], rude: true };
  }

  const where: string[] = [`g.visibility = 'public'`];
  const vals: unknown[] = [];
  let n = 1;
  if (q) {
    where.push(`(g.name ILIKE $${n} OR g.description ILIKE $${n})`);
    vals.push(`%${q}%`);
    n++;
  }
  if (category) {
    where.push(`g.category = $${n}`);
    vals.push(category);
    n++;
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
    lat !== null && lng !== null ? haversineKm(lat, lng, 'g.latitude', 'g.longitude') : 'NULL';
  const whereSql = where.join(' AND ');

  const countRows = await sql(`SELECT COUNT(*)::int AS c FROM groups g WHERE ${whereSql}`, vals);
  const total = countRows[0]?.c ?? 0;

  const orderBy =
    sort === 'az'
      ? 'g.name ASC'
      : sort === 'newest'
        ? 'g.created_at DESC'
        : 'distance_km ASC NULLS LAST, g.created_at DESC';

  const rows = await sql(
    `SELECT g.id, g.slug, g.name, g.description, g.category, g.suburb, g.visibility, g.created_at,
      ${dist} AS distance_km,
      (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
    FROM groups g WHERE ${whereSql}
    ORDER BY ${orderBy} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    vals
  );

  return {
    total,
    page,
    pageSize: PAGE_SIZE,
    groups: (rows as GroupRow[]).map((r) => ({
      ...r,
      distance_km: r.distance_km !== null ? Math.max(1, Math.round(Number(r.distance_km))) : null,
    })),
  };
}

/**
 * Public event search, shared by GET /api/events and the server-rendered
 * /events page. Only published, upcoming events are listed.
 */
export async function listEvents(searchParams: URLSearchParams): Promise<EventListing> {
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

  return {
    total,
    page,
    pageSize: PAGE_SIZE,
    events: (rows as EventRow[]).map((r) => ({
      ...r,
      distance_km: r.distance_km !== null ? Math.max(1, Math.round(Number(r.distance_km))) : null,
    })),
  };
}
