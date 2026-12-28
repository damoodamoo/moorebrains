// Turns a past-paper bank item (data/sats/*.json) into a playable, auto-markable Q, or null when it
// can't be shown and marked reliably without the original page (pictures, tables, drawn answers,
// open explanations, several separate answer spaces…).
import type { Item } from './types.ts';
import type { Q, QAnswer } from './q.ts';
import { method, solve } from './present-arith.ts';
import { normText, punctuate } from './marking.ts';

// ---------------------------------------------------------------- shared helpers
const PAPER_NAME: Record<string, string> = { arithmetic: 'Maths Paper 1', gps1: 'GPS Paper 1' };
const PAPER_LEN: Record<string, number> = { arithmetic: 36, gps1: 50 };
const ref = (it: Item) => `${it.year.replace('-sample', ' sample')} ${PAPER_NAME[it.paper] ?? it.paper} Q${it.number}`;
const difficulty = (it: Item) => Math.min(1, Math.max(0, (parseInt(it.number) - 1) / ((PAPER_LEN[it.paper] ?? 50) - 1)));
const base = (it: Item) => ({ id: it.id, source: 'past' as const, subject: it.subject as 'maths' | 'gps', paper: it.paper, domains: it.domains, marks: it.marks, difficulty: difficulty(it), ref: ref(it) });

/** ends a sentence or a heading */
const TERMINAL = /[.?!:”"’)]$/;
/** lines that are page furniture, not question text */
const JUNK = /Version \d|Replacement Q\d|^\d+m$|^Page \d+/;
const INSTRUCTION = /^(Tick|Circle|Underline|Remember|Use|Write|Put|Insert|Explain|Do not|Draw|Label|Rewrite|Complete|Add|Replace|Choose|Find)\b/;
const NUM_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, all: 0, both: 2, each: 0 };

/** joins lines that the PDF broke in the middle of a sentence */
export function joinLines(lines: string[]): string[] {
	const out: string[] = [];
	for (const raw of lines) {
		const l = raw.replace(/\s+/g, ' ').trim();
		if (!l) continue;
		if (out.length && !TERMINAL.test(out[out.length - 1]) && /^[a-z(]/.test(l)) out[out.length - 1] += ' ' + l;
		else out.push(l);
	}
	return out;
}
/** bold the counting word in "Tick one.", "Circle two…", as the papers do */
const boldCount = (l: string) => l.replace(/^(Tick|Circle|Underline)\s+(one|two|three|four|all)\b/i, (_, v, n) => `${v} **${n}**`);

/** split a stem into instruction lines and the sentence(s) it's about */
export function split(stem: string): { prompt: string[]; target: string[] } {
	const lines = stem.split('\n').filter((l) => l.trim() && !JUNK.test(l));
	const prompt: string[] = [];
	let i = 0;
	// first instruction: lines until one ends a sentence
	while (i < lines.length) { prompt.push(lines[i].trim()); if (TERMINAL.test(lines[i].trim())) { i++; break; } i++; }
	const joinedPrompt = joinLines(prompt).join(' ');
	const rest = lines.slice(i);
	const target: string[] = [];
	const after: string[] = [];
	for (const l of rest) (INSTRUCTION.test(l.trim()) && !target.length ? prompt : INSTRUCTION.test(l.trim()) ? after : target).push(l.trim());
	const p = [joinedPrompt, ...joinLines(prompt.slice(joinLinesCount(prompt))), ...after].filter(Boolean);
	return { prompt: dedupe(p).map(boldCount), target: joinLines(target) };
}
// how many of the prompt lines formed the first sentence
function joinLinesCount(lines: string[]) { let n = 0; for (const l of lines) { n++; if (TERMINAL.test(l)) break; } return n; }
const dedupe = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) === i);

/** tidy a mark-scheme answer line */
const clean = (s: string) => s.replace(/^[•●▪]\s*/, '').replace(/\s+/g, ' ').trim();
const NOT_ANSWER = /^(Award|Do not|Also accept|There are no|correctly inserted|Accept|\d+m$|[ab]\))/i;

/** mark-scheme answer lines → whole answers (joining lines the PDF broke) */
function answers(values: string[]): string[] {
	const out: string[] = [];
	let bullet = false;
	for (const raw of values) {
		const isBullet = /^[•●▪]/.test(raw.trim());
		const v = clean(raw);
		if (!v || NOT_ANSWER.test(v)) continue;
		if (out.length && !isBullet && !TERMINAL.test(out[out.length - 1]) && (/^[a-z(,]/.test(v) || bullet)) out[out.length - 1] += ' ' + v;
		else out.push(v);
		bullet = isBullet || bullet;
	}
	return out;
}
const tokens = (s: string) => s.split(/\s+/).filter(Boolean);
const core = (w: string) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').toLowerCase();

// ---------------------------------------------------------------- arithmetic
const SUP: Record<string, string> = { '2': '²', '3': '³', '4': '⁴', '5': '⁵' };
function arithmetic(it: Item): Q | null {
	const stem = it.stem.replace(/\s+/g, ' ').trim();
	const exact = it.answer.exact ?? [];
	if (!exact.length) return null;
	const rem = it.answer.values.map((v) => v.replace(/,/g, '').replace(/\s+/g, '').toLowerCase()).filter((v) => /^\d+r\d+$/.test(v));
	// with a remainder answer, a whole number alone isn't right (the ingest sometimes kept the quotient)
	const keep = rem.length ? exact.filter((e) => e.includes('/')) : exact;
	const solved = solve(stem);
	if (solved && keep.length && !keep.some((e) => { const [n, d = '1'] = e.split('/'); return BigInt(n) * solved.value.d === solved.value.n * BigInt(d); })) return null; // the bank answer doesn't match the sum: don't trust it
	const template = (stem.includes('□') ? stem : `${stem} □`).replace(/\^(\d)/g, (_, d) => SUP[d] ?? `^${d}`);
	const style = /\d\.\d/.test(stem) || it.answer.values.some((v) => /\d\.\d/.test(v)) ? 'dec' : 'frac';
	let steps: string[] | undefined;
	try { steps = method(stem, style); } catch { steps = undefined; }
	return {
		...base(it),
		prompt: it.kind === 'long-mult' || it.kind === 'long-div' ? ['Show your method.'] : [],
		input: { type: 'number', template },
		answer: { number: [...keep, ...rem] },
		method: steps
	};
}

// ---------------------------------------------------------------- GPS
function pickCount(prompt: string[], fallback: number): number {
	const m = prompt.join(' ').match(/\b(?:Tick|Circle|Underline)\s+(?:the\s+)?\**(one|two|three|four|five|all|both|each)\**/i);
	const n = m ? NUM_WORDS[m[1].toLowerCase()] : 0;
	return n || fallback;
}

function tick(it: Item): Q | null {
	let options = it.options ?? [];
	let { prompt, target } = split(it.stem);
	if (!options.length) {
		// options printed inline after "Tick one." (mis-classified as short-text)
		const lines = it.stem.split('\n').map((l) => l.trim()).filter(Boolean);
		const t = lines.findIndex((l) => /^Tick (one|two|all)/i.test(l));
		if (t < 0 || t === lines.length - 1) return null;
		options = lines.slice(t + 1);
		({ prompt, target } = split(lines.slice(0, t + 1).join('\n')));
	}
	const want = answers(it.answer.options?.length ? it.answer.options : it.answer.values);
	if (options.length < 2 || !want.length) return null;
	// marking.ts compares ticked options ignoring case, so options that differ only in capitals
	// (the "capital letters" questions) can't be told apart yet: leave them out
	if (new Set(options.map(normText)).size < options.length) return null;
	const tidy = (x: string) => x.replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
	const correct = want.map((w) => options.find((o) => tidy(o) === tidy(w)) ?? options.find((o) => normText(o) === normText(w)));
	if (correct.some((c) => !c)) return null;
	// a "Tick two boxes to show where…" question needs the boxes on the page
	if (/boxes to show where|box to show where|each row|each column/i.test(prompt.join(' '))) return null; // grids and boxes on the page
	const pick = pickCount(prompt, correct.length);
	if (pick !== correct.length) return null; // the stored answer doesn't fit the instruction
	return { ...base(it), prompt, target: target.join('\n') || undefined, input: { type: 'tick', options, pick }, answer: { options: correct as string[] } };
}

function circle(it: Item): Q | null {
	const { prompt, target } = split(it.stem);
	if (!target.length) return null;
	const words = tokens(target.join(' '));
	// circled words are listed one per value: don't join them like broken sentence lines
	let want = (it.answer.options?.length ? it.answer.options : it.answer.values).map(clean).filter((v) => v && !NOT_ANSWER.test(v));
	// "Underline the clause in each sentence" stores all the underlined words as one string
	if (want.length === 1 && tokens(want[0]).length > 1) {
		// only an underlined clause is many words; a multi-word "circle" answer is a parse slip
		if (!/^Underline/i.test(prompt[0] ?? '')) return null;
		want = tokens(want[0]);
	}
	want = want.flatMap((w) => tokens(w)).map(core).filter(Boolean);
	if (!want.length) return null;
	// every circled word must be in the sentence (counting repeats)
	// store each answer as the word appears in the sentence (minus punctuation), so marking can match it
	const pool = words.map(core), found: string[] = [];
	for (const w of want) { const i = pool.indexOf(w); if (i < 0) return null; pool[i] = '\u0000'; found.push(words[i].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')); }
	want = found;
	// "circle one verb in each underlined pair": the pairs are separated by " / "
	return { ...base(it), prompt, target: target.join('\n'), input: { type: 'circle', words, pick: want.length }, answer: { words: want } };
}

const PALETTE_FAMILY: Record<string, string[]> = {
	',': [',', ';', ':', '.'], ';': [';', ':', ',', '–'], ':': [':', ';', ',', '–'], '–': ['–', ';', ':', ','], '-': ['-', '–', ','],
	'(': ['(', ')', ',', '–'], ')': ['(', ')', ',', '–'], '’': ['’', ','], '.': ['.', '?', '!', ','], '?': ['?', '!', '.', ','], '!': ['!', '?', '.'],
	'“': ['“', '”', ',', '?', '!'], '”': ['“', '”', ',', '?', '!']
};
function punct(it: Item): Q | null {
	const { prompt, target } = split(it.stem);
	if (target.length !== 1 && target.length !== 2) return null;
	const sentence = target.join(' ');
	const official = answers(it.answer.values).join(' ');
	if (!official) return null;
	const T = tokens(sentence);
	// split hyphenated answer words so they line up with the separate words in the question
	const A = tokens(official).flatMap((w) => (/^[A-Za-z]+-[A-Za-z]+/.test(w) && !T.includes(w) ? w.split(/(?<=-)/) : [w]))
		.reduce<string[]>((acc, w) => { if (/^[–-]$/.test(w) && acc.length) acc[acc.length - 1] += ' ' + w; else acc.push(w); return acc; }, []);
	if (A.length !== T.length) return null;
	const inserted: Record<number, string> = {};
	for (let i = 0; i < T.length; i++) {
		const t = T[i], a = A[i].replace(/ ([–-])$/, '$1');
		if (core(t) !== core(a)) return null; // OCR slips ("1 am"), changed words, or a mark inside a word (dogs → dog’s)
		const lead = (w: string) => w.match(/^[^A-Za-z0-9]*/)![0], trail = (w: string) => w.match(/[^A-Za-z0-9]*$/)![0];
		const pre = lead(a), post = trail(a), tPre = lead(t), tPost = trail(t);
		if (!pre.endsWith(tPre) || !post.startsWith(tPost)) return null;
		const addPre = pre.slice(0, pre.length - tPre.length), addPost = post.slice(tPost.length);
		if (addPre) { if (inserted[i - 1]) return null; inserted[i - 1] = addPre; }
		if (addPost) { if (inserted[i]) return null; inserted[i] = addPost; }
	}
	if (!Object.keys(inserted).length) return null;
	// the gaps must rebuild the official sentence (ignoring spaces)
	const rebuilt = punctuate(T, inserted);
	const flat = (s: string) => normText(s).replace(/\s+/g, '');
	if (flat(rebuilt) !== flat(official)) return null;
	const used = [...new Set(Object.values(inserted))];
	const palette = [...new Set([...used, ...used.flatMap((u) => PALETTE_FAMILY[u[0]] ?? [])])].slice(0, 6);
	return { ...base(it), prompt, target: undefined, input: { type: 'punct', tokens: T, palette }, answer: { punct: [official, rebuilt] } };
}

/** short written answers: a word in a gap, a rewritten sentence */
function text(it: Item): Q | null {
	const stem = it.stem.trim();
	if (!stem || /\b[ab]\)|Label (each|the)|\(M\)|\(S\)|S \(subject\)|on each line|each sentence|each word|two (correct )?words|Write a sentence using the word .* as a .*\n[\s\S]*Write a sentence/i.test(stem)) return null;
	if (/^Tick /m.test(stem)) return tick(it);
	const ms = it.markScheme;
	const award = (ms?.award ?? []).join(' ');
	const parts = split(stem.replace(/^Statement:\s*/m, '').replace(/\n?Question:\s*$/m, ''));
	const prompt = parts.prompt;
	let target = parts.target;
	if (/explain|why|how does/i.test(prompt[0] ?? '')) return null;
	let accepted = answers(it.answer.values);
	if (!accepted.length || accepted.some((a) => a.length > 140)) return null;
	// alternatives written with slashes: "his / hers", "Dash/dashes"
	accepted = accepted.flatMap((a) => (tokens(a).length <= 3 && a.includes('/') ? a.split(/\s*\/\s*/) : [a])).map((a) => a.replace(/\.$/, '').trim()).filter(Boolean);
	// gap-fill: the answers are the whole sentence with the missing word(s) added, so also accept just the word(s)
	const gaps = (stem.match(/_{3,}/g) ?? []).length;
	if (gaps > 1) return null;
	const words: string[] = [];
	let gapAt = -1; // where the missing word goes in the target (to show a gap)
	// only "complete / insert" questions have a gap; rewrites are whole new sentences
	const gapQ = /\b(complete|insert|add)\b/i.test(prompt.join(' ')) && !/^Rewrite/i.test(prompt[0] ?? '');
	if (target.length && !gaps && gapQ) {
		const tt = tokens(target.join(' ')), t = tt.map(core);
		for (const a of accepted) {
			const at = tokens(a), extra: string[] = [];
			let j = 0, at0 = -1, run = true;
			for (const w of at) {
				if (j < t.length && core(w) === t[j]) { j++; if (extra.length) run = false; }
				else { if (!run) { extra.length = 0; break; } if (at0 < 0) at0 = j; extra.push(w.replace(/[,.;:!?]+$/, '')); }
			}
			if (j === t.length && extra.length && extra.length <= 3) { words.push(...extra.join(' ').split(/\s*\/\s*/)); if (gapAt < 0) gapAt = at0; }
		}
		if (gapAt >= 0) { tt.splice(gapAt, 0, '________'); target = [tt.join(' ')]; }
	}
	// "… opened the door.": the missing words start the sentence
	if (gapQ && !gaps && gapAt < 0 && target.length === 1 && /^[a-z]/.test(target[0])) target = ['________ ' + target[0]];
	// "Rewrite as direct speech … She asked him," gives the start of the answer: accept it with or without
	const lead = target.length > 1 && /,$/.test(target[target.length - 1]) ? target[target.length - 1] : '';
	if (lead && accepted.every((a) => a.startsWith(lead))) accepted.push(...accepted.map((a) => a.slice(lead.length).trim()));
	const rewrite = /rewrite|rearrange|\bwrite (a|an|the) (question|command|statement|exclamation|noun phrase|sentence)/i.test(prompt.join(' '));
	if (!rewrite && target.length && accepted.some((a) => tokens(a).length > 4) && !words.length) return null; // couldn't find the gap
	const open = /e\.g\.|any (appropriate|suitable|correct)|accept any|a suitable|an appropriate|correctly constructed/i.test(award + ' ' + (ms?.accept ?? []).join(' ')) || rewrite;
	// mark-scheme descriptions ("the imperative in the main clause, that…") aren't answers
	accepted = accepted.filter((x) => !(/^[a-z]/.test(x) && tokens(x).length > 6));
	if (!accepted.length && !words.length) return null;
	const answer: QAnswer = { text: [...new Set([...words, ...accepted])], open };
	const shown = target.join('\n').replace(/_{3,}/g, '________') || undefined;
	return { ...base(it), prompt, target: shown, input: { type: 'text', lines: rewrite ? 2 : 1, placeholder: rewrite ? 'Write your sentence here' : 'Write your answer here' }, answer };
}

// ---------------------------------------------------------------- entry point
export function presentPast(it: Item): Q | null {
	if (it.needsImage || it.source !== 'past' || it.issues?.length) return null;
	try {
		if (it.paper === 'arithmetic') return arithmetic(it);
		if (it.paper !== 'gps1') return null;
		switch (it.kind) {
			case 'tick': return tick(it);
			case 'circle': return circle(it);
			case 'insert-punct': return punct(it);
			case 'short-text': case 'rewrite': return text(it);
			default: return null; // match, explain, table: need the page or a human
		}
	} catch { return null; }
}
