import { error } from '@sveltejs/kit';
import { practice } from '#lib/server/tests.ts';

export function load({ locals }) {
	const p = locals.player!;
	if (p.year !== 6) error(403, 'Real Practice is for Year 6');
	return { ...practice(p), player: { id: p.id, name: p.name, colour: p.colour, look: p.look } };
}
