import { error } from '@sveltejs/kit';
import { buyItem, getPlayers, saveLook, wallet } from '#lib/server/db.ts';

export async function POST({ request }) {
	const b = await request.json();
	if (!getPlayers().some((p) => p.id === b.playerId)) error(400, 'Unknown player');
	if (b.action === 'buy') return Response.json({ ...buyItem(b.playerId, String(b.itemId)), wallet: wallet(b.playerId) });
	if (b.action === 'save') return Response.json({ look: saveLook(b.playerId, b.look ?? {}) });
	error(400, 'Unknown action');
}
