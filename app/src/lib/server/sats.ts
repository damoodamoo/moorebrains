// SATs Dash: builds practice sessions, marks answers on the server, tracks mastery per topic
// (an Elo-style rating per curriculum code / G-code) and pays points into the shared ledger.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { db, earn, now } from './db.ts';
import type { Item } from '#lib/sats/types.ts';
import type { Marked, Q, Response } from '#lib/sats/q.ts';
import { mark } from '#lib/sats/marking.ts';
import { presentPast } from '#lib/sats/present.ts';
import * as arith from '#lib/sats/gen/arithmetic.ts';
import * as gps from '#lib/sats/gen/gps.ts';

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
CREATE TABLE IF NOT EXISTS sats_mastery (
  player_id TEXT NOT NULL REFERENCES players(id), domain TEXT NOT NULL, rating REAL NOT NULL, n INTEGER NOT NULL, last_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, domain)
);
`);

export type Mode = 'daily' | 'sprint' | 'grammar' | 'topic';
export const POINTS_PER_MARK = 5;
const FINISH_BONUS = 20, GHOST_BONUS = 15;

// ---------------------------------------------------------------- the question pool
const DATA = resolve('data/sats');
let PAST: Q[] | null = null;
/** past-paper questions that can be shown and auto-marked (Crown copyright: the Moore household only) */
function pastQs(): Q[] {
	if (PAST) return PAST;
	const read = (f: string) => (existsSync(`${DATA}/${f}.json`) ? (JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) as Item[]) : []);
	PAST = [...read('arithmetic'), ...read('gps')].map(presentPast).filter((q): q is Q => !!q);
	return PAST;
}
const canSeePast = (household: string) => household === 'moore';

type Gen = { DOMAINS: { code: string; name: string }[]; generate: (domain: string, difficulty: number, seed: number) => Q };
const GENS: Record<'maths' | 'gps', Gen> = { maths: arith as unknown as Gen, gps: gps as unknown as Gen };
export const TOPICS = () => [
	...GENS.maths.DOMAINS.map((d) => ({ code: d.code, name: d.name, subject: 'maths' as const })),
	...GENS.gps.DOMAINS.map((d) => ({ code: d.code, name: d.name, subject: 'gps' as const }))
];
const topicName = (code: string) => TOPICS().find((t) => t.code === code)?.name ?? code;

const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- mastery
const START = 1000;
const itemRating = (q: Q) => 820 + q.difficulty * 560; // first questions on a paper ≈ 820, last ≈ 1380
export function mastery(playerId: string) {
	return db.prepare(`SELECT domain, rating, n, last_at FROM sats_mastery WHERE player_id=?`).all(playerId) as { domain: string; rating: number; n: number; last_at: number }[];
}
function updateMastery(playerId: string, q: Q, score: number) {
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
function genQ(subject: 'maths' | 'gps', code: string, difficulty: number, seed: number): Q | null {
	try { return GENS[subject].generate(code, difficulty, seed); } catch { return null; }
}
/** a question for a topic at about the right difficulty: a real past question when allowed (half the time), else a fresh one */
function pick(playerId: string, household: string, subject: 'maths' | 'gps', code: string, rating: number, r: () => number, used: Set<string>): Q | null {
	const difficulty = Math.max(0, Math.min(1, (rating - 820) / 560 + (r() - 0.5) * 0.3));
	if (canSeePast(household) && r() < 0.5) {
		const past = pastQs().filter((q) => q.domains.includes(code) && !used.has(q.id) && Math.abs(q.difficulty - difficulty) < 0.35);
		if (past.length) return past[Math.floor(r() * past.length)];
	}
	return genQ(subject, code, difficulty, Math.floor(r() * 1e9));
}

function reviewQs(playerId: string, n: number): Q[] {
	// questions she got wrong recently and hasn't since got right
	const rows = db.prepare(`SELECT a.q_id, s.qs, a.idx FROM sats_answers a JOIN sats_sessions s ON s.id=a.session_id
	  WHERE a.player_id=? AND a.correct=0 AND a.review=0 AND NOT EXISTS (SELECT 1 FROM sats_answers b WHERE b.player_id=a.player_id AND b.q_id=a.q_id AND b.correct=1 AND b.at > a.at)
	  ORDER BY a.at DESC LIMIT ?`).all(playerId, n * 3) as { q_id: string; qs: string; idx: number }[];
	const seen = new Set<string>(), out: Q[] = [];
	for (const r of rows) { if (seen.has(r.q_id)) continue; seen.add(r.q_id); const q = (JSON.parse(r.qs) as Q[])[r.idx]; if (q) out.push(q); if (out.length >= n) break; }
	return out;
}

export function startSession(player: { id: string; household: string }, mode: Mode, o: { n?: number; topic?: string } = {}) {
	const seed = (now() % 1e9) | 0, r = rnd(seed || 7), used = new Set<string>();
	const qs: Q[] = [];
	const add = (q: Q | null) => { if (q && !used.has(q.id + q.prompt.join() + (q.target ?? '') + (q.input.type === 'number' ? q.input.template : ''))) { used.add(q.id + q.prompt.join() + (q.target ?? '') + (q.input.type === 'number' ? q.input.template : '')); qs.push(q); } };
	const mathsCodes = GENS.maths.DOMAINS.map((d) => d.code), gpsCodes = GENS.gps.DOMAINS.map((d) => d.code);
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
	} else if (mode === 'topic' && o.topic) {
		const subject = mathsCodes.includes(o.topic) ? 'maths' : 'gps';
		label = topicName(o.topic);
		const base = need(player.id, [o.topic])[0].rating;
		for (let i = 0; qs.length < 8 && i < 30; i++) add(pick(player.id, player.household, subject, o.topic, base - 150 + qs.length * 60, r, used));
	} else {
		// Daily Dash (~20 minutes): arithmetic warm-up, then her weakest topics, then a few to review
		mode = 'daily'; label = 'Daily Dash';
		const m = need(player.id, mathsCodes), g = need(player.id, gpsCodes);
		for (let i = 0; qs.length < 8 && i < 30; i++) { const t = m[Math.floor(r() * Math.min(10, m.length))]; add(pick(player.id, player.household, 'maths', t.code, t.rating - 80, r, used)); }
		const weak = [...m.slice(0, 6).map((t) => ({ ...t, s: 'maths' as const })), ...g.slice(0, 6).map((t) => ({ ...t, s: 'gps' as const }))].sort((a, b) => b.need - a.need);
		for (let i = 0; qs.length < 20 && i < 60; i++) { const t = weak[i % weak.length]; add(pick(player.id, player.household, t.s, t.code, t.rating, r, used)); }
		for (const q of reviewQs(player.id, 4)) add(q);
	}
	const id = Number(db.prepare(`INSERT INTO sats_sessions (player_id, mode, label, qs, started_at) VALUES (?,?,?,?,?)`).run(player.id, mode, label, JSON.stringify(qs), now()).lastInsertRowid);
	return { id, mode, label, qs: qs.map(strip), ghost: ghost(player.id, mode, label) };
}

/** what the browser gets: the question without its answer or method */
const strip = ({ answer: _a, method: _m, ...q }: Q) => q;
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
	return s ? { ...s, qs: JSON.parse(s.qs) as Q[] } : null;
}

export function getSession(id: number, playerId: string) {
	const s = session(id, playerId);
	if (!s) return null;
	const answers = db.prepare(`SELECT idx, marks, max, correct, review, response FROM sats_answers WHERE session_id=? ORDER BY idx`).all(id) as { idx: number; marks: number; max: number; correct: number; review: number; response: string }[];
	return { id: s.id, mode: s.mode, label: s.label, started_at: s.started_at, ended: !!s.ended_at, qs: s.qs.map(strip), answers: answers.map((a) => ({ ...a, response: JSON.parse(a.response) })), ghost: ghost(playerId, s.mode, s.label) };
}

export function answer(id: number, playerId: string, idx: number, response: Response, ms: number): (Marked & { method?: string[] }) | null {
	const s = session(id, playerId);
	const q = s?.qs[idx];
	if (!s || !q || s.ended_at) return null;
	const done = db.prepare(`SELECT marks, correct, review FROM sats_answers WHERE session_id=? AND idx=?`).get(id, idx) as { marks: number; correct: number; review: number } | undefined;
	if (done) return { marks: done.marks, correct: !!done.correct, review: !!done.review, method: q.method }; // one try per question
	const m = mark(q, response);
	db.prepare(`INSERT INTO sats_answers VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
		.run(id, idx, playerId, q.id, JSON.stringify(q.domains), JSON.stringify(response), m.marks, q.marks, m.correct ? 1 : 0, m.review ? 1 : 0, Math.max(0, Math.min(ms, 30 * 60_000)), now());
	if (!m.review) updateMastery(playerId, q, m.marks / q.marks);
	if (m.marks) earn(playerId, 'sats', `ans:${id}:${idx}`, m.marks * POINTS_PER_MARK);
	return { ...m, method: q.method };
}

export function finish(id: number, playerId: string) {
	const s = session(id, playerId);
	if (!s) return null;
	const rows = db.prepare(`SELECT idx, q_id, domains, marks, max, correct, ms FROM sats_answers WHERE session_id=? ORDER BY idx`).all(id) as { idx: number; q_id: string; domains: string; marks: number; max: number; correct: number; ms: number }[];
	const score = rows.reduce((a, r) => a + r.marks, 0), max = s.qs.reduce((a, q) => a + q.marks, 0), ms = rows.reduce((a, r) => a + r.ms, 0);
	const before = ghost(playerId, s.mode, s.label);
	if (!s.ended_at) {
		db.prepare(`UPDATE sats_sessions SET ended_at=?, score=?, max=?, ms=? WHERE id=?`).run(now(), score, max, ms, id);
		if (rows.length >= Math.ceil(s.qs.length * 0.8)) earn(playerId, 'sats', `done:${id}`, FINISH_BONUS);
	}
	const beatGhost = !!before && before.score / before.max <= score / Math.max(1, max) && (before.score / before.max < score / Math.max(1, max) || ms < before.ms);
	if (beatGhost) earn(playerId, 'sats', `ghost:${id}`, GHOST_BONUS);
	// how each topic went this time
	const byTopic = new Map<string, { marks: number; max: number }>();
	for (const r of rows) for (const d of JSON.parse(r.domains) as string[]) { const t = byTopic.get(d) ?? { marks: 0, max: 0 }; t.marks += r.marks; t.max += r.max; byTopic.set(d, t); }
	const points = (db.prepare(`SELECT COALESCE(SUM(points),0) p FROM earnings WHERE player_id=? AND game='sats' AND (ref LIKE ? OR ref=? OR ref=?)`).get(playerId, `ans:${id}:%`, `done:${id}`, `ghost:${id}`) as { p: number }).p;
	return {
		score, max, ms, answered: rows.length, total: s.qs.length, points, beatGhost, ghost: before,
		topics: [...byTopic].map(([code, t]) => ({ code, name: topicName(code), ...t })).sort((a, b) => a.marks / a.max - b.marks / b.max)
	};
}

/** the SATs Dash home screen: topics with her rating, recent sessions, today's dash */
export function overview(player: { id: string; household: string }) {
	const m = new Map(mastery(player.id).map((x) => [x.domain, x]));
	const recent = db.prepare(`SELECT id, mode, label, score, max, ms, started_at, ended_at FROM sats_sessions WHERE player_id=? ORDER BY id DESC LIMIT 8`).all(player.id) as { id: number; mode: Mode; label: string; score: number | null; max: number | null; ms: number | null; started_at: number; ended_at: number | null }[];
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const dailyToday = recent.some((r) => r.mode === 'daily' && r.ended_at && r.started_at >= today.getTime());
	const days = (db.prepare(`SELECT DISTINCT date(started_at / 1000, 'unixepoch', 'localtime') d FROM sats_sessions WHERE player_id=? AND ended_at IS NOT NULL ORDER BY d DESC LIMIT 60`).all(player.id) as { d: string }[]).map((r) => r.d);
	let streak = 0; const day = new Date(); if (!dailyToday) day.setDate(day.getDate() - 1);
	for (const d of days) { const want = day.toLocaleDateString('en-CA'); if (d === want) { streak++; day.setDate(day.getDate() - 1); } else if (d < want) break; }
	return {
		topics: TOPICS().map((t) => ({ ...t, rating: Math.round(m.get(t.code)?.rating ?? START), n: m.get(t.code)?.n ?? 0 })),
		recent, dailyToday, streak, pastPapers: canSeePast(player.household)
	};
}
