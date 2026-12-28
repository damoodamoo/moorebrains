// Reading Room: pick a reading text. Past texts are Crown copyright: private use behind the app password.
import { readingTexts } from '#lib/sats/present-reading.ts';

export function load({ locals }) {
	const p = locals.player!;
	return { texts: p.year === 6 ? readingTexts(p.household) : [], name: p.name, year: p.year };
}
