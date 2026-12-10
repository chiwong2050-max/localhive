import sql from '@/app/api/utils/sql';
import { getSessionUser } from '@/lib/server';

/** Called once by a new member (during onboarding) to record who invited them. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const { code } = await request.json();
  const clean = String(code || '')
    .trim()
    .toLowerCase()
    .slice(0, 16);
  if (!clean) return Response.json({ error: 'Missing code' }, { status: 400 });

  // Find the inviter by code (cannot be yourself)
  const inviter = await sql`SELECT id FROM profiles WHERE invite_code = ${clean} LIMIT 1`;
  if (!inviter[0] || inviter[0].id === user.id) return Response.json({ ok: false });

  // Only record once
  await sql`UPDATE "user" SET invited_by = ${inviter[0].id} WHERE id = ${user.id} AND invited_by IS NULL`;
  return Response.json({ ok: true });
}
