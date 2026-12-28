import { error } from '@sveltejs/kit';
import { getSession } from '#lib/server/sats.ts';

export function load({ params, locals }) {
	const p = locals.player!;
	const s = getSession(Number(params.id), p.id);
	if (!s) error(404, 'Not found');
	return { s, player: { id: p.id, name: p.name, colour: p.colour, look: p.look } };
}
