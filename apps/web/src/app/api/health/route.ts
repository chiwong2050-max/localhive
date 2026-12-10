import sql from '@/app/api/utils/sql';

const APP_VERSION = '1.0.0';

/** Health check — returns ok and the app version. Used by uptime monitors. */
export async function GET() {
  let db = 'down';
  try {
    await sql`SELECT 1`;
    db = 'ok';
  } catch {
    db = 'down';
  }
  return Response.json(
    { ok: true, version: APP_VERSION, db },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
