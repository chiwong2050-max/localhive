import sql from '@/app/api/utils/sql';
import { getFullUser } from '@/lib/server';

function makeCode(): string {
  // 8-char friendly code, no ambiguous characters
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

export async function GET() {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });

  // Ensure the member has an invite code
  let rows = await sql`SELECT invite_code FROM profiles WHERE id = ${me.user.id}`;
  if (!rows[0]?.invite_code) {
    let code = makeCode();
    // Retry in the unlikely event of a collision
    for (let i = 0; i < 5; i++) {
      const clash = await sql`SELECT 1 FROM profiles WHERE invite_code = ${code} LIMIT 1`;
      if (!clash.length) break;
      code = makeCode();
    }
    await sql`UPDATE profiles SET invite_code = ${code} WHERE id = ${me.user.id}`;
    rows = await sql`SELECT invite_code FROM profiles WHERE id = ${me.user.id}`;
  }

  // Real count: people who signed up through this member's link
  const invited = await sql`
    SELECT u.id, u.created_at FROM "user" u WHERE u.invited_by = ${me.user.id} ORDER BY u.created_at DESC`;
  const count = invited.length;

  return Response.json({
    inviteCode: rows[0]?.invite_code ?? null,
    invitedCount: count,
    invited: invited.map((r: { id: string; created_at: string }) => ({
      joined: r.created_at,
      month: new Date(r.created_at).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }),
    })),
  });
}
