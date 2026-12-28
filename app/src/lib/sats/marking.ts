// Marks a response to a Q. Shared by the server (which keeps the score) and the client (instant feedback).
import type { Marked, Q, Response } from './q.ts';

// ---------------------------------------------------------------- numbers as exact fractions
type Rat = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
const rat = (n: bigint, d: bigint): Rat => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };

/** "4,992" "0.25" "3/4" "1 2/3" "−7" "£3.50" "45%" → exact fraction; remainders are handled separately */
export function parseNumber(raw: string): Rat | null {
	let s = raw.trim().replace(/[−–]/g, '-').replace(/[,\s](?=\d{3}\b)/g, '').replace(/[£$€%]|cm|mm|km|kg|g|ml|l|m\b/gi, '').trim();
	const neg = s.startsWith('-'); if (neg) s = s.slice(1).trim();
	let m: RegExpMatchArray | null;
	let r: Rat | null = null;
	if ((m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/))) r = rat(BigInt(m[1]) * BigInt(m[3]) + BigInt(m[2]), BigInt(m[3])); // mixed number
	else if ((m = s.match(/^(\d+)\s*\/\s*(\d+)$/))) r = BigInt(m[2]) === 0n ? null : rat(BigInt(m[1]), BigInt(m[2]));
	else if ((m = s.match(/^(\d*)\.(\d+)$/))) r = rat(BigInt((m[1] || '0') + m[2]), 10n ** BigInt(m[2].length));
	else if ((m = s.match(/^\d+$/))) r = rat(BigInt(s), 1n);
	return r && neg ? { n: -r.n, d: r.d } : r;
}
const remainder = (s: string) => s.replace(/\s+/g, '').toLowerCase().match(/^(\d+)r(\d+)$/);

export function sameNumber(given: string, want: string): boolean {
	const rg = remainder(given), rw = remainder(want);
	if (rw || rg) return !!rg && !!rw && BigInt(rg[1]) === BigInt(rw[1]) && BigInt(rg[2]) === BigInt(rw[2]);
	const a = parseNumber(given), b = parseNumber(want);
	return !!a && !!b && a.n === b.n && a.d === b.d;
}

// ---------------------------------------------------------------- text
/** compare sentences ignoring case, spacing, curly vs straight quotes and dash styles */
export const normText = (s: string) => s.toLowerCase()
	.replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
	.replace(/\s+([,.;:!?)])/g, '$1').replace(/([(])\s+/g, '$1')
	.replace(/\s+/g, ' ').trim();
const normAnswer = (s: string) => normText(s).replace(/[.!]$/, '').trim();

/** builds the sentence from tokens + inserted punctuation. Opening marks (“ ( ‘) attach to the next word. */
export function punctuate(tokens: string[], inserted: Record<number, string>): string {
	let out = '';
	const OPEN = /^[“"‘(]$/;
	for (let i = -1; i < tokens.length; i++) {
		if (i >= 0) out += tokens[i];
		const p = inserted[i];
		const mark = p?.trim();
		if (mark === '-') { out += '-'; continue; } // hyphen: joins the two words ("build-up")
		if (mark && /^[–—]$/.test(mark)) { out += ' ' + mark + ' '; continue; } // dash: spaced on both sides
		if (p) out += OPEN.test(p) ? ' ' + p : p;
		if (i >= 0 && i < tokens.length - 1 && !(p && OPEN.test(p))) out += ' ';
	}
	return out.replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- mark
export function mark(q: Q, r: Response): Marked {
	const full = (ok: boolean, expected?: string): Marked => ({ marks: ok ? q.marks : 0, correct: ok, expected });
	const a = q.answer;
	switch (r.type) {
		case 'number': {
			const want = a.number ?? [];
			// show the friendliest accepted form: a mixed number or decimal over an improper fraction, commas in big numbers
			const nice = want.find((w) => / \d+\//.test(w)) ?? want.find((w) => !w.includes('/') && !/r/.test(w)) ?? want[0];
			const shown = nice && /^-?\d{4,}$/.test(nice) ? Number(nice).toLocaleString('en-GB') : nice?.replace(/(\d+)r(\d+)/, '$1 r $2');
			return full(r.value.trim() !== '' && want.some((w) => sameNumber(r.value, w)), shown);
		}
		case 'tick': {
			// case-sensitive: some questions are about capital letters
			const keep = (x: string) => x.replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
			const want = new Set((a.options ?? []).map(keep)), got = new Set(r.picked.map(keep));
			return full(want.size === got.size && [...want].every((w) => got.has(w)), (a.options ?? []).join(' / '));
		}
		case 'circle': {
			if (q.input.type !== 'circle') return full(false);
			const words = q.input.words, clean = (w: string) => normText(w).replace(/[^a-z0-9'-]/g, '');
			const want = (a.words ?? []).map(clean).sort(), got = r.picked.map((i) => clean(words[i] ?? '')).sort();
			return full(want.length === got.length && want.every((w, i) => w === got[i]), (a.words ?? []).join(', '));
		}
		case 'punct': {
			if (q.input.type !== 'punct') return full(false);
			const s = normText(punctuate(q.input.tokens, r.inserted));
			return full((a.punct ?? []).some((p) => normText(p) === s), a.punct?.[0]);
		}
		case 'text': {
			const got = normAnswer(r.value);
			if ((a.text ?? []).some((t) => normAnswer(t) === got) && got) return full(true, a.text?.[0]);
			// no exact match: open questions go for marking (phase 4); closed ones are wrong
			if (a.open && got) return { marks: 0, correct: false, review: true, expected: a.text?.[0] };
			return full(false, a.text?.[0]);
		}
		case 'paper':
			// done on spare paper: a grown-up marks it against the mark scheme
			return { marks: 0, correct: false, review: r.done };
	}
}

/** nothing answered yet */
export const isEmpty = (r: Response | null) => !r || (r.type === 'number' || r.type === 'text' ? !r.value.trim()
	: r.type === 'tick' || r.type === 'circle' ? !r.picked.length : r.type === 'paper' ? !r.done : !Object.keys(r.inserted).length);
