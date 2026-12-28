import { domeScores, spellingPlayers, roomScores } from '#lib/server/spelling.ts';

export function load({ locals }) {
	const hh = locals.player!.household;
	return { players: spellingPlayers(hh), rooms: roomScores(hh), dome: domeScores(hh) };
}
