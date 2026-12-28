import { newGame } from '#lib/server/spelling.ts';

export function POST({ locals }) {
	return Response.json({ gameId: newGame(locals.player!.household) });
}
