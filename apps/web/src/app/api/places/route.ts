import sql from '@/app/api/utils/sql';

/**
 * Places API
 * - ?q=text        → flat search by suburb or postcode (suggestions as you type)
 * - ?lat=&lng=     → reverse lookup: nearest place to coordinates ("Near me")
 * - ?mode=countries → distinct country list (hierarchical browse)
 * - ?mode=regions&country=X → states/regions in a country
 * - ?mode=towns&country=X&region=Y → towns in a region
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode');

  if (mode === 'countries') {
    const rows = await sql`
      SELECT country, COUNT(*)::int AS places
      FROM places GROUP BY country ORDER BY country`;
    return Response.json(rows);
  }

  if (mode === 'regions') {
    const country = (searchParams.get('country') || '').trim();
    if (!country) return Response.json([]);
    const rows = await sql`
      SELECT state_region, COUNT(*)::int AS places
      FROM places WHERE country = ${country}
      GROUP BY state_region ORDER BY state_region`;
    return Response.json(rows);
  }

  if (mode === 'towns') {
    const country = (searchParams.get('country') || '').trim();
    const region = (searchParams.get('region') || '').trim();
    if (!country || !region) return Response.json([]);
    const rows = await sql`
      SELECT id, suburb, postcode, state_region, country FROM places
      WHERE country = ${country} AND state_region = ${region}
      ORDER BY suburb LIMIT 100`;
    return Response.json(rows);
  }

  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));
  if (!Number.isNaN(lat) && !Number.isNaN(lng) && searchParams.has('lat')) {
    // Reverse lookup: nearest place to these coordinates. We return the place
    // label only — coordinates are never stored or shown beyond this lookup.
    const rows = await sql`
      SELECT id, suburb, postcode, state_region, country,
        (6371 * acos(least(1, greatest(-1,
          cos(radians(${lat})) * cos(radians(latitude)) * cos(radians(longitude) - radians(${lng}))
          + sin(radians(${lat})) * sin(radians(latitude))
        )))) AS distance_km
      FROM places
      ORDER BY distance_km ASC LIMIT 1`;
    return Response.json(rows);
  }

  const q = (searchParams.get('q') || '').trim();
  if (q.length < 2) return Response.json([]);
  const like = `%${q}%`;
  const rows = await sql`
    SELECT id, suburb, postcode, state_region, country FROM places
    WHERE suburb ILIKE ${like} OR postcode ILIKE ${like}
    ORDER BY suburb LIMIT 8`;
  return Response.json(rows);
}
