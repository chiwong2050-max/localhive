/**
 * Seed script — inserts a small amount of demo data so the app is not empty.
 * Run with: npx tsx db/seed.ts   (or: node --experimental-strip-types db/seed.ts)
 *
 * Safe to run more than once — it skips seeding if places already exist.
 */
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL || 'postgresql://localhost:5432/localhive');

const PLACES = [
  {
    suburb: 'Carlton',
    postcode: '3053',
    state: 'VIC',
    country: 'Australia',
    lat: -37.8,
    lng: 144.96,
  },
  {
    suburb: 'Fitzroy',
    postcode: '3065',
    state: 'VIC',
    country: 'Australia',
    lat: -37.79,
    lng: 144.97,
  },
  {
    suburb: 'Bondi',
    postcode: '2026',
    state: 'NSW',
    country: 'Australia',
    lat: -33.89,
    lng: 151.27,
  },
  {
    suburb: 'Ponsonby',
    postcode: '1011',
    state: 'Auckland',
    country: 'New Zealand',
    lat: -36.85,
    lng: 174.74,
  },
  {
    suburb: 'Shoreditch',
    postcode: 'EC2A',
    state: 'London',
    country: 'United Kingdom',
    lat: 51.52,
    lng: -0.08,
  },
  {
    suburb: 'Austin',
    postcode: '78701',
    state: 'TX',
    country: 'United States',
    lat: 30.27,
    lng: -97.74,
  },
];

async function seed() {
  const existing = await sql`SELECT COUNT(*)::int AS c FROM places`;
  if ((existing[0]?.c ?? 0) > 0) {
    console.log('Places already seeded — skipping.');
    return;
  }

  for (const p of PLACES) {
    await sql`INSERT INTO places (suburb, postcode, state_region, country, latitude, longitude)
      VALUES (${p.suburb}, ${p.postcode}, ${p.state}, ${p.country}, ${p.lat}, ${p.lng})`;
  }
  console.log(`Seeded ${PLACES.length} places.`);

  // A small number of clearly-marked demo groups (max 5, per the honesty rules)
  const demoGroups = [
    { name: '[DEMO] Carlton Walking Club', category: 'Walking and hiking', suburb: 'Carlton 3053' },
    { name: '[DEMO] Fitzroy Book Club', category: 'Books', suburb: 'Fitzroy 3065' },
    { name: '[DEMO] Bondi Board Games', category: 'Board games', suburb: 'Bondi 2026' },
  ];
  for (const g of demoGroups) {
    await sql`INSERT INTO groups (slug, name, description, category, suburb, visibility, owner_id)
      VALUES (${g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}, ${g.name},
        ${'Demo group — clearly marked [DEMO]. Delete after launch.'},
        ${g.category}, ${g.suburb}, 'public', ${'demo-owner'})`;
  }
  console.log(`Seeded ${demoGroups.length} demo groups (marked [DEMO]).`);
}

seed()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  });
