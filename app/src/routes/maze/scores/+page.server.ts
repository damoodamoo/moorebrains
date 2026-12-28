import { domeScores, spellingPlayers, roomScores } from '#lib/server/spelling.ts';

export function load() {
	return { players: spellingPlayers(), rooms: roomScores(), dome: domeScores() };
}
