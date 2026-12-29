// "Is she on track?" Predicted KS2 SATs scaled scores from SATs Dash mastery (and the Spelling Maze
// for the spelling test), weekly snapshots for a trend line, a curriculum heat map and a weekly summary.
//
// Method: a real paper's marks are spread over content domains (codes like 4C6b, G5.9, 2d). For each
// domain we know, from 10 years of real papers, how many marks it usually carries and at what point
// in the paper (difficulty). Her Elo rating per domain (sats_mastery, the same model SATs Dash uses to
// pick questions) gives the chance of getting a question of that difficulty right. Expected raw marks
// = Σ marks × P(right); domains she hasn't practised use a cautious prior and widen the range.
// Raw marks convert to a scaled score with the most recent official table (data/sats/scaled.json).
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { db, now, getPlayers } from './db.ts';
import { SECURE_BOX } from '#lib/game/engine.ts';
import type { Item } from '#lib/sats/types.ts';
import { DOMAINS as ARITH } from '#lib/sats/gen/arithmetic.ts';
import { DOMAINS as GPS } from '#lib/sats/gen/gps.ts';

export type SubjectId = 'maths' | 'gps' | 'reading';
const MAX: Record<SubjectId, number> = { maths: 110, gps: 70, reading: 50 };
const START = 1000;
const PRIOR = 0.45; // chance of a mark on a topic we have no evidence about
const DATA = resolve('data/sats');

db.exec(`CREATE TABLE IF NOT EXISTS sats_predictions (
  player_id TEXT NOT NULL REFERENCES players(id), week TEXT NOT NULL, subject TEXT NOT NULL,
  lo INTEGER NOT NULL, mid INTEGER NOT NULL, hi INTEGER NOT NULL, coverage REAL NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (player_id, week, subject)
)`);

const hasTable = (t: string) => !!db.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name=?`).get(t);

// ---------------------------------------------------------------- what a typical paper looks like
type Profile = Map<string, { marks: number; diffs: number[] }>; // per domain: marks per paper, difficulties seen
let PROFILES: Record<SubjectId, Profile> | null = null;
function profiles(): Record<SubjectId, Profile> {
	if (PROFILES) return PROFILES;
	const read = (f: string) => (existsSync(`${DATA}/${f}.json`) ? (JSON.parse(readFileSync(`${DATA}/${f}.json`, 'utf8')) as Item[]) : []);
	const build = (items: Item[]): Profile => {
		const p: Profile = new Map();
		// difficulty = position in its paper (0 first … 1 last), as SATs Dash uses
		const byPaper = new Map<string, Item[]>();
		for (const it of items) { const k = `${it.year}|${it.paper}`; byPaper.set(k, [...(byPaper.get(k) ?? []), it]); }
		const papers = new Set<string>();
		for (const [k, list] of byPaper) {
			papers.add(k.split('|')[0]);
			list.forEach((it, i) => {
				const d = list.length > 1 ? i / (list.length - 1) : 0.5;
				const doms = it.domains.length ? it.domains : ['?'];
				for (const dom of doms) {
					const e = p.get(dom) ?? { marks: 0, diffs: [] };
					e.marks += it.marks / doms.length; e.diffs.push(d); p.set(dom, e);
				}
			});
		}
		// average marks per year's set of papers
		const years = Math.max(1, papers.size);
		for (const e of p.values()) e.marks /= years;
		return p;
	};
	PROFILES = { maths: build([...read('arithmetic'), ...read('reasoning')]), gps: build(read('gps')), reading: build(read('reading')) };
	return PROFILES;
}
/** marks a domain usually carries in a year's papers (for weighting) */
export function domainWeight(code: string) {
	for (const p of Object.values(profiles())) { const e = p.get(code); if (e) return e.marks; }
	return 0;
}

// ---------------------------------------------------------------- scaled scores
type Table = [number, number][];
let SCALED: { year: string; tables: Record<SubjectId, Table> } | null = null;
function scaledTables() {
	if (SCALED) return SCALED;
	const all = existsSync(`${DATA}/scaled.json`) ? (JSON.parse(readFileSync(`${DATA}/scaled.json`, 'utf8')) as Record<string, Record<SubjectId, Table>>) : {};
	const year = Object.keys(all).filter((y) => all[y].maths && all[y].reading && all[y].gps).sort().at(-1) ?? '';
	SCALED = { year, tables: all[year] ?? ({} as Record<SubjectId, Table>) };
	return SCALED;
}
export function toScaled(subject: SubjectId, raw: number) {
	const t = scaledTables().tables[subject];
	if (!t?.length) return null;
	const r = Math.round(raw);
	if (r < t[0][0]) return 80; // below the lowest raw score that earns a scaled score
	return t.find(([x]) => x === Math.min(r, t.at(-1)![0]))?.[1] ?? null;
}
/** raw marks needed for the expected standard (100) and greater depth (110) */
export function thresholds(subject: SubjectId) {
	const t = scaledTables().tables[subject] ?? [];
	return { expected: t.find(([, s]) => s >= 100)?.[0] ?? null, greater: t.find(([, s]) => s >= 110)?.[0] ?? null, max: MAX[subject], year: scaledTables().year };
}

// ---------------------------------------------------------------- her ratings
type Rating = { rating: number; n: number; last_at: number };
function ratings(playerId: string): Map<string, Rating> {
	if (!hasTable('sats_mastery')) return new Map();
	return new Map((db.prepare(`SELECT domain, rating, n, last_at FROM sats_mastery WHERE player_id=?`).all(playerId) as (Rating & { domain: string })[]).map((r) => [r.domain, r]));
}
const pRight = (rating: number, diffs: number[]) => diffs.reduce((a, d) => a + 1 / (1 + 10 ** ((820 + d * 560 - rating) / 400)), 0) / Math.max(1, diffs.length);

/** spelling test (20 marks): how much of the Y3–6 + KS2 lists is secure in the Spelling Maze */
function spelling(playerId: string) {
	if (!hasTable('progress') || !hasTable('words')) return { p: PRIOR * 0.8, coverage: 0, sd: 0.25 };
	const s = db.prepare(`SELECT COUNT(*) total, COALESCE(SUM(p.box >= ${SECURE_BOX}), 0) secure, COALESCE(SUM(p.last_seen IS NOT NULL), 0) seen
	  FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=? WHERE w.list IN ('y56','y34','ks2')`).get(playerId) as { total: number; secure: number; seen: number };
	if (!s.total) return { p: PRIOR, coverage: 0, sd: 0.25 };
	const p = (s.secure * 0.92 + (s.seen - s.secure) * 0.55 + (s.total - s.seen) * 0.35) / s.total;
	const coverage = s.seen / s.total;
	return { p, coverage, sd: 0.08 + 0.17 * (1 - coverage) };
}

export type Prediction = {
	subject: SubjectId; name: string;
	raw: { lo: number; mid: number; hi: number; max: number };
	scaled: { lo: number | null; mid: number | null; hi: number | null };
	confidence: 'low' | 'medium' | 'high';
	/** fraction of the paper's marks backed by her real answers */
	coverage: number;
	enough: boolean;
	thresholds: ReturnType<typeof thresholds>;
};
const NAMES: Record<SubjectId, string> = { maths: 'Maths', gps: 'Grammar, punctuation & spelling', reading: 'Reading' };

function predictSubject(subject: SubjectId, R: Map<string, Rating>, playerId: string): Prediction {
	const prof = profiles()[subject];
	// untried topics start from her level on the topics she has tried (shrunk towards the cautious prior)
	const tried = [...prof].filter(([code]) => (R.get(code)?.n ?? 0) > 0).map(([code, e]) => pRight(R.get(code)!.rating, e.diffs));
	const prior = (tried.reduce((a, b) => a + b, 0) + 3 * PRIOR) / (tried.length + 3);
	let mid = 0, known = 0, unknown = 0, covered = 0, total = 0, answers = 0;
	for (const [code, e] of prof) {
		const n = R.get(code)?.n ?? 0;
		const p = n ? pRight(R.get(code)!.rating, e.diffs) : prior;
		mid += e.marks * p; total += e.marks; answers += n;
		// spread: tried topics are fairly independent; untried ones all hinge on her general level, so they add up
		if (n) known += (e.marks * (0.3 / Math.sqrt(n + 1) + 0.04)) ** 2; else unknown += e.marks * 0.22;
		if (n >= 2) covered += e.marks;
	}
	const max = MAX[subject];
	const paper = subject === 'gps' ? 50 : max; // GPS: 50 marks of questions + the 20-mark spelling test below
	const k = paper / Math.max(1, total);
	mid *= k; known *= k * k; unknown *= k; covered *= k;
	let spellSeen = 0;
	if (subject === 'gps') {
		const sp = spelling(playerId);
		mid += 20 * sp.p; known += (20 * sp.sd) ** 2 * 0.5; unknown += 20 * sp.sd * 0.5; covered += 20 * sp.coverage; spellSeen = sp.coverage;
	}
	// ~80% range, plus ±3 marks of luck on the day
	const spread = 1.28 * Math.sqrt(known + unknown * unknown + 9);
	const clampR = (x: number) => Math.max(0, Math.min(max, Math.round(x)));
	const raw = { lo: clampR(mid - spread), mid: clampR(mid), hi: clampR(mid + spread), max };
	const coverage = Math.min(1, covered / max);
	// enough to say anything: a handful of answers in this subject (or real spelling practice for GPS)
	const enough = answers >= 8 || spellSeen >= 0.1;
	return {
		subject, name: NAMES[subject], raw,
		scaled: { lo: toScaled(subject, raw.lo), mid: toScaled(subject, raw.mid), hi: toScaled(subject, raw.hi) },
		confidence: coverage >= 0.6 ? 'high' : coverage >= 0.3 ? 'medium' : 'low', coverage, enough, thresholds: thresholds(subject)
	};
}

/** ISO week key, e.g. "2027-W03" */
export function isoWeek(t: number) {
	const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
	const w1 = new Date(d.getFullYear(), 0, 4);
	const wk = 1 + Math.round(((d.getTime() - w1.getTime()) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
	return `${d.getFullYear()}-W${String(wk).padStart(2, '0')}`;
}

/** predictions for all three subjects; also saves this week's snapshot */
export function predict(playerId: string): Prediction[] {
	const R = ratings(playerId);
	const out = (['maths', 'reading', 'gps'] as SubjectId[]).map((s) => predictSubject(s, R, playerId));
	const week = isoWeek(now());
	const save = db.prepare(`INSERT INTO sats_predictions VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(player_id, week, subject) DO UPDATE SET lo=excluded.lo, mid=excluded.mid, hi=excluded.hi, coverage=excluded.coverage, at=excluded.at`);
	for (const p of out) if (p.enough && p.scaled.mid !== null) save.run(playerId, week, p.subject, p.scaled.lo, p.scaled.mid, p.scaled.hi, p.coverage, now());
	return out;
}

/** weekly snapshots for a trend line (scaled score per subject) */
export function predictionHistory(playerId: string) {
	return db.prepare(`SELECT week, subject, lo, mid, hi, coverage, at FROM sats_predictions WHERE player_id=? ORDER BY week`).all(playerId) as
		{ week: string; subject: SubjectId; lo: number; mid: number; hi: number; coverage: number; at: number }[];
}

// ---------------------------------------------------------------- heat map
const STRANDS: Record<string, string> = {
	N: 'Number & place value', C: 'Calculation', F: 'Fractions, decimals & %', R: 'Ratio & proportion', A: 'Algebra',
	M: 'Measurement', G: 'Shape', P: 'Position & direction', S: 'Statistics',
	G1: 'Word classes', G2: 'Sentence types', G3: 'Clauses & phrases', G4: 'Verbs & tense', G5: 'Punctuation', G6: 'Vocabulary', G7: 'Standard English'
};
const ORDER = ['N', 'C', 'F', 'R', 'A', 'M', 'G', 'P', 'S', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
const strandOf = (code: string) => (/^G\d/.test(code) ? code.match(/^G\d/)![0] : code.match(/^\d([A-Z])/)?.[1] ?? '?');
/** star band shown to kids and grown-ups: 0 = not tried, 1–5 */
export const band = (rating: number, n: number) => (n === 0 ? 0 : Math.max(1, Math.min(5, Math.round((rating - 850) / 100))));

export function heatmap(playerId: string) {
	const R = ratings(playerId);
	const names = new Map<string, string>([...ARITH.map((d) => [d.code, d.name] as [string, string]), ...GPS.map((d) => [d.code, d.name] as [string, string])]);
	const codes = new Set<string>([...names.keys(), ...profiles().maths.keys(), ...profiles().gps.keys()].filter((c) => /^(\d[A-Z]\d|G\d)/.test(c)));
	const groups = new Map<string, { strand: string; name: string; subject: 'maths' | 'gps'; tiles: { code: string; name: string; rating: number; n: number; band: number; weight: number }[] }>();
	for (const code of codes) {
		const s = strandOf(code);
		if (!STRANDS[s]) continue;
		const g = groups.get(s) ?? { strand: s, name: STRANDS[s], subject: s.startsWith('G') && /^G\d/.test(s) ? 'gps' as const : 'maths' as const, tiles: [] };
		const r = R.get(code);
		g.tiles.push({ code, name: names.get(code) ?? code, rating: Math.round(r?.rating ?? START), n: r?.n ?? 0, band: band(r?.rating ?? START, r?.n ?? 0), weight: Math.round(domainWeight(code) * 10) / 10 });
		groups.set(s, g);
	}
	return ORDER.filter((s) => groups.has(s)).map((s) => { const g = groups.get(s)!; g.tiles.sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true })); return g; });
}

// ---------------------------------------------------------------- weekly summary
type Ans = { domains: string; marks: number; max: number; ms: number; at: number; diff: number };
/** replay her answers through the same Elo model, to see how each topic's rating moved this week */
function ratingMoves(playerId: string, since: number) {
	if (!hasTable('sats_answers')) return new Map<string, { before: number; after: number }>();
	const rows = db.prepare(`SELECT a.domains, a.marks, a.max, a.ms, a.at, a.idx, s.qs FROM sats_answers a JOIN sats_sessions s ON s.id=a.session_id WHERE a.player_id=? AND a.review=0 ORDER BY a.at`).all(playerId) as (Omit<Ans, 'diff'> & { idx: number; qs: string })[];
	const qsCache = new Map<string, { difficulty: number }[]>();
	const r = new Map<string, { rating: number; n: number; atStart?: number }>();
	for (const row of rows) {
		let qs = qsCache.get(row.qs); if (!qs) { qs = JSON.parse(row.qs) as { difficulty: number }[]; qsCache.set(row.qs, qs); }
		const D = 820 + (qs[row.idx]?.difficulty ?? 0.5) * 560;
		for (const d of JSON.parse(row.domains) as string[]) {
			const x = r.get(d) ?? { rating: START, n: 0 };
			if (row.at >= since && x.atStart === undefined) x.atStart = x.rating;
			const e = 1 / (1 + 10 ** ((D - x.rating) / 400));
			x.rating += (x.n < 5 ? 48 : 24) * (row.marks / Math.max(1, row.max) - e); x.n++;
			r.set(d, x);
		}
	}
	return new Map([...r].filter(([, x]) => x.atStart !== undefined).map(([d, x]) => [d, { before: x.atStart!, after: x.rating }]));
}

export function weekly(household: string) {
	const since = now() - 7 * 864e5;
	const names = new Map<string, string>([...ARITH.map((d) => [d.code, d.name] as [string, string]), ...GPS.map((d) => [d.code, d.name] as [string, string])]);
	return getPlayers(household).map((p) => {
		const a = hasTable('sats_answers')
			? db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(ms),0) ms, COALESCE(SUM(marks),0) marks, COALESCE(SUM(max),0) max FROM sats_answers WHERE player_id=? AND at >= ?`).get(p.id, since) as { n: number; ms: number; marks: number; max: number }
			: { n: 0, ms: 0, marks: 0, max: 0 };
		const maze = hasTable('room_runs')
			? (db.prepare(`SELECT COALESCE(SUM(MIN(COALESCE(ended_at, started_at), started_at + 300000) - started_at), 0) ms, COUNT(*) rooms FROM room_runs WHERE player_id=? AND started_at >= ? AND outcome IS NOT NULL`).get(p.id, since) as { ms: number; rooms: number })
			: { ms: 0, rooms: 0 };
		const moves = [...ratingMoves(p.id, since)].map(([code, m]) => ({ code, name: names.get(code) ?? code, change: Math.round(m.after - m.before) }));
		const improved = moves.filter((m) => m.change > 0).sort((x, y) => y.change - x.change).slice(0, 3);
		// to work on together: high-weight topics with the weakest ratings (tried or not)
		const R = ratings(p.id);
		const together = p.year === 6
			? [...names.keys()].map((code) => { const r = R.get(code); return { code, name: names.get(code)!, weight: domainWeight(code), rating: r?.rating ?? START, n: r?.n ?? 0 }; })
				.filter((t) => t.weight > 0).sort((x, y) => y.weight * (1 - pRight(y.rating, [0.5])) - x.weight * (1 - pRight(x.rating, [0.5]))).slice(0, 3)
			: [];
		return {
			id: p.id, name: p.name, colour: p.colour, year: p.year,
			minutes: Math.round((a.ms + maze.ms) / 60000), satsMinutes: Math.round(a.ms / 60000), mazeRooms: maze.rooms,
			questions: a.n, accuracy: a.max ? a.marks / a.max : null, improved, together
		};
	});
}

/** kid-friendly "on track for 100+?" from the predicted scaled scores (subjects with enough practice only) */
export function onTrack(playerId: string) {
	const ready = predict(playerId).filter((x) => x.enough && x.scaled.mid !== null);
	return ready.length ? { yes: ready.every((x) => (x.scaled.mid ?? 0) >= 100), subjects: ready.map((x) => ({ name: x.subject === 'gps' ? 'Grammar' : x.name, ok: (x.scaled.mid ?? 0) >= 100 })) } : null;
}
