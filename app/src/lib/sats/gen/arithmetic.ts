// Generates fresh KS2 Paper 1 (arithmetic) questions in the style of the real papers, one family per
// national-curriculum content code. Every answer is computed exactly (integers / scaled decimals / fractions).
import type { Q } from '../q.ts';

// ---------------------------------------------------------------- seeded randomness
export function rng(seed: number) {
	let a = seed >>> 0;
	const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	return {
		next,
		int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
		pick: <T,>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)],
		chance: (p: number) => next() < p
	};
}
type R = ReturnType<typeof rng>;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

// ---------------------------------------------------------------- exact numbers
/** integers with thousands commas, as on the papers: 4,992 */
export const fmt = (n: number) => (n < 0 ? '−' : '') + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** a decimal stored as an integer number of 10^-dp: dec(912, 2) = "9.12" */
const dec = (v: number, dp: number) => {
	if (dp === 0) return fmt(v);
	const neg = v < 0, s = Math.abs(v).toString().padStart(dp + 1, '0');
	const int = s.slice(0, -dp), frac = s.slice(-dp).replace(/0+$/, '');
	return (neg ? '−' : '') + fmt(Number(int)) + (frac ? '.' + frac : '');
};
/** plain machine form for answers (no commas): 9.12, 4992 */
const decPlain = (v: number, dp: number) => dec(v, dp).replace(/,/g, '').replace('−', '-');
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
type F = { n: number; d: number };
const F = (n: number, d: number): F => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
const fAdd = (a: F, b: F) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const fSub = (a: F, b: F) => F(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: F, b: F) => F(a.n * b.n, a.d * b.d);
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
/** "3/4", "1 2/3", "2" */
const mixed = (f: F) => { const w = Math.floor(f.n / f.d), r = f.n % f.d; return r === 0 ? fmt(w) : w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const improper = (f: F) => (f.d === 1 ? `${f.n}` : `${f.n}/${f.d}`);
const raw = (n: number, d: number) => `${n}/${d}`; // unsimplified, as printed in the question
const sup = (e: number) => (e === 2 ? '²' : e === 3 ? '³' : `^${e}`);

// ---------------------------------------------------------------- written methods (monospace lines)
const pad = (s: string, w: number) => s.padStart(w);
function column(op: '+' | '−', a: string, b: string, ans: string, decimals = false): string[] {
	const w = Math.max(a.length, b.length, ans.length) + 2;
	const rule = '─'.repeat(w);
	return [
		decimals ? 'Line up the decimal points, and fill any empty places with 0.' : 'Line up the digits by place value: ones under ones, tens under tens.',
		op === '+' ? 'Add each column from the right, carrying 10 into the next column when you need to.' : 'Subtract each column from the right. If the top digit is too small, exchange 1 from the next column.',
		pad(a, w), op + pad(b, w - 1), rule, pad(ans, w), rule
	];
}
const digits = (n: number) => fmt(n);
function longMult(a: number, b: number): string[] {
	const ones = b % 10, tens = b - ones;
	const p1 = a * ones, p2 = a * tens, ans = a * b;
	const w = digits(ans).length + 3;
	return [
		`Multiply by the ones, then by the tens, then add the two answers.`,
		pad(digits(a), w), '×' + pad(digits(b), w - 1), '─'.repeat(w),
		pad(digits(p1), w) + `   (${digits(a)} × ${ones})`,
		pad(digits(p2), w) + `   (${digits(a)} × ${fmt(tens)})`,
		'─'.repeat(w), pad(digits(ans), w), '─'.repeat(w)
	];
}
function divisionSteps(n: number, d: number, long: boolean): string[] {
	const s = String(n), lines: string[] = [];
	lines.push(long ? `Long division: work along ${fmt(n)} from the left, finding how many ${d}s fit each time.` : `Short division: divide each digit by ${d}, carrying any remainder to the next digit.`);
	if (long) lines.push(`Handy list: ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `${k}×${d}=${k * d}`).join('  ')}`);
	let cur = 0, q = '', started = false;
	for (const ch of s) {
		cur = cur * 10 + Number(ch);
		const k = Math.floor(cur / d);
		if (k > 0 || started) {
			started = true; q += k;
			const rem = cur - k * d;
			lines.push(`${cur} ÷ ${d} = ${k}${k ? ` (${k} × ${d} = ${k * d})` : ''}, remainder ${rem}`);
			cur = rem;
		}
	}
	const quo = Math.floor(n / d), r = n % d;
	lines.push(r ? `So ${fmt(n)} ÷ ${d} = ${fmt(quo)} remainder ${r}.` : `So ${fmt(n)} ÷ ${d} = ${fmt(quo)}.`);
	void q;
	return lines;
}

// ---------------------------------------------------------------- the question families
type Gen = (r: R, t: number) => { template: string; number: string[]; method: string[]; marks?: number; prompt?: string[] };
type Domain = { code: string; name: string; band: [number, number]; gen: Gen };

/** helper: "a op b = □" or "□ = a op b" (both styles appear on the papers) */
const eq = (r: R, lhs: string) => (r.chance(0.25) ? `□ = ${lhs}` : `${lhs} = □`);

function addSub(r: R, t: number, maxA: number, maxB: number, minA = 10): ReturnType<Gen> {
	const plus = r.chance(0.5);
	let a = r.int(Math.max(minA, Math.round(maxA / 8)), maxA), b = r.int(Math.max(2, Math.round(maxB / 10)), maxB);
	if (!plus && b > a) [a, b] = [b, a];
	const ans = plus ? a + b : a - b;
	return { template: eq(r, `${fmt(a)} ${plus ? '+' : '−'} ${fmt(b)}`), number: [String(ans)], method: column(plus ? '+' : '−', fmt(a), fmt(b), fmt(ans)) };
}

function decimalAddSub(r: R, t: number, maxDp: number, size: number): ReturnType<Gen> {
	const dpA = r.int(t > 0.5 ? 1 : 0, maxDp), dpB = r.int(1, maxDp), dp = Math.max(dpA, dpB);
	const plus = r.chance(0.5);
	let a = r.int(1, size * 10 ** dpA) * 10 ** (dp - dpA), b = r.int(1, size * 10 ** dpB) * 10 ** (dp - dpB);
	if (!plus && b > a) [a, b] = [b, a];
	if (!plus && a === b) a += 10 ** dp;
	const ans = plus ? a + b : a - b;
	return { template: eq(r, `${dec(a, dp)} ${plus ? '+' : '−'} ${dec(b, dp)}`), number: [decPlain(ans, dp)], method: column(plus ? '+' : '−', dec(a, dp), dec(b, dp), dec(ans, dp), true) };
}

const fracMethodSame = (a: string, b: string, op: string, ans: F) => [
	`The denominators are the same, so just ${op === '+' ? 'add' : 'subtract'} the numerators: ${a} ${op} ${b}.`,
	ans.n > ans.d ? `That's an improper fraction, ${improper(ans)} = ${mixed(ans)}.` : `= ${mixed(ans)}`
];

export const DOMAINS: Domain[] = [
	{ code: '4N3a', name: 'Place value (thousands)', band: [0, 0.1], gen: (r) => {
		const th = r.int(1, 9), h = r.int(0, 9), te = r.int(1, 9), o = r.int(0, 9), n = th * 1000 + h * 100 + te * 10 + o;
		if (r.chance(0.5) && h) return { template: `${fmt(n)} = ${fmt(th * 1000)} + □ + ${te * 10}${o ? ` + ${o}` : ''}`, number: [String(h * 100)], method: [`${fmt(n)} has ${h} hundreds, so the missing part is ${h * 100}.`] };
		return { template: `□ = ${fmt(th * 1000)} + ${te * 10 + o}`, number: [String(th * 1000 + te * 10 + o)], method: [`${fmt(th * 1000)} + ${te * 10 + o}: put ${te * 10 + o} into the tens and ones = ${fmt(th * 1000 + te * 10 + o)}.`] };
	} },
	{ code: '4N2b', name: 'Adding 1,000', band: [0, 0.1], gen: (r) => {
		const a = r.int(10, 9000);
		return { template: eq(r, `${fmt(a)} + 1,000`), number: [String(a + 1000)], method: [`Adding 1,000 only changes the thousands digit: ${fmt(a)} + 1,000 = ${fmt(a + 1000)}.`] };
	} },
	{ code: '3N3', name: 'Place value (hundreds)', band: [0, 0.15], gen: (r) => {
		const h = r.int(1, 9), te = r.int(1, 9), o = r.int(1, 9), n = h * 100 + te * 10 + o;
		return { template: `${n} = ${h * 100} + □ + ${o}`, number: [String(te * 10)], method: [`${n} = ${h} hundreds, ${te} tens and ${o} ones, so the missing part is ${te * 10}.`] };
	} },
	{ code: '3N2b', name: 'Adding and taking 10 or 100', band: [0, 0.3], gen: (r, t) => {
		const k = r.pick([10, 100]), a = r.int(lerp(100, 900, t), lerp(999, 2500, t)), mode = r.int(0, 3);
		const step = `Adding or taking ${k} changes the ${k === 10 ? 'tens' : 'hundreds'} digit (watch out when it goes past 9 or below 0).`;
		if (mode === 0) return { template: `${fmt(a)} + ${k} = □`, number: [String(a + k)], method: [step, `${fmt(a)} + ${k} = ${fmt(a + k)}`] };
		if (mode === 1) return { template: `${fmt(a)} − ${k} = □`, number: [String(a - k)], method: [step, `${fmt(a)} − ${k} = ${fmt(a - k)}`] };
		if (mode === 2) return { template: `□ − ${k} = ${fmt(a)}`, number: [String(a + k)], method: [`Work backwards: the missing number is ${fmt(a)} + ${k} = ${fmt(a + k)}.`] };
		return { template: `${k} + □ = ${fmt(a)}`, number: [String(a - k)], method: [`Work backwards: the missing number is ${fmt(a)} − ${k} = ${fmt(a - k)}.`] };
	} },
	{ code: '6N3', name: 'Place value (millions)', band: [0.25, 0.45], gen: (r) => {
		const m = r.int(1, 9), place = r.pick([10000, 100000]), dig = r.int(1, 9), te = r.int(1, 9) * 10;
		const n = m * 1000000 + dig * place + te;
		return { template: `${fmt(n)} = ${fmt(m * 1000000)} + □ + ${te}`, number: [String(dig * place)], method: [`Read ${fmt(n)} digit by digit: the ${dig} is in the ${place === 10000 ? 'ten thousands' : 'hundred thousands'} column, so it's worth ${fmt(dig * place)}.`] };
	} },
	{ code: '3C1', name: 'Mental adding and taking away', band: [0.08, 0.35], gen: (r) => {
		const a = r.int(150, 990), b = r.pick([r.int(3, 9), r.int(2, 9) * 10]), mode = r.int(0, 3);
		if (mode === 0) return { template: eq(r, `${a} − ${b}`), number: [String(a - b)], method: [`${a} − ${b} = ${a - b}${b < 10 ? ` (take ${a % 10 || 10} to reach a ten, then the rest)` : ' (take away the tens)'}`] };
		if (mode === 1) return { template: eq(r, `${a} + ${b}`), number: [String(a + b)], method: [`${a} + ${b} = ${a + b}`] };
		if (mode === 2) return { template: `□ + ${b} = ${a}`, number: [String(a - b)], method: [`Work backwards: ${a} − ${b} = ${a - b}.`] };
		return { template: `${a} − □ = ${a - b}`, number: [String(b)], method: [`The difference between ${a} and ${a - b} is ${b}.`] };
	} },
	{ code: '3C2', name: 'Adding and subtracting (column)', band: [0, 0.35], gen: (r, t) => addSub(r, t, lerp(400, 999, t), lerp(90, 600, t)) },
	{ code: '3C4', name: 'Missing numbers', band: [0.1, 0.35], gen: (r) => {
		const a = r.int(300, 990), b = r.int(3, 12);
		if (r.chance(0.5)) return { template: `□ + ${b} = ${a}`, number: [String(a - b)], method: [`Use the inverse: ${a} − ${b} = ${a - b}.`] };
		return { template: `${a} − □ = ${a - b}`, number: [String(b)], method: [`Count on from ${a - b} to ${a}: that's ${b}.`] };
	} },
	{ code: '3C6', name: 'Missing numbers with × and ÷', band: [0.25, 0.5], gen: (r) => {
		const a = r.int(3, 12), b = r.int(3, 12);
		if (r.chance(0.5)) return { template: `${a * b} ÷ □ = ${b}`, number: [String(a)], method: [`Which number makes ${a * b} ÷ ? = ${b}? Use the inverse: ${a * b} ÷ ${b} = ${a}.`] };
		return { template: `□ ÷ ${a} = ${b}`, number: [String(a * b)], method: [`Use the inverse: ${b} × ${a} = ${a * b}.`] };
	} },
	{ code: '3C7', name: 'Times tables and beyond', band: [0.05, 0.4], gen: (r) => {
		const k = r.pick([2, 3, 4, 5, 8]), a = r.int(12, 99);
		if (r.chance(0.5)) return { template: eq(r, r.chance(0.5) ? `${a} × ${k}` : `${k} × ${a}`), number: [String(a * k)], method: [`Partition: ${Math.floor(a / 10) * 10} × ${k} = ${Math.floor(a / 10) * 10 * k} and ${a % 10} × ${k} = ${(a % 10) * k}, so ${a * k}.`] };
		const q = r.int(12, 30);
		return { template: eq(r, `${q * k} ÷ ${k}`), number: [String(q)], method: divisionSteps(q * k, k, false) };
	} },
	{ code: '4C2', name: 'Adding and subtracting (4 digits)', band: [0, 0.6], gen: (r, t) => addSub(r, t, lerp(2000, 9999, t), lerp(500, 4000, t), 1000) },
	{ code: '4C6a', name: 'Division facts', band: [0.12, 0.25], gen: (r) => {
		const a = r.int(3, 12), b = r.int(3, 12);
		return { template: eq(r, `${a * b} ÷ ${a}`), number: [String(b)], method: [`Use your times tables: ${b} × ${a} = ${a * b}, so ${a * b} ÷ ${a} = ${b}.`] };
	} },
	{ code: '4C6b', name: 'Multiplying and dividing (facts and ×1, ×0)', band: [0.05, 0.6], gen: (r, t) => {
		const mode = r.int(0, 3);
		if (mode === 0) { const a = r.int(2, 9), b = r.int(2, 6), c = r.pick([2, 5, 7, 10, r.int(3, 9)]); return { template: eq(r, `${a} × ${b} × ${c}`), number: [String(a * b * c)], method: [`Multiply two numbers first: ${a} × ${b} = ${a * b}, then ${a * b} × ${c} = ${a * b * c}.`] }; }
		if (mode === 1) { const a = r.int(100, 999); return r.chance(0.5) ? { template: eq(r, `${a} ÷ 1`), number: [String(a)], method: ['Dividing by 1 leaves a number the same.'] } : { template: eq(r, `${a} × 0`), number: ['0'], method: ['Anything multiplied by 0 is 0.'] }; }
		if (mode === 2) { const k = r.pick([11, 12]), q = r.int(lerp(3, 20, t), lerp(12, 120, t)) * (t > 0.4 ? 10 : 1); return { template: eq(r, `${fmt(q * k)} ÷ ${k}`), number: [String(q)], method: q % 10 === 0 ? [`${fmt(q * k)} ÷ ${k}: think ${(q * k) / 10} ÷ ${k} = ${q / 10}, then × 10 = ${fmt(q)}.`] : divisionSteps(q * k, k, false) }; }
		const a = r.int(4, 12), b = r.int(4, 12); return { template: eq(r, `${a} × ${b}`), number: [String(a * b)], method: [`${a} × ${b} = ${a * b}`] };
	} },
	{ code: '4C7', name: 'Short multiplication', band: [0.05, 0.4], gen: (r, t) => {
		const a = r.int(lerp(100, 300, t), lerp(500, 999, t)), k = r.int(2, 9);
		return { template: eq(r, r.chance(0.3) ? `${k} × ${a}` : `${a} × ${k}`), number: [String(a * k)], method: [`Multiply each digit by ${k} from the right, carrying when you need to.`, `${Math.floor(a / 100) * 100} × ${k} = ${fmt(Math.floor(a / 100) * 100 * k)},  ${a % 100} × ${k} = ${(a % 100) * k}`, `${fmt(Math.floor(a / 100) * 100 * k)} + ${(a % 100) * k} = ${fmt(a * k)}`] };
	} },
	{ code: '3F4', name: 'Fractions with the same denominator', band: [0.05, 0.5], gen: (r) => {
		const d = r.pick([5, 7, 8, 9, 10, 11, 12]);
		if (r.chance(0.3)) { const n = r.int(1, d - 1); return { template: `1 − □ = ${raw(n, d)}`, number: [raw(d - n, d)], method: [`1 whole = ${raw(d, d)}. ${raw(d, d)} − ${raw(n, d)} = ${raw(d - n, d)}.`] }; }
		const a = r.int(2, d - 1), b = r.int(1, a - 1), plus = r.chance(0.5) && a + b < d;
		const ans = F(plus ? a + b : a - b, d);
		return { template: eq(r, `${raw(a, d)} ${plus ? '+' : '−'} ${raw(b, d)}`), number: [raw(plus ? a + b : a - b, d)], method: fracMethodSame(raw(a, d), raw(b, d), plus ? '+' : '−', ans) };
	} },
	{ code: '4F4', name: 'Adding fractions to more than 1', band: [0.1, 0.65], gen: (r) => {
		const d = r.pick([5, 6, 7, 8, 9]), a = r.int(2, d - 1), b = r.int(d - a + 1, d - 1);
		if (r.chance(0.25)) { const c = d - a; return { template: eq(r, `1 + ${raw(a, d)} + ${raw(c, d)}`), number: ['2'], method: [`${raw(a, d)} + ${raw(c, d)} = ${raw(d, d)} = 1 whole, so 1 + 1 = 2.`] }; }
		const ans = F(a + b, d);
		return { template: eq(r, `${raw(a, d)} + ${raw(b, d)}`), number: [mixed(ans), improper(ans)], method: fracMethodSame(raw(a, d), raw(b, d), '+', ans) };
	} },
	{ code: '4F8', name: 'Adding and subtracting decimals', band: [0.08, 0.6], gen: (r, t) => {
		if (r.chance(0.3)) { const w = r.int(4, 12), v = r.int(11, w * 100 - 1); return { template: eq(r, `${w} − ${dec(v, 2)}`), number: [decPlain(w * 100 - v, 2)], method: column('−', `${w}.00`, dec(v, 2), dec(w * 100 - v, 2), true) }; }
		return decimalAddSub(r, t, 2, lerp(10, 60, t));
	} },
	{ code: '5F8', name: 'Decimals with up to 3 places', band: [0.15, 0.7], gen: (r, t) => decimalAddSub(r, t, 3, lerp(10, 50, t)) },
	{ code: '5F10', name: 'Decimal calculations', band: [0.1, 0.65], gen: (r, t) => decimalAddSub(r, t, 3, lerp(20, 70, t)) },
	{ code: '5C2', name: 'Adding and subtracting big numbers', band: [0.2, 0.75], gen: (r, t) => {
		if (r.chance(0.3)) { const a = r.pick([50000, 100000, 500000, 250000]), b = r.pick([500, 5000, 999, 1500]); return { template: eq(r, `${fmt(a)} − ${fmt(b)}`), number: [String(a - b)], method: column('−', fmt(a), fmt(b), fmt(a - b)) }; }
		return addSub(r, t, lerp(20000, 250000, t), lerp(5000, 50000, t), 10000);
	} },
	{ code: '5C5d', name: 'Squares and cubes', band: [0.2, 0.8], gen: (r, t) => {
		const e = r.pick([2, 2, 3]), b = e === 2 ? r.int(3, 12) : r.int(2, 5), p = b ** e, mode = t < 0.4 ? 0 : r.int(0, 2);
		const explain = `${b}${sup(e)} means ${Array(e).fill(b).join(' × ')} = ${p}.`;
		if (mode === 0) return { template: `${b}${sup(e)} = □`, number: [String(p)], method: [explain] };
		if (mode === 1) { const c = r.int(2, 20); return { template: eq(r, `${c} + ${b}${sup(e)}`), number: [String(c + p)], method: [explain, `${c} + ${p} = ${c + p}`] }; }
		const c = p + r.int(5, 60); return { template: eq(r, `${c} − ${b}${sup(e)}`), number: [String(c - p)], method: [explain, `${c} − ${p} = ${c - p}`] };
	} },
	{ code: '5C6a', name: 'Multiplying and dividing multiples of 10', band: [0.25, 0.45], gen: (r) => {
		if (r.chance(0.5)) { const a = r.int(2, 9) * 10, b = r.int(2, 9) * 10; return { template: eq(r, `${a} × ${b}`), number: [String(a * b)], method: [`${a / 10} × ${b / 10} = ${(a * b) / 100}, then × 100 (two zeros) = ${fmt(a * b)}.`] }; }
		const k = r.int(3, 12), q = r.int(2, 12) * 10; return { template: eq(r, `${fmt(q * k)} ÷ ${k}`), number: [String(q)], method: [`${(q * k) / 10} ÷ ${k} = ${q / 10}, then × 10 = ${q}.`] };
	} },
	{ code: '5C6b', name: '× and ÷ by 10, 100 and 1,000', band: [0.15, 0.6], gen: (r) => {
		const k = r.pick([10, 100, 1000]), a = r.int(11, 4500), z = String(k).length - 1;
		if (r.chance(0.7)) return { template: eq(r, r.chance(0.5) ? `${fmt(k)} × ${fmt(a)}` : `${fmt(a)} × ${fmt(k)}`), number: [String(a * k)], method: [`Multiplying by ${fmt(k)} moves every digit ${z} place${z > 1 ? 's' : ''} to the left: ${fmt(a)} → ${fmt(a * k)}.`] };
		const n = a * k; return { template: eq(r, `${fmt(n)} ÷ ${fmt(k)}`), number: [String(a)], method: [`Dividing by ${fmt(k)} moves every digit ${z} place${z > 1 ? 's' : ''} to the right: ${fmt(n)} → ${fmt(a)}.`] };
	} },
	{ code: '5C7a', name: 'Long multiplication (2-digit)', band: [0.55, 0.7], gen: (r) => {
		const a = r.int(23, 98), b = r.int(13, 79);
		return { template: `${a} × ${b} = □`, number: [String(a * b)], method: longMult(a, b), marks: 2, prompt: ['Show your method.'] };
	} },
	{ code: '5C7b', name: 'Short division', band: [0.3, 0.75], gen: (r, t) => {
		const k = r.int(3, 9), q = r.int(lerp(60, 300, t), lerp(250, 1600, t)), rem = t > 0.6 && r.chance(0.3) ? r.int(1, k - 1) : 0, n = q * k + rem;
		const answers = rem ? [`${q}r${rem}`, improper(F(n, k))] : [String(q)];
		return { template: eq(r, `${fmt(n)} ÷ ${k}`), number: answers, method: divisionSteps(n, k, false) };
	} },
	{ code: '5F4', name: 'Adding and subtracting fractions', band: [0.4, 0.75], gen: (r) => {
		// one denominator is a multiple of the other (e.g. 3/4 − 3/8, 5/7 + 3/21)
		const d1 = r.pick([3, 4, 5, 6, 7]), m = r.pick([2, 3, 4]), d2 = d1 * m;
		const co = (d: number) => { let n; do n = r.int(1, d - 1); while (gcd(n, d) !== 1); return n; };
		let p: [number, number] = [co(d1), d1], q: [number, number] = [co(d2), d2];
		const plus = r.chance(0.55);
		if (r.chance(0.5)) [p, q] = [q, p]; // either order on the paper
		const fp = F(p[0], p[1]), fq = F(q[0], q[1]);
		if (!plus && fp.n * fq.d <= fq.n * fp.d) [p, q] = [q, p];
		const x = F(p[0], p[1]), y = F(q[0], q[1]);
		if (!plus && x.n * y.d === y.n * x.d) return { template: eq(r, `${raw(p[0], p[1])} + ${raw(q[0], q[1])}`), number: [improper(fAdd(x, y)), mixed(fAdd(x, y))], method: [`Make the denominators the same (${d2}), then add the numerators: ${mixed(fAdd(x, y))}.`] };
		const ans = plus ? fAdd(x, y) : fSub(x, y);
		const to = (f: [number, number]) => raw(f[0] * (d2 / f[1]), d2);
		return { template: eq(r, `${raw(p[0], p[1])} ${plus ? '+' : '−'} ${raw(q[0], q[1])}`), number: [improper(ans), mixed(ans)], method: [
			`Make the denominators the same: ${d2} is a multiple of ${d1}, so change the ${d1}ths into ${d2}ths.`,
			`${to(p)} ${plus ? '+' : '−'} ${to(q)} = ${raw(plus ? p[0] * (d2 / p[1]) + q[0] * (d2 / q[1]) : p[0] * (d2 / p[1]) - q[0] * (d2 / q[1]), d2)}`,
			`Simplified: ${mixed(ans)}`
		] };
	} },
	{ code: '5F5', name: 'Fractions of amounts', band: [0.45, 1], gen: (r, t) => {
		const mode = t < 0.5 ? r.int(0, 1) : r.int(0, 2);
		if (mode === 0) { const d = r.pick([3, 4, 5, 8, 10]), n = r.int(1, d - 1), whole = d * r.int(lerp(4, 20, t), lerp(15, 125, t)); const ans = (whole / d) * n;
			return { template: eq(r, r.chance(0.5) ? `${raw(n, d)} of ${fmt(whole)}` : `${raw(n, d)} × ${fmt(whole)}`), number: [String(ans)], method: [`Find ${raw(1, d)} first: ${fmt(whole)} ÷ ${d} = ${fmt(whole / d)}.`, `Then × ${n}: ${fmt(whole / d)} × ${n} = ${fmt(ans)}.`] }; }
		if (mode === 1) { const half = r.pick([2, 4]), whole = r.int(1, 3), part = half === 2 ? 1 : r.pick([1, 3]); const k = r.int(10, 60), f = F(whole * half + part, half), ans = fMul(f, F(k, 1));
			const fs = `${whole} ${part}/${half}`;
			return { template: eq(r, r.chance(0.5) ? `${fs} × ${k}` : `${k} × ${fs}`), number: [mixed(ans), improper(ans)], method: [`Split it up: ${whole} × ${k} = ${whole * k}, and ${raw(part, half)} of ${k} = ${mixed(fMul(F(part, half), F(k, 1)))}.`, `Add them: ${mixed(ans)}.`] }; }
		const d = r.pick([3, 4, 5]), n = r.int(1, d - 1), k = r.int(7, 40), ans = fMul(F(n, d), F(k, 1));
		return { template: eq(r, `${raw(n, d)} × ${k}`), number: [mixed(ans), improper(ans)], method: [`${raw(n, d)} × ${k} = ${raw(n * k, d)} = ${mixed(ans)}.`] };
	} },
	{ code: '6C7a', name: 'Long multiplication', band: [0.4, 0.95], gen: (r, t) => {
		const a = t > 0.6 && r.chance(0.5) ? r.int(1000, 9999) : r.int(124, 989), b = r.int(13, 89);
		return { template: `${fmt(a)} × ${b} = □`, number: [String(a * b)], method: longMult(a, b), marks: 2, prompt: ['Show your method.'] };
	} },
	{ code: '6C7b', name: 'Long division', band: [0.5, 1], gen: (r, t) => {
		const d = r.int(12, 59), q = r.int(lerp(14, 30, t), lerp(45, 260, t));
		return { template: `${fmt(q * d)} ÷ ${d} = □`, number: [String(q)], method: divisionSteps(q * d, d, true), marks: 2, prompt: ['Show your method.'] };
	} },
	{ code: '6C9', name: 'Order of operations', band: [0.4, 1], gen: (r, t) => {
		const mode = r.int(0, t > 0.5 ? 3 : 1);
		const rule = 'Order of operations: brackets first, then powers, then × and ÷, then + and −.';
		if (mode === 0) { const a = r.int(20, 90), b = r.int(2, 9), c = r.int(2, 9), plus = r.chance(0.5), bc = b * c; const ans = plus ? a + bc : a - bc;
			if (ans < 0) return { template: eq(r, `${a + bc} − ${b} × ${c}`), number: [String(a)], method: [rule, `${b} × ${c} = ${bc}`, `${a + bc} − ${bc} = ${a}`] };
			return { template: eq(r, `${a} ${plus ? '+' : '−'} ${b} × ${c}`), number: [String(ans)], method: [rule, `${b} × ${c} = ${bc}`, `${a} ${plus ? '+' : '−'} ${bc} = ${ans}`] }; }
		if (mode === 1) { const k = r.int(3, 9), q = r.int(2, 9), a = r.int(20, 90), plus = r.chance(0.5); const ans = plus ? a + q : a - q;
			return { template: eq(r, `${a} ${plus ? '+' : '−'} ${q * k} ÷ ${k}`), number: [String(ans)], method: [rule, `${q * k} ÷ ${k} = ${q}`, `${a} ${plus ? '+' : '−'} ${q} = ${ans}`] }; }
		if (mode === 2) { const c = r.int(5, 30), diff = r.int(2, 9), b = c + diff, a = diff * r.int(2, 12);
			return { template: eq(r, `${a} ÷ (${b} − ${c})`), number: [String(a / diff)], method: [rule, `Brackets: ${b} − ${c} = ${diff}`, `${a} ÷ ${diff} = ${a / diff}`] }; }
		const s = r.int(3, 9), k = r.int(2, 9), q = r.int(2, 9), ans = s * s - q;
		return { template: eq(r, `${s}² − ${q * k} ÷ ${k}`), number: [String(ans)], method: [rule, `${s}² = ${s * s}`, `${q * k} ÷ ${k} = ${q}`, `${s * s} − ${q} = ${ans}`] };
	} },
	{ code: '6F4', name: 'Adding and subtracting mixed fractions', band: [0.5, 1], gen: (r, t) => {
		const dens = [[3, 4], [4, 5], [5, 6], [3, 8], [2, 5], [4, 6], [6, 8], [3, 5], [4, 10], [5, 10], [3, 6]];
		const [d1, d2] = r.pick(dens), w = t > 0.4 ? r.int(1, 3) : 0;
		const co = (d: number) => { let n; do n = r.int(1, d - 1); while (gcd(n, d) !== 1); return n; };
		const a = co(d1), b = co(d2), plus = r.chance(0.5);
		const x = fAdd(F(w, 1), F(a, d1)), y = F(b, d2);
		let ans = plus ? fAdd(x, y) : fSub(x, y);
		let tmpl = `${w ? `${w} ${raw(a, d1)}` : raw(a, d1)} ${plus || ans.n <= 0 ? '+' : '−'} ${raw(b, d2)}`;
		if (ans.n <= 0) ans = fAdd(x, y);
		const L = lcm(d1, d2);
		return { template: eq(r, tmpl), number: [mixed(ans), improper(ans)], method: [
			w ? `Change ${w} ${raw(a, d1)} to an improper fraction: ${improper(x)}.` : `Start with ${raw(a, d1)}.`,
			`Find a common denominator: ${L}. ${improper(x)} = ${raw((x.n * L) / x.d, L)} and ${raw(b, d2)} = ${raw((b * L) / d2, L)}.`,
			`${tmpl.includes('+') ? 'Add' : 'Subtract'} the numerators: ${raw((ans.n * L) / ans.d, L)}.`,
			`Simplify / make a mixed number: ${mixed(ans)}.`
		] };
	} },
	{ code: '6F5a', name: 'Multiplying fractions', band: [0.3, 0.75], gen: (r) => {
		const a = r.int(1, 5), b = r.int(a + 1, 9), c = r.int(1, 7), d = r.int(c + 1, 9), ans = F(a * c, b * d);
		return { template: eq(r, `${raw(a, b)} × ${raw(c, d)}`), number: [improper(ans)], method: [`Multiply the numerators and the denominators: ${a} × ${c} = ${a * c}, ${b} × ${d} = ${b * d}.`, `${raw(a * c, b * d)}${improper(ans) !== raw(a * c, b * d) ? ` = ${improper(ans)}` : ''}`] };
	} },
	{ code: '6F5b', name: 'Dividing fractions by a whole number', band: [0.55, 1], gen: (r) => {
		const d = r.pick([3, 4, 5, 6, 7, 8, 9]), n = r.int(1, d - 1), k = r.int(2, 5), ans = F(n, d * k);
		return { template: eq(r, `${raw(n, d)} ÷ ${k}`), number: [improper(ans)], method: [`Dividing by ${k} makes each part ${k} times smaller: multiply the denominator by ${k}.`, `${raw(n, d)} ÷ ${k} = ${raw(n, d * k)}${improper(ans) !== raw(n, d * k) ? ` = ${improper(ans)}` : ''}`] };
	} },
	{ code: '6F9a', name: 'Decimals × and ÷ by 10, 100, 1,000', band: [0.3, 0.65], gen: (r) => {
		const k = r.pick([10, 100, 1000]), z = String(k).length - 1, dp = r.int(1, 2), v = r.int(1, dp === 1 ? 99 : 2999);
		if (r.chance(0.5)) { // multiply: v/10^dp × 10^z
			const ndp = Math.max(0, dp - z), val = dp - z >= 0 ? v : v * 10 ** (z - dp);
			return { template: eq(r, `${dec(v, dp)} × ${fmt(k)}`), number: [decPlain(val, ndp)], method: [`× ${fmt(k)}: every digit moves ${z} place${z > 1 ? 's' : ''} to the left.`, `${dec(v, dp)} → ${dec(val, ndp)}`] };
		}
		return { template: eq(r, `${dec(v, dp)} ÷ ${fmt(k)}`), number: [decPlain(v, dp + z)], method: [`÷ ${fmt(k)}: every digit moves ${z} place${z > 1 ? 's' : ''} to the right.`, `${dec(v, dp)} → ${dec(v, dp + z)}`] };
	} },
	{ code: '6F9b', name: 'Multiplying decimals', band: [0.4, 0.9], gen: (r, t) => {
		const dp = t > 0.6 ? r.int(1, 2) : 1, v = r.int(dp === 1 ? 2 : 101, dp === 1 ? 99 : 499), k = r.pick([r.int(3, 9), r.int(11, 15), r.int(2, 9) * 10, 200]);
		const prod = v * k;
		return { template: eq(r, r.chance(0.6) ? `${dec(v, dp)} × ${fmt(k)}` : `${fmt(k)} × ${dec(v, dp)}`), number: [decPlain(prod, dp)], method: [`Ignore the decimal point: ${v} × ${fmt(k)} = ${fmt(prod)}.`, `${dec(v, dp)} has ${dp} decimal place${dp > 1 ? 's' : ''}, so the answer does too: ${dec(prod, dp)}.`] };
	} },
	{ code: '6R2', name: 'Percentages of amounts', band: [0.45, 1], gen: (r, t) => {
		const p = r.pick(t < 0.5 ? [10, 20, 25, 50, 5] : [15, 35, 45, 75, 95, 7, 30, 60, 12]);
		const unit = p % 5 === 0 ? 20 : 100, whole = unit * r.int(lerp(3, 8, t), lerp(15, 40, t));
		const ans = (whole * p) / 100;
		const ten = whole / 10, five = whole / 20, one = whole / 100;
		const how = p % 10 === 0 ? `10% = ${fmt(ten)}, so ${p}% = ${p / 10} × ${fmt(ten)} = ${fmt(ans)}.`
			: p === 25 ? `25% is a quarter: ${fmt(whole)} ÷ 4 = ${fmt(ans)}.`
			: p % 5 === 0 ? `10% = ${fmt(ten)} and 5% = ${fmt(five)}. ${p}% = ${p > 5 ? `${Math.floor(p / 10)} × 10% + 5%` : '5%'} = ${fmt(ans)}.`
			: `1% = ${fmt(one)}, so ${p}% = ${p} × ${fmt(one)} = ${fmt(ans)}.`;
		return { template: eq(r, r.chance(0.8) ? `${p}% of ${fmt(whole)}` : `${p}% × ${fmt(whole)}`), number: [String(ans)], method: [how] };
	} }
];
// 3C8 appears once in the papers as a missing-number division (same family as 3C6)
DOMAINS.push({ code: '3C8', name: 'Missing numbers with ÷', band: [0.25, 0.5], gen: DOMAINS.find((d) => d.code === '3C6')!.gen });

const BY = new Map(DOMAINS.map((d) => [d.code, d]));

/** A fresh question for a content code at a difficulty (0 easy … 1 hardest), reproducible from the seed. */
export function generate(domain: string, difficulty: number, seed: number): Q {
	const d = BY.get(domain);
	if (!d) throw new Error(`No arithmetic generator for ${domain}`);
	const t = Math.min(1, Math.max(0, difficulty));
	const r = rng(hash(`${domain}|${seed}|${Math.round(t * 20)}`));
	const g = d.gen(r, t);
	return {
		id: `gen-ar-${domain}-${seed}-${Math.round(t * 20)}`,
		source: 'generated', subject: 'maths', paper: 'arithmetic', domains: [domain],
		marks: g.marks ?? 1, prompt: g.prompt ?? [],
		input: { type: 'number', template: g.template },
		answer: { number: [...new Set(g.number)] }, method: g.method, difficulty: t, ref: `Practice: ${d.name}`
	};
}

/** The question order of a real Paper 1 (2025), used as the blueprint for a full generated paper. */
const BLUEPRINTS: string[][] = [
	['4N3a', '3C2', '4C6b', '5F10', '3C2', '4C6a', '4C7', '4C6b', '3C2', '3C6', '6F5a', '4C6b', '4C7', '6C7a', '4C6b', '6F9b', '6F9a', '5F4', '4C6b', '5C2', '5C7b', '5F4', '5F10', '6F4', '6R2', '6F5b', '6R2', '6C7b', '6F4', '6C7a', '6C9', '6R2', '5F5', '6C7b', '5F5', '6F4'],
	['3C2', '3C7', '4C7', '4C2', '4C7', '4C2', '4C6b', '4C6b', '5F10', '4C7', '4C6b', '3C2', '4C6b', '6F5a', '4C6b', '6N3', '5C6b', '5F4', '6F4', '6C7a', '5C5d', '6F9a', '6C9', '5F10', '6C7a', '5F4', '6F5b', '6F4', '6F9b', '6C7b', '6R2', '6F5b', '6R2', '6F4', '5F5', '6C7b'],
	['4N3a', '4C2', '3N3', '3C4', '4C7', '5F8', '4C6b', '4C6a', '4C6b', '5C6a', '3C2', '3C4', '4C6b', '6F9a', '6C9', '5C5d', '5C6b', '6R2', '4F8', '6F9a', '4F8', '6F4', '6C7a', '6F4', '6C7b', '6F4', '6R2', '6F4', '6R2', '6C7a', '6F5b', '6F4', '6R2', '5F5', '5F5', '6C7b']
];

/** A full 36-question, 40-mark Paper 1 in rising difficulty, following a real paper's mix of topics. */
export function arithmeticPaper(seed: number): Q[] {
	const r = rng(hash(`paper|${seed}`));
	const plan = BLUEPRINTS[r.int(0, BLUEPRINTS.length - 1)];
	const seen = new Set<string>();
	return plan.map((code, i) => {
		const t = i / (plan.length - 1);
		let q: Q, k = 0;
		do q = generate(code, t, seed * 1000 + i * 37 + k++); while ((q.input as { template: string }).template && seen.has((q.input as { template: string }).template) && k < 20);
		seen.add((q.input as { template: string }).template);
		return { ...q, id: `gen-ar-paper-${seed}-${i + 1}`, ref: `Practice Paper 1, question ${i + 1}` };
	});
}
