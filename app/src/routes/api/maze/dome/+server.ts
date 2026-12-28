import { error } from '@sveltejs/kit';
import { currentGame, finishGame } from '#lib/server/spelling.ts';

export async function POST({ request }) {
	const { seconds, score } = await request.json();
	const game = currentGame();
	if (!game) error(400, 'No game in progress');
	finishGame(game.id, Number(seconds), Number(score));
	return Response.json({ ok: true });
}
