import { error } from '@sveltejs/kit';
import { buyItem, renamePlayer, saveLook, saveThumb, wallet } from '#lib/server/db.ts';

export async function POST({ request, locals }) {
	const b = await request.json();
	// you can only dress the players signed in on this device
	if (!locals.device.includes(b.playerId)) error(403, 'Not signed in on this device');
	if (b.action === 'buy') return Response.json({ ...buyItem(b.playerId, String(b.itemId)), wallet: wallet(b.playerId) });
	if (b.action === 'save') return Response.json({ look: saveLook(b.playerId, b.look ?? {}) });
	if (b.action === 'rename') return Response.json(renamePlayer(b.playerId, String(b.name ?? '')));
	if (b.action === 'thumb') { saveThumb(b.playerId, String(b.image ?? '')); return Response.json({ ok: true }); }
	error(400, 'Unknown action');
}
