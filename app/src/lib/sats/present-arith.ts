// Arithmetic for past-paper questions: an exact (fraction) evaluator for stems like "3/4 + 7/8 =",
// "□ − 10 = 298" or "(5^2 + 3) − 12 ÷ 4 =", and child-friendly worked methods.

export type Rat = { n: bigint; d: bigint };
const abs = (x: bigint) => (x < 0n ? -x : x);
const gcd = (a: bigint, b: bigint): bigint => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a || 1n; };
export const R = (n: bigint | number, d: bigint | number = 1n): Rat => {
	let N = BigInt(n), D = BigInt(d);
	if (D === 0n) throw new Error('divide by zero');
	if (D < 0n) { N = -N; D = -D; }
	const g = gcd(N, D); return { n: N / g, d: D / g };
};
const add = (a: Rat, b: Rat) => R(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Rat, b: Rat) => R(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Rat, b: Rat) => R(a.n * b.n, a.d * b.d);
const div = (a: Rat, b: Rat) => R(a.n * b.d, a.d * b.n);
const pow = (a: Rat, e: Rat) => { if (e.d !== 1n || e.n < 0n) throw new Error('bad power'); let r = R(1); for (let i = 0n; i < e.n; i++) r = mul(r, a); return r; };
const isInt = (a: Rat) => a.d === 1n;
export const ratKey = (a: Rat) => `${a.n}/${a.d}`;

// ---------------------------------------------------------------- formatting
const commas = (x: bigint) => { const s = abs(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (x < 0n ? '−' : '') + s; };
/** a terminating decimal, or null */
export function decimal(a: Rat): string | null {
	let d = a.d, k = 0;
	while (d % 10n === 0n) { d /= 10n; k++; }
	let d2 = d; while (d2 % 2n === 0n) d2 /= 2n; while (d2 % 5n === 0n) d2 /= 5n;
	if (d2 !== 1n) return null;
	let places = 0, den = a.d; const tens = () => den;
	while (10n ** BigInt(places) % den !== 0n) places++;
	void tens; void k;
	const scaled = (abs(a.n) * 10n ** BigInt(places)) / a.d;
	const s = scaled.toString().padStart(places + 1, '0');
	const whole = s.slice(0, s.length - places), frac = s.slice(s.length - places);
	return (a.n < 0n ? '−' : '') + commas(BigInt(whole)).replace('−', '') + (places ? '.' + frac : '');
}
export function fraction(a: Rat, mixed = true): string {
	if (isInt(a)) return commas(a.n);
	const neg = a.n < 0n, n = abs(a.n);
	if (mixed && n > a.d) return (neg ? '−' : '') + `${commas(n / a.d)} ${n % a.d}/${a.d}`;
	return (neg ? '−' : '') + `${n}/${a.d}`;
}
/** show a number the way the question would: decimals for decimal questions, fractions for fraction questions */
export const show = (a: Rat, style: 'dec' | 'frac') => (isInt(a) ? commas(a.n) : style === 'dec' ? decimal(a) ?? fraction(a) : fraction(a));

// ---------------------------------------------------------------- parsing
type Tok = { t: 'num'; v: Rat; raw: string; frac: boolean; dec: boolean } | { t: 'op'; v: string } | { t: 'box' };
const NUM = /^(\d[\d,]*(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?|^(\d+)\/(\d+)/;
export function tokenize(s: string): Tok[] | null {
	const out: Tok[] = [];
	s = s.replace(/−/g, '-').replace(/\s+/g, ' ').trim();
	let i = 0;
	while (i < s.length) {
		const c = s[i];
		if (c === ' ') { i++; continue; }
		if (c === '□') { out.push({ t: 'box' }); i++; continue; }
		if ('+-×÷()^=%'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
		if (s.startsWith('of', i)) { out.push({ t: 'op', v: 'of' }); i += 2; continue; }
		const rest = s.slice(i);
		// a fraction "a/b" or a mixed number "w a/b" (only when followed by a fraction, not "4 + ...")
		let m = rest.match(/^(\d+) (\d+)\/(\d+)/);
		if (m) { out.push({ t: 'num', v: add(R(BigInt(m[1])), R(BigInt(m[2]), BigInt(m[3]))), raw: m[0], frac: true, dec: false }); i += m[0].length; continue; }
		m = rest.match(/^(\d+)\/(\d+)/);
		if (m) { out.push({ t: 'num', v: R(BigInt(m[1]), BigInt(m[2])), raw: m[0], frac: true, dec: false }); i += m[0].length; continue; }
		m = rest.match(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?|^\d+(?:\.\d+)?/);
		if (m) {
			const raw = m[0].replace(/,/g, '');
			const [w, f = ''] = raw.split('.');
			out.push({ t: 'num', v: R(BigInt(w + f), 10n ** BigInt(f.length)), raw: m[0], frac: false, dec: !!f });
			i += m[0].length; continue;
		}
		void NUM;
		return null;
	}
	return out;
}

// expression tree
type Node = { k: 'num'; v: Rat; tok: Tok & { t: 'num' } } | { k: 'box' } | { k: 'op'; op: string; a: Node; b: Node } | { k: 'paren'; e: Node } | { k: 'pct'; a: Node };
function parseExpr(toks: Tok[]): Node | null {
	let p = 0;
	const peek = () => toks[p], op = (v: string) => peek()?.t === 'op' && (peek() as { v: string }).v === v;
	function primary(): Node | null {
		const t = peek();
		if (!t) return null;
		if (t.t === 'num') { p++; let n: Node = { k: 'num', v: t.v, tok: t }; if (op('%')) { p++; n = { k: 'pct', a: n }; } return n; }
		if (t.t === 'box') { p++; return { k: 'box' }; }
		if (op('(')) { p++; const e = sum(); if (!e || !op(')')) return null; p++; return { k: 'paren', e }; }
		return null;
	}
	function power(): Node | null {
		const a = primary(); if (!a) return null;
		if (op('^')) { p++; const b = primary(); if (!b) return null; return { k: 'op', op: '^', a, b }; }
		return a;
	}
	function product(): Node | null {
		let a = power(); if (!a) return null;
		while (op('×') || op('÷') || op('of')) { const o = (toks[p++] as { v: string }).v; const b = power(); if (!b) return null; a = { k: 'op', op: o === 'of' ? '×' : o, a, b }; }
		return a;
	}
	function sum(): Node | null {
		let a = product(); if (!a) return null;
		while (op('+') || op('-')) { const o = (toks[p++] as { v: string }).v; const b = product(); if (!b) return null; a = { k: 'op', op: o, a, b }; }
		return a;
	}
	const e = sum();
	return e && p === toks.length ? e : null;
}
function evaluate(n: Node, box?: Rat): Rat {
	switch (n.k) {
		case 'num': return n.v;
		case 'box': if (!box) throw new Error('box'); return box;
		case 'paren': return evaluate(n.e, box);
		case 'pct': return div(evaluate(n.a, box), R(100));
		case 'op': {
			const a = evaluate(n.a, box), b = evaluate(n.b, box);
			return n.op === '+' ? add(a, b) : n.op === '-' ? sub(a, b) : n.op === '×' ? mul(a, b) : n.op === '÷' ? div(a, b) : pow(a, b);
		}
	}
}
const hasBox = (n: Node): boolean => n.k === 'box' || (n.k === 'op' && (hasBox(n.a) || hasBox(n.b))) || (n.k === 'paren' && hasBox(n.e)) || (n.k === 'pct' && hasBox(n.a));

/** Solve a stem: returns the value of the box (or of the left side when the stem ends in "="). */
export function solve(stem: string): { value: Rat; lhs: Node; rhs: Node | null; boxSide: 'lhs' | 'rhs' | 'end' } | null {
	const toks = tokenize(stem);
	if (!toks) return null;
	const eq = toks.findIndex((t) => t.t === 'op' && t.v === '=');
	if (eq < 0) return null;
	const L = toks.slice(0, eq), Rt = toks.slice(eq + 1);
	try {
		if (Rt.length === 0) { const lhs = parseExpr(L); if (!lhs || hasBox(lhs)) return null; return { value: evaluate(lhs), lhs, rhs: null, boxSide: 'end' }; }
		const lhs = parseExpr(L), rhs = parseExpr(Rt);
		if (!lhs || !rhs) return null;
		const [withBox, other, side] = hasBox(lhs) ? [lhs, rhs, 'lhs' as const] : [rhs, lhs, 'rhs' as const];
		if (!hasBox(withBox)) return null;
		const target = evaluate(other);
		// "72 ÷ □ = 9": the box is the divisor
		if (withBox.k === 'op' && withBox.op === '÷' && withBox.b.k === 'box' && !hasBox(withBox.a)) {
			const x = div(evaluate(withBox.a), target);
			return { value: x, lhs, rhs, boxSide: side };
		}
		// the box appears once and the expression is linear in it: f(x) = m x + c
		const f0 = evaluate(withBox, R(0)), f1 = evaluate(withBox, R(1));
		const m = sub(f1, f0);
		if (m.n === 0n) return null;
		const x = div(sub(target, f0), m);
		// check (guards against non-linear uses)
		if (ratKey(evaluate(withBox, x)) !== ratKey(target)) return null;
		return { value: x, lhs, rhs, boxSide: side };
	} catch { return null; }
}

// ---------------------------------------------------------------- methods
const SUPS: Record<string, string> = { '2': '²', '3': '³', '4': '⁴', '5': '⁵' };
const isNum = (n: Node): n is Extract<Node, { k: 'num' }> => n.k === 'num';
const big = (x: Rat) => x.n; // for integers
const tens = (x: Rat) => isInt(x) && [10n, 100n, 1000n].includes(x.n) ? x.n.toString().length - 1 : 0;
const words = ['', 'one', 'two', 'three'];

function render(n: Node, style: 'dec' | 'frac'): string {
	switch (n.k) {
		case 'num': return n.tok.raw.includes('/') ? n.tok.raw : show(n.v, n.tok.dec ? 'dec' : style);
		case 'box': return '□';
		case 'paren': return `(${render(n.e, style)})`;
		case 'pct': return `${render(n.a, style)}%`;
		case 'op': return n.op === '^' ? `${render(n.a, style)}${SUPS[render(n.b, style)] ?? '^' + render(n.b, style)}` : `${render(n.a, style)} ${n.op === '-' ? '−' : n.op} ${render(n.b, style)}`;
	}
}
/** one BODMAS step: evaluate the first operation that should go next; returns null when n is a number */
function step(n: Node): Node | null {
	if (n.k === 'num' || n.k === 'box') return null;
	if (n.k === 'paren') { if (n.e.k === 'num') return n.e; const s = step(n.e); return s ? (s.k === 'num' ? s : { k: 'paren', e: s }) : null; }
	if (n.k === 'pct') return { k: 'num', v: div(evaluate(n.a), R(100)), tok: { t: 'num', v: div(evaluate(n.a), R(100)), raw: '', frac: false, dec: true } };
	// do inner, higher-priority operations first (brackets, then powers, then ×÷ inside +−)
	const pri = (x: Node): number => (x.k === 'paren' ? 4 : x.k === 'op' ? (x.op === '^' ? 3 : x.op === '×' || x.op === '÷' ? 2 : 1) : 0);
	const mine = pri(n);
	for (const side of ['a', 'b'] as const) {
		const c = n[side];
		if (c.k !== 'num' && (pri(c) > mine || c.k === 'paren' || c.k === 'pct')) { const s = step(c); if (s) return { ...n, [side]: s }; }
	}
	for (const side of ['a', 'b'] as const) {
		const c = n[side];
		if (c.k !== 'num') { const s = step(c); if (s) return { ...n, [side]: s }; }
	}
	const v = evaluate(n);
	const dec = (n.a.k === 'num' && n.a.tok.dec) || (n.b.k === 'num' && n.b.tok.dec);
	return { k: 'num', v, tok: { t: 'num', v, raw: '', frac: !isInt(v) && !dec, dec } };
}

function shortDivision(a: bigint, b: bigint): string[] {
	const digits = a.toString().split('').map(Number);
	const lines: string[] = [];
	let carry = 0n, started = false;
	for (const d of digits) {
		const cur = carry * 10n + BigInt(d);
		const q = cur / b; carry = cur % b;
		if (!started && q === 0n) continue;
		started = true;
		lines.push(`${b} into ${cur} goes ${q} time${q === 1n ? '' : 's'}${carry ? `, remainder ${carry}` : ''}.`);
	}
	return lines;
}

/** Worked steps for an arithmetic stem, or undefined if it's not a shape we explain. */
export function method(stem: string, style: 'dec' | 'frac'): string[] | undefined {
	const s = solve(stem);
	if (!s) return undefined;
	const ans = show(s.value, style);
	const L = s.lhs, Rn = s.rhs;
	// missing number: use the inverse
	if (s.boxSide !== 'end') {
		const withBox = s.boxSide === 'lhs' ? L : Rn!, other = s.boxSide === 'lhs' ? Rn! : L;
		if (withBox.k === 'box') return [`Work out ${render(other, style)}.`, `□ = ${ans}`];
		// place value: 7,549 = 7,000 + □ + 40 + 9
		const terms: Node[] = [];
		const flatten = (n: Node): boolean => (n.k === 'op' && n.op === '+' ? flatten(n.a) && flatten(n.b) : (terms.push(n), n.k === 'num' || n.k === 'box'));
		if (flatten(withBox) && other.k === 'num' && terms.filter((t) => t.k === 'box').length === 1 && terms.length > 2) {
			const known = terms.filter((t) => t.k === 'num').map((t) => render(t, style));
			return [`Split ${render(other, style)} into its place values: ${known.join(', ')} and one more part.`, `□ = ${render(other, style)} − ${known.join(' − ')} = ${ans}`];
		}
		if (withBox.k === 'op' && (withBox.a.k === 'box' || withBox.b.k === 'box') && other.k === 'num') {
			const known = withBox.a.k === 'box' ? withBox.b : withBox.a, total = render(other, style), k = render(known, style);
			const boxFirst = withBox.a.k === 'box';
			const inv: Record<string, string> = { '+': `□ = ${total} − ${k}`, '-': boxFirst ? `□ = ${total} + ${k}` : `□ = ${k} − ${total}`, '×': `□ = ${total} ÷ ${k}`, '÷': boxFirst ? `□ = ${total} × ${k}` : `□ = ${k} ÷ ${total}` };
			if (inv[withBox.op]) return [`Use the inverse operation to find the missing number.`, `${inv[withBox.op]} = ${ans}`, `Check: ${render(withBox, style).replace('□', ans)} = ${total} ✓`];
		}
		return [`Work out the side without the box: ${render(other, style)} = ${show(evaluate(other), style)}.`, `So □ = ${ans}.`];
	}
	const e = L.k === 'paren' ? L.e : L;
	// a single operation
	if (e.k === 'op' && isNum(e.a) && isNum(e.b)) {
		const a = e.a.v, b = e.b.v, A = render(e.a, style), B = render(e.b, style), fracQ = e.a.tok.frac || e.b.tok.frac;
		if (e.op === '^') return [`${A}${SUPS[B] ?? '^' + B} means ${Array(Number(b.n)).fill(A).join(' × ')}.`, `= ${ans}`];
		if (fracQ) return fracSteps(e.op, a, b, A, B, s.value);
		if ((e.op === '×' || e.op === '÷') && (tens(b) || (e.op === '×' && tens(a)))) {
			const p = tens(b) || tens(a), other = tens(b) ? A : B;
			return [`${e.op === '×' ? 'Multiplying' : 'Dividing'} by ${commas(10n ** BigInt(p))} moves every digit ${words[p]} place${p > 1 ? 's' : ''} to the ${e.op === '×' ? 'left' : 'right'}.`, `${other} → ${ans}`];
		}
		if ((e.op === '+' || e.op === '-') ) {
			const dp = Math.max(...[e.a, e.b].map((x) => (x.tok.raw.split('.')[1] ?? '').length));
			const pad = (x: Rat) => (dp ? (decimal(x) ?? '').replace(/,/g, '') : x.n.toString());
			const pa = pad(a), pb = pad(b), padTo = (str: string) => { const [w, f = ''] = str.split('.'); return dp ? `${w}.${f.padEnd(dp, '0')}` : w; };
			const ra = padTo(pa), rb = padTo(pb), res = padTo(pad(s.value)), width = Math.max(ra.length, rb.length, res.length) + 2;
			return [dp ? 'Line up the decimal points (fill gaps with zeros), then use column ' + (e.op === '+' ? 'addition.' : 'subtraction.') : 'Use column ' + (e.op === '+' ? 'addition.' : 'subtraction.'),
				`  ${ra.padStart(width - 2)}`, `${e.op === '+' ? '+' : '−'} ${rb.padStart(width - 2)}`, `= ${res.padStart(width - 2)}`];
		}
		if (e.op === '×' && (a.n === 0n || b.n === 0n)) return ['Any number multiplied by 0 is 0.', `${A} × ${B} = 0`];
		if (e.op === '×' && isInt(a) && isInt(b)) {
			const [x, y] = a.n.toString().length >= b.n.toString().length ? [a.n, b.n] : [b.n, a.n];
			const parts = (y < 10n ? x : y).toString().split('').map((d, i, arr) => BigInt(d) * 10n ** BigInt(arr.length - 1 - i)).filter((p) => p > 0n);
			const by = y < 10n ? y : x;
			const prods = parts.map((p) => p * by);
			return [`Split ${commas(y < 10n ? x : y)} into ${parts.map(commas).join(' + ')} and multiply each part by ${commas(by)}.`,
				...parts.map((p, i) => `${commas(p)} × ${commas(by)} = ${commas(prods[i])}`), `Add them: ${prods.map(commas).join(' + ')} = ${ans}`];
		}
		if (e.op === '×' && (e.a.tok.dec || e.b.tok.dec)) {
			const da = (e.a.tok.raw.split('.')[1] ?? '').length, db = (e.b.tok.raw.split('.')[1] ?? '').length, k = da + db;
			const ia = a.n * 10n ** BigInt(da) / a.d, ib = b.n * 10n ** BigInt(db) / b.d;
			return [`Ignore the decimal point${k > 1 ? 's' : ''}: ${commas(ia)} × ${commas(ib)} = ${commas(ia * ib)}.`, `There ${k === 1 ? 'is 1 decimal place' : `are ${k} decimal places`} in the question, so ${commas(ia * ib)} ÷ ${commas(10n ** BigInt(k))} = ${ans}`];
		}
		if (e.op === '÷' && isInt(a) && isInt(b)) {
			const q = a.n / b.n, r = a.n % b.n;
			const lines = b.n < 13n ? ['Use short division:', ...shortDivision(a.n, b.n)] : [`Use long division: how many ${commas(b.n)}s go into ${commas(a.n)}?`];
			if (r === 0n) return [...lines, `${A} ÷ ${B} = ${ans}`, `Check: ${commas(q)} × ${B} = ${A} ✓`];
			return [...lines, `${A} ÷ ${B} = ${commas(q)} r ${r}`, `The remainder as a fraction is ${r}/${b.n}, so the answer is ${fraction(s.value)}${decimal(s.value) ? ` or ${decimal(s.value)}` : ''}.`];
		}
	}
	// percentage of an amount
	if (e.k === 'op' && e.op === '×' && e.a.k === 'pct' && isNum(e.a.a) && isNum(e.b)) {
		const p = e.a.a.v, amt = render(e.b, style);
		const tenth = div(e.b.v, R(10)), one = div(e.b.v, R(100));
		if (isInt(p) && p.n % 10n === 0n) return [`10% of ${amt} = ${amt} ÷ 10 = ${show(tenth, 'dec')}`, `${commas(p.n)}% = ${p.n / 10n} × 10%, so ${commas(p.n / 10n)} × ${show(tenth, 'dec')} = ${ans}`];
		if (isInt(p)) return [`1% of ${amt} = ${amt} ÷ 100 = ${show(one, 'dec')}`, `${commas(p.n)}% = ${commas(p.n)} × 1%, so ${commas(p.n)} × ${show(one, 'dec')} = ${ans}`];
	}
	// anything else: order of operations, one step at a time
	const lines = ['Brackets first, then powers, then × and ÷, then + and −.', render(e, style)];
	let cur: Node | null = e;
	let guard = 0;
	while (cur && cur.k !== 'num' && guard++ < 10) { cur = step(cur); if (cur) lines.push(`= ${render(cur, style)}`); }
	return cur && cur.k === 'num' && ratKey(cur.v) === ratKey(s.value) ? lines : undefined;
}

function fracSteps(op: string, a: Rat, b: Rat, A: string, B: string, v: Rat): string[] {
	const ans = fraction(v);
	const imp = (x: Rat) => `${x.n}/${x.d}`;
	const mixedNote = [A, B].some((x) => / \d+\//.test(x)) ? [`Change mixed numbers to improper fractions: ${[[A, a], [B, b]].filter(([s]) => / \d+\//.test(s as string)).map(([s, x]) => `${s} = ${imp(x as Rat)}`).join(', ')}.`] : [];
	if (op === '+' || op === '-') {
		const l = (a.d * b.d) / gcd(a.d, b.d);
		const an = a.n * (l / a.d), bn = b.n * (l / b.d), rn = op === '+' ? an + bn : an - bn;
		return [...mixedNote, l === a.d && l === b.d ? `The denominators are the same (${l}), so ${op === '+' ? 'add' : 'subtract'} the numerators.` : `Make the denominators the same: ${imp(a)} = ${an}/${l} and ${imp(b)} = ${bn}/${l}.`,
			`${an}/${l} ${op === '+' ? '+' : '−'} ${bn}/${l} = ${rn}/${l}${rn !== v.n || l !== v.d ? ` = ${ans}` : isInt(v) || abs(v.n) > v.d ? ` = ${ans}` : ''}`];
	}
	if (op === '×') {
		if (isInt(a) || isInt(b)) { const [f, w] = isInt(a) ? [b, a] : [a, b]; return [...mixedNote, `Multiply the numerator by ${w.n}: ${f.n} × ${w.n} = ${f.n * w.n}, so ${f.n * w.n}/${f.d}${ans !== `${f.n * w.n}/${f.d}` ? ` = ${ans}` : ''}`]; }
		return [...mixedNote, `Multiply the numerators and the denominators: (${a.n} × ${b.n}) / (${a.d} × ${b.d}) = ${a.n * b.n}/${a.d * b.d}${ans !== `${a.n * b.n}/${a.d * b.d}` ? ` = ${ans}` : ''}`];
	}
	if (op === '÷' && isInt(b)) return [...mixedNote, `Dividing by ${b.n} is the same as multiplying the denominator by ${b.n}: ${a.n}/${a.d * b.n}${ans !== `${a.n}/${a.d * b.n}` ? ` = ${ans}` : ''}`];
	if (op === '÷') return [...mixedNote, `Dividing by ${imp(b)} is the same as multiplying by ${b.d}/${b.n}.`, `${imp(a)} × ${b.d}/${b.n} = ${ans}`];
	return [];
}
void big;
