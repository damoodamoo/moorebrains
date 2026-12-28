// Turning positioned PDF words into maths expressions, and evaluating them exactly.
import type { Word } from './pdf.ts';

// ---------------------------------------------------------------- exact rationals
export type Q = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
export const q = (n: bigint, d = 1n): Q => { if (d === 0n) throw new Error('÷0'); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
export const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
export const div = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
export const pow = (a: Q, e: number) => { let r = q(1n); for (let i = 0; i < e; i++) r = mul(r, a); return r; };
export function parseNum(s: string): Q | null {
	const t = s.replace(/,/g, '');
	if (!/^-?\d*\.?\d+$/.test(t)) return null;
	const [i, f = ''] = t.split('.');
	return q(BigInt((i || '0') + f), 10n ** BigInt(f.length));
}
export const show = (a: Q) => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`);
/** exact decimal string if it terminates, else null */
export function toDecimal(a: Q): string | null {
	let d = a.d; let k = 0; while (d % 2n === 0n) { d /= 2n; k++; } let m = 0; while (d % 5n === 0n) { d /= 5n; m++; }
	if (d !== 1n) return null;
	const places = Math.max(k, m); const scaled = (a.n * 10n ** BigInt(places)) / a.d;
	const neg = scaled < 0n; let s = (neg ? -scaled : scaled).toString().padStart(places + 1, '0');
	if (places) s = s.slice(0, -places) + '.' + s.slice(-places);
	s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
	return (neg ? '-' : '') + s;
}

// ---------------------------------------------------------------- tokens from positioned words
export type Atom = { s: string; x: number; y: number; h: number; w: number };
export type Tok = { t: 'num' | 'frac' | 'op' | 'box' | 'word'; s: string; x: number; y: number; h: number; sup?: string; whole?: string };

/** split pdf words into atoms on whitespace, estimating each atom's x */
export function atoms(words: Word[]): Atom[] {
	const out: Atom[] = [];
	for (const w of words) {
		const s = w.s.replace(/\u00a0/g, ' ');
		const cw = w.w / Math.max(1, s.length);
		const re = /\S+/g; let m: RegExpExecArray | null;
		while ((m = re.exec(s))) {
			// separate operators glued to numbers: "(5", "3)", "9 =" etc.
			const parts = m[0].match(/\d[\d,.]*|[A-Za-z]+|[^\d\sA-Za-z]/g) ?? [m[0]];
			let off = m.index;
			for (const p of parts) { const i = s.indexOf(p, off); out.push({ s: p, x: w.x + i * cw, y: w.y, h: w.h, w: p.length * cw }); off = i + p.length; }
		}
	}
	return out;
}

const OPS = new Set(['+', '−', '-', '–', '×', '÷', '=', '(', ')', '%', '{', '}', '|']);
const isNum = (s: string) => /^\d[\d,]*(\.\d+)?$|^\.\d+$/.test(s);

/**
 * Build a token row from atoms: stacked numbers become fractions, a whole number right before a
 * fraction makes a mixed number, small raised numbers become powers.
 */
export function tokens(as: Atom[], o: { fracDy?: [number, number] } = {}): Tok[] {
	const [lo, hi] = o.fracDy ?? [7, 24];
	const used = new Set<Atom>();
	const fr: Tok[] = [];
	const nums = as.filter((a) => isNum(a.s)).sort((a, b) => a.y - b.y);
	for (const top of nums) {
		if (used.has(top)) continue;
		const cx = top.x + top.w / 2;
		const bot = nums.find((b) => b !== top && !used.has(b) && b.y - top.y >= lo && b.y - top.y <= hi && Math.abs(b.x + b.w / 2 - cx) < 9 && Math.abs(b.h - top.h) < 3);
		if (!bot) continue;
		used.add(top); used.add(bot);
		fr.push({ t: 'frac', s: `${top.s.replace(/,/g, '')}/${bot.s.replace(/,/g, '')}`, x: Math.min(top.x, bot.x), y: (top.y + bot.y) / 2, h: top.h });
	}
	const rest = as.filter((a) => !used.has(a));
	const main = rest.length ? Math.max(...rest.map((a) => a.h)) : 0;
	const toks: Tok[] = [...fr];
	for (const a of rest) {
		const t: Tok['t'] = isNum(a.s) ? 'num' : OPS.has(a.s) ? 'op' : 'word';
		toks.push({ t, s: a.s, x: a.x, y: a.y, h: a.h });
	}
	toks.sort((a, b) => a.x - b.x);
	// baseline = typical y of full-size tokens
	const big = toks.filter((t) => t.h >= main - 1);
	const base = big.length ? big.map((t) => t.y).sort((a, b) => a - b)[Math.floor(big.length / 2)] : 0;
	const out: Tok[] = [];
	for (const t of toks) {
		const prev = out.at(-1);
		// superscript: smaller, raised number right after something
		if (t.t === 'num' && prev && t.h < main * 0.8 && t.y < base - 3 && fr.indexOf(t) < 0) { prev.sup = t.s; continue; }
		// mixed number: whole number immediately followed by a fraction (no operator between)
		if (t.t === 'frac' && prev?.t === 'num' && !prev.sup && t.x - prev.x < 30) { prev.t = 'frac'; prev.whole = prev.s; prev.s = t.s; continue; }
		out.push(t);
	}
	return out;
}

/** turn a token row into a readable stem, marking answer boxes with □ */
export function withBoxes(ts: Tok[]): Tok[] {
	const out: Tok[] = [];
	const binop = (s: string) => ['+', '−', '-', '–', '×', '÷', '=', '{', '}', '|'].includes(s);
	ts.forEach((t, i) => {
		if (i === 0 && t.t === 'op' && binop(t.s)) out.push({ t: 'box', s: '□', x: t.x - 1, y: t.y, h: t.h });
		const prev = out.at(-1);
		if (prev && prev.t === 'op' && binop(prev.s) && t.t === 'op' && binop(t.s)) out.push({ t: 'box', s: '□', x: t.x - 1, y: t.y, h: t.h });
		out.push(t);
	});
	return out;
}

export const render = (ts: Tok[], glyph: Record<string, string> = {}) =>
	ts.map((t) => {
		const s = t.t === 'op' ? glyph[t.s] ?? t.s : t.s;
		const v = t.t === 'frac' ? (t.whole ? `${t.whole} ${s}` : s) : s;
		return t.sup ? `${v}^${t.sup}` : v;
	}).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ %/g, '%').replace(/[-–]/g, '−');

// ---------------------------------------------------------------- evaluation
/** Evaluate an arithmetic expression string: + − × ÷, brackets, powers (^), %, "of", fractions, mixed numbers. */
export function evaluate(src: string): Q {
	const toks = src.replace(/−/g, '-').match(/\d+ \d+\/\d+|\d+\/\d+|\d[\d,]*\.?\d*|\.\d+|of|[-+×÷()%^]/g) ?? [];
	let i = 0;
	const peek = () => toks[i];
	const num = (s: string): Q => {
		if (/^\d+ \d+\/\d+$/.test(s)) { const [w, f] = s.split(' '); const [a, b] = f.split('/'); return add(q(BigInt(w)), q(BigInt(a), BigInt(b))); }
		if (s.includes('/')) { const [a, b] = s.split('/'); return q(BigInt(a), BigInt(b)); }
		const v = parseNum(s); if (!v) throw new Error('bad number ' + s); return v;
	};
	function atom(): Q {
		const s = toks[i++];
		if (s === undefined) throw new Error('unexpected end');
		let v: Q;
		if (s === '(') { v = expr(); if (toks[i++] !== ')') throw new Error('missing )'); }
		else if (s === '-') v = sub(q(0n), atom());
		else v = num(s);
		while (peek() === '^') { i++; v = pow(v, Number(toks[i++])); }
		if (peek() === '%') { i++; v = div(v, q(100n)); if (peek() === 'of') { i++; v = mul(v, term()); } }
		return v;
	}
	function term(): Q {
		let v = atom();
		for (;;) {
			const o = peek();
			if (o === '×') { i++; v = mul(v, atom()); } else if (o === '÷') { i++; v = div(v, atom()); } else if (o === 'of') { i++; v = mul(v, atom()); } else return v;
		}
	}
	function expr(): Q {
		let v = term();
		for (;;) { const o = peek(); if (o === '+') { i++; v = add(v, term()); } else if (o === '-') { i++; v = sub(v, term()); } else return v; }
	}
	const v = expr();
	if (i !== toks.length) throw new Error('trailing ' + toks.slice(i).join(' '));
	return v;
}

/** Does `stem` (with one □ and/or trailing "=") hold when `answer` fills the gap? */
export function checks(stem: string, answer: Q): boolean {
	const s = stem.trim();
	try {
		if (s.includes('□')) {
			const filled = s.replace('□', `(${show(answer).replace('/', '÷')})`);
			const [l, r] = filled.split('=');
			if (r === undefined) return false;
			if (!r.trim()) return eq(evaluate(l), answer);
			return eq(evaluate(l), evaluate(r));
		}
		if (s.endsWith('=')) return eq(evaluate(s.slice(0, -1)), answer);
	} catch { return false; }
	return false;
}
