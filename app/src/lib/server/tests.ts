// Real Practice: whole SATs papers, timed like the real thing, marked at the end, then reviewed.
// Real past papers (Crown copyright, private use behind the app password) or brand-new generated papers.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { db, earn, now } from './db.ts';
import type { Item, ReadingText, SpellingItem } from '#lib/sats/types.ts';
import type { Marked, Q, Response } from '#lib/sats/q.ts';
import { mark } from '#lib/sats/marking.ts';
import { presentPast } from '#lib/sats/present.ts';
import { presentReasoning } from '#lib/sats/present-reasoning.ts';
import { presentReading, readingText } from '#lib/sats/present-reading.ts';
import { mockPaper, type MockPaper } from '#lib/sats/mock.ts';
import { claudeMark } from './claude-mark.ts';
import { updateMastery, POINTS_PER_MARK } from './sats.ts';

db.exec(`
CREATE TABLE IF NOT EXISTS sats_tests (
  id INTEGER PRIMARY KEY, player_id TEXT NOT NULL REFERENCES players(id), source TEXT NOT NULL, year TEXT, paper TEXT NOT NULL,
  seed INTEGER, label TEXT NOT NULL, qs TEXT NOT NULL, texts TEXT NOT NULL DEFAULT '[]', minutes INTEGER,
  created_at INTEGER NOT NULL, started_at INTEGER, ended_at INTEGER,
  responses TEXT NOT NULL DEFAULT '{}', results TEXT, score INTEGER, max INTEGER NOT NULL, in_time INTEGER, pending INTEGER NOT NULL DEFAULT 0
);
`);

export type TestPaper = 'arithmetic' | 'reasoning2' | 'reasoning3' | 'reading' | 'gps1' | 'spelling';
export type Subject = 'maths' | 'reading' | 'gps';
export const PAPERS: { id: TestPaper; name: string; short: string; subject: Subject; minutes: number | null; marks: number; emoji: string }[] = [
	{ id: 'arithmetic', name: 'Maths Paper 1: arithmetic', short: 'Arithmetic', subject: 'maths', minutes: 30, marks: 40, emoji: '🧮' },
	{ id: 'reasoning2', name: 'Maths Paper 2: reasoning', short: 'Reasoning 2', subject: 'maths', minutes: 40, marks: 35, emoji: '📐' },
	{ id: 'reasoning3', name: 'Maths Paper 3: reasoning', short: 'Reasoning 3', subject: 'maths', minutes: 40, marks: 35, emoji: '📊' },
	{ id: 'reading', name: 'English reading', short: 'Reading', subject: 'reading', minutes: 60, marks: 50, emoji: '📖' },
	{ id: 'gps1', name: 'English grammar, punctuation and vocabulary: Paper 1', short: 'Grammar', subject: 'gps', minutes: 45, marks: 50, emoji: '✏️' },
	{ id: 'spelling', name: 'English spelling: Paper 2', short: 'Spelling', subject: 'gps', minutes: null, marks: 20, emoji: '🔤' },
];
export const paperInfo = (p: string) => PAPERS.find((x) => x.id === p);
const GRACE_MS = 15_000; // a little slack for a slow network when time runs out

// ---------------------------------------------------------------- the bank
const DATA = resolve('data/sats');
let BANK: Item[] | null = null;
function bank() {
	if (BANK) return BANK;
	const read = (f: string) => (existsSync(`${DATA}/${f}.json`) ? (JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) as Item[]) : []);
	BANK = ['arithmetic', 'reasoning', 'gps', 'spelling', 'reading'].flatMap(read);
	return BANK;
}
const canSeePast = (_household: string) => true; // everyone behind the app password (private use)
const yearName = (y: string) => (y === '2016-sample' ? '2016 sample' : y);
const order = (n: string) => { const m = /^(\d+)([a-z]?)/.exec(n); return m ? Number(m[1]) * 10 + (m[2] ? m[2].charCodeAt(0) - 96 : 0) : 0; };

export function pastYears(household: string) {
	if (!canSeePast(household)) return [];
	return [...new Set(bank().map((i) => i.year))].sort((a, b) => b.localeCompare(a));
}

const text = (id: string): ReadingText | undefined => {
	const f = `${DATA}/texts/${id}.json`;
	return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as ReadingText) : undefined;
};

/** one real paper, in order. Questions the app can't take on screen become "answer on your paper" pages. */
function realPaper(year: string, paper: TestPaper): { qs: Q[]; texts: string[] } {
	const items = bank().filter((i) => i.year === year && i.paper === paper).sort((a, b) => order(a.number) - order(b.number));
	const texts = paper === 'reading' ? [...new Set(items.map((i) => i.textId).filter((t): t is string => !!t))].sort() : [];
	const qs = items.map((it): Q => {
		const x = it as Item & { pageImage?: string; msImage?: string };
		let q: Q | null = null;
		try {
			q = paper === 'spelling' ? spellingQ(it as SpellingItem)
				: paper === 'reading' ? presentReading(it, it.textId ? text(it.textId) : undefined)
				: paper.startsWith('reasoning') ? presentReasoning(it) : presentPast(it);
		} catch { q = null; }
		const extra = { ref: `${yearName(year)} · Q${it.number}`, pageImage: x.pageImage, msImage: x.msImage, markScheme: it.markScheme };
		// the real paper's marks always win (a presenter may have simplified a multi-part question)
		if (q && q.marks === it.marks) return { ...q, ...extra, id: it.id };
		return {
			id: it.id, source: 'past', subject: it.subject, paper: it.paper, domains: it.domains, marks: it.marks,
			prompt: x.pageImage ? [] : it.stem.split('\n').filter(Boolean), input: { type: 'paper' }, answer: {},
			image: x.pageImage ? undefined : it.image, difficulty: 0.5, textId: it.textId, ...extra,
		};
	});
	return { qs, texts };
}

function spellingQ(it: SpellingItem): Q {
	return {
		id: it.id, source: 'past', subject: 'gps', paper: 'spelling', domains: ['S'], marks: 1,
		prompt: [], target: it.stem, input: { type: 'text', lines: 1 }, answer: { text: [it.word] },
		difficulty: (it.position - 1) / 19, spoken: { word: it.word, sentence: it.sentence },
	};
}

// ---------------------------------------------------------------- creating and taking a test
type Row = {
	id: number; player_id: string; source: 'past' | 'mock'; year: string | null; paper: TestPaper; seed: number | null; label: string;
	qs: string; texts: string; minutes: number | null; created_at: number; started_at: number | null; ended_at: number | null;
	responses: string; results: string | null; score: number | null; max: number; in_time: number | null; pending: number;
};
export type Result = Marked & { max: number; by: 'auto' | 'claude' | 'grownup' | null; feedback?: string; late?: boolean };
type Saved = Record<number, { r: Response; at: number }>;

export function createTest(player: { id: string; household: string }, o: { source: 'past' | 'mock'; paper: TestPaper; year?: string }) {
	const info = paperInfo(o.paper);
	if (!info) return null;
	let qs: Q[] = [], texts: string[] = [], seed: number | null = null, label: string;
	if (o.source === 'past') {
		if (!o.year || !pastYears(player.household).includes(o.year)) return null;
		({ qs, texts } = realPaper(o.year, o.paper));
		label = `${yearName(o.year)} ${info.name}`;
	} else {
		if (o.paper === 'reading') return null; // new reading papers need new texts: not yet
		seed = (now() % 1e9) | 0 || 7;
		qs = mockPaper(o.paper as MockPaper, seed);
		const n = (db.prepare(`SELECT COUNT(*) n FROM sats_tests WHERE player_id=? AND source='mock' AND paper=?`).get(player.id, o.paper) as { n: number }).n;
		label = `New paper ${n + 1}: ${info.name}`;
	}
	if (!qs.length) return null;
	const max = qs.reduce((a, q) => a + q.marks, 0);
	const r = db.prepare(`INSERT INTO sats_tests (player_id, source, year, paper, seed, label, qs, texts, minutes, created_at, max) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
		.run(player.id, o.source, o.year ?? null, o.paper, seed, label, JSON.stringify(qs), JSON.stringify(texts), info.minutes, now(), max);
	return Number(r.lastInsertRowid);
}

const row = (id: number, playerId: string) => db.prepare(`SELECT * FROM sats_tests WHERE id=? AND player_id=?`).get(id, playerId) as Row | undefined;
const deadline = (t: Row) => (t.started_at && t.minutes ? t.started_at + t.minutes * 60_000 : null);

/** what the browser sees while the test runs: no answers, no mark scheme */
const hide = ({ answer: _a, method: _m, markScheme: _s, msImage: _i, ...q }: Q) => q;
export type TestQ = ReturnType<typeof hide>;

export function getTest(id: number, playerId: string) {
	const t = row(id, playerId);
	if (!t) return null;
	const qs = JSON.parse(t.qs) as Q[], saved = JSON.parse(t.responses) as Saved;
	const ended = !!t.ended_at;
	const texts = (JSON.parse(t.texts) as string[]).map((x) => readingText(x, 'moore')).filter((x) => !!x);
	return {
		id: t.id, label: t.label, paper: t.paper, source: t.source, year: t.year, minutes: t.minutes, max: t.max,
		started_at: t.started_at, ended_at: t.ended_at, deadline: deadline(t), now: now(), texts,
		qs: ended ? qs : qs.map(hide),
		responses: Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.r])) as Record<number, Response>,
		results: ended && t.results ? (JSON.parse(t.results) as Record<number, Result>) : null,
		score: t.score, in_time: t.in_time, pending: t.pending,
		scaled: ended ? scaledFor(t) : null,
	};
}

export function beginTest(id: number, playerId: string) {
	const t = row(id, playerId);
	if (!t || t.ended_at) return null;
	if (!t.started_at) db.prepare(`UPDATE sats_tests SET started_at=? WHERE id=?`).run(now(), id);
	return getTest(id, playerId);
}

/** autosave one answer. After time's up answers still save (marked "extra time") so she can finish for practice. */
export function saveAnswer(id: number, playerId: string, idx: number, r: Response) {
	const t = row(id, playerId);
	if (!t || t.ended_at || !t.started_at) return false;
	const qs = JSON.parse(t.qs) as Q[];
	if (!qs[idx]) return false;
	const saved = JSON.parse(t.responses) as Saved;
	saved[idx] = { r, at: now() };
	db.prepare(`UPDATE sats_tests SET responses=? WHERE id=?`).run(JSON.stringify(saved), id);
	return true;
}

async function markOne(q: Q, r: Response | undefined, late: boolean, texts: string[]): Promise<Result> {
	if (!r) return { marks: 0, correct: false, max: q.marks, by: 'auto', expected: expectedOf(q) };
	let m: Marked = mark(q, r);
	let by: Result['by'] = m.review ? null : 'auto', feedback: string | undefined;
	// two-mark sums: a wrong answer can still earn a method mark, so a grown-up checks her working
	if (!m.correct && !m.review && q.paper === 'arithmetic' && q.marks === 2 && r.type === 'number' && r.value.trim()) { m = { ...m, review: true }; by = null; }
	if (m.review && r.type === 'text' && r.value.trim()) {
		const t = q.textId ? readingText(q.textId, 'moore') : null;
		const res = await claudeMark({
			question: [...q.prompt, q.target ?? ''].filter(Boolean).join('\n'), answer: r.value, maxMarks: q.marks,
			markScheme: q.markScheme ?? { award: q.answer.text ?? [], accept: [], reject: [] },
			text: t && texts.includes(t.id) ? t.paragraphs.join('\n\n') : '',
		}).catch(() => null);
		if (res) { m = { marks: res.marks, correct: res.marks === q.marks, expected: m.expected }; by = 'claude'; feedback = res.feedback; }
	}
	return { ...m, expected: m.expected ?? expectedOf(q), max: q.marks, by, feedback, late };
}
const expectedOf = (q: Q) => q.answer.number?.[0] ?? q.answer.options?.join(' / ') ?? q.answer.words?.join(', ') ?? q.answer.punct?.[0] ?? q.answer.text?.[0];

function totals(t: Row, results: Record<number, Result>) {
	const vals = Object.values(results);
	return {
		score: vals.reduce((a, r) => a + r.marks, 0),
		in_time: vals.reduce((a, r) => a + (r.late ? 0 : r.marks), 0),
		pending: vals.filter((r) => r.review && r.by === null).length,
	};
}

export async function finishTest(id: number, playerId: string) {
	const t = row(id, playerId);
	if (!t) return null;
	if (t.ended_at) return getTest(id, playerId);
	const qs = JSON.parse(t.qs) as Q[], saved = JSON.parse(t.responses) as Saved, texts = JSON.parse(t.texts) as string[];
	const end = deadline(t);
	const results: Record<number, Result> = {};
	await Promise.all(qs.map(async (q, i) => { results[i] = await markOne(q, saved[i]?.r, !!end && saved[i]?.at > end + GRACE_MS, texts); }));
	const tot = totals(t, results);
	db.prepare(`UPDATE sats_tests SET ended_at=?, results=?, score=?, in_time=?, pending=? WHERE id=?`).run(now(), JSON.stringify(results), tot.score, tot.in_time, tot.pending, id);
	// what she got right or wrong feeds her topic ratings (generated and real questions alike)
	qs.forEach((q, i) => { const r = results[i]; if (saved[i] && r.by !== null) updateMastery(playerId, q, r.marks / Math.max(1, q.marks)); });
	earn(playerId, 'sats', `test:${id}`, tot.score * POINTS_PER_MARK + 40);
	return getTest(id, playerId);
}

/** a grown-up marks one question (work done on paper, open answers, method marks) */
export function gradeAnswer(id: number, playerId: string, idx: number, marks: number) {
	const t = row(id, playerId);
	if (!t?.ended_at || !t.results) return null;
	const results = JSON.parse(t.results) as Record<number, Result>, qs = JSON.parse(t.qs) as Q[];
	const q = qs[idx], r = results[idx];
	if (!q || !r) return null;
	const m = Math.max(0, Math.min(q.marks, Math.round(marks)));
	const before = r.marks;
	results[idx] = { ...r, marks: m, correct: m === q.marks, by: 'grownup' };
	const tot = totals(t, results);
	db.prepare(`UPDATE sats_tests SET results=?, score=?, in_time=?, pending=? WHERE id=?`).run(JSON.stringify(results), tot.score, tot.in_time, tot.pending, id);
	if (r.by === null) updateMastery(playerId, q, m / Math.max(1, q.marks));
	if (m > before) earn(playerId, 'sats', `test:${id}:${idx}:${m}`, (m - before) * POINTS_PER_MARK);
	return getTest(id, playerId);
}

export function deleteTest(id: number, playerId: string) {
	db.prepare(`DELETE FROM sats_tests WHERE id=? AND player_id=? AND ended_at IS NULL`).run(id, playerId);
}

// ---------------------------------------------------------------- scores
type Table = [number, number][];
let SCALED: Record<string, Record<Subject, Table>> | null = null;
const scaledTables = (): Record<string, Record<Subject, Table>> => (SCALED ??= existsSync(`${DATA}/scaled.json`) ? JSON.parse(readFileSync(`${DATA}/scaled.json`, 'utf8')) : {});
/** that year's table if we have it, else the nearest year we do */
function tableFor(year: string | null, subject: Subject): { year: string; table: Table } | null {
	const all = scaledTables(), years = Object.keys(all).filter((y) => all[y][subject]?.length).sort();
	if (!years.length) return null;
	const y = Number.parseInt(year ?? '', 10);
	const best = Number.isNaN(y) ? years.at(-1)! : years.reduce((a, b) => (Math.abs(Number(b) - y) < Math.abs(Number(a) - y) ? b : a));
	return { year: best, table: all[best][subject] };
}
function toScaled(year: string | null, subject: Subject, raw: number) {
	const t = tableFor(year, subject);
	if (!t) return null;
	const r = Math.round(raw);
	if (r < t.table[0][0]) return { score: 80, year: t.year, below: true };
	const hit = t.table.find(([x]) => x === Math.min(r, t.table.at(-1)![0]));
	return hit ? { score: hit[1], year: t.year, below: false } : null;
}
/** raw marks needed for 100 (expected standard) on this subject */
function expectedRaw(year: string | null, subject: Subject) {
	return tableFor(year, subject)?.table.find(([, s]) => s >= 100)?.[0] ?? null;
}
/** one paper on its own: "on track" against its share of the marks needed for 100 */
function scaledFor(t: Row) {
	const info = paperInfo(t.paper)!;
	const subjectMax = PAPERS.filter((p) => p.subject === info.subject).reduce((a, p) => a + p.marks, 0);
	const need = expectedRaw(t.year, info.subject);
	return { needForExpected: need === null ? null : Math.ceil((need * t.max) / subjectMax), subject: info.subject };
}

/** everything the Real Practice page lists */
export function practice(player: { id: string; household: string }) {
	const rows = db.prepare(`SELECT id, source, year, paper, label, started_at, ended_at, score, in_time, max, pending, minutes, created_at FROM sats_tests WHERE player_id=? ORDER BY created_at DESC`)
		.all(player.id) as Omit<Row, 'qs' | 'texts' | 'responses' | 'results' | 'seed' | 'player_id'>[];
	const years = pastYears(player.household).map((year) => {
		const papers = PAPERS.map((p) => {
			const tries = rows.filter((r) => r.source === 'past' && r.year === year && r.paper === p.id);
			const best = tries.filter((r) => r.ended_at).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
			const open = tries.find((r) => !r.ended_at);
			return { paper: p.id, best: best ? { id: best.id, score: best.score, max: best.max, pending: best.pending } : null, open: open?.id ?? null, tries: tries.length };
		});
		// a whole subject done for this year → a real scaled score
		const subjects = (['maths', 'reading', 'gps'] as Subject[]).map((s) => {
			const ps = papers.filter((p) => paperInfo(p.paper)!.subject === s);
			if (!ps.every((p) => p.best)) return { subject: s, scaled: null, raw: null, max: null, pending: 0 };
			const raw = ps.reduce((a, p) => a + (p.best!.score ?? 0), 0), max = ps.reduce((a, p) => a + p.best!.max, 0);
			return { subject: s, raw, max, scaled: toScaled(year, s, raw), pending: ps.reduce((a, p) => a + p.best!.pending, 0) };
		});
		return { year, name: yearName(year), papers, subjects };
	});
	const mocks = rows.filter((r) => r.source === 'mock');
	return { papers: PAPERS, years, mocks, recent: rows.slice(0, 12), canSeePast: canSeePast(player.household) };
}

/** scaled score for a whole subject from a set of papers (used by the review page for a full set) */
export function subjectScaled(year: string | null, subject: Subject, raw: number) {
	return toScaled(year, subject, raw);
}
