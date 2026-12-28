import { describe, expect, it } from 'vitest';
import { DOMAINS, generate, reasoningSet } from './reasoning.ts';
import { mark, parseNumber } from '../marking.ts';
import type { Q, Response } from '../q.ts';

const right = (q: Q): Response => (q.input.type === 'number' ? { type: 'number', value: q.answer.number![0] } : { type: 'text', value: q.answer.text![0] });
function wrong(q: Q): Response {
	if (q.input.type === 'number') { const r = parseNumber(q.answer.number![0])!; return { type: 'number', value: String(Number(r.n) / Number(r.d) + 1) }; }
	return { type: 'text', value: q.answer.text![0] + '9' };
}

describe('reasoning generator', () => {
	it('every domain × difficulty × seed marks right and wrong correctly', () => {
		for (const d of DOMAINS) for (const diff of [0, 0.25, 0.5, 0.75, 1]) for (let seed = 1; seed <= 40; seed++) {
			const q = generate(d.code, diff, seed);
			const tag = `${d.code} d${diff} s${seed}: ${q.prompt.join(' ')}`;
			expect(mark(q, right(q)).correct, tag).toBe(true);
			expect(mark(q, wrong(q)).correct, tag).toBe(false);
			expect(q.method?.length, tag).toBeGreaterThan(0);
			expect(q.twin).toEqual({ subject: 'maths', domain: d.code, difficulty: diff });
			expect(q.prompt.join(' '), tag).not.toMatch(/NaN|undefined|Infinity|\[object/);
			if (q.input.type === 'number') {
				const v = parseNumber(q.answer.number![0])!;
				expect(Number(v.n) / Number(v.d), tag).toBeGreaterThan(-100);
				expect(Number(v.n) / Number(v.d), tag).toBeLessThan(10_000_000);
			}
		}
	});
	it('is deterministic', () => {
		for (const d of DOMAINS) expect(JSON.stringify(generate(d.code, 0.5, 7))).toBe(JSON.stringify(generate(d.code, 0.5, 7)));
	});
	it('draws diagrams as SVG data URLs', () => {
		for (const code of ['5S1', '6G4a', '4M7a', '5M7b', '6M8a', '6P2', '4S2', '4S1', '6S1', '6S3']) for (const diff of [0.2, 0.8]) {
			const q = generate(code, diff, 3);
			expect(q.image, code).toMatch(/^data:image\/svg\+xml;utf8,%3Csvg/);
			// valid XML: no attribute repeated on an element
			for (const el of decodeURIComponent(q.image!).match(/<[a-z]+ [^>]*>/g)!) { const names = [...el.matchAll(/ ([a-z-]+)="/g)].map((m) => m[1]); expect(new Set(names).size, `${code}: ${el}`).toBe(names.length); }
		}
	});
	it('re-checks the maths independently for the arithmetic-heavy types', () => {
		for (let s = 1; s < 60; s++) {
			const a = generate('6G4a', 0.2, s), n = Number(a.answer.number![0]);
			expect(n > 0 && n < 180).toBe(true);
			const m = generate('6S3', 0.5, s);
			const pts = decodeURIComponent(m.image!).match(/<text[^>]*>(\d+)<\/text>/g)!.map((t) => Number(t.replace(/<[^>]+>/g, ''))).filter((x) => !Number.isNaN(x));
			expect(pts.reduce((x, y) => x + y, 0) / pts.length).toBe(Number(m.answer.number![0]));
		}
	});
	it('builds a varied set', () => {
		const set = reasoningSet(5, 12);
		expect(set).toHaveLength(12);
		expect(new Set(set.map((q) => q.domains[0])).size).toBeGreaterThan(5);
	});
});
