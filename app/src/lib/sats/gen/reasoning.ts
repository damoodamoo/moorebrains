// Fresh maths reasoning questions (Papers 2 & 3 style): word problems, measures, time, ratio, geometry,
// statistics and algebra. Every answer is computed exactly (money in pence, measures in whole units);
// diagrams are drawn as clean black-line SVG, like the real papers, and passed as data URLs in q.image.
import type { Q, QAnswer, QInput } from '../q.ts';
import { rng, fmt } from './arithmetic.ts';

type R = ReturnType<typeof rng>;
export type Domain = { code: string; name: string; band: [number, number] };
type Made = { prompt: string[]; input: QInput; answer: QAnswer; method: string[]; image?: string; marks?: number };

// ---------------------------------------------------------------- formatting
const money = (p: number) => `£${fmt(Math.floor(p / 100))}.${String(p % 100).padStart(2, '0')}`;
const moneyPlain = (p: number) => `${Math.floor(p / 100)}.${String(p % 100).padStart(2, '0')}`;
const price = (p: number) => (p < 100 ? `${p}p` : money(p));
/** an integer number of thousandths as a decimal: dec3(2350) = "2.35" */
const decN = (v: number, places: number) => {
	const s = Math.abs(v).toString().padStart(places + 1, '0'), i = s.slice(0, -places), f = s.slice(-places).replace(/0+$/, '');
	return (v < 0 ? '-' : '') + i + (f ? '.' + f : '');
};
const pretty = (s: string) => s.replace(/^-/, '−').replace(/\B(?=(\d{3})+(?!\d))(?=[^.]*$)/, ',');
const num = (n: number) => fmt(n);
const NAMES = ['Amir', 'Ella', 'Jack', 'Layla', 'Chen', 'Sofia', 'Ben', 'Mia', 'Ravi', 'Olivia', 'Sam', 'Zara', 'Leo', 'Priya', 'Tom', 'Amina'];
const box = (unit?: string): QInput => ({ type: 'number', template: '□', unit });
const pound: QInput = { type: 'number', template: '£ □' };
const ans = (...xs: (number | string)[]): QAnswer => ({ number: xs.map(String) });
const words = (...xs: string[]): QAnswer => ({ text: xs });

// ---------------------------------------------------------------- SVG diagrams (black lines, Arial, like the papers)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function svg(w: number, h: number, body: string) {
	const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#111"><rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
	return 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
}
const T = (x: number, y: number, t: string | number, o = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${o}>${esc(String(t))}</text>`;
/** a line; `o` may override the stroke (an attribute can only appear once in valid SVG) */
const L = (x1: number, y1: number, x2: number, y2: number, o = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o.includes('stroke=') ? o : 'stroke="#111" stroke-width="2" ' + o}/>`;

function table(rows: (string | number)[][], colW = 120, rowH = 36) {
	const w = rows[0].length * colW + 2, h = rows.length * rowH + 2;
	let b = '';
	rows.forEach((row, r) => row.forEach((c, k) => {
		b += `<rect x="${1 + k * colW}" y="${1 + r * rowH}" width="${colW}" height="${rowH}" fill="${r === 0 ? '#eee' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
		b += T(1 + k * colW + colW / 2, 1 + r * rowH + rowH / 2 + 6, c, r === 0 ? 'font-weight="bold"' : '');
	}));
	return svg(w, h, b);
}

function barChart(labels: string[], values: number[], top: number, step: number, yLabel: string) {
	const W = 80 + labels.length * 80, H = 300, x0 = 60, y0 = 250, ph = 210;
	let b = '';
	for (let v = 0; v <= top; v += step) {
		const y = y0 - (v / top) * ph;
		b += L(x0, y, W - 10, y, 'stroke="#bbb" stroke-width="1"') + T(x0 - 18, y + 5, v);
	}
	labels.forEach((lab, i) => {
		const x = x0 + 25 + i * 80, h = (values[i] / top) * ph;
		b += `<rect x="${x}" y="${y0 - h}" width="40" height="${h}" fill="#cfd8e6" stroke="#111" stroke-width="2"/>` + T(x + 20, y0 + 22, lab);
	});
	b += L(x0, y0, W - 10, y0) + L(x0, y0, x0, 25) + `<text x="16" y="${y0 - ph / 2}" transform="rotate(-90 16 ${y0 - ph / 2})" text-anchor="middle">${esc(yLabel)}</text>`;
	return svg(W, H, b);
}

function lineGraph(xs: string[], ys: number[], lo: number, hi: number, step: number, yLabel: string) {
	const W = 100 + xs.length * 70, H = 300, x0 = 70, y0 = 250, ph = 210, dx = 70;
	const Y = (v: number) => y0 - ((v - lo) / (hi - lo)) * ph;
	let b = '';
	for (let v = lo; v <= hi; v += step) b += L(x0, Y(v), x0 + (xs.length - 1) * dx + 20, Y(v), 'stroke="#bbb" stroke-width="1"') + T(x0 - 22, Y(v) + 5, v < 0 ? '−' + Math.abs(v) : v);
	xs.forEach((lab, i) => (b += T(x0 + 10 + i * dx, y0 + 22, lab, 'font-size="14"')));
	b += `<polyline fill="none" stroke="#111" stroke-width="2.5" points="${ys.map((v, i) => `${x0 + 10 + i * dx},${Y(v)}`).join(' ')}"/>`;
	ys.forEach((v, i) => (b += `<circle cx="${x0 + 10 + i * dx}" cy="${Y(v)}" r="4" fill="#111"/>`));
	b += L(x0, Y(lo), x0 + (xs.length - 1) * dx + 20, Y(lo)) + L(x0, y0, x0, 25) + `<text x="18" y="${y0 - ph / 2}" transform="rotate(-90 18 ${y0 - ph / 2})" text-anchor="middle">${esc(yLabel)}</text>`;
	return svg(W, H, b);
}

const NOT_TO_SCALE = (x: number, y: number) => `<text x="${x}" y="${y}" font-weight="bold">Not to scale</text>`;

/** a triangle with two angles given and one to find (drawn roughly, labelled "Not to scale") */
function triangleAngles(a: string, b: string, c: string) {
	const p = [[60, 230], [400, 230], [230, 50]];
	let s = `<polygon points="${p.map((q) => q.join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="2"/>`;
	s += T(105, 220, a) + T(355, 220, b) + T(230, 95, c, 'font-style="italic" font-weight="bold"');
	return svg(470, 270, s + NOT_TO_SCALE(330, 40));
}
/** angles on a straight line: a given angle and x */
function straightLine(given: number) {
	const cx = 230, cy = 200, r = 200, t = (given * Math.PI) / 180;
	const ex = cx + Math.cos(Math.PI - t) * r * 0.75, ey = cy - Math.sin(Math.PI - t) * r * 0.75;
	let s = L(30, cy, 430, cy) + L(cx, cy, ex, ey);
	s += T(cx - 70, cy - 14, `${given}°`) + T(cx + 60, cy - 14, 'x', 'font-style="italic" font-weight="bold"');
	return svg(460, 230, s + NOT_TO_SCALE(320, 40));
}

function rectangle(w: number, h: number, unit: string) {
	const W = 360, H = 200, x = 60, y = 30, pw = 240, ph = 130;
	const s = `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="#eef1f6" stroke="#111" stroke-width="2"/>` + T(x + pw / 2, y + ph + 26, `${w} ${unit}`) + T(x + pw + 34, y + ph / 2 + 5, `${h} ${unit}`);
	return svg(W, H, s + NOT_TO_SCALE(250, 22));
}
/** an L-shape: outer w × h with a top-right corner cw × ch cut away */
function lShape(w: number, h: number, cw: number, ch: number, unit: string) {
	const x = 60, y = 30, sx = 240 / w, sy = 160 / h, X = (v: number) => x + v * sx, Y = (v: number) => y + v * sy;
	const pts = [[0, 0], [w - cw, 0], [w - cw, ch], [w, ch], [w, h], [0, h]].map(([a, b]) => `${X(a)},${Y(b)}`).join(' ');
	let s = `<polygon points="${pts}" fill="#eef1f6" stroke="#111" stroke-width="2"/>`;
	s += T(X(w / 2), Y(h) + 24, `${w} ${unit}`) + T(X(0) - 34, Y(h / 2) + 5, `${h} ${unit}`) + T(X((w - cw) / 2), Y(0) - 8, `${w - cw} ${unit}`) + T(X(w) + 36, Y((ch + h) / 2) + 5, `${h - ch} ${unit}`);
	return svg(380, 240, s + NOT_TO_SCALE(270, 20));
}
function cuboid(l: number, w: number, h: number) {
	const x = 60, y = 90, L1 = 200, H1 = 110, D = 60;
	let s = `<polygon points="${x},${y} ${x + L1},${y} ${x + L1},${y + H1} ${x},${y + H1}" fill="#eef1f6" stroke="#111" stroke-width="2"/>`;
	s += `<polygon points="${x},${y} ${x + D},${y - D * 0.6} ${x + L1 + D},${y - D * 0.6} ${x + L1},${y}" fill="#dfe5ee" stroke="#111" stroke-width="2"/>`;
	s += `<polygon points="${x + L1},${y} ${x + L1 + D},${y - D * 0.6} ${x + L1 + D},${y + H1 - D * 0.6} ${x + L1},${y + H1}" fill="#cfd8e6" stroke="#111" stroke-width="2"/>`;
	s += T(x + L1 / 2, y + H1 + 24, `${l} cm`) + T(x + L1 + D / 2 + 34, y + H1 - D * 0.3 + 6, `${w} cm`) + T(x - 32, y + H1 / 2 + 5, `${h} cm`);
	return svg(400, 240, s + NOT_TO_SCALE(270, 230));
}
function grid(points: [string, number, number][], n = 6) {
	const S = 26, c = 20 + n * S, size = 40 + 2 * n * S;
	let b = '';
	for (let i = -n; i <= n; i++) b += L(c + i * S, c - n * S, c + i * S, c + n * S, 'stroke="#ccc" stroke-width="1"') + L(c - n * S, c + i * S, c + n * S, c + i * S, 'stroke="#ccc" stroke-width="1"');
	b += L(c - n * S, c, c + n * S + 8, c) + L(c, c + n * S, c, c - n * S - 8) + T(c + n * S + 14, c + 5, 'x', 'font-style="italic"') + T(c, c - n * S - 14, 'y', 'font-style="italic"');
	for (let i = -n; i <= n; i += 2) if (i) b += T(c + i * S, c + 18, i < 0 ? '−' + -i : i, 'font-size="12"') + T(c - 14, c - i * S + 4, i < 0 ? '−' + -i : i, 'font-size="12"');
	for (const [lab, px, py] of points) b += `<circle cx="${c + px * S}" cy="${c - py * S}" r="5" fill="#111"/>` + T(c + px * S + 12, c - py * S - 8, lab, 'font-weight="bold"');
	return svg(size, size + 10, b);
}

// ---------------------------------------------------------------- the question types
const G: Record<string, (r: R, d: number) => Made> = {
	// multi-step problems
	'6C8': (r, d) => {
		const n = r.int(12, 18 + Math.round(d * 20)), per = r.pick([12, 15, 24, 25, 36, 48]), out = r.int(Math.floor(n * per * 0.3), Math.floor(n * per * 0.8));
		const thing = r.pick([['boxes of pencils', 'pencils'], ['packs of stickers', 'stickers'], ['bags of marbles', 'marbles'], ['tubs of beads', 'beads']]);
		const total = n * per;
		return {
			prompt: [`A school buys ${n} ${thing[0]}. Each one holds ${per} ${thing[1]}.`, `The children use ${num(out)} ${thing[1]}.`, `How many ${thing[1]} are left?`],
			input: box(thing[1]), answer: ans(total - out), marks: 2,
			method: [`${n} × ${per} = ${num(total)} ${thing[1]} altogether`, `${num(total)} − ${num(out)} = ${num(total - out)}`]
		};
	},
	// money: shopping and change
	'5M9a': (r, d) => {
		const nm = r.pick(NAMES), a = r.pick([['notebooks', 145], ['pens', 65], ['rulers', 89], ['rubbers', 35], ['glue sticks', 120]]);
		const k = r.int(2, 4 + Math.round(d * 3)), extra = r.pick([['a pencil case', 249], ['a sketch pad', 399], ['a sharpener', 75]]);
		const pay = r.pick([1000, 1000, 2000]), cost = k * (a[1] as number) + (extra[1] as number);
		if (cost >= pay) return G['5M9a'](r, 0);
		return {
			prompt: [`${nm} buys ${k} ${a[0]} at ${price(a[1] as number)} each and ${extra[0]} for ${price(extra[1] as number)}.`, `${nm} pays with a ${money(pay).replace('.00', '')} note.`, `How much change does ${nm} get?`],
			input: pound, answer: ans(moneyPlain(pay - cost)), marks: 2,
			method: [`${k} × ${price(a[1] as number)} = ${money(k * (a[1] as number))}`, `${money(k * (a[1] as number))} + ${price(extra[1] as number)} = ${money(cost)}`, `${money(pay)} − ${money(cost)} = ${money(pay - cost)}`]
		};
	},
	// fractions and decimals in money and measures
	'4F10b': (r) => {
		const k = r.pick([4, 5, 6, 8]), each = r.int(12, 45), total = k * each;
		const thing = r.pick(['apples', 'oranges', 'cupcakes', 'bread rolls']);
		return {
			prompt: [`A bag of ${k} ${thing} costs ${money(total)}.`, `How much does one ${thing.replace(/s$/, '').replace(/ie$/, 'y')} cost?`],
			input: box('p'), answer: ans(each), method: [`${money(total)} = ${total}p`, `${total}p ÷ ${k} = ${each}p`]
		};
	},
	// timetables
	'5S1': (r, d) => {
		const stops = ['Station', 'Park', 'Library', 'School'];
		const start = 9 * 60 + r.pick([5, 10, 15, 20]), gaps = [r.int(6, 14), r.int(8, 19), r.int(5, 12)];
		const buses = [0, 1, 2].map((b) => { let t = start + b * r.pick([25, 30, 35]); return [0, ...gaps].map((g) => (t += g)); });
		const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
		const rows: (string | number)[][] = [['', 'Bus A', 'Bus B', 'Bus C'], ...stops.map((s, i) => [s, ...buses.map((b) => hm(b[i]))])];
		const b = r.int(0, 2), from = 0, to = d > 0.5 ? 3 : r.int(2, 3);
		const mins = buses[b][to] - buses[b][from];
		return {
			prompt: ['This is part of a bus timetable.', `How many minutes does Bus ${'ABC'[b]} take to travel from the ${stops[from]} to the ${stops[to]}?`],
			image: table(rows, 110), input: box('minutes'), answer: ans(mins),
			method: [`Bus ${'ABC'[b]} leaves the ${stops[from]} at ${hm(buses[b][from])} and reaches the ${stops[to]} at ${hm(buses[b][to])}.`, `${hm(buses[b][from])} → ${hm(buses[b][to])} is ${mins} minutes.`]
		};
	},
	// time: durations and end times
	'5M4': (r, d) => {
		if (r.chance(0.5)) {
			const h = r.int(1, 3), m = r.pick([5, 15, 25, 35, 40, 50]);
			return { prompt: [`A train journey takes ${h} hour${h > 1 ? 's' : ''} and ${m} minutes.`, 'How many minutes is that altogether?'], input: box('minutes'), answer: ans(h * 60 + m), method: [`${h} × 60 = ${h * 60} minutes`, `${h * 60} + ${m} = ${h * 60 + m} minutes`] };
		}
		const startH = r.int(1, 6), startM = r.pick([10, 25, 40, 45, 50]), len = r.int(70, 110 + Math.round(d * 60));
		const end = startH * 60 + startM + len, eh = Math.floor(end / 60), em = end % 60;
		const t = `${eh > 12 ? eh - 12 : eh}:${String(em).padStart(2, '0')}`;
		const h24 = `${eh + 12}:${String(em).padStart(2, '0')}`;
		return {
			prompt: [`A film starts at ${startH}:${String(startM).padStart(2, '0')} pm and lasts ${len} minutes.`, 'At what time does the film finish?'],
			input: { type: 'text', lines: 1, placeholder: ':' }, answer: words(t, `${t} pm`, `${t}pm`, t.replace(':', '.'), `${t.replace(':', '.')} pm`, `${t.replace(':', '.')}pm`, h24),
			method: [`${len} minutes = ${Math.floor(len / 60)} hour ${len % 60} minutes`, `${startH}:${String(startM).padStart(2, '0')} pm + ${Math.floor(len / 60)} h ${len % 60} min = ${t} pm`]
		};
	},
	// scaling (recipes, conversions)
	'6R1': (r, d) => {
		const base = r.pick([2, 4, 6]), want = base * r.pick([2, 3]) + (d > 0.5 ? base / 2 : 0);
		const food = r.pick([['flour', 'g', 150], ['sugar', 'g', 120], ['milk', 'ml', 200], ['butter', 'g', 80]]);
		const per = (food[2] as number) / base, total = per * want;
		if (!Number.isInteger(total)) return G['6R1'](r, 0);
		return {
			prompt: [`A recipe for ${base} people uses ${food[2]} ${food[1]} of ${food[0]}.`, `How much ${food[0]} is needed for ${want} people?`],
			input: box(food[1] as string), answer: ans(total),
			method: [`${food[2]} ÷ ${base} = ${per} ${food[1]} for 1 person`, `${per} × ${want} = ${total} ${food[1]}`]
		};
	},
	// sharing in a ratio
	'6R4': (r, d) => {
		const a = r.int(1, 4), b = r.int(a + 1, a + 4), k = r.int(4, 9 + Math.round(d * 8)), total = (a + b) * k;
		const [p1, p2] = [r.pick(NAMES), r.pick(NAMES.slice(8))];
		if (r.chance(0.5)) return {
			prompt: [`${p1} and ${p2} share ${total} sweets in the ratio ${a} : ${b}`, `How many sweets does ${p2} get?`],
			input: box('sweets'), answer: ans(b * k), method: [`${a} + ${b} = ${a + b} parts`, `${total} ÷ ${a + b} = ${k} sweets in each part`, `${p2} gets ${b} × ${k} = ${b * k}`]
		};
		return {
			prompt: [`In a bag, for every ${a} red bead${a > 1 ? 's' : ''} there are ${b} blue beads.`, `There are ${a * k} red beads.`, 'How many blue beads are there?'],
			input: box('blue beads'), answer: ans(b * k), method: [`${a * k} ÷ ${a} = ${k} groups`, `${k} × ${b} = ${b * k} blue beads`]
		};
	},
	// percentages in context
	'6R2': (r, d) => {
		const p = r.pick(d > 0.5 ? [15, 35, 45, 60] : [10, 20, 25, 50]), was = r.pick([40, 60, 80, 120, 160, 240]) * (d > 0.6 ? 2 : 1);
		const off = (was * p) / 100;
		if (!Number.isInteger(off)) return G['6R2'](r, 0);
		const thing = r.pick(['coat', 'bike', 'scooter', 'tent', 'games console']);
		return {
			prompt: [`A ${thing} costs £${was}.`, `In a sale, the price is reduced by ${p}%.`, `What is the sale price of the ${thing}?`],
			input: pound, answer: ans(was - off), marks: 2,
			method: [`10% of £${was} = £${was / 10}`, `${p}% of £${was} = £${off}`, `£${was} − £${off} = £${was - off}`]
		};
	},
	// fractions of amounts in context
	'5F10': (r, d) => {
		const den = r.pick([3, 4, 5, 6, 8]), k = r.int(3, 6 + Math.round(d * 6)), total = den * k;
		const tops = [...Array(den - 1).keys()].map((i) => i + 1).filter((n) => gcd(n, den) === 1), nu = r.pick(tops); // simplest form, as on the papers
		const part = nu * k;
		return {
			prompt: [`There are ${total} children in a club.`, `${nu}/${den} of them are in the football team.`, 'How many children are not in the football team?'],
			input: box('children'), answer: ans(total - part), method: [`1/${den} of ${total} = ${k}`, `${nu}/${den} of ${total} = ${part}`, `${total} − ${part} = ${total - part}`]
		};
	},
	// fractions, decimals and percentages
	'6F11': (r) => {
		const p = r.pick([5, 15, 20, 25, 35, 40, 45, 60, 75, 80]);
		const g = (a: number, b: number): number => (b ? g(b, a % b) : a), q = g(p, 100);
		if (r.chance(0.5)) return { prompt: [`Write ${decN(p, 2)} as a percentage.`], input: box('%'), answer: ans(p), method: [`${decN(p, 2)} = ${p} hundredths = ${p}%`] };
		return { prompt: [`Write ${p / q}/${100 / q} as a decimal.`], input: box(), answer: ans(decN(p, 2)), method: [`${p / q}/${100 / q} = ${p}/100 = ${decN(p, 2)}`] };
	},
	// missing angles
	'6G4a': (r, d) => {
		if (r.chance(0.5)) {
			const a = r.int(35, 80), b = r.int(30, 140 - a), c = 180 - a - b;
			return { prompt: ['Calculate the size of angle **x** in this triangle.'], image: triangleAngles(`${a}°`, `${b}°`, 'x'), input: box('°'), answer: ans(c), method: ['Angles in a triangle add up to 180°.', `180 − ${a} − ${b} = ${c}°`] };
		}
		const g = r.int(25, 155);
		return { prompt: ['Calculate the size of angle **x**.'], image: straightLine(g), input: box('°'), answer: ans(180 - g), method: ['Angles on a straight line add up to 180°.', `180 − ${g} = ${180 - g}°`] };
	},
	// perimeter
	'4M7a': (r, d) => {
		if (d < 0.5) {
			const w = r.int(5, 14), h = r.int(3, w - 1);
			return { prompt: ['What is the perimeter of this rectangle?'], image: rectangle(w, h, 'cm'), input: box('cm'), answer: ans(2 * (w + h)), method: [`${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm`] };
		}
		const w = r.int(8, 14), h = r.int(6, 11), cw = r.int(2, w - 3), ch = r.int(2, h - 3);
		return { prompt: ['This shape is made from rectangles.', 'What is its perimeter?'], image: lShape(w, h, cw, ch, 'cm'), input: box('cm'), answer: ans(2 * (w + h)), method: ['The missing sides add up to the full width and height.', `Perimeter = 2 × (${w} + ${h}) = ${2 * (w + h)} cm`] };
	},
	// area
	'5M7b': (r, d) => {
		if (d < 0.5) {
			const w = r.int(6, 15), h = r.int(3, 9);
			return { prompt: ['What is the area of this rectangle?'], image: rectangle(w, h, 'cm'), input: box('cm²'), answer: ans(w * h), method: [`${w} × ${h} = ${w * h} cm²`] };
		}
		const w = r.int(8, 14), h = r.int(6, 11), cw = r.int(2, w - 3), ch = r.int(2, h - 3);
		return { prompt: ['This shape is made from rectangles.', 'What is its area?'], image: lShape(w, h, cw, ch, 'cm'), input: box('cm²'), answer: ans(w * h - cw * ch), marks: 2, method: [`Whole rectangle: ${w} × ${h} = ${w * h} cm²`, `Cut-out corner: ${cw} × ${ch} = ${cw * ch} cm²`, `${w * h} − ${cw * ch} = ${w * h - cw * ch} cm²`] };
	},
	// volume
	'6M8a': (r) => {
		const l = r.int(4, 10), w = r.int(2, 6), h = r.int(2, 7);
		return { prompt: ['Calculate the volume of this cuboid.'], image: cuboid(l, w, h), input: box('cm³'), answer: ans(l * w * h), method: [`Volume = length × width × height`, `${l} × ${w} × ${h} = ${l * w * h} cm³`] };
	},
	// coordinates in four quadrants
	'6P2': (r, d) => {
		const q = () => r.int(-5, 5) || 2;
		if (d < 0.5) {
			const x = q(), y = q();
			return { prompt: ['What are the coordinates of point **A**?'], image: grid([['A', x, y]]), input: { type: 'text', lines: 1, placeholder: '( , )' }, answer: coords(x, y), method: ['Read across (x) first, then up or down (y).', `A is at (${x}, ${y}).`] };
		}
		const x = r.int(-5, 1), y = r.int(-5, 1), s = r.int(2, 4);
		return { prompt: ['Three corners of a square are marked on the grid.', 'What are the coordinates of the fourth corner?'], image: grid([['A', x, y], ['B', x + s, y], ['C', x + s, y + s]]), input: { type: 'text', lines: 1, placeholder: '( , )' }, answer: coords(x, y + s), method: [`A square has equal sides of ${s} squares.`, `The fourth corner is above A: (${x}, ${y + s}).`] };
	},
	// translation
	'6P3': (r) => {
		const x = r.int(-4, 4), y = r.int(-4, 4), dx = r.int(2, 5) * (r.chance(0.5) ? 1 : -1), dy = r.int(2, 5) * (r.chance(0.5) ? 1 : -1);
		const dir = (n: number, a: string, b: string) => `${Math.abs(n)} squares ${n > 0 ? a : b}`;
		return {
			prompt: [`Point P is at (${pretty(String(x))}, ${pretty(String(y))}).`, `P is translated ${dir(dx, 'right', 'left')} and ${dir(dy, 'up', 'down')}.`, 'What are the new coordinates of P?'],
			input: { type: 'text', lines: 1, placeholder: '( , )' }, answer: coords(x + dx, y + dy),
			method: [`x: ${pretty(String(x))} ${dx > 0 ? '+' : '−'} ${Math.abs(dx)} = ${pretty(String(x + dx))}`, `y: ${pretty(String(y))} ${dy > 0 ? '+' : '−'} ${Math.abs(dy)} = ${pretty(String(y + dy))}`]
		};
	},
	// reading tables
	'4S2': (r) => {
		const classes = ['Class 3', 'Class 4', 'Class 5', 'Class 6'], fruit = ['Apple', 'Banana', 'Grapes'];
		const data = classes.map(() => fruit.map(() => r.int(3, 15)));
		const f1 = r.int(0, 2);
		const tot = data.reduce((s, row) => s + row[f1], 0);
		return {
			prompt: ['The table shows the favourite fruit of children in four classes.', `How many children altogether chose ${fruit[f1].toLowerCase() === 'grapes' ? 'grapes' : fruit[f1].toLowerCase() + 's'}?`],
			image: table([['', ...fruit], ...classes.map((c, i) => [c, ...data[i]])], 110), input: box('children'), answer: ans(tot),
			method: [`${data.map((row) => row[f1]).join(' + ')} = ${tot}`]
		};
	},
	// bar charts
	'4S1': (r, d) => {
		const pets = ['Dog', 'Cat', 'Fish', 'Rabbit', 'Bird'], step = d > 0.5 ? 5 : 2;
		const vals = pets.map(() => r.int(1, 9) * step);
		const a = r.int(0, 4); let b = r.int(0, 4); if (b === a) b = (a + 1) % 5;
		const [hi, lo] = vals[a] >= vals[b] ? [a, b] : [b, a];
		const top = Math.ceil(Math.max(...vals) / (step * 2)) * step * 2 + step * 2;
		return {
			prompt: ['The bar chart shows the favourite pets of some children.', `How many more children chose ${pets[hi].toLowerCase()} than ${pets[lo].toLowerCase()}?`],
			image: barChart(pets, vals, top, step * 2, 'Number of children'), input: box(), answer: ans(vals[hi] - vals[lo]),
			method: [`${pets[hi]}: ${vals[hi]}, ${pets[lo]}: ${vals[lo]}`, `${vals[hi]} − ${vals[lo]} = ${vals[hi] - vals[lo]}`]
		};
	},
	// line graphs
	'6S1': (r) => {
		const times = ['8 am', '10 am', '12 pm', '2 pm', '4 pm', '6 pm'];
		let t = r.int(2, 9); const temps = times.map((_, i) => (i === 0 ? t : (t += i < 4 ? r.int(1, 4) : -r.int(1, 4))));
		const lo = Math.floor((Math.min(...temps) - 2) / 2) * 2, hi = Math.ceil((Math.max(...temps) + 2) / 2) * 2;
		const a = r.int(0, 2), b = r.int(a + 1, 5);
		if (temps[a] === temps[b]) return G['6S1'](r, 0);
		return {
			prompt: ['The line graph shows the temperature in a garden one day.', `How much did the temperature change between ${times[a]} and ${times[b]}?`],
			image: lineGraph(times, temps, lo, hi, 2, 'Temperature (°C)'), input: box('degrees'), answer: ans(Math.abs(temps[b] - temps[a])),
			method: [`At ${times[a]}: ${pretty(String(temps[a]))}°C, at ${times[b]}: ${pretty(String(temps[b]))}°C`, `The difference is ${Math.abs(temps[b] - temps[a])} degree${Math.abs(temps[b] - temps[a]) === 1 ? '' : 's'}.`]
		};
	},
	// the mean
	'6S3': (r, d) => {
		const n = r.int(4, 6), mean = r.int(20, 60 + Math.round(d * 100));
		const xs = Array.from({ length: n - 1 }, () => mean + r.int(-15, 15)), last = mean * n - xs.reduce((a, b) => a + b, 0);
		if (last <= 0) return G['6S3'](r, 0);
		const all = [...xs, last], people = NAMES.slice(0, n);
		return {
			prompt: ['The table shows how many points some children scored in a game.', 'What is the mean number of points?'],
			image: table([['Name', 'Points'], ...people.map((p, i) => [p, all[i]])], 120), input: box('points'), answer: ans(mean), marks: 2,
			method: [`Total: ${all.join(' + ')} = ${mean * n}`, `Mean = ${mean * n} ÷ ${n} = ${mean}`]
		};
	},
	// sequences
	'6A3': (r, d) => {
		const start = r.int(-10, 15), step = r.pick([3, 4, 6, 7, 9, -4, -6]) * (d > 0.6 ? 1 : 1), shown = [0, 1, 2, 3].map((i) => start + i * step);
		const k = d < 0.4 ? 5 : r.pick([8, 10, 12]), term = start + (k - 1) * step;
		return {
			prompt: ['A sequence changes by the same amount each time.', shown.map((x) => pretty(String(x))).join(',  ') + ',  …', `What is term number ${k} in the sequence?`],
			input: box(), answer: ans(term), method: [`The sequence goes ${step > 0 ? 'up' : 'down'} by ${Math.abs(step)} each time.`, `Term ${k} = ${pretty(String(start))} ${step > 0 ? '+' : '−'} ${k - 1} × ${Math.abs(step)} = ${term}`]
		};
	},
	// simple formulae
	'6A2': (r, d) => {
		if (r.chance(0.5)) {
			const fixed = r.int(3, 8), per = r.int(2, 6), h = r.int(3, 9 + Math.round(d * 4));
			return { prompt: [`To hire a bike costs £${fixed} plus £${per} for each hour.`, `How much does it cost to hire a bike for ${h} hours?`], input: pound, answer: ans(fixed + per * h), method: [`£${fixed} + ${h} × £${per}`, `= £${fixed} + £${per * h} = £${fixed + per * h}`] };
		}
		const a = r.int(2, 6), b = r.int(3, 12), n = r.int(4, 25);
		return { prompt: [`n stands for ${n}`, `What is ${a}n + ${b}?`], input: box(), answer: ans(a * n + b), method: [`${a}n means ${a} × n = ${a} × ${n} = ${a * n}`, `${a * n} + ${b} = ${a * n + b}`] };
	},
	// two unknowns
	'6A4': (r) => {
		const tri = r.int(5, 20), sq = r.int(2, tri - 1);
		return { prompt: [`△ + □ = ${tri + sq}`, `△ − □ = ${tri - sq}`, 'What number is △?'], input: box(), answer: ans(tri), method: [`Add the two facts: 2 × △ = ${tri + sq} + ${tri - sq} = ${2 * tri}`, `△ = ${2 * tri} ÷ 2 = ${tri}`] };
	},
	// rounding in context
	'5N4': (r, d) => {
		const n = r.int(10_000, 99_999) * (d > 0.5 ? 10 : 1), to = r.pick(d > 0.5 ? [1000, 10_000, 100_000] : [100, 1000]);
		const round = Math.round(n / to) * to;
		const place = { 100: 'hundred', 1000: 'thousand', 10000: 'ten thousand', 100000: 'hundred thousand' }[to];
		return { prompt: [`A football club has ${num(n)} fans.`, `Round ${num(n)} to the nearest ${place}.`], input: box(), answer: ans(round), method: [`Look at the digit to the right of the ${place}s.`, `${num(n)} rounds to ${num(round)}.`] };
	},
	// negative numbers
	'6N5': (r, d) => {
		const start = -r.int(2, 9), rise = r.int(5, 12 + Math.round(d * 6));
		if (r.chance(0.5)) return { prompt: [`At midnight the temperature was ${pretty(String(start))}°C.`, `By midday it had risen by ${rise} degrees.`, 'What was the temperature at midday?'], input: box('°C'), answer: ans(start + rise), method: [`${pretty(String(start))} + ${rise} = ${pretty(String(start + rise))}`] };
		const hi = r.int(2, 9);
		return { prompt: [`The temperature in a town was ${hi}°C during the day and ${pretty(String(start))}°C at night.`, 'What is the difference between the two temperatures?'], input: box('degrees'), answer: ans(hi - start), method: [`From ${pretty(String(start))} up to 0 is ${-start} degrees, then up to ${hi} is ${hi} more.`, `${-start} + ${hi} = ${hi - start}`] };
	},
	// factors, multiples and primes
	'6C5': (r) => {
		const t = r.int(0, 2);
		if (t === 0) { const a = r.pick([4, 6, 8, 9, 10, 12]), b = r.pick([6, 8, 9, 10, 15]); if (a === b) return G['6C5'](r, 0); const l = lcm(a, b); return { prompt: [`What is the smallest number that is a multiple of both ${a} and ${b}?`], input: box(), answer: ans(l), method: [`Multiples of ${a}: ${[1, 2, 3, 4, 5, 6].map((k) => a * k).join(', ')}…`, `The first one that is also a multiple of ${b} is ${l}.`] }; }
		if (t === 1) { const n = r.pick([12, 18, 20, 24, 30, 36, 40, 48]); const fs = [...Array(n).keys()].map((k) => k + 1).filter((k) => n % k === 0); return { prompt: [`How many factors does ${n} have?`], input: box('factors'), answer: ans(fs.length), method: [`The factors of ${n} are ${fs.join(', ')}.`, `That is ${fs.length} factors.`] }; }
		const lo = r.pick([20, 30, 40, 50, 60, 70, 80]), primes = [...Array(10).keys()].map((k) => lo + k).filter(isPrime);
		return { prompt: [`How many prime numbers are there between ${lo} and ${lo + 10}?`], input: box(), answer: ans(primes.length), method: [`The primes are ${primes.join(', ') || 'none'}.`, `That is ${primes.length}.`] };
	},
	// converting units
	'5M5': (r) => {
		const t = r.int(0, 2);
		if (t === 0) { const ml = r.int(11, 49) * 50; return { prompt: [`A jug holds ${decN(ml, 3)} litres of water.`, 'How many millilitres is that?'], input: box('ml'), answer: ans(ml), method: [`1 litre = 1,000 ml`, `${decN(ml, 3)} × 1,000 = ${num(ml)} ml`] }; }
		if (t === 1) { const cm = r.int(105, 480); return { prompt: [`A rope is ${decN(cm, 2)} metres long.`, 'How long is the rope in centimetres?'], input: box('cm'), answer: ans(cm), method: [`1 m = 100 cm`, `${decN(cm, 2)} × 100 = ${cm} cm`] }; }
		const g = r.int(1050, 4950); const kg = decN(g, 3);
		return { prompt: [`A parcel weighs ${num(g)} grams.`, 'What is its mass in kilograms?'], input: box('kg'), answer: ans(kg), method: [`1 kg = 1,000 g`, `${num(g)} ÷ 1,000 = ${kg} kg`] };
	},
	// Roman numerals
	'5N3b': (r) => {
		const y = r.int(1900, 2030), rn = roman(y);
		if (r.chance(0.5)) return { prompt: ['At the end of a film, the year is given in Roman numerals.', `Write the year ${rn} in figures.`], input: box(), answer: ans(y), method: [`${rn} = ${romanParts(y)} = ${y}`] };
		return { prompt: [`Write ${y} in Roman numerals.`], input: { type: 'text', lines: 1 }, answer: words(rn), method: [`${y} = ${romanParts(y)} = ${rn}`] };
	}
};

function coords(x: number, y: number): QAnswer {
	const forms = [`(${x}, ${y})`, `(${x},${y})`, `${x}, ${y}`, `${x},${y}`];
	return words(...forms, ...forms.map((f) => f.replace(/-/g, '−')));
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const isPrime = (n: number) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) - 1).keys()].every((k) => n % (k + 2) !== 0);
const RN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
function roman(n: number) { let s = ''; for (const [v, t] of RN) while (n >= v) { s += t; n -= v; } return s; }
function romanParts(n: number) { const out: string[] = []; for (const [v, t] of RN) while (n >= v) { out.push(`${t} (${v})`); n -= v; } return out.join(' + '); }

// ---------------------------------------------------------------- public API
export const DOMAINS: Domain[] = [
	{ code: '6C8', name: 'Multi-step problems', band: [0.3, 1] },
	{ code: '5M9a', name: 'Money and change', band: [0.2, 0.9] },
	{ code: '4F10b', name: 'Money with decimals', band: [0.1, 0.6] },
	{ code: '5S1', name: 'Timetables', band: [0.2, 0.7] },
	{ code: '5M4', name: 'Time problems', band: [0.2, 0.8] },
	{ code: '6R1', name: 'Scaling and recipes', band: [0.4, 1] },
	{ code: '6R4', name: 'Sharing in a ratio', band: [0.5, 1] },
	{ code: '6R2', name: 'Percentages in problems', band: [0.4, 1] },
	{ code: '5F10', name: 'Fractions in problems', band: [0.3, 0.9] },
	{ code: '6F11', name: 'Fractions, decimals and %', band: [0.3, 0.8] },
	{ code: '6G4a', name: 'Missing angles', band: [0.4, 1] },
	{ code: '4M7a', name: 'Perimeter', band: [0.1, 0.7] },
	{ code: '5M7b', name: 'Area', band: [0.3, 0.9] },
	{ code: '6M8a', name: 'Volume of cuboids', band: [0.5, 1] },
	{ code: '6P2', name: 'Coordinates', band: [0.3, 0.9] },
	{ code: '6P3', name: 'Translations', band: [0.4, 1] },
	{ code: '4S2', name: 'Reading tables', band: [0, 0.5] },
	{ code: '4S1', name: 'Bar charts', band: [0, 0.5] },
	{ code: '6S1', name: 'Line graphs', band: [0.3, 0.8] },
	{ code: '6S3', name: 'The mean', band: [0.5, 1] },
	{ code: '6A3', name: 'Sequences', band: [0.3, 0.9] },
	{ code: '6A2', name: 'Formulas', band: [0.4, 1] },
	{ code: '6A4', name: 'Two unknowns', band: [0.6, 1] },
	{ code: '5N4', name: 'Rounding big numbers', band: [0.1, 0.6] },
	{ code: '6N5', name: 'Negative numbers', band: [0.2, 0.8] },
	{ code: '6C5', name: 'Factors, multiples and primes', band: [0.3, 0.9] },
	{ code: '5M5', name: 'Converting units', band: [0.2, 0.7] },
	{ code: '5N3b', name: 'Roman numerals', band: [0, 0.5] }
];

export function generate(domain: string, difficulty: number, seed: number): Q {
	const g = G[domain];
	if (!g) throw new Error(`No reasoning generator for ${domain}`);
	const d = Math.min(1, Math.max(0, difficulty));
	const r = rng(seed * 7919 + domain.length * 104729 + Math.round(d * 1000));
	const m = g(r, d);
	return {
		id: `gen-reasoning-${domain}-${seed}-${Math.round(d * 100)}`,
		source: 'generated', subject: 'maths', paper: seed % 2 ? 'reasoning3' : 'reasoning2', domains: [domain],
		marks: m.marks ?? 1, prompt: m.marks && m.marks > 1 ? [...m.prompt, 'Show your method on paper.'] : m.prompt,
		input: m.input, answer: m.answer, method: m.method, image: m.image, difficulty: d,
		twin: { subject: 'maths', domain, difficulty: d }
	};
}

/** a mixed reasoning set (not a full paper: real Paper 2/3 questions need the page diagrams too) */
export function reasoningSet(seed: number, n = 12): Q[] {
	const r = rng(seed);
	return Array.from({ length: n }, (_, i) => generate(r.pick(DOMAINS).code, i / Math.max(1, n - 1), seed * 100 + i));
}
