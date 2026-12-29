import { error } from '@sveltejs/kit';
import { anotherGo, answer, finish, startSession, type Mode } from '#lib/server/sats.ts';
import type { Response as Answer } from '#lib/sats/q.ts';

const MODES: Mode[] = ['daily', 'sprint', 'grammar', 'topic', 'reading', 'problems'];

export async function POST({ request, locals }) {
	const p = locals.player!;
	if (p.year !== 6) error(403, 'SATs Dash is for Year 6');
	const b = await request.json();
	switch (b.action) {
		case 'start': {
			if (!MODES.includes(b.mode)) error(400, 'Unknown mode');
			const s = startSession(p, b.mode, { n: Number(b.n) || undefined, topic: b.topic ? String(b.topic) : undefined, kind: ['maths', 'reasoning', 'gps'].includes(b.kind) ? b.kind : undefined, textId: b.textId ? String(b.textId) : undefined });
			return Response.json({ id: s.id });
		}
		case 'answer': {
			const r = await answer(Number(b.id), p.id, Number(b.idx), b.response as Answer, Number(b.ms) || 0);
			if (!r) error(400, 'No such question');
			return Response.json(r);
		}
		case 'another': {
			const r = anotherGo(Number(b.id), p.id, Number(b.idx));
			if (!r) error(400, 'No retry available');
			return Response.json(r);
		}
		case 'finish': {
			const r = finish(Number(b.id), p.id, typeof b.villain === 'string' ? b.villain : undefined);
			if (!r) error(400, 'No such session');
			return Response.json(r);
		}
	}
	error(400, 'Unknown action');
}
