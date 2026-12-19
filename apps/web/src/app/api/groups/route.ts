import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';
import { listGroups } from '@/app/api/utils/listings';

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
  return Response.json(await listGroups(searchParams));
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
