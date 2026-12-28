import { error } from '@sveltejs/kit';
import { getTest } from '#lib/server/tests.ts';
import { isGrownup } from '#lib/server/auth.ts';

export function load({ params, locals, cookies }) {
	const p = locals.player!;
	const t = getTest(Number(params.id), p.id);
	if (!t) error(404, 'Not found');
	return { t, grownup: isGrownup(cookies), player: { id: p.id, name: p.name, colour: p.colour, look: p.look } };
}
