import sql from '@/app/api/utils/sql';
import { getFullUser, haversineKm } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';
import { hasProfanity } from '@/lib/moderation';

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
  const sort = searchParams.get('sort') || 'nearest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  // Rude search text: return no matches, never repeat the text back
  if (q && hasProfanity(q)) {
    return Response.json({ total: 0, page, pageSize: PAGE_SIZE, groups: [], rude: true });
  }

  const where: string[] = ['1=1'];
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

  return Response.json({
    total,
    page,
    pageSize: PAGE_SIZE,
    groups: rows.map((r: Record<string, unknown>) => ({
      ...r,
      distance_km: r.distance_km !== null ? Math.max(1, Math.round(Number(r.distance_km))) : null,
    })),
  });
}

export async function POST(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const name = String(b.name || '')
    .trim()
    .slice(0, 100);
  if (!name) return Response.json({ error: 'Group name is required' }, { status: 400 });

  let lat: number | null = null;
  let lng: number | null = null;
  let suburb = String(b.suburb || '').slice(0, 120);
  if (suburb) {
    const parts = suburb.split(' ');
    const pc = parts[parts.length - 1];
    const place =
      await sql`SELECT * FROM places WHERE postcode = ${pc} OR suburb ILIKE ${'%' + suburb + '%'} LIMIT 1`;
    if (place[0]) {
      lat = place[0].latitude;
      lng = place[0].longitude;
      suburb = `${place[0].suburb} ${place[0].postcode}`;
    }
  }

  const slug = slugify(name);
  const rows = await sql`
    INSERT INTO groups (slug, name, description, category, suburb, latitude, longitude, visibility, owner_id)
    VALUES (${slug}, ${name}, ${String(b.description || '').slice(0, 2000)}, ${String(b.category || '').slice(0, 60)}, ${suburb}, ${lat}, ${lng}, ${b.visibility === 'members-only' ? 'members-only' : 'public'}, ${me.user.id})
    RETURNING id, slug`;
  await sql`INSERT INTO group_members (group_id, user_id, role) VALUES (${rows[0].id}, ${me.user.id}, 'owner')`;
  return Response.json({ ok: true, slug: rows[0].slug });
}
