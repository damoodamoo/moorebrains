// Turns a past maths reasoning item (Papers 2 and 3, data/sats/reasoning.json) into a playable Q, or null.
// The cropped page picture (q.image) carries the diagrams, tables and context; the Q supplies the actual
// question line for this part, an answer box with the right unit, and the official answer.
// Only questions with one clean, exactly-markable answer are kept: numbers, money, measures, coordinates,
// names/letters, and a few short word answers. Drawn, explained, ranged or multi-box answers are left out.
import type { Item } from './types.ts';
import type { Q, QAnswer, QInput } from './q.ts';
import { parseNumber } from './marking.ts';

const PAPER_NAME: Record<string, string> = { reasoning2: 'Maths Paper 2', reasoning3: 'Maths Paper 3' };
const ref = (it: Item) => `${it.year.replace('-sample', ' sample')} ${PAPER_NAME[it.paper] ?? it.paper} Q${it.number}`;
/** reasoning papers have 20–24 questions; position → difficulty 0…1 */
const difficulty = (it: Item) => Math.min(1, Math.max(0, (parseInt(it.number) - 1) / 22));

// ---------------------------------------------------------------- what we can't auto-mark
/** the question asks for something drawn, explained, several boxes, or a judgement */
const SKIP_STEM = /\b(in hours and minutes|in minutes and seconds|in kilograms and grams|in metres and centimetres|draw|join|shade|use a ruler|explain|show how|show your|complete the (table|graph|chart|diagram)|write the missing numbers|each box|in each|tick (two|all|each)|circle (two|all|the (shape|pentagon|triangle|net))|mark (with|on)|label|plot|draw one cross|true or false|cross out|which two|both)\b/i;
/** answer text that means a picture, a range or an explanation */
const SKIP_ANSWER = /award|as shown|range|inclusive|explanation|e\.g\.|OR\b.*OR\b|draw|line|shaded|ticked|circled|any /i;

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^=\s*/, '').replace(/\.$/, '').trim();

/** the official answer: the bank value, checked against the "correct answer of …" line in the mark scheme */
function officialAnswer(it: Item): string[] | null {
	const value = clean(it.answer.values.join(' '));
	const award = (it.markScheme?.award ?? []).join(' ').replace(/\s+/g, ' ');
	if (!value || value.length > 40) return null;
	if (!award || award === value || clean(award) === value) return [value];
	const m = award.match(/correct answers? of\s+(.+?)(?:\s+If the answer|\s+Award|\s+Do not|$)/i);
	if (!m) {
		if (/award/i.test(award)) return null; // prose we can't parse reliably
		// a bare list like "9 OR 12 OR 18 OR 36": every alternative must be one clean number, and ours among them
		const alts = award.split(/\s+or\s+/i).map(clean);
		const clean1 = (x: string) => /^[£(]?[−–-]?[\d,]+(\.\d+)?\)?$/.test(x.replace('(£)', ''));
		return alts.every(clean1) && alts.some((x) => x.replace(/[(£),]/g, '') === value.replace(/[(£),]/g, '')) ? alts : null;
	}
	const said = m[1].replace(/\(cm\)|\(£\)|\(p\)|\(g\)|˚|°/g, (u) => (u === '(£)' ? '£' : '')).trim();
	if (/fraction|equivalent/i.test(said) && !value.includes('/')) return null; // a stacked fraction the parser flattened
	const alts = said.split(/\s+OR\s+/).map(clean).filter(Boolean);
	const num = (s: string) => parseNumber(s.replace(/[(£)]/g, '').replace(/p$/, ''));
	const v = num(value);
	const agree = alts.some((a) => { const n = num(a); return n && v ? n.n === v.n && n.d === v.d : a.toLowerCase() === value.toLowerCase(); });
	if (agree) return alts.length > 1 && alts.every((a) => num(a)) ? alts : [value];
	// the bank value is stray text (a page number…) but the award line is clean: trust the mark scheme
	if (alts.length && alts.every((a) => num(a) && a.length < 14)) return alts;
	return null;
}

// ---------------------------------------------------------------- the question line for this part
const ASK = /\?$|^(write|calculate|find|work out|what|how|which|who|whose|round|estimate|give|circle|tick)\b/i;
const UNIT_LINE = /^(minutes?|hours?|seconds?|days?|weeks?|years?|tables|people|children|pupils|times larger|miles|km|metres|cm|mm|kg|g|ml|litres|l|p|pence|degrees|°|cm²|m²|cm³|boxes|packs|coaches|buses|cars|bags|cards|tickets|pages|sweets|biscuits|marbles|stickers|beads)\.?$/i;

function joinLines(stem: string) {
	const out: string[] = [];
	for (const raw of stem.split('\n')) {
		const l = raw.replace(/\s+/g, ' ').trim();
		if (!l) continue;
		const prev = out[out.length - 1];
		// a sentence the PDF wrapped: the next line starts in lower case, or the line before is a long unfinished sentence
		const wrapped = prev && !/[.?!:]$/.test(prev) && !UNIT_LINE.test(l) && (/^[a-z(£]/.test(l) || (prev.length > 25 && /^[A-Z][a-z]/.test(prev) && /\b(the|of|in|and|than|to|from|for|a|is|are|between)$/.test(prev)));
		if (wrapped) out[out.length - 1] = prev + ' ' + l;
		else out.push(l);
	}
	return out;
}

function partLine(it: Item): { ask: string; unit?: string } | null {
	const lines = joinLines(it.stem);
	const asks = lines.map((l, i) => ({ l, i })).filter(({ l }) => ASK.test(l) && l.length > 12);
	if (!asks.length) return null;
	const part = it.number.match(/[a-z]$/)?.[0];
	const k = part ? part.charCodeAt(0) - 97 : asks.length - 1;
	const a = asks[part ? k : asks.length - 1];
	if (!a) return null;
	if (!part && asks.length > 1 && asks.filter(({ l }) => l.endsWith('?')).length > 1) return null; // two questions but one answer: ambiguous
	const next = lines[a.i + 1];
	// drop diagram labels the PDF glued onto the end ("Write the missing number.180 160")
	let ask = a.l.replace(/([.?])\s*[\d\s,.−-]+$/, '$1');
	// "Calculate the size of angles a and b" → part (a) asks for angle a, part (b) for angle b
	const pair = ask.match(/\b(angles|points|lengths|values|numbers)\s+([a-zA-Z])\s+and\s+([a-zA-Z])\b/);
	if (pair) {
		if (!part) return null;
		const single: Record<string, string> = { angles: 'angle', points: 'point', lengths: 'length', values: 'value', numbers: 'number' };
		ask = ask.replace(pair[0], `${single[pair[1]]} ${k === 0 ? pair[2] : pair[3]}`);
	}
	if (/\b(hours and minutes|minutes and seconds)\b/.test(ask)) return null;
	if (/\b(write all|all the|list all)\b/i.test(ask)) return null; // several answers, the bank keeps one
	if (/\b\w \w \w \w\b/.test(ask)) return null; // letters spaced out by the PDF reader
	return { ask, unit: next && UNIT_LINE.test(next) ? next.replace(/\.$/, '') : undefined };
}

// ---------------------------------------------------------------- answer shapes
const COORD = /^\(\s*([−–-]?\d+)\s*,\s*([−–-]?\d+)\s*\)$/;
const MONEY = /^(?:\(£\)|£)\s*([\d,]+(?:\.\d+)?)$/;
const PENCE = /^([\d,]+)\s*p$/;
const MEASURE = /^([−–-]?[\d,]+(?:\.\d+)?)\s*(cm²|m²|cm³|cm|mm|km|m|kg|g|ml|l|litres|%|°|˚|degrees)$/;
const PLAIN = /^[−–-]?[\d,]+(?:\.\d+)?$|^\d+\s*\/\s*\d+$|^\d+\s+\d+\s*\/\s*\d+$/;
const minus = (s: string) => s.replace(/[−–]/g, '-').replace(/,/g, '');

/** lists every reasonable way of writing a word answer (both orders for pairs, short month names…) */
function wordVariants(v: string): string[] {
	const out = new Set<string>([v]);
	const pair = v.match(/^(\w+)\s+(?:AND|and|&)\s+(\w+)(?:\s+in either order)?$/);
	if (pair) {
		const [, a, b] = pair;
		for (const [x, y] of [[a, b], [b, a]]) for (const j of [' and ', ', ', ' ', ' & ']) { out.add(x + j + y); if (x.length > 3) out.add(x.slice(0, 3) + j + y.slice(0, 3)); out.add(x[0] + j + y[0]); }
	}
	if (/^[a-z ,-]+$/i.test(v) && /thousand|hundred|million/i.test(v)) { out.add(v.replace(/-/g, ' ')); out.add(v.replace(/,/g, '')); out.add(v.replace(/[,-]/g, ' ')); }
	return [...out];
}

function shape(values: string[], unit?: string): { input: QInput; answer: QAnswer } | null {
	const v = values[0];
	let m: RegExpMatchArray | null;
	if ((m = v.match(COORD))) {
		const [x, y] = [minus(m[1]), minus(m[2])];
		const forms = [`(${x}, ${y})`, `(${x},${y})`, `${x}, ${y}`, `${x},${y}`, `( ${x} , ${y} )`];
		return { input: { type: 'text', lines: 1, placeholder: '( , )' }, answer: { text: forms } };
	}
	const nums = (f: (s: string) => string | null) => { const out = values.map(f); return out.every(Boolean) ? (out as string[]) : null; };
	if ((m = v.match(MONEY))) {
		const n = nums((s) => s.match(MONEY)?.[1].replace(/,/g, '') ?? (PLAIN.test(s) ? minus(s) : null));
		return n ? { input: { type: 'number', template: '£ □' }, answer: { number: n } } : null;
	}
	if ((m = v.match(PENCE))) return { input: { type: 'number', template: '□', unit: 'p' }, answer: { number: [minus(m[1])] } };
	if ((m = v.match(MEASURE))) {
		const u = m[2] === '˚' || m[2] === 'degrees' ? '°' : m[2];
		const n = nums((s) => s.match(MEASURE)?.[1] ? minus(s.match(MEASURE)![1]) : PLAIN.test(s) ? minus(s) : null);
		return n ? { input: { type: 'number', template: '□', unit: u }, answer: { number: n } } : null;
	}
	if (PLAIN.test(v)) {
		const n = nums((s) => (PLAIN.test(s) ? minus(s) : s.match(MONEY) ? null : null));
		if (!n || n.some((x) => !parseNumber(x))) return null;
		return { input: { type: 'number', template: '□', unit }, answer: { number: n } };
	}
	if (/^[A-Za-z][A-Za-z ,'&-]{0,60}$/.test(v) && values.length === 1) {
		return { input: { type: 'text', lines: 1 }, answer: { text: wordVariants(v) } };
	}
	return null;
}

export function presentReasoning(it: Item): Q | null {
	if (it.paper !== 'reasoning2' && it.paper !== 'reasoning3') return null;
	if (it.kind === 'explain' || it.issues?.length || !it.image) return null;
	if (SKIP_STEM.test(it.stem)) return null;
	const raw = it.answer.values.join(' ');
	if (SKIP_ANSWER.test(raw)) return null;
	const values = officialAnswer(it);
	if (!values) return null;
	const line = partLine(it);
	if (!line) return null;
	// "Tick one" style questions with options we can't see as text are left to the picture → skip
	if (/^(tick|circle)\b/i.test(line.ask)) return null;
	// a time question needs a time answer (the bank sometimes keeps only the hour)
	if (/\b(what time|earliest time|latest time|time (does|will|did))\b/i.test(line.ask) && !values.some((v) => /\d[:.]\d\d/.test(v))) return null;
		const s = shape(values, line.unit);
	if (!s) return null;
	const part = it.number.match(/[a-z]$/)?.[0];
	const prompt = [part ? `**(${part})** ${line.ask}` : line.ask];
	if (it.marks > 1) prompt.push('Show your method on paper.');
	return {
		id: it.id, source: 'past', subject: 'maths', paper: it.paper, domains: it.domains, marks: it.marks,
		prompt, input: s.input, answer: s.answer, image: it.image, difficulty: difficulty(it), ref: ref(it)
	};
}
