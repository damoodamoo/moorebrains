import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Item } from './types.ts';
import type { Q, Response } from './q.ts';
import { mark, parseNumber } from './marking.ts';
import { presentReasoning } from './present-reasoning.ts';

const items = JSON.parse(readFileSync(resolve('data/sats/reasoning.json'), 'utf8')) as Item[];
const qs = items.map((it) => [it, presentReasoning(it)] as const).filter((x): x is readonly [Item, Q] => !!x[1]);

const right = (q: Q): Response => (q.input.type === 'number' ? { type: 'number', value: q.answer.number![0] } : { type: 'text', value: q.answer.text![0] });
function wrong(q: Q): Response {
	if (q.input.type === 'number') { const r = parseNumber(q.answer.number![0])!; return { type: 'number', value: String(Number(r.n) / Number(r.d) + 1) }; }
	return { type: 'text', value: 'zzz' };
}

describe('past reasoning questions', () => {
	it('presents a good share of the papers', () => {
		const by: Record<string, number> = {};
		for (const [it] of qs) by[it.year] = (by[it.year] ?? 0) + 1;
		console.log(`reasoning playable: ${qs.length}/${items.length}`, by, 'number:', qs.filter(([, q]) => q.input.type === 'number').length, 'text:', qs.filter(([, q]) => q.input.type === 'text').length);
		expect(qs.length).toBeGreaterThan(180);
	});
	it('marks every official answer right, and a wrong one wrong', () => {
		for (const [it, q] of qs) {
			expect(mark(q, right(q)).correct, it.id).toBe(true);
			expect(mark(q, right(q)).marks, it.id).toBe(it.marks);
			expect(mark(q, wrong(q)).correct, it.id).toBe(false);
		}
	});
	it('shows the page picture and a real question line', () => {
		for (const [it, q] of qs) {
			expect(q.image, it.id).toMatch(/^\/sats\/img\/.+\.png$/);
			expect(q.prompt[0].length, it.id).toBeGreaterThan(10);
			expect(q.subject).toBe('maths');
		}
	});
});
