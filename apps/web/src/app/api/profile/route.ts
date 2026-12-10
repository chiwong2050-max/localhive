import sql from '@/app/api/utils/sql';
import { getSessionUser, getProfile } from '@/lib/server';

const ALLOWED_KM = [5, 10, 25, 50];

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const profile = await getProfile(user.id);
  return Response.json({ user, profile });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();

  const suburb = String(b.suburb || '').slice(0, 120);
  let lat: number | null = null;
  let lng: number | null = null;
  let state = String(b.state_region || '').slice(0, 80);
  let country = String(b.country || '').slice(0, 80);
  let postcode = String(b.postcode || '').slice(0, 12);
  if (suburb) {
    const parts = suburb.split(' ');
    const pc = parts[parts.length - 1];
    const place =
      await sql`SELECT * FROM places WHERE postcode = ${pc} OR suburb ILIKE ${'%' + suburb + '%'} LIMIT 1`;
    if (place[0]) {
      lat = place[0].latitude;
      lng = place[0].longitude;
      state = state || place[0].state_region;
      country = country || place[0].country;
      postcode = postcode || place[0].postcode;
    }
  }

  const interests = Array.isArray(b.interests)
    ? b.interests.slice(0, 12).map((i: unknown) => String(i).slice(0, 60))
    : [];

  const km = ALLOWED_KM.includes(Number(b.max_visibility_km)) ? Number(b.max_visibility_km) : 50;

  await sql`
    INSERT INTO profiles (id, display_name, bio, avatar_url, suburb, state_region, country, postcode, latitude, longitude, interests, onboarded, profile_visibility, max_visibility_km, show_distance, is_organisation)
    VALUES (${user.id}, ${String(b.display_name || user.name).slice(0, 80)}, ${String(b.bio || '').slice(0, 1000)}, ${b.avatar_url || null}, ${suburb}, ${state}, ${country}, ${postcode}, ${lat}, ${lng}, ${interests}, TRUE, ${b.profile_visibility || 'everyone'}, ${km}, ${b.show_distance !== false}, ${b.is_organisation === true})
    ON CONFLICT (id) DO UPDATE SET
      display_name = EXCLUDED.display_name, bio = EXCLUDED.bio, avatar_url = EXCLUDED.avatar_url,
      suburb = EXCLUDED.suburb, state_region = EXCLUDED.state_region, country = EXCLUDED.country, postcode = EXCLUDED.postcode,
      latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, interests = EXCLUDED.interests, onboarded = TRUE,
      profile_visibility = EXCLUDED.profile_visibility, max_visibility_km = EXCLUDED.max_visibility_km,
      show_distance = EXCLUDED.show_distance, is_organisation = EXCLUDED.is_organisation, last_active_at = NOW()`;

  const profile = await getProfile(user.id);
  return Response.json({ ok: true, profile });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const sets: string[] = [];
  const vals: unknown[] = [];
  let n = 1;
  const add = (col: string, v: unknown) => {
    sets.push(`${col} = $${n}`);
    vals.push(v);
    n++;
  };

  if (typeof b.display_name === 'string') add('display_name', b.display_name.slice(0, 80));
  if (typeof b.bio === 'string') add('bio', b.bio.slice(0, 1000));
  if (typeof b.avatar_url === 'string' || b.avatar_url === null) add('avatar_url', b.avatar_url);
  if (typeof b.suburb === 'string') add('suburb', b.suburb.slice(0, 120));
  if (Array.isArray(b.interests)) add('interests', b.interests.slice(0, 12));
  if (
    b.profile_visibility === 'everyone' ||
    b.profile_visibility === 'connections' ||
    b.profile_visibility === 'hidden'
  )
    add('profile_visibility', b.profile_visibility);
  if (b.max_visibility_km !== undefined && ALLOWED_KM.includes(Number(b.max_visibility_km)))
    add('max_visibility_km', Number(b.max_visibility_km));
  if (typeof b.show_distance === 'boolean') add('show_distance', b.show_distance);
  if (typeof b.is_paused === 'boolean') add('is_paused', b.is_paused);

  if (sets.length === 0) return Response.json({ error: 'Nothing to update' }, { status: 400 });
  vals.push(user.id);
  await sql(`UPDATE profiles SET ${sets.join(', ')} WHERE id = $${n}`, vals);
  const profile = await getProfile(user.id);
  return Response.json({ ok: true, profile });
}

/** Real deletion: removes the auth user; everything else is removed by ON DELETE CASCADE. */
export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  await sql`DELETE FROM "user" WHERE id = ${user.id}`;
  return Response.json({ ok: true });
}
