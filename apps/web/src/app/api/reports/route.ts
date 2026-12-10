import sql from '@/app/api/utils/sql';
import { getSessionUser, getFullUser } from '@/lib/server';

export const REPORT_REASONS = ['Harassment', 'Spam', 'Unsafe', 'Fake', 'Not appropriate', 'Other'];

/** Rule-based spam checks: link-heavy, repeated text, banned words. */
function spamCheck(text: string): string | null {
  const links = text.match(/https?:\/\//g)?.length ?? 0;
  if (links >= 3) return 'Link-heavy text';
  const words = text.toLowerCase().split(/\s+/);
  if (words.length >= 8) {
    const unique = new Set(words);
    if (unique.size / words.length < 0.4) return 'Repeated text';
  }
  const banned = ['crypto', 'casino', 'viagra', 'loan offer', 'make money fast', 'forex'];
  const lower = text.toLowerCase();
  const hit = banned.find((w) => lower.includes(w));
  if (hit) return `Banned word: ${hit}`;
  return null;
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const reason = REPORT_REASONS.find((r) => r === b.reason) || 'Other';
  const note = String(b.note || '')
    .trim()
    .slice(0, 2000);
  if (!b.target_type || !b.target_id)
    return Response.json({ error: 'Missing report details' }, { status: 400 });

  const combined = `${reason} ${note}`;
  const autoFlag = spamCheck(combined);

  await sql`INSERT INTO reports (reporter_id, target_type, target_id, reason, note, auto_flagged) VALUES (${user.id}, ${String(b.target_type).slice(0, 40)}, ${String(b.target_id).slice(0, 100)}, ${reason}, ${note}, ${autoFlag !== null})`;

  // Three reports from different members hide content until reviewed
  const count =
    await sql`SELECT COUNT(DISTINCT reporter_id)::int AS c FROM reports WHERE target_type = ${String(b.target_type)} AND target_id = ${String(b.target_id)} AND status = 'open'`;
  if ((count[0]?.c ?? 0) >= 3) {
    await sql`UPDATE reports SET hidden_content = TRUE WHERE target_type = ${String(b.target_type)} AND target_id = ${String(b.target_id)} AND status = 'open'`;
    if (b.target_type === 'group_post') {
      await sql`DELETE FROM group_posts WHERE id = ${Number(b.target_id)}`;
    } else if (b.target_type === 'event') {
      await sql`UPDATE events SET status = 'hidden' WHERE id = ${Number(b.target_id)}`;
    } else if (b.target_type === 'group') {
      await sql`UPDATE groups SET visibility = 'members-only' WHERE id = ${Number(b.target_id)}`;
    }
  }

  return Response.json({ ok: true, autoFlagged: autoFlag !== null });
}

/** Appeal a suspension. */
export async function PUT(request: Request) {
  const me = await getFullUser();
  if (!me) return Response.json({ error: 'Not signed in' }, { status: 401 });
  const b = await request.json();
  const message = String(b.message || '')
    .trim()
    .slice(0, 2000);
  if (!message) return Response.json({ error: 'Please write a short message' }, { status: 400 });
  await sql`INSERT INTO appeals (user_id, message) VALUES (${me.user.id}, ${message})`;
  return Response.json({ ok: true });
}
