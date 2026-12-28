// New full-length papers in the format of the real KS2 SATs, for Real Practice (timed full tests).
// Each paper's topic mix and running order is modelled on the 10 real papers (2016-sample … 2026) in
// data/sats/*.json: how often each content code comes up per paper, how many marks it carries, and
// where in the paper it usually sits (0 = first question, 1 = last). Questions come from the
// generators in gen/, so every one can be marked automatically.
import type { Q } from './q.ts';
import { rng } from './gen/arithmetic.ts';
import * as arith from './gen/arithmetic.ts';
import * as reasoning from './gen/reasoning.ts';
import * as gps from './gen/gps.ts';
import { SPELL_WORDS } from './gen/spelling-bank.ts';

export type MockPaper = 'arithmetic' | 'reasoning2' | 'reasoning3' | 'gps1' | 'spelling';

type R = ReturnType<typeof rng>;
/** code → [times it appears across the 10 real papers, marks across them, mean position in paper 0..1] */
type Table = Record<string, [number, number, number]>;

// Derived from data/sats/*.json (items grouped by paper, first domain code, position = (number − 1) / (last − 1)),
// restricted to the codes our generators cover.
const ARITH: Table = { '4C6b': [34, 34, 0.24], '6F4': [31, 31, 0.8], '6R2': [28, 28, 0.79], '6C7b': [20, 40, 0.8], '6C7a': [19, 38, 0.67], '4C2': [18, 18, 0.16], '5F5': [15, 15, 0.87], '6F5b': [14, 14, 0.79], '4C7': [12, 12, 0.2], '6F9a': [12, 12, 0.49], '5F8': [11, 11, 0.45], '6F9b': [11, 11, 0.71], '3C2': [10, 10, 0.11], '3C7': [10, 10, 0.17], '5F4': [10, 10, 0.55], '6C9': [10, 10, 0.71], '4F8': [9, 9, 0.37], '5C6b': [8, 8, 0.39], '3N2b': [7, 7, 0.13], '5F10': [7, 7, 0.46], '5C2': [7, 7, 0.47], '5C7b': [7, 7, 0.49], '3C1': [6, 6, 0.17], '4C6a': [6, 6, 0.16], '5C6a': [6, 6, 0.34], '6F5a': [6, 6, 0.43], '4F4': [5, 5, 0.38], '5C5d': [5, 5, 0.47], '3F4': [4, 4, 0.42], '6N3': [3, 3, 0.36], '4N3a': [2, 2, 0], '3C4': [2, 2, 0.2], '3C6': [2, 2, 0.37], '4N2b': [1, 1, 0], '3N3': [1, 1, 0.06], '5C7a': [1, 2, 0.63] };
const R2: Table = { '6A2': [9, 10, 0.58], '6R1': [8, 13, 0.71], '6C8': [6, 12, 0.81], '6S1': [6, 7, 0.64], '6A4': [6, 8, 0.88], '5N4': [5, 9, 0.49], '6R4': [4, 6, 0.66], '6F11': [4, 6, 0.73], '4S1': [4, 4, 0.1], '6S3': [4, 8, 0.84], '6N5': [4, 4, 0.36], '6R2': [3, 4, 0.88], '5F10': [3, 4, 0.62], '6M8a': [3, 4, 0.97], '6P2': [3, 4, 0.83], '6C5': [3, 4, 0.64], '5M5': [3, 4, 0.57], '5M9a': [2, 4, 0.58], '4F10b': [2, 3, 0.45], '5S1': [2, 2, 0.15], '5M4': [2, 3, 0.5], '6G4a': [2, 3, 0.9], '6P3': [2, 2, 0.84], '4S2': [2, 2, 0], '6A3': [2, 2, 0.32], '5N3b': [2, 2, 0.58], '4M7a': [1, 1, 0.45] };
const R3: Table = { '6A2': [9, 10, 0.6], '6C8': [8, 17, 0.73], '5S1': [8, 10, 0.35], '6R1': [6, 9, 0.75], '6P2': [5, 6, 0.29], '6P3': [5, 5, 0.77], '5M9a': [4, 7, 0.53], '4F10b': [4, 8, 0.26], '6R2': [4, 8, 0.68], '6N5': [4, 4, 0.09], '5F10': [3, 5, 0.71], '6G4a': [3, 3, 0.66], '6S1': [3, 5, 0.51], '5M4': [2, 2, 1], '6R4': [2, 4, 0.8], '6F11': [2, 3, 0.67], '4S1': [2, 2, 0.16], '6S3': [2, 5, 0.86], '6A4': [2, 2, 0.84], '5N4': [2, 3, 0.4], '6C5': [2, 4, 0.38], '5M5': [2, 3, 0.7], '5M7b': [1, 3, 0.83], '4S2': [1, 1, 0.36], '6A3': [1, 1, 0.95], '5N3b': [1, 1, 0.17] };
const GPS: Table = { 'G5.9': [24, 25, 0.34], 'G5.8': [20, 20, 0.53], 'G4.4': [19, 19, 0.8], 'G6.1': [18, 19, 0.36], 'G6.2': [16, 16, 0.39], 'G1.6': [15, 15, 0.73], 'G1.4': [14, 14, 0.62], 'G3.4': [13, 13, 0.58], 'G3.1a': [12, 12, 0.52], 'G5.6b': [12, 12, 0.3], 'G1.1': [11, 12, 0.63], 'G4.1a': [11, 11, 0.57], 'G5.6a': [11, 12, 0.5], 'G5.10': [11, 11, 0.36], 'G1.3': [10, 10, 0.49], 'G1.5a': [10, 10, 0.69], 'G1.7': [10, 10, 0.68], 'G1.8': [10, 10, 0.71], 'G1.9': [10, 10, 0.5], 'G2.2': [10, 10, 0.27], 'G3.2': [10, 10, 0.81], 'G5.1': [10, 10, 0.59], 'G5.7': [10, 10, 0.51], 'G5.11': [10, 10, 0.35], 'G5.13': [10, 10, 0.62], 'G6.3': [10, 10, 0.36], 'G7.1': [10, 10, 0.24], 'G1.2': [9, 10, 0.52], 'G1.5': [9, 9, 0.33], 'G2.3': [9, 9, 0.39], 'G4.1c': [9, 9, 0.37], 'G4.1d': [9, 9, 0.64], 'G5.12': [9, 9, 0.37], 'G1.5b': [8, 8, 0.59], 'G4.1b': [8, 8, 0.65], 'G4.2': [8, 8, 0.32], 'G5.5': [8, 8, 0.29], 'G3.3': [7, 7, 0.74], 'G5.3': [7, 7, 0.03], 'G7.2': [7, 7, 0.3], 'G1.6a': [6, 6, 0.73], 'G2.1': [6, 6, 0.34], 'G3.1': [6, 6, 0.46], 'G6.4': [6, 6, 0.61], 'G2.4': [5, 5, 0.64], 'G4.3': [5, 5, 0.84] };

export const PAPER_MARKS: Record<MockPaper, number> = { arithmetic: 40, reasoning2: 35, reasoning3: 35, gps1: 50, spelling: 20 };

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** a per-question seed for the generators (kept small: some multiply it) */
const sub = (...parts: (string | number)[]) => hash(parts.join('|')) % 1_000_000;

/** n codes in proportion to how often they come up (systematic sampling: each code gets ⌊e⌋ or ⌈e⌉ of its expected e) */
function allocate(r: R, table: Table, n: number, weight = (c: string) => table[c][0]): string[] {
	const codes = Object.keys(table).map((c) => [c, r.next()] as const).sort((a, b) => a[1] - b[1]).map(([c]) => c);
	const total = codes.reduce((a, c) => a + weight(c), 0);
	const out: string[] = [];
	let cum = 0, k = 0;
	const u = r.next();
	for (const c of codes) {
		cum += (weight(c) / total) * n;
		while (k < n && u + k < cum) { out.push(c); k++; }
	}
	while (out.length < n) out.push(codes[out.length % codes.length]); // rounding guard
	return out;
}

/** easy → hard by where each code usually sits on the real paper, with some shuffle; then split up repeats */
function order(r: R, codes: string[], pos: (c: string) => number, jitter: number): string[] {
	const seq = codes.map((c) => [c, pos(c) + (r.next() - 0.5) * jitter] as const).sort((a, b) => a[1] - b[1]).map(([c]) => c);
	for (let i = 1; i < seq.length; i++) {
		if (seq[i] !== seq[i - 1]) continue;
		// swap with the nearest later code that differs from both neighbours
		for (let j = i + 1; j < Math.min(seq.length, i + 6); j++) {
			if (seq[j] !== seq[i] && seq[j] !== seq[i - 1] && seq[j] !== seq[i + 1]) { [seq[i], seq[j]] = [seq[j], seq[i]]; break; }
		}
	}
	return seq;
}

const finish = (q: Q, paper: MockPaper, seed: number, i: number, t: number): Q =>
	// Object.assign keeps the object itself (the GPS generator keys its worked solutions on it)
	Object.assign(q, { id: `mock-${paper}-${seed}-${i + 1}`, source: 'generated' as const, paper, difficulty: t, ref: `New paper · Q${i + 1}` });

/** keep drawing until the question isn't one already on the paper */
function fresh(seen: Set<string>, make: (k: number) => Q, key: (q: Q) => string): Q {
	let q = make(0);
	for (let k = 1; k < 30 && seen.has(key(q)); k++) q = make(k);
	seen.add(key(q));
	return q;
}
const keyOf = (q: Q) => JSON.stringify([q.prompt, q.target ?? '', q.input]);

// ---------------------------------------------------------------- Paper 1: arithmetic
// 36 questions, 40 marks: two long multiplications and two long divisions at 2 marks each (as on every real paper).
function arithmetic(seed: number): Q[] {
	const r = rng(hash(`mock|arithmetic|${seed}`));
	const one = Object.fromEntries(Object.entries(ARITH).filter(([c]) => !['6C7a', '6C7b', '5C7a'].includes(c)));
	const codes = [...allocate(r, one, 32), '6C7a', '6C7a', '6C7b', '6C7b'];
	const plan = order(r, codes, (c) => ARITH[c][2], 0.25);
	const seen = new Set<string>();
	return plan.map((code, i) => {
		const t = i / (plan.length - 1);
		const q = fresh(seen, (k) => arith.generate(code, t, sub('ar', seed, i, k)), keyOf);
		if (code === '6C7a' || code === '6C7b') q.marks = 2;
		return finish(q, 'arithmetic', seed, i, t);
	});
}

/** at most `max` of any one code (only a quarter of the real papers' topics have generators, so the common ones would crowd in) */
function capped(codes: string[], table: Table, max: number): string[] {
	const count = new Map<string, number>(), spare = Object.keys(table).sort((a, b) => table[b][0] - table[a][0]);
	return codes.map((c) => {
		if ((count.get(c) ?? 0) >= max) c = spare.find((s) => !codes.includes(s) && !count.has(s)) ?? c;
		count.set(c, (count.get(c) ?? 0) + 1);
		return c;
	});
}

// ---------------------------------------------------------------- Papers 2 and 3: reasoning
// About 26 questions and 35 marks. Real papers give 2 marks to roughly a third of their questions, mostly
// multi-step problems later on; the generators flag some, and the rest are chosen by each code's real 2-mark rate.
function reasoningPaper(paper: 'reasoning2' | 'reasoning3', seed: number): Q[] {
	const table = paper === 'reasoning2' ? R2 : R3, other = paper === 'reasoning2' ? R3 : R2;
	const all: Table = {};
	for (const d of reasoning.DOMAINS) {
		const a = table[d.code], b = other[d.code];
		const n = (a?.[0] ?? 0) + 0.3 * (b?.[0] ?? 0) + 0.3;
		const m = (a?.[1] ?? 0) + 0.3 * (b?.[1] ?? 0) + 0.3;
		all[d.code] = [n, m, a?.[2] ?? b?.[2] ?? (d.band[0] + d.band[1]) / 2];
	}
	const twoRate = (c: string) => (all[c][1] - all[c][0]) / all[c][0];
	const r = rng(hash(`mock|${paper}|${seed}`));
	const n0 = r.int(24, 27);
	for (const n of [n0, n0 - 1, n0 + 1, n0 - 2, n0 + 2, n0 + 3, n0 + 4]) {
		const pr = rng(hash(`mock|${paper}|${seed}|${n}`));
		const plan = order(pr, capped(allocate(pr, all, n), all, 2), (c) => all[c][2], 0.3);
		const seen = new Set<string>();
		const qs = plan.map((code, i) => {
			const t = i / (n - 1);
			return finish(fresh(seen, (k) => reasoning.generate(code, t, sub(paper, seed, i, k)), keyOf), paper, seed, i, t);
		});
		let total = qs.reduce((a, q) => a + q.marks, 0);
		if (total > 35) continue;
		const promote = qs
			.filter((q) => q.marks === 1 && q.difficulty >= 0.3 && (q.method?.length ?? 0) >= 2 && q.input.type === 'number')
			.sort((a, b) => twoRate(b.domains[0]) - twoRate(a.domains[0]) || b.difficulty - a.difficulty);
		for (const q of promote) {
			if (total >= 35) break;
			q.marks = 2; q.prompt = [...q.prompt, 'Show your method on paper.']; total++;
		}
		if (total === 35) return qs;
	}
	throw new Error(`Couldn't build a 35-mark ${paper} for seed ${seed}`);
}

// ---------------------------------------------------------------- GPS Paper 1
// 50 one-mark questions; the real papers mix topics more than maths does, so the order is looser.
function gps1(seed: number): Q[] {
	const r = rng(hash(`mock|gps1|${seed}`));
	const plan = order(r, allocate(r, GPS, 50), (c) => GPS[c][2], 0.45);
	const seen = new Set<string>();
	return plan.map((code, i) => {
		const t = i / (plan.length - 1);
		let q = fresh(seen, (k) => gps.generate(code, t, sub('gps', seed, i, k)), keyOf);
		// open answers need a marker; Real Practice papers mark themselves
		for (let k = 100; q.answer.open && k < 130; k++) q = gps.generate(code, t, sub('gps', seed, i, k));
		return finish(q, 'gps1', seed, i, t);
	});
}

// ---------------------------------------------------------------- GPS Paper 2: spelling
// 20 words, easiest first: the pool (sorted by difficulty) is cut into 20 bands and one word is drawn
// from each, using each KS2 spelling rule at most once.
function spelling(seed: number): Q[] {
	const r = rng(hash(`mock|spelling|${seed}`));
	const n = 20, size = SPELL_WORDS.length / n, used = new Set<string>();
	return Array.from({ length: n }, (_, i) => {
		const band = SPELL_WORDS.slice(Math.floor(i * size), Math.floor((i + 1) * size));
		const ok = band.filter((w) => !w.group || !used.has(w.group));
		const w = r.pick(ok.length ? ok : band);
		if (w.group) used.add(w.group);
		const t = i / (n - 1);
		const target = w.sentence.replace(new RegExp(`(?<![\\w’'-])${w.word.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}(?![\\w’'-])`), '______');
		const q: Q = {
			id: '', source: 'generated', subject: 'gps', paper: 'spelling', domains: ['S'], marks: 1,
			prompt: [], target, input: { type: 'text', lines: 1 }, answer: { text: [w.word] },
			difficulty: t, spoken: { word: w.word, sentence: w.sentence }
		};
		return finish(q, 'spelling', seed, i, t);
	});
}

/** A complete new paper in the real format: same marks, similar topic mix, rising difficulty. Same seed → same paper. */
export function mockPaper(paper: MockPaper, seed: number): Q[] {
	switch (paper) {
		case 'arithmetic': return arithmetic(seed);
		case 'reasoning2': case 'reasoning3': return reasoningPaper(paper, seed);
		case 'gps1': return gps1(seed);
		case 'spelling': return spelling(seed);
	}
}
