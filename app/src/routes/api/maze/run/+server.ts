import { error } from '@sveltejs/kit';
import { currentGame, finishRun, getPlayer, startRun } from '#lib/server/spelling.ts';
import { roomById } from '#lib/game/rooms.ts';

export async function POST({ request, locals }) {
	const body = await request.json();
	if (body.action === 'start') {
		const game = currentGame(locals.player!.household);
		const player = getPlayer(body.playerId);
		if (!game || !player || player.household !== locals.player!.household || !roomById(body.roomId)) error(400, 'No game, player or room');
		return Response.json(startRun(game.id, player, body.roomId));
	}
	if (body.action === 'finish') {
		return Response.json({ outcome: finishRun(Number(body.runId), Number(body.solved), Boolean(body.escaped)) });
	}
	error(400, 'Unknown action');
}
