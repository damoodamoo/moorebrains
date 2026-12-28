import { overview } from '#lib/server/sats.ts';

export function load({ locals }) {
	const p = locals.player!;
	return { player: { id: p.id, name: p.name, year: p.year, colour: p.colour, look: p.look, points: p.points }, ...(p.year === 6 ? overview(p) : { topics: [], recent: [], dailyToday: false, streak: 0, pastPapers: false }) };
}
