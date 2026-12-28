// Past reading-paper questions → playable Q for the Reading Room.
// Closed questions (tick one/two) are marked exactly; written answers are open: they go to the
// Claude marker (server/claude-mark.ts) with the official mark scheme, or to a grown-up.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Item, ReadingText } from './types.ts';
import type { Q } from './q.ts';

const norm = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const lower = (s: string) => norm(s).toLowerCase();
const INSTRUCTION = /^(tick (one|two|three)|circle (one|two)|explain|give (one|two|three)|find and copy|use evidence)/i;
const NUMBERED = /^(\d\.|[a-z]\)|\([a-z0-9]\))\s*$/i;

/** split the bank stem into instruction lines: drop the numbered answer lines, bold "Tick one." like the paper */
function promptLines(stem: string): string[] {
	const out: string[] = [];
	for (let l of stem.split('\n').map((x) => x.trim()).filter(Boolean)) {
		if (NUMBERED.test(l)) continue;
		l = l.replace(/^Tick (one|two|three)\.?$/i, (_, n) => `Tick **${n.toLowerCase()}**.`).replace(/^Circle (one|two)\.?$/i, (_, n) => `Circle **${n.toLowerCase()}**.`);
		// a line that continues the previous sentence (the PDF broke it) gets joined back on
		const prev = out[out.length - 1];
		if (prev && !/[.?!:”"]$/.test(prev) && /^[a-z(]/.test(l) && !INSTRUCTION.test(l)) out[out.length - 1] = `${prev} ${l}`;
		else out.push(l);
	}
	return out;
}

/** example answers from the mark scheme ("• she was nervous", lines after "e.g.") */
function examples(item: Item): string[] {
	const award = item.markScheme?.award ?? [];
	const ex = award.filter((l) => /^•/.test(l.trim())).map((l) => l.replace(/^•\s*/, '').replace(/[.;,]\s*$/, '').trim()).filter((l) => l.length > 1);
	const vals = (item.answer.values ?? []).filter((v) => !/^(award|acceptable points|do not accept)/i.test(v)).map((v) => v.replace(/^•\s*/, '').trim());
	return [...new Set([...ex, ...vals])].slice(0, 12);
}

export function presentReading(item: Item, text?: ReadingText): Q | null {
	if (item.subject !== 'reading' || item.needsImage) return null;
	const base = {
		id: item.id, source: 'past' as const, subject: 'reading' as const, paper: item.paper, domains: item.domains, marks: item.marks,
		difficulty: text ? Math.max(0, Math.min(1, (text.n - 1) / 2 * 0.7 + (Number.parseInt(item.number) / Math.max(1, text.questions.length * 3)) * 0.3)) : 0.5,
		textId: item.textId, ref: `${item.year} reading Q${item.number}`
	};
	const all = promptLines(item.stem);
	// quoted lines from the text become the target (shown on their own like the paper); our booklet has
	// no page numbers, so "Look at page 6." becomes a pointer to the quote (or goes if there isn't one)
	const quote: string[] = [];
	const lines: string[] = [];
	for (let k = 0; k < all.length; k++) {
		const l = all[k], prev = all[k - 1] ?? '';
		// a quotation from the text: starts with a quote mark, or follows "Look at page N." and isn't itself a question/sentence starter
		const isQuote = /^[‘“'"]/.test(l) || (/^Look at pages? /i.test(prev) && !/[?…]$|\.\.\.$/.test(l) && !INSTRUCTION.test(l) && !/^(Look|Read|Find|Which|What|Why|How|Who|Where|When|Give|Explain|This|The (text|writer|author))/.test(l));
		if (isQuote && k < all.length - 1) quote.push(l); else lines.push(l);
	}
	const fixed = lines.map((l) => (/^Look at pages? [\d–-]+\.?$/i.test(l) ? (quote.length ? 'Look at this part of the text:' : '') : l)).filter(Boolean);
	if (!fixed.length) return null;
	const target = quote.length ? quote.join(' ') : undefined;
	lines.length = 0; lines.push(...fixed);

	if (item.kind === 'tick') {
		const opts = (item.options ?? []).map((o) => o.trim()).filter(Boolean);
		// "yes / no / maybe … Explain your choice" is really a written answer
		const explainAt = opts.findIndex((o) => /^explain/i.test(o));
		if (explainAt >= 0) {
			const choices = opts.slice(0, explainAt);
			return { ...base, prompt: [...lines.filter((l) => !/^Tick/.test(l)), `Choose ${choices.join(', ').replace(/, ([^,]*)$/, ' or $1')}, then ${opts[explainAt][0].toLowerCase()}${opts[explainAt].slice(1)}`], input: { type: 'text', lines: 2 }, answer: { text: [], open: true } };
		}
		if (opts.length < 2) return null; // grids ("tick one box in each row") and picture options can't be shown yet
		const pick = /tick two/i.test(item.stem) ? 2 : /tick three/i.test(item.stem) ? 3 : 1;
		const want = (item.answer.values ?? []).map((v) => opts.find((o) => lower(o) === lower(v))).filter((o): o is string => !!o);
		if (want.length !== pick) return null;
		return { ...base, prompt: lines, target, input: { type: 'tick', options: opts, pick }, answer: { options: want } };
	}

	if (item.kind === 'short-text' || item.kind === 'explain') {
		if (/draw lines|number the|tick one box in each row|complete the table/i.test(item.stem)) return null;
		const ex = examples(item);
		return { ...base, prompt: lines, target, input: { type: 'text', lines: item.marks > 1 ? 2 : 1 }, answer: { text: ex, open: true } };
	}
	return null; // circle grids, ordering, tables and matching need inputs we haven't built
}

// ---------------------------------------------------------------- loading (server side)
const DIR = resolve('data/sats');
let cache: { items: Map<string, Item>; texts: Map<string, ReadingText> } | null = null;
function load() {
	if (cache) return cache;
	const items = new Map<string, Item>(), texts = new Map<string, ReadingText>();
	if (existsSync(`${DIR}/reading.json`)) for (const i of JSON.parse(readFileSync(`${DIR}/reading.json`, 'utf8')) as Item[]) items.set(i.id, i);
	if (existsSync(`${DIR}/texts`)) for (const f of readdirSync(`${DIR}/texts`)) { const t = JSON.parse(readFileSync(`${DIR}/texts/${f}`, 'utf8')) as ReadingText; texts.set(t.id, t); }
	cache = { items, texts };
	return cache;
}

/** the past reading texts (Crown copyright: the Moore household only), with how many questions are playable */
export function readingTexts(household: string) {
	if (household !== 'moore') return [];
	const { texts } = load();
	return [...texts.values()].map((t) => ({ id: t.id, year: t.year, n: t.n, title: cleanTitle(t.title), playable: readingSession(t.id, household).length }))
		.filter((t) => t.playable > 0).sort((a, b) => b.year.localeCompare(a.year) || a.n - b.n);
}
const cleanTitle = (t: string) => { const h = t.length / 2; return t.length % 2 === 0 && t.slice(0, h) === t.slice(h) ? t.slice(0, h) : t; }; // PDF titles are sometimes doubled

/** the ordered questions for one text */
export function readingSession(textId: string, household: string): Q[] {
	if (household !== 'moore') return [];
	const { items, texts } = load();
	const t = texts.get(textId);
	if (!t) return [];
	return t.questions.map((id) => items.get(id)).filter((i): i is Item => !!i).map((i) => presentReading(i, t)).filter((q): q is Q => !!q);
}

/** the PDF extraction sometimes repeats a run of words straight after itself ("…his nose trainers sent up…his nose"): keep one copy */
const dedupe = (t: string) => { let prev; do { prev = t; t = t.replace(/(\S.{24,}?)\s*\1/g, '$1'); } while (t !== prev); return t; };

/** the reading text itself, cleaned for the booklet (doubled headings removed) */
export function readingText(textId: string, household: string) {
	if (household !== 'moore') return null;
	const t = load().texts.get(textId);
	if (!t) return null;
	const paras = t.body.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
		.map((p) => { const h = p.length / 2; return p.length % 2 === 0 && p.slice(0, h) === p.slice(h) ? p.slice(0, h) : p; }).map(dedupe);
	return { id: t.id, year: t.year, n: t.n, title: cleanTitle(t.title), paragraphs: paras };
}

/** everything the marker needs for one question (server only: has the mark scheme) */
export function readingMarkInfo(qId: string) {
	const { items, texts } = load();
	const i = items.get(qId);
	if (!i) return null;
	const t = i.textId ? texts.get(i.textId) : undefined;
	return { question: i.stem, markScheme: i.markScheme ?? { award: [], accept: [], reject: [] }, text: t ? `${cleanTitle(t.title)}\n\n${t.body.split(/\n\s*\n/).map((p) => dedupe(p.replace(/\s*\n\s*/g, ' ').trim())).join('\n\n')}` : '', maxMarks: i.marks };
}
