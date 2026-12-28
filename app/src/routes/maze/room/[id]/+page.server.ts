import { error, redirect } from '@sveltejs/kit';
import { currentGame, getPlayer, listPins } from '#lib/server/spelling.ts';
import { roomById, ZONES } from '#lib/game/rooms.ts';

export function load({ params, url, locals }) {
	const game = currentGame(locals.player!.household);
	if (!game) redirect(303, '/maze');
	const room = roomById(params.id);
	const player = getPlayer(url.searchParams.get('player') ?? '');
	if (!room || !player || player.household !== game.household) error(404, 'Room or player not found');
	if (game.runs.some((r) => r.room_id === room.id)) redirect(303, '/maze/map');
	const pinned = listPins(game.household).find((p) => p.playerId === player.id && p.roomId === room.id)?.words.length ?? 0;
	return { game, room, zone: ZONES[room.zone], player, pinned, roomsLeft: game.rooms_target - game.runs.length };
}
