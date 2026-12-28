import { redirect } from '@sveltejs/kit';
import { listStrips } from '#lib/server/comics.ts';

export function load({ locals }) {
	if (!locals.player) redirect(303, '/');
	return { name: locals.player.name, colour: locals.player.colour, strips: listStrips(locals.player.id) };
}
