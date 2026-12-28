import { error } from '@sveltejs/kit';
import { getPlayer, recordAttempt } from '#lib/server/spelling.ts';

export async function POST({ request, locals }) {
	const a = await request.json();
	if (getPlayer(String(a.playerId))?.household !== locals.player!.household) error(403, 'Not your player');
	recordAttempt({
		runId: Number(a.runId), playerId: String(a.playerId), wordId: Number(a.wordId),
		typed: String(a.typed ?? ''), solved: Boolean(a.solved), tries: Number(a.tries), clues: Number(a.clues)
	});
	return Response.json({ ok: true });
}
