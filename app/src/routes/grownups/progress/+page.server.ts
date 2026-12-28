// Grown-ups' progress report across every game, for the household of whoever's signed in.
import { pastGames, report } from '#lib/server/spelling.ts';
import { overview } from '#lib/server/sats.ts';

export function load({ locals }) {
	const hh = locals.player!.household;
	const spelling = report(hh);
	return {
		players: spelling.map((r) => ({
			...r,
			sats: r.player.year === 6 ? overview({ id: r.player.id, household: hh }) : null
		})),
		games: pastGames(hh)
	};
}
