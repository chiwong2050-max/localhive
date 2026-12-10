import sql from '@/app/api/utils/sql';
import { PAGE_SIZE } from '@/lib/constants';

/** Public events listing — no member details, only event info and counts. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get('category') || '').trim();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const where: string[] = [`e.status = 'published'`, `e.start_at > NOW()`];
  const vals: unknown[] = [];
  let n = 1;
  if (category) {
    where.push(`e.category = $${n}`);
    vals.push(category);
    n++;
  }
  const whereSql = where.join(' AND ');

  const countRows = await sql(`SELECT COUNT(*)::int AS c FROM events e WHERE ${whereSql}`, vals);
  const total = countRows[0]?.c ?? 0;

  const rows = await sql(
    `SELECT e.slug, e.title, e.description, e.start_at, e.venue_text, e.category,
      (SELECT COUNT(*)::int FROM event_rsvps r WHERE r.event_id = e.id AND r.status = 'going' AND r.waitlisted = FALSE) AS going_count
    FROM events e WHERE ${whereSql}
    ORDER BY e.start_at ASC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    vals
  );

  return Response.json({ total, page, pageSize: PAGE_SIZE, events: rows });
}
