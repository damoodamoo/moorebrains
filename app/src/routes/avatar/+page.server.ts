import { getPlayer, wallet } from '#lib/server/db.ts';

export function load({ url, locals }) {
	// the Style Studio dresses whoever is signed in on this device
	const players = locals.device.map((id) => getPlayer(id)!).filter(Boolean).map((p) => ({ ...p, wallet: wallet(p.id) }));
	const want = url.searchParams.get('player');
	return { players, who: players.some((p) => p.id === want) ? want! : locals.player!.id };
}
