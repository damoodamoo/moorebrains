import { newGame } from '#lib/server/spelling.ts';

export function POST() {
	return Response.json({ gameId: newGame() });
}
