import { recordAttempt } from '#lib/server/spelling.ts';

export async function POST({ request }) {
	const a = await request.json();
	recordAttempt({
		runId: Number(a.runId), playerId: String(a.playerId), wordId: Number(a.wordId),
		typed: String(a.typed ?? ''), solved: Boolean(a.solved), tries: Number(a.tries), clues: Number(a.clues)
	});
	return Response.json({ ok: true });
}
