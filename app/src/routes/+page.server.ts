import { getPlayers, wallet } from '#lib/server/db.ts';
import { currentGame, pastGames } from '#lib/server/spelling.ts';

export function load() {
	const maze = currentGame();
	return {
		players: getPlayers().map((p) => ({ ...p, wallet: wallet(p.id) })),
		maze: {
			rooms: maze?.runs.length ?? 0, target: maze?.rooms_target ?? 6, crystals: maze?.crystals ?? 0, playing: !!maze,
			best: Math.max(0, ...pastGames().map((g) => g.dome_score ?? 0))
		}
	};
}
