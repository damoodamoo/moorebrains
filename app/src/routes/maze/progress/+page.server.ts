import { pastGames, report } from '#lib/server/spelling.ts';

export function load() {
	return { report: report(), games: pastGames() };
}
