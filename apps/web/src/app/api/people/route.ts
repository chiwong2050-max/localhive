import sql from '@/app/api/utils/sql';
import { getFullUser, haversineKm } from '@/lib/server';
import { PAGE_SIZE } from '@/lib/constants';

export async function GET(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const interest = (searchParams.get('interest') || '').trim();
  const maxKm = Number(searchParams.get('maxkm')) || 0;
  const verifiedOnly = searchParams.get('verified') === '1';
  const sort = searchParams.get('sort') || 'best';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const lat = me.profile.latitude;
  const lng = me.profile.longitude;

  const like = `%${q}%`;
  const where: string[] = [
    `p.id <> ${me.user.id}`,
    `p.is_paused = FALSE`,
    `p.is_suspended = FALSE`,
    `p.profile_visibility <> 'hidden'`,
    // Respect each person's own visibility radius
    `p.max_visibility_km >= COALESCE(${lat !== null && lng !== null ? haversineKm(lat, lng, 'p.latitude', 'p.longitude') : 'NULL'}, 0)`,
    // Not blocked either way
    `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${me.user.id} AND b.blocked_id = p.id) OR (b.blocker_id = p.id AND b.blocked_id = ${me.user.id}))`,
  ];
  const vals: unknown[] = [];
  let n = 1;
  if (q) {
    where.push(`(p.display_name ILIKE $${n} OR p.suburb ILIKE $${n})`);
    vals.push(like);
    n++;
  }
  if (interest) {
    where.push(`${interest} = ANY(p.interests)`);
  }
  if (verifiedOnly) {
    where.push(`p.verification_level IN ('email-verified', 'reviewed')`);
  }
  if (maxKm > 0 && lat !== null && lng !== null) {
    where.push(`${haversineKm(lat, lng, 'p.latitude', 'p.longitude')} <= ${maxKm}`);
  }

  const dist =
    lat !== null && lng !== null ? haversineKm(lat, lng, 'p.latitude', 'p.longitude') : 'NULL';
  const orderBy =
    sort === 'az'
      ? 'p.display_name ASC'
      : sort === 'newest'
        ? 'p.created_at DESC'
        : sort === 'nearest'
          ? 'distance_km ASC NULLS LAST'
          : 'shared_count DESC, distance_km ASC NULLS LAST';

  const whereSql = where.join(' AND ');
  const countRows = await sql(`SELECT COUNT(*)::int AS c FROM profiles p WHERE ${whereSql}`, vals);
  const total = countRows[0]?.c ?? 0;

  const rows = await sql(
    `SELECT p.id, p.display_name, p.suburb, p.state_region, p.avatar_url, p.interests, p.show_distance, p.bio, p.verification_level,
      ${dist} AS distance_km,
      (SELECT COUNT(*)::int FROM unnest(p.interests) i WHERE i = ANY(${me.profile.interests}::text[])) AS shared_count
    FROM profiles p WHERE ${whereSql}
    ORDER BY ${orderBy} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    vals
  );

  return Response.json({
    total,
    page,
    pageSize: PAGE_SIZE,
    people: rows.map((r: Record<string, unknown>) => ({
      ...r,
      distance_km:
        r.show_distance && r.distance_km !== null
          ? Math.max(1, Math.round(Number(r.distance_km)))
          : null,
    })),
  });
}
