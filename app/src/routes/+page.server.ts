import { board, getPlayer, wallet } from '#lib/server/db.ts';
import { currentGame, pastGames } from '#lib/server/spelling.ts';
import { randomTagline } from '#lib/taglines.ts';

export function load({ locals }) {
	const me = locals.player!;
	const maze = currentGame(me.household);
	return {
		me: { ...me, wallet: wallet(me.id) },
		// others signed in on this device, for the quick switch
		others: locals.device.filter((id) => id !== me.id).map((id) => getPlayer(id)!).filter(Boolean),
		board: board().slice(0, 12),
		tagline: randomTagline(),
		maze: {
			rooms: maze?.runs.length ?? 0, target: maze?.rooms_target ?? 6, crystals: maze?.crystals ?? 0, playing: !!maze,
			best: Math.max(0, ...pastGames(me.household).map((g) => g.dome_score ?? 0))
		}
	};
}
