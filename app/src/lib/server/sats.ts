// SATs Dash: builds practice sessions, marks answers on the server, tracks mastery per topic
// (an Elo-style rating per curriculum code / G-code) and pays points into the shared ledger.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { db, earn, now } from './db.ts';
import type { Item } from '#lib/sats/types.ts';
import type { Marked, Q, Response } from '#lib/sats/q.ts';
import { mark } from '#lib/sats/marking.ts';
import { presentPast } from '#lib/sats/present.ts';
import { presentReasoning } from '#lib/sats/present-reasoning.ts';
import * as reasoning from '#lib/sats/gen/reasoning.ts';
import * as arith from '#lib/sats/gen/arithmetic.ts';
import * as gps from '#lib/sats/gen/gps.ts';
import { readingSession, readingText, readingMarkInfo } from '#lib/sats/present-reading.ts';
import { claudeMark } from './claude-mark.ts';
import { BOSS_HP, VILLAIN_IDS, bossStart } from '#lib/sats/villains.ts';

db.exec(`
CREATE TABLE IF NOT EXISTS sats_sessions (
  id INTEGER PRIMARY KEY, player_id TEXT NOT NULL REFERENCES players(id), mode TEXT NOT NULL, label TEXT NOT NULL,
  qs TEXT NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER, score INTEGER, max INTEGER, ms INTEGER
);
CREATE TABLE IF NOT EXISTS sats_answers (
  session_id INTEGER NOT NULL REFERENCES sats_sessions(id), idx INTEGER NOT NULL, player_id TEXT NOT NULL,
  q_id TEXT NOT NULL, domains TEXT NOT NULL, response TEXT NOT NULL, marks INTEGER NOT NULL, max INTEGER NOT NULL,
  correct INTEGER NOT NULL, review INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (session_id, idx)
);
CREATE TABLE IF NOT EXISTS sats_review (
  player_id TEXT NOT NULL REFERENCES players(id), q_id TEXT NOT NULL, q TEXT NOT NULL,
  box INTEGER NOT NULL, due_at INTEGER NOT NULL, PRIMARY KEY (player_id, q_id)
);
CREATE TABLE IF NOT EXISTS sats_bosses (
  session_id INTEGER PRIMARY KEY REFERENCES sats_sessions(id), player_id TEXT NOT NULL REFERENCES players(id),
  villain TEXT NOT NULL, hits INTEGER NOT NULL, won INTEGER NOT NULL, at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sats_mastery (
  player_id TEXT NOT NULL REFERENCES players(id), domain TEXT NOT NULL, rating REAL NOT NULL, n INTEGER NOT NULL, last_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, domain)
);
`);

export type Mode = 'daily' | 'sprint' | 'grammar' | 'topic' | 'reading' | 'problems';
/** a question as stored in a session: may be a review of an old mistake, or a retry of question N */
type SQ = Q & { retryOf?: number; review?: boolean };
export const POINTS_PER_MARK = 5;
const FINISH_BONUS = 20, GHOST_BONUS = 15, BOSS_BONUS = 10;

// ---------------------------------------------------------------- the question pool
const DATA = resolve('data/sats');
let PAST: Q[] | null = null;
/** past-paper questions that can be shown and auto-marked (Crown copyright, private use behind the app password) */
function pastQs(): Q[] {
	if (PAST) return PAST;
	const read = (f: string) => (existsSync(`${DATA}/${f}.json`) ? (JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) as Item[]) : []);
	PAST = [...[...read('arithmetic'), ...read('gps')].map(presentPast), ...read('reasoning').map(presentReasoning)].filter((q): q is Q => !!q);
	return PAST;
}
// everyone behind the app password gets the real past papers (private use)
const canSeePast = (_household: string) => true;

type Gen = { DOMAINS: { code: string; name: string }[]; generate: (domain: string, difficulty: number, seed: number) => Q };
/** three kinds of question, each with its own generator: Paper 1 arithmetic, Papers 2/3 reasoning, GPS Paper 1 */
export type Kind = 'maths' | 'reasoning' | 'gps';
const GENS: Record<Kind, Gen> = { maths: arith as unknown as Gen, reasoning: reasoning as unknown as Gen, gps: gps as unknown as Gen };
const kindOf = (q: Q): Kind | null => (q.subject === 'gps' ? 'gps' : q.subject === 'maths' ? (q.paper === 'arithmetic' ? 'maths' : 'reasoning') : null);
const PAPERS: Record<Kind, string[]> = { maths: ['arithmetic'], reasoning: ['reasoning2', 'reasoning3'], gps: ['gps1'] };
export const TOPICS = () => [
	...GENS.maths.DOMAINS.map((d) => ({ code: d.code, name: d.name, subject: 'maths' as const, kind: 'maths' as Kind })),
	...GENS.reasoning.DOMAINS.map((d) => ({ code: d.code, name: d.name, subject: 'maths' as const, kind: 'reasoning' as Kind })),
	...GENS.gps.DOMAINS.map((d) => ({ code: d.code, name: d.name, subject: 'gps' as const, kind: 'gps' as Kind }))
];
const topicName = (code: string) => TOPICS().find((t) => t.code === code)?.name ?? code;

const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- mastery
const START = 1000;
const itemRating = (q: Q) => 820 + q.difficulty * 560; // first questions on a paper ≈ 820, last ≈ 1380
export function mastery(playerId: string) {
	return db.prepare(`SELECT domain, rating, n, last_at FROM sats_mastery WHERE player_id=?`).all(playerId) as { domain: string; rating: number; n: number; last_at: number }[];
}
export function updateMastery(playerId: string, q: Q, score: number) {
	for (const d of q.domains) {
		const row = db.prepare(`SELECT rating, n FROM sats_mastery WHERE player_id=? AND domain=?`).get(playerId, d) as { rating: number; n: number } | undefined;
		const r = row?.rating ?? START, n = row?.n ?? 0;
		const expected = 1 / (1 + 10 ** ((itemRating(q) - r) / 400));
		const k = n < 5 ? 48 : 24; // move faster while we're still finding her level
		db.prepare(`INSERT INTO sats_mastery VALUES (?,?,?,?,?) ON CONFLICT(player_id, domain) DO UPDATE SET rating=excluded.rating, n=excluded.n, last_at=excluded.last_at`)
			.run(playerId, d, r + k * (score - expected), n + 1, now());
	}
}
/** how much a topic needs practice: low rating, rusty, or barely seen; weighted by how often it appears in real papers */
function need(playerId: string, codes: string[]) {
	const m = new Map(mastery(playerId).map((x) => [x.domain, x]));
	const weight = new Map<string, number>();
	for (const q of pastQs()) for (const d of q.domains) weight.set(d, (weight.get(d) ?? 0) + q.marks);
	return codes.map((code) => {
		const x = m.get(code), days = x ? (now() - x.last_at) / 864e5 : 30;
		const gap = Math.max(0, 1250 - (x?.rating ?? START)) / 250 + Math.min(1, days / 14) * 0.5 + (x ? 0 : 0.6);
		return { code, need: gap * Math.sqrt((weight.get(code) ?? 1) + 1), rating: x?.rating ?? START };
	}).sort((a, b) => b.need - a.need);
}

// ---------------------------------------------------------------- building a session
function genQ(kind: Kind, code: string, difficulty: number, seed: number): Q | null {
	if (!GENS[kind].DOMAINS.some((d) => d.code === code)) return null;
	try { return GENS[kind].generate(code, difficulty, seed); } catch { return null; }
}
/** a question for a topic at about the right difficulty: a real past question when allowed (half the time), else a fresh one */
function pick(playerId: string, household: string, kind: Kind, code: string, rating: number, r: () => number, used: Set<string>): Q | null {
	const difficulty = Math.max(0, Math.min(1, (rating - 820) / 560 + (r() - 0.5) * 0.3));
	if (canSeePast(household) && r() < 0.5) {
		const past = pastQs().filter((q) => PAPERS[kind].includes(q.paper) && q.domains.includes(code) && !used.has(q.id) && Math.abs(q.difficulty - difficulty) < 0.35);
		if (past.length) return past[Math.floor(r() * past.length)];
	}
	return genQ(kind, code, difficulty, Math.floor(r() * 1e9));
}

// ---------------------------------------------------------------- spaced review of mistakes
// A question she gets wrong comes back after 1 day; each time she then gets it right it waits longer
// (3 days, then 7), and after that it's learned. Getting it wrong again starts it over.
const REVIEW_DAYS = [1, 3, 7];
function scheduleReview(playerId: string, q: Q, correct: boolean) {
	const row = db.prepare(`SELECT box FROM sats_review WHERE player_id=? AND q_id=?`).get(playerId, q.id) as { box: number } | undefined;
	if (correct && !row) return;
	if (correct) {
		const box = row!.box + 1;
		if (box >= REVIEW_DAYS.length) { db.prepare(`DELETE FROM sats_review WHERE player_id=? AND q_id=?`).run(playerId, q.id); return; }
		db.prepare(`UPDATE sats_review SET box=?, due_at=? WHERE player_id=? AND q_id=?`).run(box, now() + REVIEW_DAYS[box] * 864e5, playerId, q.id);
	} else {
		db.prepare(`INSERT INTO sats_review VALUES (?,?,?,0,?) ON CONFLICT(player_id, q_id) DO UPDATE SET box=0, due_at=excluded.due_at`)
			.run(playerId, q.id, JSON.stringify(q), now() + REVIEW_DAYS[0] * 864e5);
	}
}
function reviewQs(playerId: string, n: number): Q[] {
	return (db.prepare(`SELECT q FROM sats_review WHERE player_id=? AND due_at <= ? ORDER BY due_at LIMIT ?`).all(playerId, now(), n) as { q: string }[])
		.map((r) => ({ ...(JSON.parse(r.q) as Q), review: true }) as Q);
}
export const reviewsDue = (playerId: string) => (db.prepare(`SELECT COUNT(*) n FROM sats_review WHERE player_id=? AND due_at <= ?`).get(playerId, now()) as { n: number }).n;

/** a fresh question on the same topic: for "have another go" and for stepping difficulty up or down */
function twinOf(q: Q, difficulty = q.difficulty): Q | null {
	const kind = kindOf(q);
	if (!kind) return null;
	for (const d of q.domains) {
		const t = genQ(kind, d, Math.max(0, Math.min(1, difficulty)), Math.floor(Math.random() * 1e9));
		if (t) return t;
	}
	return null;
}

export function startSession(player: { id: string; household: string }, mode: Mode, o: { n?: number; topic?: string; kind?: Kind; textId?: string } = {}) {
	const seed = (now() % 1e9) | 0, r = rnd(seed || 7), used = new Set<string>();
	const qs: Q[] = [];
	const add = (q: Q | null) => { if (q && !used.has(q.id + q.prompt.join() + (q.target ?? '') + (q.input.type === 'number' ? q.input.template : ''))) { used.add(q.id + q.prompt.join() + (q.target ?? '') + (q.input.type === 'number' ? q.input.template : '')); qs.push(q); } };
	const mathsCodes = GENS.maths.DOMAINS.map((d) => d.code), gpsCodes = GENS.gps.DOMAINS.map((d) => d.code), reasonCodes = GENS.reasoning.DOMAINS.map((d) => d.code);
	let label = '';
	if (mode === 'sprint') {
		const n = o.n === 40 ? 36 : o.n === 20 ? 20 : 10;
		label = n === 36 ? 'Full arithmetic paper' : `Arithmetic Sprint · ${n}`;
		const ranked = need(player.id, mathsCodes);
		// a mix like the real paper, leaning towards the topics she needs
		for (let i = 0; qs.length < n && i < n * 4; i++) {
			const t = r() < 0.6 ? ranked[Math.floor(r() * Math.min(8, ranked.length))] : ranked[Math.floor(r() * ranked.length)];
			add(pick(player.id, player.household, 'maths', t.code, t.rating + (i / n) * 120, r, used));
		}
		qs.sort((a, b) => a.difficulty - b.difficulty);
	} else if (mode === 'grammar') {
		label = 'Grammar Gym';
		const ranked = need(player.id, gpsCodes);
		for (let i = 0; qs.length < 15 && i < 60; i++) {
			const t = r() < 0.6 ? ranked[Math.floor(r() * Math.min(8, ranked.length))] : ranked[Math.floor(r() * ranked.length)];
			add(pick(player.id, player.household, 'gps', t.code, t.rating, r, used));
		}
	} else if (mode === 'problems') {
		label = 'Problem Solver';
		const ranked = need(player.id, reasonCodes);
		for (let i = 0; qs.length < 10 && i < 50; i++) {
			const t = r() < 0.6 ? ranked[Math.floor(r() * Math.min(8, ranked.length))] : ranked[Math.floor(r() * ranked.length)];
			add(pick(player.id, player.household, 'reasoning', t.code, t.rating, r, used));
		}
		qs.sort((a, b) => a.difficulty - b.difficulty);
	} else if (mode === 'reading' && o.textId) {
		label = `Reading: ${readingText(o.textId, player.household)?.title ?? 'a text'}`;
		qs.push(...readingSession(o.textId, player.household));
	} else if (mode === 'topic' && o.topic) {
		const kind: Kind = o.kind && GENS[o.kind]?.DOMAINS.some((d) => d.code === o.topic) ? o.kind : mathsCodes.includes(o.topic) ? 'maths' : reasonCodes.includes(o.topic) ? 'reasoning' : 'gps';
		label = GENS[kind].DOMAINS.find((d) => d.code === o.topic)?.name ?? topicName(o.topic);
		const base = need(player.id, [o.topic])[0].rating;
		for (let i = 0; qs.length < 8 && i < 30; i++) add(pick(player.id, player.household, kind, o.topic, base - 150 + qs.length * 60, r, used));
	} else {
		// Daily Dash (~20 minutes): put right what's due back, an arithmetic warm-up, a few problems
		// (reasoning), grammar, then her weakest topics of all
		mode = 'daily'; label = 'Daily Dash';
		for (const q of reviewQs(player.id, 3)) add(q);
		const m = need(player.id, mathsCodes), p = need(player.id, reasonCodes), g = need(player.id, gpsCodes);
		const take = (list: typeof m, kind: Kind, n: number, offset = 0) => {
			for (let i = 0, got = 0; got < n && i < n * 5; i++) {
				const t = list[Math.floor(r() * Math.min(8, list.length))];
				const before = qs.length; add(pick(player.id, player.household, kind, t.code, t.rating + offset, r, used)); if (qs.length > before) got++;
			}
		};
		take(m, 'maths', 6, -80); // warm-up: a little easier
		take(p, 'reasoning', 4);
		take(g, 'gps', 6);
		const weakest = [...m.slice(0, 3).map((t) => ({ ...t, k: 'maths' as Kind })), ...p.slice(0, 3).map((t) => ({ ...t, k: 'reasoning' as Kind })), ...g.slice(0, 3).map((t) => ({ ...t, k: 'gps' as Kind }))].sort((a, b) => b.need - a.need);
		for (const t of weakest.slice(0, 2)) add(pick(player.id, player.household, t.k, t.code, t.rating, r, used));
	}
	const id = Number(db.prepare(`INSERT INTO sats_sessions (player_id, mode, label, qs, started_at) VALUES (?,?,?,?,?)`).run(player.id, mode, label, JSON.stringify(qs), now()).lastInsertRowid);
	return { id, mode, label, qs: qs.map(strip), ghost: ghost(player.id, mode, label) };
}

/** what the browser gets: the question without its answer or method */
const strip = ({ answer: _a, method: _m, ...q }: SQ) => q;
export type ShownQ = ReturnType<typeof strip>;

/** the best earlier run of the same kind: her ghost to race */
function ghost(playerId: string, mode: Mode, label: string) {
	const g = db.prepare(`SELECT id, score, max, ms FROM sats_sessions WHERE player_id=? AND mode=? AND label=? AND ended_at IS NOT NULL AND max > 0
	  ORDER BY CAST(score AS REAL) / max DESC, ms ASC LIMIT 1`).get(playerId, mode, label) as { id: number; score: number; max: number; ms: number } | undefined;
	if (!g) return null;
	const times = (db.prepare(`SELECT ms FROM sats_answers WHERE session_id=? ORDER BY idx`).all(g.id) as { ms: number }[]).map((x) => x.ms);
	return { score: g.score, max: g.max, ms: g.ms, times };
}

function session(id: number, playerId: string) {
	const s = db.prepare(`SELECT * FROM sats_sessions WHERE id=? AND player_id=?`).get(id, playerId) as { id: number; mode: Mode; label: string; qs: string; started_at: number; ended_at: number | null } | undefined;
	return s ? { ...s, qs: JSON.parse(s.qs) as SQ[] } : null;
}

export function getSession(id: number, playerId: string) {
	const s = session(id, playerId);
	if (!s) return null;
	const answers = db.prepare(`SELECT idx, marks, max, correct, review, response FROM sats_answers WHERE session_id=? ORDER BY idx`).all(id) as { idx: number; marks: number; max: number; correct: number; review: number; response: string }[];
	return { id: s.id, mode: s.mode, label: s.label, started_at: s.started_at, ended: !!s.ended_at, qs: s.qs.map(strip), answers: answers.map((a) => ({ ...a, response: JSON.parse(a.response) })), ghost: ghost(playerId, s.mode, s.label) };
}

export async function answer(id: number, playerId: string, idx: number, response: Response, ms: number): Promise<(Marked & { method?: string[]; twin?: boolean; feedback?: string; updated?: { idx: number; q: ShownQ } | null }) | null> {
	const s = session(id, playerId);
	const q = s?.qs[idx];
	if (!s || !q || s.ended_at) return null;
	const done = db.prepare(`SELECT marks, correct, review FROM sats_answers WHERE session_id=? AND idx=?`).get(id, idx) as { marks: number; correct: number; review: number } | undefined;
	if (done) return { marks: done.marks, correct: !!done.correct, review: !!done.review, method: q.method }; // one try per question
	let m: Marked & { feedback?: string } = mark(q, response);
	// open answers (explain, give a reason…): Claude marks them against the official mark scheme when it's set up;
	// otherwise they wait for a grown-up
	if (m.review && response.type === 'text') {
		const info = q.subject === 'reading' ? readingMarkInfo(q.id)
			: { question: [...q.prompt, q.target ?? ''].join('\n'), markScheme: { award: q.answer.text ?? [], accept: [], reject: [] }, text: '', maxMarks: q.marks };
		const r = info && (await claudeMark({ ...info, answer: response.value }));
		if (r) m = { marks: r.marks, correct: r.marks === q.marks, review: false, expected: m.expected, feedback: r.feedback };
	}
	db.prepare(`INSERT INTO sats_answers VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
		.run(id, idx, playerId, q.id, JSON.stringify(q.domains), JSON.stringify(response), m.marks, q.marks, m.correct ? 1 : 0, m.review ? 1 : 0, Math.max(0, Math.min(ms, 30 * 60_000)), now());
	if (!m.review) { updateMastery(playerId, q, m.marks / q.marks); scheduleReview(playerId, q, m.correct); }
	if (m.marks) earn(playerId, 'sats', `ans:${id}:${idx}`, m.marks * POINTS_PER_MARK);
	return { ...m, method: q.method, twin: !m.correct && !m.review && !!twinOf(q), updated: adapt(id, playerId, idx, q) };
}

/** within a dash: 3 right in a row on a topic → its next question gets harder; 2 wrong → easier */
function adapt(id: number, playerId: string, idx: number, q: Q): { idx: number; q: ShownQ } | null {
	const s = session(id, playerId)!;
	const domain = q.domains[0];
	const mine = (db.prepare(`SELECT idx, correct, domains FROM sats_answers WHERE session_id=? ORDER BY idx`).all(id) as { idx: number; correct: number; domains: string }[])
		.filter((a) => (JSON.parse(a.domains) as string[]).includes(domain));
	const last = mine.slice(-3);
	const step = last.length === 3 && last.every((a) => a.correct) ? 0.2 : mine.slice(-2).length === 2 && mine.slice(-2).every((a) => !a.correct) ? -0.2 : 0;
	if (!step) return null;
	const nextIdx = s.qs.findIndex((x, i) => i > idx && x.domains.includes(domain));
	if (nextIdx < 0) return null;
	const nq = twinOf(s.qs[nextIdx], s.qs[nextIdx].difficulty + step);
	if (!nq) return null;
	s.qs[nextIdx] = nq;
	db.prepare(`UPDATE sats_sessions SET qs=? WHERE id=?`).run(JSON.stringify(s.qs), id);
	return { idx: nextIdx, q: strip(nq) };
}

/** "have another go": after a wrong answer, slot a fresh question on the same topic in straight after it */
export function anotherGo(id: number, playerId: string, idx: number): { idx: number; q: ShownQ } | null {
	const s = session(id, playerId);
	const q = s?.qs[idx];
	if (!s || !q || s.ended_at) return null;
	if (s.qs[idx + 1]?.retryOf === idx) return { idx: idx + 1, q: strip(s.qs[idx + 1]) }; // already added
	// only allowed straight after answering (nothing later answered yet, so indexes can shift safely)
	const later = db.prepare(`SELECT 1 FROM sats_answers WHERE session_id=? AND idx > ?`).get(id, idx);
	if (later) return null;
	const t = twinOf(q);
	if (!t) return null;
	const nq = { ...t, retryOf: idx } as Q;
	s.qs.splice(idx + 1, 0, nq);
	db.prepare(`UPDATE sats_sessions SET qs=? WHERE id=?`).run(JSON.stringify(s.qs), id);
	return { idx: idx + 1, q: strip(nq) };
}

/** the boss round at the end of a short SATs Dash run: hits are the right answers in it. Recorded once. */
function recordBoss(id: number, playerId: string, qs: SQ[], villain: string) {
	if (!VILLAIN_IDS.includes(villain)) return null;
	const from = bossStart(qs);
	const rows = db.prepare(`SELECT correct FROM sats_answers WHERE session_id=? AND idx >= ?`).all(id, from) as { correct: number }[];
	if (!rows.length) return null;
	const hits = rows.filter((r) => r.correct).length, won = hits >= BOSS_HP;
	db.prepare(`INSERT OR IGNORE INTO sats_bosses VALUES (?,?,?,?,?,?)`).run(id, playerId, villain, hits, won ? 1 : 0, now());
	const saved = db.prepare(`SELECT villain, hits, won FROM sats_bosses WHERE session_id=?`).get(id) as { villain: string; hits: number; won: number };
	if (saved.won) earn(playerId, 'sats', `boss:${id}`, BOSS_BONUS);
	return { villain: saved.villain, hits: saved.hits, won: !!saved.won };
}

/** her villain record, for the Most Wanted wall on the hub */
export function wanted(playerId: string) {
	const rows = db.prepare(`SELECT villain, SUM(won) caught, COUNT(*) fights FROM sats_bosses WHERE player_id=? GROUP BY villain`).all(playerId) as { villain: string; caught: number; fights: number }[];
	const by = new Map(rows.map((r) => [r.villain, r]));
	return VILLAIN_IDS.map((v) => ({ id: v, caught: by.get(v)?.caught ?? 0, fights: by.get(v)?.fights ?? 0 }));
}

export function finish(id: number, playerId: string, villain?: string) {
	const s = session(id, playerId);
	if (!s) return null;
	const rows = db.prepare(`SELECT idx, q_id, domains, marks, max, correct, ms FROM sats_answers WHERE session_id=? ORDER BY idx`).all(id) as { idx: number; q_id: string; domains: string; marks: number; max: number; correct: number; ms: number }[];
	const score = rows.reduce((a, r) => a + r.marks, 0), max = s.qs.reduce((a, q) => a + q.marks, 0), ms = rows.reduce((a, r) => a + r.ms, 0);
	const before = ghost(playerId, s.mode, s.label);
	const boss = villain ? recordBoss(id, playerId, s.qs, villain) : null;
	if (!s.ended_at) {
		db.prepare(`UPDATE sats_sessions SET ended_at=?, score=?, max=?, ms=? WHERE id=?`).run(now(), score, max, ms, id);
		if (rows.length >= Math.ceil(s.qs.length * 0.8)) earn(playerId, 'sats', `done:${id}`, FINISH_BONUS);
	}
	const beatGhost = !!before && before.score / before.max <= score / Math.max(1, max) && (before.score / before.max < score / Math.max(1, max) || ms < before.ms);
	if (beatGhost) earn(playerId, 'sats', `ghost:${id}`, GHOST_BONUS);
	// how each topic went this time
	const byTopic = new Map<string, { marks: number; max: number }>();
	for (const r of rows) for (const d of JSON.parse(r.domains) as string[]) { const t = byTopic.get(d) ?? { marks: 0, max: 0 }; t.marks += r.marks; t.max += r.max; byTopic.set(d, t); }
	const points = (db.prepare(`SELECT COALESCE(SUM(points),0) p FROM earnings WHERE player_id=? AND game='sats' AND (ref LIKE ? OR ref=? OR ref=? OR ref=?)`).get(playerId, `ans:${id}:%`, `done:${id}`, `ghost:${id}`, `boss:${id}`) as { p: number }).p;
	return {
		score, max, ms, answered: rows.length, total: s.qs.length, points, beatGhost, ghost: before, boss,
		stars: s.mode === 'daily' ? missionStars(score, max, rows.length, s.qs.length) : null,
		pace: s.mode === 'sprint' && rows.length ? { avg: Math.round(ms / rows.length / 1000), target: PACE_SECONDS, accurate: score / Math.max(1, max) >= 0.8 } : null,
		topics: [...byTopic].map(([code, t]) => ({ code, name: topicName(code), ...t })).sort((a, b) => a.marks / a.max - b.marks / b.max)
	};
}

/** real Paper 1 pace: 36 questions in 30 minutes, with time to check, is about 45 seconds each */
export const PACE_SECONDS = 45;
/** Daily Dash mission: ★ finish it, ★★ 60%+, ★★★ 85%+ */
const missionStars = (score: number, max: number, answered: number, total: number) =>
	answered < Math.ceil(total * 0.8) ? 0 : score / Math.max(1, max) >= 0.85 ? 3 : score / Math.max(1, max) >= 0.6 ? 2 : 1;

/** consecutive practice days, allowing one missed day per week (a "streak freeze") */
function streakOf(days: string[], practisedToday: boolean) {
	const have = new Set(days), day = new Date();
	if (!practisedToday) day.setDate(day.getDate() - 1);
	let streak = 0, lastFreeze = -99, freezeUsed = false;
	for (let k = 0; k < 120; k++) {
		const d = day.toLocaleDateString('en-CA');
		if (have.has(d)) streak++;
		else if (streak > 0 && k - lastFreeze >= 7 && have.has(new Date(day.getTime() - 864e5).toLocaleDateString('en-CA'))) { lastFreeze = k; if (k < 7) freezeUsed = true; }
		else break;
		day.setDate(day.getDate() - 1);
	}
	return { streak, freezeUsed };
}

/** the SATs Dash home screen: topics with her rating, recent sessions, today's dash */
export function overview(player: { id: string; household: string }) {
	const m = new Map(mastery(player.id).map((x) => [x.domain, x]));
	const recent = db.prepare(`SELECT id, mode, label, score, max, ms, started_at, ended_at FROM sats_sessions WHERE player_id=? ORDER BY id DESC LIMIT 8`).all(player.id) as { id: number; mode: Mode; label: string; score: number | null; max: number | null; ms: number | null; started_at: number; ended_at: number | null }[];
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const dailyToday = recent.some((r) => r.mode === 'daily' && r.ended_at && r.started_at >= today.getTime());
	const days = (db.prepare(`SELECT DISTINCT date(started_at / 1000, 'unixepoch', 'localtime') d FROM sats_sessions WHERE player_id=? AND ended_at IS NOT NULL ORDER BY d DESC LIMIT 60`).all(player.id) as { d: string }[]).map((r) => r.d);
	const todayKey = new Date().toLocaleDateString('en-CA');
	const { streak, freezeUsed } = streakOf(days, days.includes(todayKey));
	const todays = recent.filter((r) => r.mode === 'daily' && r.ended_at && r.started_at >= today.getTime() && r.max);
	const stars = Math.max(0, ...todays.map((r) => missionStars(r.score ?? 0, r.max ?? 1, Infinity, 0)));
	return {
		topics: TOPICS().map((t) => ({ ...t, rating: Math.round(m.get(t.code)?.rating ?? START), n: m.get(t.code)?.n ?? 0 })),
		recent, dailyToday, streak, freezeUsed, stars, reviewsDue: reviewsDue(player.id), pastPapers: canSeePast(player.household)
	};
}
