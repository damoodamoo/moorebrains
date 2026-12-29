import { board, getPlayer, wallet } from '#lib/server/db.ts';
import { currentGame, pastGames } from '#lib/server/spelling.ts';
import { randomTagline } from '#lib/taglines.ts';
import { overview, wanted } from '#lib/server/sats.ts';
import { onTrack } from '#lib/server/predict.ts';

export function load({ locals }) {
	const me = locals.player!;
	const maze = currentGame(me.household);
	// Year 6: the hub is SATs Dash's front page (the Spelling Maze moves to a corner icon)
	const o = me.year === 6 ? overview(me) : null;
	return {
		me: { ...me, wallet: wallet(me.id) },
		// others signed in on this device, for the quick switch
		others: locals.device.filter((id) => id !== me.id).map((id) => getPlayer(id)!).filter(Boolean),
		board: board().slice(0, 12),
		tagline: randomTagline(),
		// the Most Wanted wall: villains from SATs Dash boss rounds (Year 6 only)
		wanted: me.year === 6 ? wanted(me.id) : null,
		sats: o && { dailyToday: o.dailyToday, stars: o.stars, streak: o.streak, reviewsDue: o.reviewsDue, onTrack: onTrack(me.id) },
		maze: {
			rooms: maze?.runs.length ?? 0, target: maze?.rooms_target ?? 6, crystals: maze?.crystals ?? 0, playing: !!maze,
			best: Math.max(0, ...pastGames(me.household).map((g) => g.dome_score ?? 0))
		}
	};
}
