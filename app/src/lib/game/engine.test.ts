import { describe, it, expect } from 'vitest';
import { gapIndices, misspell, misspellings, nextBox, pickMode, pickModes, roomScore, selectWords, splitSentence, seeded } from './engine';
import { SEED_WORDS } from '../words/data';

const real = new Set(SEED_WORDS.map((w) => w.word));

describe('seed data', () => {
	it('every word appears in its own sentence and is unique', () => {
		const seen = new Set<string>();
		for (const w of SEED_WORDS) {
			expect(splitSentence(w.sentence, w.word), `${w.word}: "${w.sentence}"`).not.toBeNull();
			expect(seen.has(w.word), `duplicate ${w.word}`).toBe(false);
			seen.add(w.word);
		}
	});

	it('tricky bits produce sensible gaps for every word', () => {
		for (const w of SEED_WORDS) {
			const g = gapIndices(w.word, w.tricky);
			expect(g.length, w.word).toBeGreaterThan(0);
			expect(g.every((i) => i >= 0 && i < w.word.length), w.word).toBe(true);
			if (w.word.length > 2) expect(g.length, w.word).toBeLessThan(w.word.length);
		}
	});
});

describe('gapIndices', () => {
	it('matches tricky parts in order', () => {
		expect(gapIndices('accommodate', 'cc,mm')).toEqual([1, 2, 4, 5]);
		expect(gapIndices('conscience', 'sc')).toEqual([3, 4]);
	});
});

describe('misspell', () => {
	it('never returns the real word or another real word', () => {
		const rand = seeded(42);
		for (const w of SEED_WORDS) {
			for (let k = 0; k < 5; k++) {
				const m = misspell(w.word, real, rand);
				expect(m, w.word).not.toBe(w.word);
				expect(real.has(m), `${w.word} → ${m}`).toBe(false);
			}
		}
	});
});

describe('nextBox', () => {
	const clean = { solved: true, tries: 1, clues: 0 };
	it('promotes on a clean first try, resets on failure, holds otherwise', () => {
		expect(nextBox(1, clean)).toBe(2);
		expect(nextBox(3, { solved: false, tries: 3, clues: 0 })).toBe(0);
		expect(nextBox(3, { solved: true, tries: 2, clues: 0 })).toBe(3);
		expect(nextBox(3, { solved: true, tries: 1, clues: 1 })).toBe(3);
	});
	it('only whole-word spelling can make a word secure', () => {
		expect(nextBox(2, clean, 'choose')).toBe(2);
		expect(nextBox(3, clean, 'gaps')).toBe(3);
		expect(nextBox(3, clean, 'full')).toBe(4);
		expect(nextBox(4, clean, 'choose')).toBe(4); // never demotes a known word
	});
});

describe('puzzle modes', () => {
	it('Pip sometimes spells new words in full; every type turns up', () => {
		const rand = seeded(7);
		const pip0 = new Set(Array.from({ length: 300 }, () => pickMode(0, true, rand)));
		expect(pip0.has('full')).toBe(true);
		expect(pip0.has('choose')).toBe(true);
		const all = new Set([0, 1, 2].flatMap((b) => Array.from({ length: 300 }, () => pickMode(b, true, rand))));
		expect(all.size).toBe(4);
	});
	it('a room always mixes at least two types', () => {
		const rand = seeded(9);
		for (let k = 0; k < 200; k++) expect(new Set(pickModes(Array(10).fill(5), true, rand)).size).toBeGreaterThan(1);
	});
	it('choose options are distinct misspellings', () => {
		const rand = seeded(3);
		for (const w of SEED_WORDS) {
			const opts = misspellings(w.word, 4, real, rand);
			expect(new Set(opts).size, w.word).toBe(opts.length);
			expect(opts.includes(w.word), w.word).toBe(false);
			expect(opts.length, w.word).toBeGreaterThanOrEqual(2);
		}
	});
	it('room score: 10 first time, 5 eventually, 0 locked', () => {
		expect(roomScore([{ solved: true, tries: 1, clues: 0 }, { solved: true, tries: 2, clues: 0 }, { solved: false, tries: 3, clues: 0 }, null])).toBe(15);
	});
});

describe('selectWords', () => {
	const now = Date.now();
	const cands = Array.from({ length: 40 }, (_, i) => ({ id: i, box: null, lastSeen: null, wrong: 0 }));

	it('picks n unique words and respects exclusions', () => {
		const ex = new Set([0, 1, 2, 3, 4]);
		const ids = selectWords(cands, 10, ex, now, seeded(1));
		expect(new Set(ids).size).toBe(10);
		expect(ids.some((id) => ex.has(id))).toBe(false);
	});

	it('prefers struggling words', () => {
		const withStruggle = cands.map((c) => (c.id === 30 ? { ...c, box: 0, lastSeen: now - 86_400_000, wrong: 3 } : c));
		expect(selectWords(withStruggle, 10, new Set(), now, seeded(2))).toContain(30);
	});
});
