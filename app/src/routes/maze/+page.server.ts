import { currentGame, spellingPlayers, pastGames } from '#lib/server/spelling.ts';

export function load({ locals }) {
	const hh = locals.player!.household;
	const games = pastGames(hh);
	return {
		players: spellingPlayers(hh),
		game: currentGame(hh),
		best: Math.max(0, ...games.map((g) => g.dome_score ?? 0))
	};
}
