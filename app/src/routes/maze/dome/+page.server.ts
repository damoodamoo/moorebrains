import { redirect } from '@sveltejs/kit';
import { currentGame, domeSetup, getPlayers } from '#lib/server/spelling.ts';

export function load() {
	const game = currentGame();
	if (!game) redirect(303, '/maze');
	return { game, players: getPlayers(), ...domeSetup(game) };
}
