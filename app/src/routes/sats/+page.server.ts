import { overview } from '#lib/server/sats.ts';
import { predict } from '#lib/server/predict.ts';

export function load({ locals }) {
	const p = locals.player!;
	// kid-friendly "on track for 100+?" from the predicted scaled scores (subjects with enough practice only)
	const ready = p.year === 6 ? predict(p.id).filter((x) => x.enough && x.scaled.mid !== null) : [];
	const onTrack = ready.length ? { yes: ready.every((x) => (x.scaled.mid ?? 0) >= 100), subjects: ready.map((x) => ({ name: x.subject === 'gps' ? 'Grammar' : x.name, ok: (x.scaled.mid ?? 0) >= 100 })) } : null;
	return { onTrack, player: { id: p.id, name: p.name, year: p.year, colour: p.colour, look: p.look, points: p.points }, ...(p.year === 6 ? overview(p) : { topics: [], recent: [], dailyToday: false, streak: 0, pastPapers: false }) };
}
