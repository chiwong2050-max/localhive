import sql from '@/app/api/utils/sql';
import { getSessionUser } from '@/lib/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = (body.message || '').trim();
    if (!message) return Response.json({ error: 'Message is required' }, { status: 400 });
    const user = await getSessionUser();
    await sql`INSERT INTO feedback (user_id, page, kind, message) VALUES (${user?.id ?? null}, ${String(body.page || '').slice(0, 200)}, ${body.kind === 'idea' ? 'idea' : 'problem'}, ${String(message).slice(0, 4000)})`;
    return Response.json({ ok: true });
  } catch (e) {
    console.error('feedback error', e);
    return Response.json({ error: 'Could not save feedback' }, { status: 500 });
  }
}
