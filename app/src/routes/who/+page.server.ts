import { redirect } from '@sveltejs/kit';
import { PICS, getPlayer } from '#lib/server/db.ts';
import { writeSession } from '#lib/server/auth.ts';

export function load({ locals, url, cookies }) {
	// /who?switch=<id>: a quick switch from the hub
	const sw = url.searchParams.get('switch');
	if (sw && locals.device.includes(sw)) {
		writeSession(cookies, url, locals.device, sw);
		redirect(303, '/');
	}
	return {
		players: locals.device.map((id) => getPlayer(id)!).filter(Boolean).map(({ id, name, colour, look, thumb }) => ({ id, name, colour, look, thumb })),
		current: locals.player?.id ?? null,
		pics: PICS
	};
}
