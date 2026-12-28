// English GPS Paper 1 (grammar, punctuation and vocabulary questions) and Paper 2 (spelling).
import type { Item, SpellingItem } from '../../src/lib/sats/types.ts';
import { readFileSync } from 'node:fs';
import type { Word } from './pdf.ts';
import { regions, msRows, type MsRow } from './maths.ts';
import { shapes, type Shape } from './shapes.ts';
import { BASE, cleanText, lines, type Line } from './util.ts';

const TICK = /[✓✔]/;
const isG = (s: string) => /^G\d+\.\d+[a-z]?$/.test(s.trim());

/** classify a GPS question from its wording */
export function kindOf(stem: string): Item['kind'] {
	const s = stem.toLowerCase();
	if (/\bnumber the\b|\bin the order\b|\bnumber (them|these)\b/.test(s)) return 'order';
	if (/\btick\b/.test(s)) return 'tick';
	if (/\b(circle|underline)\b/.test(s)) return 'circle';
	if (/\bdraw (lines|a line)\b|\bmatch each\b|\bto match\b/.test(s)) return 'match';
	if (/\b(insert|add|put)\b.*\b(comma|full stop|apostrophe|bracket|dash|colon|semi-colon|hyphen|inverted commas|speech marks|punctuation|capital letter|question mark|exclamation)/.test(s)) return 'insert-punct';
	if (/\b(rewrite|write the sentence|write a sentence|write one|write a|write two|write your)\b/.test(s)) return 'rewrite';
	if (/\bexplain\b|\bwhy\b/.test(s)) return 'explain';
	if (/\btable\b|complete the table/.test(s)) return 'table';
	return 'short-text';
}

/** group text lines into options: lines closer than `gap` continue the previous option */
export function groupOptions(ls: Line[], gap = 18): string[] {
	const out: { y: number; text: string }[] = [];
	for (const l of ls) {
		const prev = out.at(-1);
		if (prev && l.y - prev.y < gap) { prev.text += ' ' + l.text; prev.y = l.y; } else out.push({ y: l.y, text: l.text });
	}
	return out.map((o) => cleanText(o.text));
}

/** split a single line into separately-spaced options ("uneven     sore     smooth") */
export function spacedWords(l: Line, minGap = 25): string[] | null {
	const parts: string[] = [];
	let cur = '', end = -Infinity;
	for (const w of l.words) {
		if (cur && w.x - end > minGap) { parts.push(cur.trim()); cur = ''; }
		cur += (cur ? ' ' : '') + w.s; end = w.x + w.w;
	}
	if (cur) parts.push(cur.trim());
	return parts.length >= 3 ? parts : null;
}

/** words of the mark-scheme band enclosed by a drawn circle/ellipse */
function circled(words: Word[], sh: Shape[]): string[] {
	const out: { s: string; x: number; y: number }[] = [];
	const boxes = sh.filter((b) => b.y1 - b.y0 > 9 && b.y1 - b.y0 < 45 && b.x1 - b.x0 > 12 && b.x1 - b.x0 < 260);
	for (const w of words) {
		// a pdf word item can hold several words; test each
		const parts = w.s.split(/(\s+)/);
		const cw = w.w / Math.max(1, w.s.length);
		let off = 0;
		for (const p of parts) {
			const x0 = w.x + off * cw, x1 = x0 + p.length * cw; off += p.length;
			if (!p.trim() || /^[\/,.;:!?]$/.test(p.trim())) continue;
			const cy = w.y - w.h * 0.35;
			const hit = boxes.find((b) => x0 >= b.x0 - 3 && x1 <= b.x1 + 3 && cy >= b.y0 - 2 && cy <= b.y1 + 2 && b.x1 - b.x0 < (x1 - x0) * 3 + 40);
			if (hit) out.push({ s: p.trim().replace(/[.,;:!?]+$/, ''), x: x0, y: w.y });
		}
	}
	return out.sort((a, b) => a.y - b.y || a.x - b.x).map((o) => o.s);
}

/** words with a drawn line just under them */
function underlined(words: Word[], sh: Shape[]): string[] {
	const ul = sh.filter((b) => b.y1 - b.y0 < 2.5 && b.x1 - b.x0 > 15 && b.x1 - b.x0 < 420);
	const out: string[] = [];
	for (const u of ul) {
		const parts: { p: string; x: number }[] = [];
		for (const w of words) {
			if (u.y0 < w.y - 2 || u.y0 > w.y + 6) continue;
			const cw = w.w / Math.max(1, w.s.length); let off = 0;
			for (const p of w.s.split(/(\s+)/)) { const x0 = w.x + off * cw, x1 = x0 + p.length * cw; off += p.length; if (p.trim() && x0 >= u.x0 - 4 && x1 <= u.x1 + 4) parts.push({ p: p.trim(), x: x0 }); }
		}
		if (parts.length) out.push(parts.sort((a, b) => a.x - b.x).map((o) => o.p).join(' '));
	}
	return out;
}

export type Answered = { options?: string[]; values: string[]; award: string[]; accept: string[]; reject: string[]; issues: string[] };

export function readAnswer(row: MsRow, kind: Item['kind'], sh: Shape[], paperOptions?: string[]): Answered {
	const issues: string[] = [];
	const req = row.req;
	const ls = lines(req, 4);
	// split prose into award / accept / reject sections
	const award: string[] = [], accept: string[] = [], reject: string[] = [];
	let bucket = award;
	for (const l of ls) {
		const t = cleanText(l.text.replace(TICK, '').trim());
		if (!t) continue;
		if (/^(Also accept|Accept)\b/i.test(t)) { bucket = accept; const rest = t.replace(/^(Also accept|Accept)\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
		if (/^Do not accept\b/i.test(t)) { bucket = reject; const rest = t.replace(/^Do not accept\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
		bucket.push(t.replace(/^[•■]\s*/, ''));
	}
	const ticks = req.filter((w) => TICK.test(w.s));
	let values: string[] = [];
	if (kind === 'tick' || ticks.length) {
		// table with column headers: answer per row
		const HEAD = /^(Sentence|Word|Words|Statement|Command|Question|Exclamation|True|False|Main|Subordinate|Form|Clause|Phrase|Adverb|Adjective|Noun|Verb|Preposition|Conjunction|Determiner|Pronoun|Active|Passive|Past|Present|Future|Before|After|Prefix|Suffix|Yes|No|Correct|Incorrect|Fact|Opinion|Formal|Informal|Singular|Plural)\b/;
		const header = ls.find((l) => l.words.length >= 3 && HEAD.test(l.words[0].s.trim()) && l.words.slice(1).every((w) => w.s.trim().split(/\s+/).length <= 3 && !TICK.test(w.s)));
		const cols = header ? header.words.slice(1).map((w) => ({ name: cleanText(w.s), x: w.x + w.w / 2 })) : [];
		if (header) {
			// two-line headers ("Main / clause")
			const under = ls.find((l) => l.y > header.y && l.y - header.y < 16);
			if (under) for (const w of under.words) { const c = cols.find((c) => Math.abs(c.x - (w.x + w.w / 2)) < 30); if (c) c.name += ' ' + cleanText(w.s); }
		}
		const textLines = ls.filter((l) => l.words.some((w) => !TICK.test(w.s)) && l !== header && !(header && l.y > header.y && l.y - header.y < 16));
		const positional = !cols.length && !paperOptions?.length;
		for (const t of ticks) {
			const same = textLines.find((l) => Math.abs(l.y - t.y) < 6 && l.words.some((w) => !TICK.test(w.s) && w.x < t.x));
			const near = same ?? (positional ? undefined : textLines.filter((l) => Math.abs(l.y - t.y) < 22).sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y))[0]);
			if (cols.length && near) {
				const rowText = cleanText(near.words.filter((w) => !TICK.test(w.s) && w.x < cols[0].x - 30).map((w) => w.s).join(' '));
				const col = cols.reduce((b, c) => (Math.abs(c.x - t.x) < Math.abs(b.x - t.x) ? c : b), cols[0]);
				values.push(`${rowText} → ${col.name}`);
			} else if (near) {
				values.push(cleanText(near.words.filter((w) => !TICK.test(w.s) && w.x < t.x).map((w) => w.s).join(' ')));
			} else {
				// a tick under a gap in a sentence: report the word before it
				const above = ls.filter((l) => l.y < t.y - 4 && l.y > t.y - 40 && !l.words.every((w) => TICK.test(w.s))).at(-1);
				const before = above?.words.flatMap((w) => { const cw = w.w / Math.max(1, w.s.length); let off = 0; return w.s.split(/(\s+)/).map((p) => { const x = w.x + off * cw; off += p.length; return { p, end: x + p.length * cw }; }); }).filter((o) => o.p.trim() && o.end <= t.x + 6).at(-1);
				if (before) values.push(`after “${before.p.trim()}”`); else issues.push('tick position not matched');
			}
		}
		if (cols.length) values = values.filter((v) => !/^Sentence|^Word/.test(v));
		// prefer the paper's wording for single-option ticks
		if (paperOptions?.length && !cols.length) values = values.map((v) => paperOptions.find((o) => ws(o).startsWith(ws(v))) ?? paperOptions.find((o) => norm(o).startsWith(norm(v))) ?? v);
		if (cols.length && paperOptions?.length) values = values.map((v) => { const [rowT, col] = v.split(' → '); const o = paperOptions.find((p) => ws(p).startsWith(ws(rowT))) ?? rowT; return `${o} → ${col}`; });
	}
	if (kind === 'circle' || (!values.length && /circle|underline/i.test(award.join(' ')))) {
		const c = circled(req, sh);
		if (!c.length) { const u = underlined(req, sh); if (u.length) values = /Underline (the|a|one)\b/i.test(award.join(' ') + ' ' + (paperOptions ?? []).join(' ')) || u.length > 1 ? [cleanText(u.join(' ')).replace(/ \./g, '.')] : u; }
		if (c.length) values = c;
		else if (!values.length) issues.push('no circled answer found');
	}
	if (!values.length) {
		// written answers: the example sentences are the answer
		const ex = award.map((a) => a.replace(/^Award \d marks? for\s+(?=\S+$)/i, '')).filter((a) => !/^(Award|Up to|If|Answers? (must|which)|The answer|Pupils? |Marks? )/i.test(a) && !/(for example|e\.g\.):?$/i.test(a));
		values = ex.length ? ex : award;
	}
	if (!values.length) issues.push('no answer found');
	return { values, award, accept, reject, issues };
}
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ws = (s: string) => s.replace(/\s+/g, ' ').trim();

/** mark scheme rows from an OCR'd text file (scanned mark schemes have no text layer) */
type TextRow = { qu: string; marks: number; g: string[]; lines: string[] };
function msTextRows(txt: string): TextRow[] {
	const all = readFileSync(BASE + txt, 'utf8').split('\n');
	const start = all.findIndex((l) => /Mark schemes? for Paper 1/i.test(l) && !/\.{3,}|\s\d+$/.test(l));
	const out: TextRow[] = [];
	let cur: TextRow | null = null;
	for (const raw of all.slice(start + 1)) {
		const l = raw.trim();
		if (/Mark schemes? for Paper 2|Paper 2: spelling/i.test(l)) break;
		if (/^=====|^Qu\.|Page \d+ of|key stage 2 English/i.test(l) || !l.trim()) continue;
		const m = l.match(/^(\d{1,2})(?:\s{2,}(.*?))?(?:\s+(\d)m)?$/);
		if (m && (!cur || +m[1] === +cur.qu + 1)) { cur = { qu: m[1], marks: m[3] ? +m[3] : 1, g: [], lines: m[2] ? [m[2]] : [] }; out.push(cur); continue; }
		if (!cur) continue;
		const g = l.match(/^(G\d+\.\d+[a-z]?)(?:\s{2,}(.*))?$/);
		if (g) { cur.g.push(g[1]); if (g[2]) cur.lines.push(g[2]); continue; }
		const mk = l.match(/^(.*?)\s+(\d)m$/); if (mk) { cur.marks = Math.max(cur.marks, +mk[2]); if (mk[1].trim()) cur.lines.push(mk[1].trim()); continue; }
		cur.lines.push(l.trim());
	}
	return out;
}

function textAnswer(r: TextRow, kind: Item['kind'], options?: string[], tableStem?: boolean): Answered {
	const issues: string[] = [];
	const award: string[] = [], accept: string[] = [], reject: string[] = [];
	let bucket = award;
	for (const raw of r.lines) {
		const t = cleanText(raw.replace(/^[•■V]\s*$/, '').replace(/\s+V$/, ''));
		if (!t || /^[•■L]$/.test(t)) continue;
		if (/^(Also accept|Accept)\b/i.test(t)) { bucket = accept; const rest = t.replace(/^(Also accept|Accept)\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
		if (/^Do not accept\b/i.test(t)) { bucket = reject; const rest = t.replace(/^Do not accept\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
		bucket.push(t);
	}
	let values: string[] = [];
	const joined = ws(award.join(' '));
	if (kind === 'tick' && options?.length && !tableStem) {
		values = options.filter((o) => joined.includes(ws(o).slice(0, Math.min(30, ws(o).length))));
		if (!values.length) issues.push('ticked answer not found in OCR text');
	} else if (kind === 'tick' && tableStem) {
		issues.push('ticked grid answers are not in the OCR text: check the mark-scheme PDF');
	} else if (kind === 'circle') {
		values = [...joined.matchAll(/\(+\s*([A-Za-z’'\-]+(?: [A-Za-z’'\-]+)?)\s*\)?/g)].map((m) => m[1]);
		if (!values.length) issues.push('circled answer not visible in OCR text: check the mark-scheme PDF');
	}
	if (!values.length && !issues.length) values = award.filter((a) => !/^(Award|Up to|If|Answers? (must|which)|The answer|Pupils? |Marks? |There are no)/i.test(a) && !/(for example|e\.g\.):?$/i.test(a));
	if (!values.length && !issues.length) issues.push('no answer found');
	return { values, award, accept, reject, issues };
}

export async function gpsPaper1(year: string, paperPdf: string, msPdf: string, msText?: string): Promise<Item[]> {
	const [regs, rows, sh] = await Promise.all([
		regions(paperPdf, 12),
		msRows(msPdf, /Mark schemes? for Paper 1/i, /Mark schemes? for Paper 2|Paper 2: spelling/i),
		shapes(BASE + msPdf)
	]);
	const ms = new Map<string, MsRow>();
	for (const r of rows) if (!ms.has(r.qu)) ms.set(r.qu, r);
	const tms = new Map<string, TextRow>();
	if (!rows.length && msText) for (const r of msTextRows(msText)) if (!tms.has(r.qu)) tms.set(r.qu, r);
	const items: Item[] = [];
	const seen = new Set<string>();
	for (const r of regs) {
		if (seen.has(r.number) || +r.number > 60) continue;
		seen.add(r.number);
		const ls = lines(r.words.filter((w) => w.x > 70 && w.x < 505), 3);
		const text = ls.map((l) => l.text);
		const kind = kindOf(text.slice(0, 3).join(' '));
		// options for tick questions: lines after the "Tick …" instruction
		let options: string[] | undefined;
		let stemLines = text;
		let ti = ls.findIndex((l) => /^Tick\b/.test(l.text));
		// the instruction can run over several lines: options start after the paragraph
		while (ti >= 0 && ti + 1 < ls.length && ls[ti + 1].y - ls[ti].y < 18 && !/^[A-Z“‘"]/.test(ls[ti + 1].text.trim()) === true) ti++;
		while (ti >= 0 && ti + 1 < ls.length && ls[ti + 1].y - ls[ti].y < 18 && /^(sentence|statement|verb|or|row|main|clause|word|the)/i.test(ls[ti + 1].text.trim())) ti++;
		if (kind === 'tick' && ti >= 0) {
			let after = ls.slice(ti + 1);
			// a sentence the question is about (e.g. "Tick one box to show where…") comes before a header row
			const isHeader = (l?: Line) => !!l && l.words.length >= 2 && l.words[0].x < 160 && l.words.at(-1)!.x > 280 && l.words.every((w) => w.s.trim().split(' ').length <= 3);
			const hi = after.findIndex((l) => isHeader(l));
			if (hi >= 0) {
				const header = after[hi];
				const rows = after.slice(hi + 1);
				options = groupOptions(rows.map((l) => ({ ...l, text: cleanText(l.words.filter((w) => w.x < header.words[1].x - 30).map((w) => w.s).join(' ')) })).filter((l) => l.text), 18);
				stemLines = [...text.slice(0, ti + 1), ...after.slice(0, hi).map((l) => l.text), header.words.map((w) => w.s.trim()).join(' | ')];
			} else if (/to show where|boxes? to show/i.test(text.slice(0, ti + 1).join(' '))) {
				stemLines = text;
			} else {
				options = groupOptions(after.filter((l) => !/^Tick\b/.test(l.text)));
				stemLines = text.slice(0, ti + 1);
			}
		} else if (kind === 'circle') {
			const sp = ls.map((l) => spacedWords(l)).find(Boolean);
			if (sp) options = sp;
		}
		const row = ms.get(r.number);
		const trow = tms.get(r.number);
		const issues: string[] = [];
		if (!row && !trow) issues.push('no mark-scheme row');
		const tableStem = stemLines.some((l) => l.includes(' | '));
		const ans = row ? readAnswer(row, kind, sh.get(row.page) ?? [], options)
			: trow ? textAnswer(trow, kind, options, tableStem)
			: { values: [], award: [], accept: [], reject: [], issues: [] as string[] };
		issues.push(...ans.issues);
		const domains = row ? [...new Set(row.band.filter((w) => w.x < row.qx + 40 && isG(w.s)).map((w) => w.s.trim()))] : trow ? [...new Set(trow.g)] : [];
		if (!domains.length) issues.push('no G-code');
		const needsImage = kind === 'match' || /\b(picture|diagram|arrow|grid)\b|in the box|box below|underlined/i.test(stemLines.join(' '));
		if (kind === 'match') issues.push('matching answer is drawn as lines: check the crop');
		items.push({
			id: `gps-${year}-gps1-${r.number}`, source: 'past', year, paper: 'gps1', number: r.number, subject: 'gps',
			domains, marks: Math.max(row?.marks ?? trow?.marks ?? 1, r.marks), kind, stem: cleanText(stemLines.join('\n')), options,
			answer: { values: ans.values, ...(kind === 'tick' || kind === 'circle' ? { options: ans.values } : {}) },
			markScheme: { award: ans.award, accept: ans.accept, reject: ans.reject },
			needsImage, page: r.page.n, pdf: paperPdf, crop: { page: r.page.n, y0: r.y0 + 12, y1: r.y1 - 40 }, msCrop: row ? { pdf: msPdf, page: row.page, y0: row.y0 - 4, y1: row.y1 } : undefined, issues: issues.length ? issues : undefined
		});
	}
	return items;
}

// ---------------------------------------------------------------- Paper 2: spelling
export function spelling(): SpellingItem[] {
	const words = JSON.parse(readFileSync(BASE + 'spelling_words.json', 'utf8')) as { year: string; number: number; word: string; sentence: string }[];
	return words.map((w) => ({
		id: `gps-${w.year}-spelling-${w.number}`, source: 'past', year: w.year, paper: 'spelling', number: String(w.number), subject: 'gps',
		domains: ['S'], marks: 1, kind: 'spelling', stem: w.sentence.replace(new RegExp(`\\b${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), '______'),
		answer: { values: [w.word] }, needsImage: false, word: w.word, sentence: w.sentence, position: w.number
	}));
}
