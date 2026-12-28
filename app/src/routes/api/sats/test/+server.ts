import { error } from '@sveltejs/kit';
import { isGrownup } from '#lib/server/auth.ts';
import { beginTest, createTest, deleteTest, finishTest, gradeAnswer, paperInfo, saveAnswer, type TestPaper } from '#lib/server/tests.ts';
import type { Response as Answer } from '#lib/sats/q.ts';

export async function POST({ request, locals, cookies }) {
	const p = locals.player!;
	if (p.year !== 6) error(403, 'Real Practice is for Year 6');
	const b = await request.json();
	const id = Number(b.id);
	switch (b.action) {
		case 'create': {
			if (!paperInfo(b.paper)) error(400, 'Unknown paper');
			const t = createTest(p, { source: b.source === 'mock' ? 'mock' : 'past', paper: b.paper as TestPaper, year: b.year ? String(b.year) : undefined });
			if (!t) error(400, "That paper isn't available");
			return Response.json({ id: t });
		}
		case 'begin': {
			const t = beginTest(id, p.id);
			if (!t) error(400, 'No such test');
			return Response.json(t);
		}
		case 'save':
			return Response.json({ ok: saveAnswer(id, p.id, Number(b.idx), b.response as Answer) });
		case 'finish': {
			const t = await finishTest(id, p.id);
			if (!t) error(400, 'No such test');
			return Response.json(t);
		}
		case 'grade': {
			if (!isGrownup(cookies)) error(403, 'Grown-ups only');
			const t = gradeAnswer(id, p.id, Number(b.idx), Number(b.marks));
			if (!t) error(400, 'No such answer');
			return Response.json(t);
		}
		case 'delete':
			deleteTest(id, p.id);
			return Response.json({ ok: true });
	}
	error(400, 'Unknown action');
}
