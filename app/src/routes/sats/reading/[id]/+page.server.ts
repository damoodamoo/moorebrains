import { error } from '@sveltejs/kit';
import { getSession } from '#lib/server/sats.ts';
import { readingText } from '#lib/sats/present-reading.ts';

export function load({ params, locals }) {
	const p = locals.player!;
	const s = getSession(Number(params.id), p.id);
	if (!s) error(404, 'Not found');
	const textId = (s.qs[0] as { textId?: string } | undefined)?.textId;
	const text = textId ? readingText(textId, p.household) : null;
	if (!text) error(404, 'No reading text for this session');
	return { s, text, player: { id: p.id, name: p.name, colour: p.colour, look: p.look } };
}
