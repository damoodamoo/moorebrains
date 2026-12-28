import { redirect } from '@sveltejs/kit';
import { currentGame, getPlayers, listPins } from '#lib/server/spelling.ts';

export function load({ locals }) {
	const game = currentGame(locals.player!.household);
	if (!game) redirect(303, '/maze');
	return { game, players: getPlayers(game.household), pins: listPins(game.household) };
}
