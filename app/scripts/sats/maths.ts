// Maths: Paper 1 arithmetic (fully parsed and checked), Papers 2 & 3 reasoning (text + mark scheme,
// flagged for diagrams), and the content-domain table from each year's mark scheme.
import type { Item } from '../../src/lib/sats/types.ts';
import { readPdf, type Page, type Word } from './pdf.ts';
import { atoms, tokens, withBoxes, render, evaluate, checks, parseNum, q, show, eq, toDecimal, div, mul, type Q, type Tok } from './expr.ts';
import { BASE, cleanText, lines, type Line } from './util.ts';

const isFurniture = (w: Word, p: Page) =>
	w.y < 30 || w.y > p.height - 45 || /^[GMR]\d{6}/.test(w.s.trim()) || /^\d marks?$/.test(w.s.trim()) || /KS2 item|Page \d+ of|^Page$|^of$/.test(w.s) ||
	/^[A-Z]\d{5}[A-Z]\d{4}$/.test(w.s.trim());

// ---------------------------------------------------------------- content-domain table
export async function domainTable(msPdf: string): Promise<Record<'1' | '2' | '3', Record<string, string[]>>> {
	const out: Record<'1' | '2' | '3', Record<string, string[]>> = { 1: {}, 2: {}, 3: {} };
	const pages = await readPdf(BASE + msPdf);
	for (const p of pages) {
		const heads = p.words.filter((w) => /^Paper [123]: (arithmetic|reasoning)/.test(w.s.trim()));
		if (heads.length < 3 || !p.words.some((w) => /^Qu\.?$/.test(w.s.trim()))) continue;
		const quHeads = p.words.filter((w) => /^Qu\.?$/.test(w.s.trim())).sort((a, b) => a.x - b.x);
		if (quHeads.length < 3) continue;
		const top = Math.min(...quHeads.map((w) => w.y));
		const cols = quHeads.slice(0, 3).map((w, i) => ({ k: String(i + 1) as '1' | '2' | '3', x: w.x }));
		const bounds = [cols[0].x - 20, (cols[0].x + cols[1].x) / 2 + 20, (cols[1].x + cols[2].x) / 2 + 20, 9999];
		// rows
		const ws = p.words.filter((w) => w.y > top + 8 && w.y < p.height - 50);
		for (let c = 0; c < 3; c++) {
			const inCol = ws.filter((w) => w.x >= cols[c].x - 25 && w.x < (cols[c + 1]?.x ?? 9999) - 25).sort((a, b) => a.y - b.y || a.x - b.x);
			let cur: string | null = null;
			for (const w of inCol) {
				const s = w.s.trim();
				if (/^\d{1,2}[a-d]?$/.test(s) && w.x < cols[c].x + 22) { cur = s; out[cols[c].k][cur] ??= []; continue; }
				if (!cur) continue;
				for (const code of s.split(/[\/,\s]+/)) if (/^[3-6][A-Z]\d{1,2}[a-d]?$/.test(code)) out[cols[c].k][cur].push(code);
			}
		}
		void bounds;
	}
	return out;
}

// ---------------------------------------------------------------- question regions in a paper
export type Region = { number: string; page: Page; words: Word[]; y0: number; y1: number; marks: number };

/** find numbered questions (big number in the left margin) and the words that belong to each */
export async function regions(pdf: string, minH = 14): Promise<Region[]> {
	const pages = await readPdf(BASE + pdf);
	const out: Region[] = [];
	for (const p of pages) {
		const ws = p.words.filter((w) => !isFurniture(w, p));
		const nums = p.words.filter((w) => /^\d{1,2}$/.test(w.s.trim()) && w.x < 80 && w.h >= minH && w.y > 40 && w.y < p.height - 50).sort((a, b) => a.y - b.y);
		const marks = p.words.filter((w) => /^\d marks?$/.test(w.s.trim()) && w.x > 450).sort((a, b) => a.y - b.y);
		nums.forEach((n, i) => {
			const y0 = n.y - 30, y1 = i + 1 < nums.length ? nums[i + 1].y - 30 : p.height - 45;
			const next = i + 1 < nums.length ? nums[i + 1].y : Infinity;
			const mk = marks.filter((m) => m.y > n.y - 20 && m.y < next - 20);
			out.push({ number: n.s.trim(), page: p, words: ws.filter((w) => w !== n && w.y >= y0 && w.y < y1), y0, y1, marks: mk.length ? mk.reduce((t, m) => t + Number(m.s.trim()[0]), 0) : 1 });
		});
	}
	// a question can continue onto the next page with no number: fine for our purposes
	return out;
}

// ---------------------------------------------------------------- arithmetic mark scheme answers
export type MsRow = { qu: string; req: Word[]; guide: Word[]; marks: number; band: Word[]; page: number; qx: number; y0: number; y1: number };

export async function msRows(msPdf: string, section: RegExp, until: RegExp): Promise<MsRow[]> {
	const pages = await readPdf(BASE + msPdf);
	const rows: MsRow[] = [];
	let on = false;
	for (const p of pages) {
		const head = p.words.find((w) => section.test(w.s));
		if (head && p.words.some((w) => /^(Qu\.?|Question)$/.test(w.s.trim()))) on = true;
		if (on && p.words.some((w) => until.test(w.s)) && !head) { on = false; }
		if (!on) continue;
		const qh = p.words.find((w) => /^(Qu\.?|Question)$/.test(w.s.trim()));
		const mh = p.words.find((w) => /^Mark$/.test(w.s.trim()));
		const gh = p.words.find((w) => /^Additional guidance/.test(w.s.trim()));
		if (!qh || !mh) continue;
		const ws = p.words.filter((w) => w.y > qh.y + 6 && w.y < p.height - 50 && !/^Page \d|^Page$/.test(w.s));
		const qus = ws.filter((w) => w.x < qh.x + 14 && /^\d{1,2}(?:[a-d]|\([a-d]\))?$/.test(w.s.trim())).sort((a, b) => a.y - b.y);
		// sample mark schemes add a "Commentary:" block under each answer: leave it out
		const comm = ws.filter((w) => /^Commentary:?$/.test(w.s.trim()));
		const cut = (y0: number, y1: number) => Math.min(y1, ...comm.filter((c) => c.y > y0).map((c) => c.y - 2));
		qus.forEach((u, i) => {
			const y0 = u.y - 8, y1 = cut(u.y - 8, i + 1 < qus.length ? qus[i + 1].y - 8 : p.height - 50);
			const band = ws.filter((w) => w !== u && w.y >= y0 && w.y < y1);
			const markW = band.filter((w) => Math.abs(w.x - mh.x) < 30 && /\dm/.test(w.s));
			const marks = markW.length ? Math.max(...markW.map((w) => Number(w.s.match(/(\d)m/)?.[1] ?? 1))) : 1;
			rows.push({
				qu: u.s.trim().replace(/\(([a-d])\)/, '$1'), marks, band, page: p.n, qx: qh.x, y0, y1,
				req: band.filter((w) => w.x > qh.x + 14 && w.x < mh.x - 4),
				guide: band.filter((w) => w.x >= (gh?.x ?? mh.x + 40) - 4)
			});
		});
	}
	return rows;
}

/** answers for one arithmetic mark-scheme row: list of alternatives, each a display string */
function arithmeticAnswers(r: MsRow): { values: string[]; text: string } {
	const text = cleanText(lines(r.req).map((l) => l.text).join(' '));
	// 2-mark questions: "Award TWO marks for the correct answer of 19,648"
	const two = text.match(/correct answer of\s*([\d,.]+(?:\s*r\s*\d+)?)/i);
	if (two) return { values: [two[1].replace(/\s+/g, ' ').trim()], text };
	// split alternatives on "OR", then build each from positioned tokens (fractions stacked)
	const sorted = [...r.req].sort((a, b) => a.y - b.y || a.x - b.x);
	const orW = sorted.filter((w) => /^OR$/.test(w.s.trim()));
	const groups: Word[][] = [];
	const sideBySide = orW.length > 0 && orW.every((o) => sorted.some((w) => w !== o && Math.abs(w.y - o.y) < 16 && w.x > o.x + 8) && sorted.some((w) => w !== o && Math.abs(w.y - o.y) < 16 && w.x < o.x - 4));
	if (sideBySide) {
		let left = -Infinity;
		for (const o of [...orW.sort((a, b) => a.x - b.x), null]) {
			const right = o ? o.x : Infinity;
			groups.push(sorted.filter((w) => w.x >= left && w.x < right && !/^OR$/.test(w.s.trim())));
			left = o ? o.x + o.w : left;
		}
	} else {
		let start = -Infinity;
		for (const o of [...orW, null]) {
			const end = o ? o.y : Infinity;
			groups.push(sorted.filter((w) => w.y > start - 0.5 && w.y < end - 0.5 && !/^OR$/.test(w.s.trim())));
			start = o ? o.y + 1 : start;
		}
	}
	const values = groups
		.map((g) => render(tokens(atoms(g), { fracDy: [6, 22] })))
		.map((s) => s.replace(/\s+/g, ' ').trim())
		.filter((s) => s && !/^(Award|If)/.test(s))
		.map(answerPart).filter(Boolean);
	return { values, text };
}

/** keep just the answer from a requirement cell ("49 500", "3 r 2", "1 2/7"), dropping any guidance prose */
function answerPart(s: string): string {
	const t = s.replace(/(\d) (\d{3})(?!\d|\/)/g, '$1,$2').replace(/(\d),(\d{3}) (\d{3})\b/g, '$1,$2,$3');
	const m = t.match(/^(\d+ \d+\/\d+|\d+\/\d+|[\d,]*\.?\d+(?:\s*r\s*\d+)?)/);
	return m ? m[1] : /[a-z]{3}/i.test(t) ? '' : t;
}

/** the papers draw some operators with symbol-font glyphs; work out which by checking against the answer */
const SYM = ['{', '}', '|'];
function glyphMaps(ts: Tok[]): Record<string, string>[] {
	const used = [...new Set(ts.filter((t) => t.t === 'op' && SYM.includes(t.s)).map((t) => t.s))];
	let maps: Record<string, string>[] = [{}];
	const prefer: Record<string, string[]> = { '{': ['×', '÷', '−', '+'], '}': ['÷', '×', '−', '+'], '|': ['×', '−', '÷', '+'] };
	for (const g of used) maps = maps.flatMap((m) => prefer[g].map((v) => ({ ...m, [g]: v })));
	return maps;
}
const GLYPHS: Record<string, string>[] = [{ '{': '×', '}': '÷', '|': '×' }];

const toQ = (v: string): Q | null => {
	const s = v.replace(/,/g, '').trim();
	try { if (/^\d+ \d+\/\d+$/.test(s) || /^\d+\/\d+$/.test(s) || parseNum(s)) return evaluate(s); } catch { /* not numeric */ }
	return null;
};

export async function arithmetic(year: string, paperPdf: string, msPdf: string): Promise<Item[]> {
	const [regs, rows, table] = await Promise.all([regions(paperPdf), msRows(msPdf, /Mark schemes? for Paper 1/i, /Mark schemes? for Paper 2/i), domainTable(msPdf)]);
	const ms = new Map(rows.map((r) => [r.qu, r]));
	const items: Item[] = [];
	for (const r of regs) {
		if (!/^\d+$/.test(r.number) || +r.number > 40) continue;
		const issues: string[] = [];
		const method = r.words.some((w) => /^Show/.test(w.s.trim()) || /method/.test(w.s));
		const body = r.words.filter((w) => !/^(Show|your|method|Show your method)$/.test(w.s.trim()) && w.x > 80);
		const row = ms.get(r.number);
		const ans = row ? arithmeticAnswers(row) : { values: [], text: '' };
		if (!row) issues.push('no mark-scheme row');
		const guide = row ? cleanText(lines(row.guide).map((l) => l.text).join(' ')) : '';
		const accept: string[] = [];
		if (/equivalent fractions?/i.test(guide)) accept.push('equivalent fractions');
		if (/mixed numbers?/i.test(guide)) accept.push('equivalent mixed numbers');
		if (/exact decimal/i.test(guide)) accept.push('exact decimal equivalent');
		if (/remainder/i.test(guide) || /\br\b/.test(ans.values.join(' '))) accept.push('remainder');
		const reject = [...guide.matchAll(/Do not accept ([^.]+)\./gi)].map((m) => m[1].trim());
		const exact = ans.values.map(toQ).filter((x): x is Q => !!x);
		let stem = '', kind: Item['kind'] = 'number';
		let glyph = GLYPHS[0];
		if (method) {
			// formal methods: rows of spaced digits
			const ls = lines(body, 6).map((l) => ({ ...l, digits: l.text.replace(/[^\d]/g, ''), times: /×|\{|\|/.test(l.text) }));
			const digitRows = ls.filter((l) => l.digits.length);
			const tl = digitRows.find((l) => l.times);
			if (tl) {
				const a = digitRows.find((l) => l !== tl)?.digits ?? '';
				stem = `${a} × ${tl.digits} =`; kind = 'long-mult';
			} else if (digitRows.length) {
				// long division: "17 ) 884" printed as one spaced row; find the split that matches the answer
				const d = digitRows[0].digits; kind = 'long-div';
				const target = exact[0];
				for (let k = 1; k < d.length && !stem; k++) {
					const divisor = BigInt(d.slice(0, k)), dividend = BigInt(d.slice(k));
					if (divisor === 0n || d[k] === '0') continue;
					const qv = div(q(dividend), q(divisor));
					const rem = ans.values[0]?.match(/r\s*(\d+)/);
					if ((target && eq(qv, target)) || (rem && dividend / divisor === BigInt(ans.values[0].match(/^\d+/)![0]))) stem = `${dividend} ÷ ${divisor} =`;
				}
				if (!stem) { stem = d + ' (long division)'; issues.push('could not split long division'); }
			}
		} else {
			const ts = withBoxes(tokens(atoms(body)));
			// try glyph mappings until the stem checks out against the answer
			const options = glyphMaps(ts);
			let ok = false;
			for (const g of options) {
				const s = render(ts, g);
				if (exact.some((e) => checks(s, e))) { stem = s; glyph = g; ok = true; break; }
			}
			if (!ok) { stem = render(ts, { ...GLYPHS[0], ...options[0] }); }
			void glyph;
		}
		stem = stem.replace(/\s+=\s*$/, ' =').trim();
		const verified = exact.some((e) => checks(stem, e));
		if (!verified) issues.push('stem does not evaluate to the mark-scheme answer');
		// add the simplest exact form as an alternative (e.g. 10/30 → 1/3, 0.333… stays fraction)
		const extra = exact.flatMap((e) => [show(e), toDecimal(e) ?? '']).filter((s) => s && !ans.values.includes(s));
		items.push({
			id: `maths-${year}-arithmetic-${r.number}`, source: 'past', year, paper: 'arithmetic', number: r.number, subject: 'maths',
			domains: table['1'][r.number] ?? [], marks: row?.marks ?? r.marks, kind, stem,
			answer: { values: ans.values, exact: [...new Set(exact.map(show))], accept, ...(extra.length ? {} : {}) },
			markScheme: { award: [ans.text].filter(Boolean), accept: accept, reject, guidance: guide || undefined },
			needsImage: false, page: r.page.n, pdf: paperPdf, issues: issues.length ? issues : undefined
		});
	}
	return items;
}

// ---------------------------------------------------------------- reasoning (text + mark scheme; diagrams cropped later)
export async function reasoning(year: string, paper: '2' | '3', paperPdf: string, msPdf: string): Promise<Item[]> {
	const next = paper === '2' ? /Mark schemes? for Paper 3/i : /^Appendix\b|^\d+\. (?!Mark)/;
	const [regs, rows, table] = await Promise.all([regions(paperPdf, 12), msRows(msPdf, new RegExp(`Mark schemes? for Paper ${paper}`, 'i'), next), domainTable(msPdf)]);
	const byQu = new Map<string, MsRow[]>();
	for (const r of rows) { const k = r.qu.match(/^\d+/)![0]; (byQu.get(k) ?? byQu.set(k, []).get(k)!).push(r); }
	const items: Item[] = [];
	const seen = new Set<string>();
	for (const r of regs) {
		if (seen.has(r.number)) continue; // repeated numbers = continuation pages
		seen.add(r.number);
		// diagram labels (axis numbers, single letters) live in the picture: keep only sentences
		const text = cleanText(lines(r.words.filter((w) => w.x > 80 && w.x < 500), 4).map((l) => l.text).filter((t) => /[A-Za-z]{3,}/.test(t)).join('\n'));
		const parts = (byQu.get(r.number) ?? []).length ? byQu.get(r.number)! : [];
		const subParts = parts.filter((p) => /[a-d]$/.test(p.qu));
		const list = subParts.length ? subParts : parts.length ? [parts[0]] : [{ qu: r.number, req: [], guide: [], marks: r.marks } as MsRow];
		for (const p of list) {
			const award = cleanText(lines(p.req).map((l) => l.text).join(' '));
			const guide = cleanText(lines(p.guide).map((l) => l.text).join(' '));
			const kind: Item['kind'] = /Tick|tick/.test(text) ? 'tick' : /^Circle|\bCircle\b/.test(text) ? 'circle' : /Draw|draw|Complete the (diagram|shape|grid|bar)/.test(text) ? 'multi' : /Explain|explain|Show how|Give a reason/.test(text) ? 'explain' : /table/i.test(text) ? 'table' : 'number';
			const firstNum = award.match(/^(?:Award .*?answer of\s*)?([\d,.]+(?:\s*r\s*\d+)?)\b/)
				?? award.match(/^Award (?:ONE|TWO|THREE|\d) marks? for (?:the correct answer of\s*|an answer of\s*)?((?:\(?[£$]\)?\s*)?[\d,.]+(?:\s*\(?(?:cm|mm|m|km|kg|g|ml|l|p|%|°|minutes|hours)\)?)?)(?=[\s,.]|$)/i);
			items.push({
				id: `maths-${year}-reasoning${paper}-${p.qu}`, source: 'past', year, paper: paper === '2' ? 'reasoning2' : 'reasoning3', number: p.qu, subject: 'maths',
				domains: table[paper][p.qu] ?? table[paper][r.number] ?? [], marks: p.marks, kind, stem: text,
				answer: { values: firstNum ? [firstNum[1]] : [award].filter(Boolean) },
				markScheme: { award: [award].filter(Boolean), accept: [], reject: [], guidance: guide || undefined },
				needsImage: true, page: r.page.n, pdf: paperPdf, crop: { page: r.page.n, y0: r.y0 + 12, y1: r.y1 - 40 }, msCrop: p.page ? { pdf: msPdf, page: p.page, y0: p.y0 - 4, y1: p.y1 } : undefined,
				issues: [...(parts.length ? [] : ['no mark-scheme row']), ...((table[paper][p.qu] ?? table[paper][r.number] ?? []).length ? [] : ['no content domain'])].filter(Boolean).length ? [...(parts.length ? [] : ['no mark-scheme row']), ...((table[paper][p.qu] ?? table[paper][r.number] ?? []).length ? [] : ['no content domain'])] : undefined
			});
		}
	}
	return items;
}
