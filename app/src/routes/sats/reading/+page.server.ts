// Reading Room: pick a reading text. Past texts are Crown copyright: the Moore household only.
import { readingTexts } from '#lib/sats/present-reading.ts';

export function load({ locals }) {
	const p = locals.player!;
	return { texts: p.year === 6 ? readingTexts(p.household) : [], name: p.name, year: p.year };
}
