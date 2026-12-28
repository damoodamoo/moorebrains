import { error } from '@sveltejs/kit';
import { stripForSession } from '#lib/server/comics.ts';

/** GET /api/comic?session=ID → { id, strip } — the reward strip for a finished Daily Dash (made on first ask, then kept) */
export async function GET({ url, locals }) {
	const p = locals.player;
	if (!p) error(401, 'Who is playing?');
	const id = Number(url.searchParams.get('session'));
	if (!Number.isInteger(id) || id <= 0) error(400, 'session=ID needed');
	const saved = await stripForSession(id, p);
	if (!saved) error(404, 'No comic for that session');
	return Response.json({ id: saved.id, strip: saved.strip });
}
