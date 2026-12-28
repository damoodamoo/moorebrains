import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DOMAINS, generate, arithmeticPaper } from './arithmetic.ts';
import { mark, parseNumber } from '../marking.ts';
import type { Q } from '../q.ts';

const tpl = (q: Q) => (q.input.type === 'number' ? q.input.template : '');

// ---- an independent evaluator for the printed calculation (exact fractions with BigInt) ----
type Rat = [bigint, bigint];
const g = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
const norm = ([n, d]: Rat): Rat => { if (d < 0n) { n = -n; d = -d; } const k = g(n, d); return [n / k, d / k]; };
const ops: Record<string, (a: Rat, b: Rat) => Rat> = {
	'+': (a, b) => norm([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]), '-': (a, b) => norm([a[0] * b[1] - b[0] * a[1], a[1] * b[1]]),
	'*': (a, b) => norm([a[0] * b[0], a[1] * b[1]]), '/': (a, b) => norm([a[0] * b[1], a[1] * b[0]])
};
/** evaluates a paper-style expression: "2 1/3 − 3/4", "45% of 460", "5² − 10 ÷ 5", "60 ÷ (30 − 24)" */
function evaluate(expr: string): Rat {
	let s = expr.replace(/,(?=\d{3})/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3')
		.replace(/(\d+)% (?:of|\*) /g, '($1/100) * ').replace(/(\d+\/\d+) of /g, '($1) * ');
	// mixed numbers "2 1/3" → (2 + 1/3); plain fractions stay as division of integers (exact in Rat)
	s = s.replace(/(\d+) (\d+)\/(\d+)/g, '($1 + $2/$3)');
	const toks = s.match(/\d+\.\d+|\d+|[-+*/^()]/g)!;
	let i = 0;
	const num = (t: string): Rat => { if (t.includes('.')) { const [a, b] = t.split('.'); return norm([BigInt(a + b), 10n ** BigInt(b.length)]); } return [BigInt(t), 1n]; };
	const atom = (): Rat => { const t = toks[i++]; if (t === '(') { const v = sum(); i++; return v; } return num(t); };
	const pow = (): Rat => { let b = atom(); while (toks[i] === '^') { i++; const e = Number(atom()[0]); let r: Rat = [1n, 1n]; for (let k = 0; k < e; k++) r = ops['*'](r, b); b = r; } return b; };
	const prod = (): Rat => { let v = pow(); while (toks[i] === '*' || toks[i] === '/') { const o = toks[i++]; v = ops[o](v, pow()); } return v; };
	const sum = (): Rat => { let v = prod(); while (toks[i] === '+' || toks[i] === '-') { const o = toks[i++]; v = ops[o](v, prod()); } return v; };
	return sum();
}
/** solves the template for □ when the box is alone on one side; otherwise checks the equation holds */
function check(q: Q) {
	const t = tpl(q), want = q.answer.number![0];
	if (/r\d/.test(want)) return; // remainders are checked separately
	const val = parseNumber(want)!;
	const ans: Rat = [val.n, val.d];
	const [lhs, rhs] = t.split(' = ');
	const sub = (e: string) => e.replace('□', `(${ans[0]}/${ans[1]})`);
	const L = evaluate(sub(lhs)), R = evaluate(sub(rhs));
	expect(L[0] * R[1], `${t} with □ = ${want}`).toBe(R[0] * L[1]);
}

describe('arithmetic generator', () => {
	it('covers every content code in the real Paper 1s', () => {
		const real = JSON.parse(readFileSync('data/sats/arithmetic.json', 'utf8')) as { domains: string[] }[];
		const codes = new Set(real.flatMap((i) => i.domains));
		const have = new Set(DOMAINS.map((d) => d.code));
		expect([...codes].filter((c) => !have.has(c))).toEqual([]);
	});

	it('every generated answer is right (marked by marking.ts and recomputed independently)', () => {
		for (const d of DOMAINS) for (const t of [0, 0.2, 0.5, 0.8, 1]) for (let seed = 1; seed <= 40; seed++) {
			const q = generate(d.code, t, seed);
			expect(q.answer.number?.length, d.code).toBeGreaterThan(0);
			for (const a of q.answer.number!) expect(mark(q, { type: 'number', value: a }).marks, `${d.code} ${tpl(q)} ${a}`).toBe(q.marks);
			expect(mark(q, { type: 'number', value: '987654' }).marks).toBe(0);
			check(q);
			expect(tpl(q)).toContain('□');
			expect(q.method?.length, d.code).toBeGreaterThan(0);
		}
	});

	it('remainder answers are consistent', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const q = generate('5C7b', 0.9, seed);
			const r = q.answer.number!.find((a) => /r/.test(a));
			if (!r) continue;
			const [quo, rem] = r.split('r').map(Number);
			const [n, d] = tpl(q).replace(/,/g, '').match(/\d+/g)!.map(Number);
			expect(quo * d + rem).toBe(n);
			expect(rem).toBeLessThan(d);
		}
	});

	it('numbers are sized like the real papers', () => {
		for (let seed = 1; seed <= 50; seed++) {
			const lm = generate('6C7a', 0.5, seed), ld = generate('6C7b', 0.8, seed), pct = generate('6R2', 0.7, seed);
			expect(lm.marks).toBe(2); expect(ld.marks).toBe(2);
			expect(Number(lm.answer.number![0])).toBeLessThan(1_000_000);
			const [, div] = tpl(ld).replace(/,/g, '').match(/\d+/g)!.map(Number);
			expect(div).toBeGreaterThanOrEqual(12); expect(div).toBeLessThan(60);
			expect(Number.isInteger(Number(pct.answer.number![0]))).toBe(true);
		}
	});

	it('the independent checker catches wrong answers', () => {
		for (const code of ['6F4', '6R2', '6C9', '5C5d', '6F9a', '3N2b', '6N3', '5F5']) {
			const q = generate(code, 0.7, 3);
			const wrong = { ...q, answer: { number: [String((parseNumber(q.answer.number![0])!.n + 1n))] } };
			expect(() => check(wrong), code).toThrow();
		}
	});

	it('is deterministic', () => {
		expect(generate('6F4', 0.7, 9)).toEqual(generate('6F4', 0.7, 9));
		expect(arithmeticPaper(4)).toEqual(arithmeticPaper(4));
	});

	it('builds a full 36-question, 40-mark paper with no repeats, getting harder', () => {
		for (let seed = 1; seed <= 30; seed++) {
			const p = arithmeticPaper(seed);
			expect(p).toHaveLength(36);
			expect(p.reduce((s, q) => s + q.marks, 0)).toBe(40);
			expect(new Set(p.map(tpl)).size).toBe(36);
			expect(p[0].difficulty).toBeLessThan(p[35].difficulty);
			p.forEach(check);
		}
	});
});
