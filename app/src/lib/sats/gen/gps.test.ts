import { describe, expect, it } from 'vitest';
import { DOMAINS, generate, gpsPaper, solution } from './gps.ts';
import { mark, punctuate, normText } from '../marking.ts';
import type { Q, Response } from '../q.ts';

const SEEDS = Array.from({ length: 30 }, (_, i) => i * 101 + 7);
const DIFFS = [0, 0.5, 1];
const all: Q[] = DOMAINS.flatMap((d) => SEEDS.flatMap((s) => DIFFS.map((x) => generate(d.code, x, s))));

/** a response that should be marked wrong */
function wrong(q: Q): Response {
	switch (q.input.type) {
		case 'tick': return { type: 'tick', picked: [q.input.options.find((o) => !q.answer.options!.includes(o))!] };
		case 'circle': { const right = new Set((solution(q) as Extract<Response, { type: 'circle' }>).picked); return { type: 'circle', picked: [q.input.words.findIndex((_, i) => !right.has(i))] }; }
		case 'punct': return { type: 'punct', inserted: {} };
		case 'text': return { type: 'text', value: 'banana' };
		default: throw new Error('unexpected input');
	}
}

describe('GPS generator', () => {
	it('covers every domain', () => {
		for (const d of DOMAINS) expect(() => generate(d.code, 0.5, 1)).not.toThrow();
	});

	it('is deterministic', () => {
		expect(generate('G5.11', 0.5, 42)).toEqual(generate('G5.11', 0.5, 42));
	});

	it('marks every answer correct and a distractor wrong', () => {
		for (const q of all) {
			const s = solution(q);
			expect(s, q.id).toBeTruthy();
			expect(mark(q, s!).correct, `${q.id} right answer`).toBe(true);
			expect(mark(q, wrong(q)).correct, `${q.id} wrong answer`).toBe(false);
		}
	});

	it('tick-one questions have exactly one correct option and no repeats', () => {
		for (const q of all) if (q.input.type === 'tick') {
			expect(q.input.options.filter((o) => q.answer.options!.includes(o)).length, q.id).toBe(1);
			expect(new Set(q.input.options.map(normText)).size, q.id).toBe(q.input.options.length);
			expect(q.input.options.length).toBeGreaterThanOrEqual(3);
		}
	});

	it('circled words exist in the sentence', () => {
		for (const q of all) if (q.input.type === 'circle') {
			expect(q.target).toBe(q.input.words.join(' '));
			for (const w of q.answer.words!) expect(q.input.words.some((x) => x.replace(/[^\w'’-]/g, '') === w), `${q.id}: ${w}`).toBe(true);
			expect((solution(q) as Extract<Response, { type: 'circle' }>).picked.length).toBe(q.input.pick);
		}
	});

	it('punctuation answers rebuild from the tokens, and the palette has the marks needed', () => {
		for (const q of all) if (q.input.type === 'punct') {
			const s = solution(q) as Extract<Response, { type: 'punct' }>;
			expect(punctuate(q.input.tokens, s.inserted), q.id).toBe(q.answer.punct![0]);
			for (const m of Object.values(s.inserted)) expect(q.input.palette, `${q.id} palette`).toContain(m);
			expect(q.answer.punct![0]).not.toMatch(/[{}[\]]/);
		}
	});

	it('uses British spellings and no leftover markup', () => {
		const US = /\b(color|favorite|center|theater|realize|organize|gray|mom|traveling|neighbor|flavor|honor|apologize|recognize)\b/i;
		for (const q of all) {
			const t = [...q.prompt, q.target ?? '', ...(q.input.type === 'tick' ? q.input.options : []), ...(q.method ?? [])].join(' ');
			expect(t, q.id).not.toMatch(US);
			expect(q.target ?? '', q.id).not.toMatch(/[{}[\]]/);
		}
	});

	it('has at least 30 different questions for every domain (so daily practice rarely repeats)', () => {
		const key = (q: Q) => [q.prompt.join('|'), q.target ?? '', q.input.type === 'tick' ? [...q.input.options].sort().join('|') : ''].join('#');
		for (const d of DOMAINS) {
			const seen = new Set<string>();
			for (let s = 0; s < 200; s++) seen.add(key(generate(d.code, [0, 0.5, 1][s % 3], s * 7919 + 13)));
			expect(seen.size, `${d.code} (${d.name}) distinct questions`).toBeGreaterThanOrEqual(30);
		}
	});

	it('every question says how to make a fresh one on the same topic', () => {
		for (const q of all) expect(q.twin, q.id).toEqual({ subject: 'gps', domain: q.domains[0], difficulty: q.difficulty });
	});

	it('builds a 50-mark paper with no duplicates, getting harder', () => {
		for (const seed of [1, 2, 3]) {
			const p = gpsPaper(seed);
			expect(p.reduce((a, q) => a + q.marks, 0)).toBe(50);
			const keys = p.map((q) => q.prompt.join('|') + (q.target ?? '') + (q.input.type === 'tick' ? q.input.options.join('|') : ''));
			expect(new Set(keys).size).toBe(p.length);
			expect(new Set(p.map((q) => q.id)).size).toBe(p.length);
			expect(p[0].difficulty).toBe(0); expect(p.at(-1)!.difficulty).toBe(1);
			for (const q of p) expect(mark(q, solution(q)!).correct).toBe(true);
			expect(new Set(p.flatMap((q) => q.domains)).size).toBeGreaterThan(30);
		}
	});
});
