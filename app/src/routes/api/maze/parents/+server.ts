import { error } from '@sveltejs/kit';
import { clearPins, getPlayers, listPins, setPins } from '#lib/server/spelling.ts';
import { roomById } from '#lib/game/rooms.ts';

export function GET() {
	return Response.json({ pins: listPins(), players: getPlayers() });
}

export async function POST({ request }) {
	const b = await request.json();
	if (!getPlayers().some((p) => p.id === b.playerId) || !roomById(b.roomId)) error(400, 'Unknown player or room');
	if (b.action === 'pin') return Response.json(setPins(b.playerId, b.roomId, String(b.text ?? '')));
	if (b.action === 'clear') { clearPins(b.playerId, b.roomId); return Response.json({ ok: true }); }
	error(400, 'Unknown action');
}
