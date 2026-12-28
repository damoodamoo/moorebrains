import { currentGame, spellingPlayers, pastGames } from '#lib/server/spelling.ts';

export function load() {
	const games = pastGames();
	return {
		players: spellingPlayers(),
		game: currentGame(),
		best: Math.max(0, ...games.map((g) => g.dome_score ?? 0))
	};
}
