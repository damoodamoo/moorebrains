import { redirect } from '@sveltejs/kit';
import { PICS, getPlayer } from '#lib/server/db.ts';
import { VILLAIN_IDS } from '#lib/sats/villains.ts';
import { writeSession } from '#lib/server/auth.ts';

export function load({ locals, url, cookies }) {
	// /who?switch=<id>: a quick switch from the hub
	const sw = url.searchParams.get('switch');
	if (sw && locals.device.includes(sw)) {
		writeSession(cookies, url, locals.device, sw);
		redirect(303, '/');
	}
	return {
		players: locals.device.map((id) => getPlayer(id)!).filter(Boolean).map(({ id, name, year, colour, look, thumb, points }) => ({ id, name, year, colour, look, thumb, points })),
		// two villains heckle from the corners (picked here so the server and browser agree)
		hecklers: [...VILLAIN_IDS].sort(() => Math.random() - 0.5).slice(0, 2),
		current: locals.player?.id ?? null,
		pics: PICS
	};
}
