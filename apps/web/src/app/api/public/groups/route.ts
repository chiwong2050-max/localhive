import sql from '@/app/api/utils/sql';
import { PAGE_SIZE } from '@/lib/constants';

/** Public groups listing — no member details, only group info and counts. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get('category') || '').trim();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const where: string[] = [`g.visibility = 'public'`];
  const vals: unknown[] = [];
  let n = 1;
  if (category) {
    where.push(`g.category = $${n}`);
    vals.push(category);
    n++;
  }
  const whereSql = where.join(' AND ');

  const countRows = await sql(`SELECT COUNT(*)::int AS c FROM groups g WHERE ${whereSql}`, vals);
  const total = countRows[0]?.c ?? 0;

  const rows = await sql(
    `SELECT g.slug, g.name, g.description, g.category, g.suburb, g.state_region, g.country,
      (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
    FROM groups g WHERE ${whereSql}
    ORDER BY member_count DESC, g.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    vals
  );

  return Response.json({ total, page, pageSize: PAGE_SIZE, groups: rows });
}
