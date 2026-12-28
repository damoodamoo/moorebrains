import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Word } from './pdf.ts';

const here = dirname(fileURLToPath(import.meta.url));
/** sats-papers/ root (with trailing slash) */
export const BASE = resolve(here, '../../../sats-papers') + '/';
export const OUT = resolve(here, '../../data/sats') + '/';
export const IMG = resolve(here, '../../data/sats/img') + '/'; // served by routes/sats/img (household-checked), never from static/

export type Line = { y: number; x: number; text: string; words: Word[] };

/** group words into lines by y (tolerance in points), joining with spaces in x order */
export function lines(ws: Word[], tol = 3): Line[] {
	const sorted = [...ws].sort((a, b) => a.y - b.y || a.x - b.x);
	const out: Line[] = [];
	for (const w of sorted) {
		const l = out.at(-1);
		if (l && Math.abs(l.y - w.y) <= tol) l.words.push(w);
		else out.push({ y: w.y, x: w.x, text: '', words: [w] });
	}
	for (const l of out) {
		l.words.sort((a, b) => a.x - b.x);
		l.x = l.words[0].x;
		// letter-spaced lines (single letters as separate items, e.g. "W e w i l l"): only big gaps are spaces
		const singles = l.words.filter((w) => w.s.trim().length === 1).length;
		const gaps = l.words.slice(1).map((w, i) => w.x - (l.words[i].x + l.words[i].w)).sort((a, b) => a - b);
		const spaced = l.words.length > 6 && singles / l.words.length > 0.7;
		const thr = spaced ? Math.max(2.5, (gaps[Math.floor(gaps.length * 0.4)] ?? 0) * 1.8 + 1) : 1.5;
		let s = '';
		let end = -Infinity;
		for (const w of l.words) {
			const gap = w.x - end;
			const t = thr === 1.5 && /[.!?,;:’”)]$/.test(s) && /^[A-Z‘“(]/.test(w.s.trim()) ? 0.3 : thr;
			s += s && gap > t && !s.endsWith(' ') && !w.s.startsWith(' ') ? ' ' : '';
			const ls = /^(\S )+\S$/.test(w.s.trim()) ? w.s.trim().replace(/ /g, '') : w.s; // letter-spaced word
			s += spaced ? ls.trim() : ls;
			end = w.x + w.w;
		}
		l.text = s.replace(/\s+/g, ' ').trim();
	}
	return out;
}

/** tidy extracted text: ligatures, odd spaces, curly quotes kept */
export const cleanText = (s: string) =>
	s.replace(/\/f_i/g, 'fi').replace(/\/f_l/g, 'fl').replace(/\uFB01/g, 'fi').replace(/\uFB02/g, 'fl').replace(/\u00a0/g, ' ')
		.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
