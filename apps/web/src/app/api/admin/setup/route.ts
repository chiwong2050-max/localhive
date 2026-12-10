import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

/**
 * One-time admin setup.
 *
 * The FIRST member to call this endpoint becomes an admin. After that the
 * endpoint is permanently disabled — further calls return 403.
 *
 * To change who is admin afterwards, run SQL on the server:
 *   UPDATE profiles SET role = 'admin' WHERE id = '<user-id>';
 *   UPDATE profiles SET role = 'member' WHERE id = '<old-admin-id>';
 *
 * Documented in README.md → "Becoming the first admin".
 */
export async function POST() {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });

  const existingAdmins = await sql`SELECT COUNT(*)::int AS c FROM profiles WHERE role = 'admin'`;
  if ((existingAdmins[0]?.c ?? 0) > 0) {
    return Response.json(
      { error: 'An admin already exists. Ask an admin to promote you, or change roles with SQL.' },
      { status: 403 }
    );
  }

  await sql`UPDATE profiles SET role = 'admin' WHERE id = ${me.user.id}`;
  await sql`INSERT INTO audit_log (actor_id, action, detail) VALUES (${me.user.id}, 'setup-admin', ${me.user.id})`;
  return Response.json({ ok: true, role: 'admin' });
}

/** Check whether setup is still available. */
export async function GET() {
  const admins = await sql`SELECT COUNT(*)::int AS c FROM profiles WHERE role = 'admin'`;
  return Response.json({ available: (admins[0]?.c ?? 0) === 0 });
}
