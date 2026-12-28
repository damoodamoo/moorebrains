import { describe, expect, it } from 'vitest';
import { mockPaper, PAPER_MARKS, type MockPaper } from './mock.ts';
import { REAL_PAPER_WORDS, SPELL_WORDS } from './gen/spelling-bank.ts';
import { solution } from './gen/gps.ts';
import { mark } from './marking.ts';
import type { Q, Response } from './q.ts';
import realSpelling from '../../../data/sats/spelling.json';

const PAPERS = Object.keys(PAPER_MARKS) as MockPaper[];
const SEEDS = [1, 2, 3, 17, 2026];

const right = (q: Q): Response | undefined =>
	q.input.type === 'number' ? { type: 'number', value: q.answer.number![0] }
	: q.subject === 'gps' && q.paper === 'gps1' ? solution(q)
	: q.input.type === 'text' ? { type: 'text', value: q.answer.text![0] } : undefined;

describe('mock papers', () => {
	it('match the real papers’ marks, and every question marks right with its own answer', () => {
		for (const p of PAPERS) for (const s of SEEDS) {
			const qs = mockPaper(p, s);
			expect(qs.reduce((a, q) => a + q.marks, 0), `${p} ${s}`).toBe(PAPER_MARKS[p]);
			expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
			for (const q of qs) {
				expect(q.id).toMatch(new RegExp(`^mock-${p}-${s}-\\d+$`));
				expect(q.paper).toBe(p);
				expect(q.answer.open).toBeFalsy();
				const r = right(q);
				expect(r, q.id).toBeTruthy();
				expect(mark(q, r!), `${q.id}: ${q.prompt.join(' ')}`).toMatchObject({ correct: true, marks: q.marks });
			}
		}
	});

	it('are the right length, rise in difficulty and have no repeated questions', () => {
		expect(mockPaper('arithmetic', 5)).toHaveLength(36);
		expect(mockPaper('arithmetic', 5).filter((q) => q.marks === 2)).toHaveLength(4);
		expect(mockPaper('gps1', 5)).toHaveLength(50);
		expect(mockPaper('spelling', 5)).toHaveLength(20);
		for (const p of PAPERS) {
			const qs = mockPaper(p, 9);
			expect(qs[0].difficulty).toBe(0);
			expect(qs.at(-1)!.difficulty).toBe(1);
			const keys = qs.map((q) => JSON.stringify([q.prompt, q.target, q.input, q.image]));
			expect(new Set(keys).size, p).toBe(qs.length);
		}
	});

	it('are deterministic, and different seeds give different papers', () => {
		for (const p of PAPERS) {
			expect(JSON.stringify(mockPaper(p, 42))).toBe(JSON.stringify(mockPaper(p, 42)));
			expect(JSON.stringify(mockPaper(p, 42))).not.toBe(JSON.stringify(mockPaper(p, 43)));
		}
	});

	it('spelling: gapped sentences, read-aloud text, none of the real papers’ words', () => {
		expect([...REAL_PAPER_WORDS].sort()).toEqual([...new Set(realSpelling.map((x) => x.word.toLowerCase()))].sort());
		expect(SPELL_WORDS.length).toBeGreaterThan(150);
		for (const s of SEEDS) for (const q of mockPaper('spelling', s)) {
			expect(REAL_PAPER_WORDS.has(q.spoken!.word.toLowerCase())).toBe(false);
			expect(q.target!.split('______')).toHaveLength(2);
			expect(q.target!.replace('______', q.spoken!.word)).toBe(q.spoken!.sentence);
		}
	});
});
