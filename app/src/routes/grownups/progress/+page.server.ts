// Grown-ups' progress report across every game, for the household of whoever's signed in.
import { pastGames, report } from '#lib/server/spelling.ts';
import { overview } from '#lib/server/sats.ts';
import { heatmap, predict, predictionHistory, weekly } from '#lib/server/predict.ts';

export function load({ locals }) {
	const hh = locals.player!.household;
	const spelling = report(hh);
	return {
		players: spelling.map((r) => ({
			...r,
			sats: r.player.year === 6 ? overview({ id: r.player.id, household: hh }) : null,
			// "is she on track?": predicted scaled scores, their weekly trend, and the curriculum heat map
			prediction: r.player.year === 6 ? predict(r.player.id) : null,
			history: r.player.year === 6 ? predictionHistory(r.player.id) : [],
			heat: r.player.year === 6 ? heatmap(r.player.id) : []
		})),
		weekly: weekly(hh),
		games: pastGames(hh)
	};
}
