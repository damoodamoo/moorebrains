import { overview } from '#lib/server/sats.ts';
import { onTrack as track } from '#lib/server/predict.ts';

export function load({ locals }) {
	const p = locals.player!;
	const onTrack = p.year === 6 ? track(p.id) : null;
	return { onTrack, player: { id: p.id, name: p.name, year: p.year, colour: p.colour, look: p.look, points: p.points }, ...(p.year === 6 ? overview(p) : { topics: [], recent: [], dailyToday: false, streak: 0, pastPapers: false }) };
}
