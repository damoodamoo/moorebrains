import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { presentPast } from './present.ts';
import { mark, normText } from './marking.ts';
import type { Item } from './types.ts';
import type { Q, Response } from './q.ts';

const load = (f: string): Item[] => (existsSync(`data/sats/${f}.json`) ? JSON.parse(readFileSync(`data/sats/${f}.json`, 'utf8')) : []);
const items = [...load('arithmetic'), ...load('gps')];
const qs = items.map((it) => [it, presentPast(it)] as const);
const playable = qs.filter((x): x is readonly [Item, Q] => !!x[1]);

/** the official answer, as a response */
function right(q: Q): Response {
	switch (q.input.type) {
		case 'number': return { type: 'number', value: q.answer.number![0] };
		case 'tick': return { type: 'tick', picked: q.answer.options! };
		case 'circle': {
			const pool = q.input.words.map((w) => normText(w).replace(/[^a-z0-9'-]/g, ''));
			const key = (w: string) => normText(w).replace(/[^a-z0-9'-]/g, '');
			return { type: 'circle', picked: q.answer.words!.map((w) => { const i = pool.indexOf(key(w)); pool[i] = '\u0000'; return i; }) };
		}
		case 'punct': {
			// read the inserted marks back out of the rebuilt answer: whatever sits between one word and the next
			const tokens = q.input.tokens, s = q.answer.punct![1], inserted: Record<number, string> = {};
			let pos = 0;
			tokens.forEach((t, i) => {
				const at = s.indexOf(t, pos);
				const between = s.slice(pos, at).trim();
				if (between) inserted[i - 1] = between;
				pos = at + t.length;
			});
			const tail = s.slice(pos).trim();
			if (tail) inserted[tokens.length - 1] = tail;
			return { type: 'punct', inserted };
		}
		case 'text': return { type: 'text', value: q.answer.text![0] };
	}
}
function wrong(q: Q): Response {
	switch (q.input.type) {
		case 'number': return { type: 'number', value: '987654321' };
		case 'tick': { const off = q.input.options.find((o) => !q.answer.options!.includes(o)); return { type: 'tick', picked: off ? [off] : [] }; }
		case 'circle': { const key = (w: string) => normText(w).replace(/[^a-z0-9'-]/g, ''), want = q.answer.words!.map(key); return { type: 'circle', picked: [q.input.words.findIndex((w) => !want.includes(key(w)))] }; }
		case 'punct': return { type: 'punct', inserted: {} };
		case 'text': return { type: 'text', value: 'zzz qqq' };
	}
}

describe('past papers → playable questions', () => {
	it('presents most of the bank', () => {
		const table: Record<string, [number, number]> = {};
		for (const [it, q] of qs) { const k = `${it.paper} ${it.kind}`; table[k] ??= [0, 0]; table[k][1]++; if (q) table[k][0]++; }
		console.table(Object.fromEntries(Object.entries(table).map(([k, [p, t]]) => [k, { playable: p, of: t }])));
		const arith = qs.filter(([it]) => it.paper === 'arithmetic');
		expect(arith.filter(([, q]) => q).length / arith.length).toBeGreaterThan(0.97);
		expect(playable.filter(([it]) => it.paper === 'gps1').length).toBeGreaterThan(280);
	});

	it('marks every official answer correct, and a wrong one wrong', () => {
		const bad: string[] = [];
		for (const [it, q] of playable) {
			const r = mark(q, right(q)), w = mark(q, wrong(q));
			if (!r.correct || r.marks !== q.marks) bad.push(`${it.id}: official answer marked wrong`);
			if (w.correct) bad.push(`${it.id}: wrong answer marked right`);
		}
		expect(bad).toEqual([]);
	});

	it('keeps the real layout and marks', () => {
		for (const [it, q] of playable) {
			expect(q.prompt.every((l) => l.trim().length > 0)).toBe(true);
			if (q.input.type === 'number') expect(q.input.template).toContain('□');
			if (it.kind === 'long-mult' || it.kind === 'long-div') expect(q.marks).toBe(2);
			if (q.input.type === 'tick') expect(q.input.pick).toBe(q.answer.options!.length);
			expect(q.difficulty).toBeGreaterThanOrEqual(0);
			expect(q.difficulty).toBeLessThanOrEqual(1);
		}
	});
});
