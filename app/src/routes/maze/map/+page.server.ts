import { redirect } from '@sveltejs/kit';
import { currentGame, getPlayers, listPins } from '#lib/server/spelling.ts';

export function load() {
	const game = currentGame();
	if (!game) redirect(303, '/maze');
	return { game, players: getPlayers(), pins: listPins() };
}
