import { getPlayers, wallet } from '#lib/server/db.ts';

export function load({ url }) {
	const players = getPlayers().map((p) => ({ ...p, wallet: wallet(p.id) }));
	return { players, who: url.searchParams.get('player') ?? players[0]?.id };
}
