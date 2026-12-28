// Pure game logic — no DB, no DOM. Shared by server and client.

/**
 * gaps     – fill in the tricky letters
 * full     – spell the whole word (the SATs format)
 * choose   – pick the correct spelling from several options
 * scramble – put the word's own letters in the right order
 */
export type Mode = 'gaps' | 'full' | 'choose' | 'scramble';
export const MODES: Mode[] = ['gaps', 'full', 'choose', 'scramble'];

/** Leitner box → days before a word is due for review again. */
export const INTERVAL_DAYS = [0, 0, 1, 3, 7, 14];
export const SECURE_BOX = 4;
const DAY = 86_400_000;

/**
 * Indices of letters to blank out, from a comma-separated list of tricky substrings
 * matched in order (e.g. "cc,mm" for accommodate). Falls back to the middle of the word.
 */
export function gapIndices(word: string, tricky: string): number[] {
	const out: number[] = [];
	let from = 0;
	for (const part of tricky.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) {
		const at = word.toLowerCase().indexOf(part, from);
		if (at < 0) continue;
		for (let i = at; i < at + part.length; i++) if (!out.includes(i)) out.push(i);
		from = at + part.length;
	}
	if (out.length === 0 || out.length >= word.length) {
		const mid = Math.floor(word.length / 2);
		return word.length <= 2 ? [word.length - 1] : [mid - 1, mid];
	}
	return out.sort((a, b) => a - b);
}

// Mode weights by Leitner box. Older players get whole-word spelling early and often;
// younger players get more recognition (choose) and letter-ordering (scramble) practice.
const WEIGHTS: Record<'older' | 'younger', Record<number, Partial<Record<Mode, number>>>> = {
	older: {
		0: { gaps: 35, full: 35, choose: 30 },
		1: { gaps: 25, full: 50, scramble: 15, choose: 10 },
		2: { full: 85, scramble: 10, choose: 5 }
	},
	younger: {
		0: { choose: 40, gaps: 40, scramble: 20 },
		1: { gaps: 40, scramble: 30, full: 30 },
		2: { full: 70, gaps: 30 }
	}
};

/** Pick a puzzle type for a word, given how well it's known (box) and the player's age group. */
export function pickMode(box: number, older: boolean, rand: () => number = Math.random): Mode {
	const w = WEIGHTS[older ? 'older' : 'younger'][Math.min(box, 2)];
	const total = Object.values(w).reduce((a, b) => a + (b ?? 0), 0);
	let r = rand() * total;
	for (const [m, n] of Object.entries(w) as [Mode, number][]) if ((r -= n) < 0) return m;
	return 'full';
}

/** Modes for a whole room — guarantees at least two different puzzle types. */
export function pickModes(boxes: number[], older: boolean, rand: () => number = Math.random): Mode[] {
	const modes = boxes.map((b) => pickMode(b, older, rand));
	if (modes.length > 2 && new Set(modes).size === 1) {
		const alt: Mode = modes[0] === 'full' ? (older ? 'choose' : 'gaps') : 'full';
		modes[Math.floor(rand() * modes.length)] = alt;
	}
	return modes;
}

/** Recognising or re-ordering a word can't make it "secure" — only spelling it can. */
export const MODE_CAP: Record<Mode, number> = { choose: 2, scramble: 2, gaps: 3, full: 5 };

export type AttemptResult = { solved: boolean; tries: number; clues: number };

export function nextBox(box: number, r: AttemptResult, mode: Mode = 'full'): number {
	if (!r.solved) return 0;
	if (r.tries === 1 && r.clues === 0) return box >= MODE_CAP[mode] ? box : box + 1;
	return box;
}

/** Room score out of 100: 10 per word right first time (no clue), 5 per word got in the end. */
export function roomScore(results: (AttemptResult | null)[]): number {
	return results.reduce((s, r) => s + (!r?.solved ? 0 : r.tries === 1 && r.clues === 0 ? 10 : 5), 0);
}

/** n distinct plausible misspellings (fewer if the word doesn't allow that many). */
export function misspellings(word: string, n: number, real: Set<string>, rand: () => number = Math.random): string[] {
	const out = new Set<string>();
	for (let k = 0; k < n * 15 && out.size < n; k++) out.add(misspell(word, real, rand));
	if (out.size < n) {
		// fallbacks for short words: drop, swap or double one letter
		const extra: string[] = [];
		for (let i = 1; i < word.length; i++) {
			extra.push(word.slice(0, i) + word.slice(i + 1));
			if (i < word.length - 1) extra.push(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
			extra.push(word.slice(0, i) + word[i] + word.slice(i));
		}
		for (const e of shuffle(extra, rand)) {
			if (out.size >= n) break;
			if (e !== word && e.length >= 2 && !real.has(e)) out.add(e);
		}
	}
	out.delete(word);
	return [...out].slice(0, n);
}

export type Candidate = { id: number; box: number | null; lastSeen: number | null; wrong: number };

/**
 * Pick n words for a room: struggling words first, then due reviews, then new words,
 * with a little randomness so rooms feel different. Excluded ids are never picked.
 */
export function selectWords(
	cands: Candidate[],
	n: number,
	exclude: Set<number> = new Set(),
	now = Date.now(),
	rand: () => number = Math.random
): number[] {
	const scored = cands
		.filter((c) => !exclude.has(c.id))
		.map((c) => {
			let score: number;
			if (c.box === null || c.lastSeen === null) score = 40 + rand() * 20; // new
			else {
				const days = (now - c.lastSeen) / DAY;
				if (c.box <= 1) score = 100 + Math.min(days, 30) + c.wrong;
				else if (days >= INTERVAL_DAYS[c.box]) score = 60 + days / INTERVAL_DAYS[c.box];
				else score = rand() * 10;
			}
			return { id: c.id, score };
		})
		.sort((a, b) => b.score - a.score)
		.slice(0, n)
		.map((s) => s.id);
	return shuffle(scored, rand);
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** Deterministic PRNG (mulberry32) so a room's layout is stable for a given seed. */
export function seeded(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Split a sentence around the target word so the UI can blank it. */
export function splitSentence(sentence: string, word: string): [string, string] | null {
	const m = new RegExp(`\\b${word}\\b`, 'i').exec(sentence);
	if (!m) return null;
	return [sentence.slice(0, m.index), sentence.slice(m.index + m[0].length)];
}

// ---------- misspellings (for the Dome) ----------

const VOWELS = 'aeiou';
const isV = (c: string) => VOWELS.includes(c);
const DOUBLES = 'bcdfglmnprstz'; // letters English actually doubles

const SWAPS: [string, string][] = [
	['ie', 'ei'], ['ei', 'ie'], ['tion', 'sion'], ['cious', 'tious'], ['ible', 'able'], ['able', 'ible'],
	['ance', 'ence'], ['ence', 'ance'], ['ant', 'ent'], ['ent', 'ant'], ['ary', 'ery'], ['ery', 'ary'],
	['ous', 'us'], ['ful', 'full'], ['ure', 'er'], ['le', 'el'], ['ea', 'ee'], ['ai', 'ay'], ['ph', 'f'],
	['ough', 'uff'], ['ould', 'ud'], ['our', 'or'], ['au', 'or'], ['ey', 'y'], ['kn', 'n'], ['wr', 'r'],
	['mb', 'm'], ['gn', 'n'], ['rh', 'r'], ['wh', 'w'], ['sc', 's'], ['ght', 't'], ['ch', 'sh'], ['qu', 'kw'],
	['y', 'i'], ['oo', 'u'], ['eau', 'eu'], ['ise', 'ize']
];

function replaceAt(w: string, at: number, len: number, by: string) {
	return w.slice(0, at) + by + w.slice(at + len);
}

const RULES: ((w: string, rand: () => number) => string | null)[] = [
	// undouble a double letter: embarrass → embarass
	(w, rand) => {
		const spots = [...w].map((_, i) => i).filter((i) => i > 0 && w[i] === w[i - 1]);
		if (!spots.length) return null;
		const i = spots[Math.floor(rand() * spots.length)];
		return replaceAt(w, i, 1, '');
	},
	// double a single consonant between vowels: definite → deffinite
	(w, rand) => {
		const spots = [...w].map((_, i) => i).filter((i) => i > 0 && i < w.length - 1 && DOUBLES.includes(w[i]) && isV(w[i - 1]) && isV(w[i + 1]));
		if (!spots.length) return null;
		const i = spots[Math.floor(rand() * spots.length)];
		return replaceAt(w, i, 1, w[i] + w[i]);
	},
	// spelling-pattern swaps: necessary → neccessery etc.
	(w, rand) => {
		const opts = SWAPS.filter(([a]) => w.includes(a));
		if (!opts.length) return null;
		const [a, b] = opts[Math.floor(rand() * opts.length)];
		const at = w.indexOf(a);
		return replaceAt(w, at, a.length, b);
	},
	// unstressed vowel swap: definite → definate, separate → seperate
	(w, rand) => {
		const spots = [...w].map((_, i) => i).filter((i) => i >= 2 && i <= w.length - 2 && 'aei'.includes(w[i]));
		if (!spots.length) return null;
		const i = spots[Math.floor(rand() * spots.length)];
		return replaceAt(w, i, 1, w[i] === 'a' ? 'e' : 'a');
	},
	// drop a consonant from a cluster: government → goverment
	(w, rand) => {
		const spots = [...w].map((_, i) => i).filter((i) => i > 0 && i < w.length - 1 && !isV(w[i]) && !isV(w[i + 1]) && w[i] !== w[i + 1]);
		if (!spots.length) return null;
		const i = spots[Math.floor(rand() * spots.length)];
		return replaceAt(w, i, 1, '');
	}
];

/** A plausible wrong spelling of `word` that isn't a real word from `real`. */
export function misspell(word: string, real: Set<string> = new Set(), rand: () => number = Math.random): string {
	for (const rule of shuffle(RULES, rand)) {
		const out = rule(word, rand);
		if (out && out !== word && out.length >= 2 && !real.has(out)) return out;
	}
	// last resort: swap two adjacent letters in the middle
	const i = Math.max(1, Math.min(word.length - 2, Math.floor(word.length / 2)));
	const swapped = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
	return swapped !== word ? swapped : word + word[word.length - 1];
}
