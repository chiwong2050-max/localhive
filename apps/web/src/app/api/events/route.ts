import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { listEvents } from '@/app/api/utils/listings';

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
  return Response.json(await listEvents(searchParams));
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
