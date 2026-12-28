import { redirect } from '@sveltejs/kit';
import { currentGame, domeSetup, getPlayers } from '#lib/server/spelling.ts';

export function load({ locals }) {
	const game = currentGame(locals.player!.household);
	if (!game) redirect(303, '/maze');
	return { game, players: getPlayers(game.household), ...domeSetup(game) };
}
