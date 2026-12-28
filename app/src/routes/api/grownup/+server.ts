import { error } from '@sveltejs/kit';
import { PICS, getPlayers, removePlayer, setPin, validPin } from '#lib/server/db.ts';
import { forgetPlayer } from '#lib/server/spelling.ts';
import { grownupLogin, isGrownup } from '#lib/server/auth.ts';

/** Grown-ups: everyone's accounts. Needs GROWNUP_PASSWORD in production. */
export function GET({ cookies }) {
	if (!isGrownup(cookies)) return Response.json({ grownup: false, needsPassword: !!process.env.GROWNUP_PASSWORD });
	return Response.json({
		grownup: true, pics: PICS,
		players: getPlayers().map(({ id, name, year, household, hasPin, colour, points }) => ({ id, name, year, household, hasPin, colour, points }))
	});
}

export async function POST({ request, cookies, url }) {
	const b = await request.json();
	if (b.action === 'login') return Response.json({ ok: grownupLogin(cookies, url, String(b.password ?? '')) });
	if (!isGrownup(cookies)) error(403, 'Grown-ups only');
	if (b.action === 'setPin') {
		if (!validPin(b.pin)) error(400, 'Pick 4 pictures');
		setPin(String(b.id), b.pin);
		return Response.json({ ok: true });
	}
	if (b.action === 'remove') {
		forgetPlayer(String(b.id));
		removePlayer(String(b.id));
		return Response.json({ ok: true });
	}
	error(400, 'Unknown action');
}
