// The Spelling Maze: words, Leitner progress, games of rooms, the Dome, and parents' pinned words.
// Shared players/economy live in db.ts; finished rooms and Domes are paid out into the shared ledger.
import { db, now, getPlayers, type Player } from './db.ts';
export type { Player } from './db.ts';
export { getPlayers, getPlayer } from './db.ts';
import { RULES, SEED_WORDS, type ListId } from '#lib/words/data.ts';
import {
	gapIndices, misspell, misspellings, nextBox, pickModes, selectWords, shuffle, SECURE_BOX, type Mode
} from '#lib/game/engine.ts';
import {
	DOME_MIN_SECONDS, DOME_SECONDS_PER_CRYSTAL, ROOM_SECONDS, ROOMS_PER_GAME, WORDS_PER_ROOM
} from '#lib/game/rooms.ts';

if (!(db.prepare(`PRAGMA table_info(games)`).all() as { name: string }[]).some((c) => c.name === 'household') && (db.prepare(`SELECT 1 FROM sqlite_master WHERE name='games'`).get()))
	db.exec(`ALTER TABLE games ADD COLUMN household TEXT NOT NULL DEFAULT 'moore'`);
db.exec(`
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY, word TEXT NOT NULL UNIQUE, list TEXT NOT NULL,
  tricky TEXT NOT NULL, sentence TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS progress (
  player_id TEXT NOT NULL REFERENCES players(id), word_id INTEGER NOT NULL REFERENCES words(id),
  box INTEGER NOT NULL DEFAULT 0, correct INTEGER NOT NULL DEFAULT 0, wrong INTEGER NOT NULL DEFAULT 0,
  last_seen INTEGER, PRIMARY KEY (player_id, word_id)
);
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY, started_at INTEGER NOT NULL, ended_at INTEGER,
  rooms_target INTEGER NOT NULL, dome_seconds INTEGER, dome_score INTEGER, household TEXT NOT NULL DEFAULT 'moore'
);
CREATE TABLE IF NOT EXISTS room_runs (
  id INTEGER PRIMARY KEY, game_id INTEGER NOT NULL REFERENCES games(id),
  player_id TEXT NOT NULL REFERENCES players(id), room_id TEXT NOT NULL,
  started_at INTEGER NOT NULL, ended_at INTEGER, solved INTEGER, outcome TEXT
);
CREATE TABLE IF NOT EXISTS run_words (
  run_id INTEGER NOT NULL REFERENCES room_runs(id), word_id INTEGER NOT NULL REFERENCES words(id),
  pos INTEGER NOT NULL, mode TEXT NOT NULL, PRIMARY KEY (run_id, word_id)
);
CREATE TABLE IF NOT EXISTS room_pins (
  player_id TEXT NOT NULL REFERENCES players(id), room_id TEXT NOT NULL,
  word_id INTEGER NOT NULL REFERENCES words(id), pos INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, room_id, word_id)
);
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL REFERENCES room_runs(id),
  player_id TEXT NOT NULL, word_id INTEGER NOT NULL REFERENCES words(id),
  typed TEXT NOT NULL, solved INTEGER NOT NULL, tries INTEGER NOT NULL, clues INTEGER NOT NULL, at INTEGER NOT NULL
);
`);
// which KS2 spelling rule a word practises (null for the statutory lists)
if (!(db.prepare(`PRAGMA table_info(words)`).all() as { name: string }[]).some((c) => c.name === 'rule'))
	db.exec(`ALTER TABLE words ADD COLUMN rule TEXT`);

const upsertWord = db.prepare(`
  INSERT INTO words (word, list, tricky, sentence, rule) VALUES (@word, @list, @tricky, @sentence, @rule)
  ON CONFLICT(word) DO UPDATE SET list=excluded.list, tricky=excluded.tricky, sentence=excluded.sentence, rule=excluded.rule`);
db.transaction(() => SEED_WORDS.forEach((w) => upsertWord.run({ ...w, rule: w.rule ?? null })))();

// ---- types ----
export type Challenge = {
	wordId: number; word: string; sentence: string; mode: Mode; gaps: number[]; box: number;
	options?: string[]; // choose: shuffled spellings, one correct
	letters?: string[]; // scramble: the word's letters, shuffled
	pinned?: boolean; // one of this week's words, set by a parent
};
export type Outcome = 'crystal' | 'escaped' | 'locked_in';
export type Run = { id: number; player_id: string; room_id: string; solved: number | null; outcome: Outcome | null; score: number };

const SCORE_SQL = `COALESCE((SELECT SUM(CASE WHEN a.solved=1 AND a.tries=1 AND a.clues=0 THEN 10 WHEN a.solved=1 THEN 5 ELSE 0 END) FROM attempts a WHERE a.run_id=r.id), 0)`;


// ---- players, with their spelling stats ----
export function spellingPlayers(household: string) {
	return getPlayers(household).map((p) => {
		const q = `FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=? WHERE w.list IN (${p.lists.map(() => '?').join(',')})`;
		const s = db.prepare(`SELECT COUNT(*) total, SUM(p.box >= ${SECURE_BOX}) secure, SUM(p.last_seen IS NOT NULL) seen ${q}`).get(p.id, ...p.lists) as { total: number; secure: number | null; seen: number | null };
		return { ...p, total: s.total, secure: s.secure ?? 0, seen: s.seen ?? 0 };
	});
}

/** Pay out every finished room (its score) and every finished Dome (the team score, to each player in it). Idempotent. */
export function syncEarnings() {
	db.exec(`
	  INSERT OR IGNORE INTO earnings (player_id, game, ref, points, at)
	    SELECT r.player_id, 'maze', 'run:' || r.id, ${SCORE_SQL}, COALESCE(r.ended_at, r.started_at) FROM room_runs r WHERE r.outcome IS NOT NULL;
	  INSERT OR IGNORE INTO earnings (player_id, game, ref, points, at)
	    SELECT DISTINCT r.player_id, 'maze', 'dome:' || g.id, g.dome_score, g.ended_at FROM games g JOIN room_runs r ON r.game_id=g.id WHERE g.dome_score IS NOT NULL;`);
}
syncEarnings();

// ---- games ----
export type Game = { id: number; household: string; started_at: number; rooms_target: number; runs: Run[]; crystals: number };

/**
 * Rooms that were started but never finished (tab closed, server restarted, child wandered off).
 * Untouched ones are discarded; ones with answers count as locked in, so the room still registers.
 */
function closeOpenRuns(where: string, ...args: unknown[]) {
	const open = db.prepare(`SELECT id, started_at FROM room_runs WHERE outcome IS NULL AND ${where}`).all(...args) as { id: number; started_at: number }[];
	for (const r of open) {
		const n = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(solved),0) solved FROM attempts WHERE run_id=?`).get(r.id) as { n: number; solved: number };
		if (n.n === 0) {
			db.prepare(`DELETE FROM run_words WHERE run_id=?`).run(r.id);
			db.prepare(`DELETE FROM room_runs WHERE id=?`).run(r.id);
		} else {
			db.prepare(`UPDATE room_runs SET outcome='locked_in', solved=?, ended_at=? WHERE id=?`).run(n.solved, r.started_at + ROOM_SECONDS * 1000, r.id);
		}
	}
	if (open.length) syncEarnings();
}

/** The household's game in progress (each household plays its own Maze). */
export function currentGame(household: string): Game | null {
	const g = db.prepare(`SELECT * FROM games WHERE ended_at IS NULL AND household=? ORDER BY id DESC LIMIT 1`).get(household) as Omit<Game, 'runs' | 'crystals'> | undefined;
	if (!g) return null;
	closeOpenRuns(`game_id=? AND started_at < ?`, g.id, now() - (ROOM_SECONDS + 90) * 1000);
	const runs = db.prepare(`SELECT r.id, r.player_id, r.room_id, r.solved, r.outcome, ${SCORE_SQL} score FROM room_runs r WHERE r.game_id=? AND r.outcome IS NOT NULL ORDER BY r.id`).all(g.id) as Run[];
	return { ...g, runs, crystals: runs.filter((r) => r.outcome === 'crystal').length };
}

export function newGame(household: string): number {
	db.prepare(`UPDATE games SET ended_at=? WHERE ended_at IS NULL AND household=?`).run(now(), household);
	return Number(db.prepare(`INSERT INTO games (started_at, rooms_target, household) VALUES (?, ?, ?)`).run(now(), ROOMS_PER_GAME, household).lastInsertRowid);
}

// ---- rooms ----
export function startRun(gameId: number, player: Player, roomId: string): { runId: number; challenges: Challenge[] } {
	const lists = player.lists;
	const cands = db.prepare(`
    SELECT w.id, p.box, p.last_seen lastSeen, COALESCE(p.wrong,0) wrong
    FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=?
    WHERE w.list IN (${lists.map(() => '?').join(',')})`).all(player.id, ...lists) as
		{ id: number; box: number | null; lastSeen: number | null; wrong: number }[];
	const used = new Set((db.prepare(`
    SELECT rw.word_id FROM run_words rw JOIN room_runs r ON r.id=rw.run_id
    WHERE r.game_id=? AND r.player_id=?`).all(gameId, player.id) as { word_id: number }[]).map((r) => r.word_id));
	// a parent's pinned words for this room come first, then the normal picks
	const pinned = (db.prepare(`SELECT word_id FROM room_pins WHERE player_id=? AND room_id=? ORDER BY pos`).all(player.id, roomId) as { word_id: number }[])
		.map((r) => r.word_id).slice(0, WORDS_PER_ROOM);
	const need = WORDS_PER_ROOM - pinned.length;
	const skip = new Set([...used, ...pinned]);
	let picks = selectWords(cands, need, skip);
	if (picks.length < need) picks = selectWords(cands, need, new Set(pinned)); // list exhausted this game
	const ids = shuffle([...pinned, ...picks]);
	const pinnedSet = new Set(pinned);

	// any half-finished room for this player in this game is closed off first
	closeOpenRuns(`game_id=? AND player_id=?`, gameId, player.id);

	const runId = Number(db.prepare(`INSERT INTO room_runs (game_id, player_id, room_id, started_at) VALUES (?,?,?,?)`).run(gameId, player.id, roomId, now()).lastInsertRowid);
	const getWord = db.prepare(`SELECT w.id, w.word, w.tricky, w.sentence, COALESCE(p.box,0) box FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=? WHERE w.id=?`);
	const insRW = db.prepare(`INSERT INTO run_words VALUES (?,?,?,?)`);
	const rows = ids.map((id) => getWord.get(player.id, id) as { id: number; word: string; tricky: string; sentence: string; box: number });
	const modes = pickModes(rows.map((w) => w.box), player.year >= 5);
	const real = realWords();
	const challenges: Challenge[] = rows.map((w, pos) => {
		const mode = modes[pos];
		insRW.run(runId, w.id, pos, mode);
		const all = [...w.word].map((_, i) => i);
		const c: Challenge = {
			wordId: w.id, word: w.word, sentence: w.sentence, mode, box: w.box, pinned: pinnedSet.has(w.id),
			gaps: mode === 'gaps' ? gapIndices(w.word, w.tricky) : all
		};
		if (mode === 'choose') c.options = shuffle([w.word, ...misspellings(w.word, player.year >= 5 ? 4 : 2, real)]);
		if (mode === 'scramble') {
			let l = shuffle([...w.word]);
			for (let k = 0; k < 5 && l.join('') === w.word; k++) l = shuffle([...w.word]);
			c.letters = l;
		}
		return c;
	});
	return { runId, challenges };
}

export function recordAttempt(a: { runId: number; playerId: string; wordId: number; typed: string; solved: boolean; tries: number; clues: number }) {
	db.transaction(() => {
		db.prepare(`INSERT INTO attempts (run_id, player_id, word_id, typed, solved, tries, clues, at) VALUES (?,?,?,?,?,?,?,?)`)
			.run(a.runId, a.playerId, a.wordId, a.typed, a.solved ? 1 : 0, a.tries, a.clues, now());
		const p = db.prepare(`SELECT box FROM progress WHERE player_id=? AND word_id=?`).get(a.playerId, a.wordId) as { box: number } | undefined;
		const m = db.prepare(`SELECT mode FROM run_words WHERE run_id=? AND word_id=?`).get(a.runId, a.wordId) as { mode: Mode } | undefined;
		const box = nextBox(p?.box ?? 0, a, m?.mode ?? 'full');
		db.prepare(`
      INSERT INTO progress (player_id, word_id, box, correct, wrong, last_seen) VALUES (?,?,?,?,?,?)
      ON CONFLICT(player_id, word_id) DO UPDATE SET box=excluded.box, correct=correct+excluded.correct,
        wrong=wrong+excluded.wrong, last_seen=excluded.last_seen`)
			.run(a.playerId, a.wordId, box, a.solved ? 1 : 0, a.solved ? 0 : 1, now());
	})();
}

export function finishRun(runId: number, solved: number, escaped: boolean): Outcome {
	const run = db.prepare(`SELECT r.player_id, p.crystal_at FROM room_runs r JOIN players p ON p.id=r.player_id WHERE r.id=?`).get(runId) as { player_id: string; crystal_at: number };
	const outcome: Outcome = !escaped ? 'locked_in' : solved >= run.crystal_at ? 'crystal' : 'escaped';
	db.prepare(`UPDATE room_runs SET ended_at=?, solved=?, outcome=? WHERE id=?`).run(now(), solved, outcome, runId);
	syncEarnings();
	return outcome;
}

const realWords = () => new Set((db.prepare(`SELECT word FROM words`).all() as { word: string }[]).map((r) => r.word));

// ---- dome ----
export type DomeWord = { word: string; wrong: string[]; who: string };

export function domeSetup(game: Game): { seconds: number; words: DomeWord[]; best: number } {
	const seconds = Math.max(DOME_MIN_SECONDS, game.crystals * DOME_SECONDS_PER_CRYSTAL);
	const real = realWords();
	let rows = db.prepare(`
    SELECT DISTINCT w.word, r.player_id who FROM run_words rw JOIN room_runs r ON r.id=rw.run_id
    JOIN words w ON w.id=rw.word_id WHERE r.game_id=?`).all(game.id) as { word: string; who: string }[];
	if (rows.length < 30) {
		const extra = shuffle(getPlayers(game.household).flatMap((p) =>
			(db.prepare(`SELECT word FROM words WHERE list IN (${p.lists.map(() => '?').join(',')})`).all(...p.lists) as { word: string }[])
				.map((w) => ({ word: w.word, who: p.id }))));
		rows = [...rows, ...extra.slice(0, 30 - rows.length)];
	}
	const best = (db.prepare(`SELECT MAX(dome_score) best FROM games WHERE household=?`).get(game.household) as { best: number | null }).best ?? 0;
	return {
		seconds, best,
		words: rows.map((r) => ({ ...r, wrong: [...new Set([misspell(r.word, real), misspell(r.word, real), misspell(r.word, real)])] }))
	};
}

export function finishGame(gameId: number, seconds: number, score: number) {
	db.prepare(`UPDATE games SET ended_at=?, dome_seconds=?, dome_score=? WHERE id=?`).run(now(), seconds, score, gameId);
	syncEarnings();
}

// ---- progress report ----
export function report(household: string) {
	return spellingPlayers(household).map((p) => {
		const lists = p.lists.map((l) => '?').join(',');
		const boxes = db.prepare(`
      SELECT COALESCE(p.box, -1) box, COUNT(*) n FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=?
      WHERE w.list IN (${lists}) GROUP BY COALESCE(p.box, -1)`).all(p.id, ...p.lists) as { box: number; n: number }[];
		const tricky = db.prepare(`
      SELECT w.word, p.box, p.correct, p.wrong FROM progress p JOIN words w ON w.id=p.word_id
      WHERE p.player_id=? AND p.wrong > 0 ORDER BY p.box ASC, p.wrong DESC LIMIT 20`).all(p.id) as { word: string; box: number; correct: number; wrong: number }[];
		const recent = db.prepare(`
      SELECT w.word, a.typed, a.solved FROM attempts a JOIN words w ON w.id=a.word_id
      WHERE a.player_id=? AND a.solved=0 ORDER BY a.at DESC LIMIT 12`).all(p.id) as { word: string; typed: string; solved: number }[];
		// per spelling rule: how many words are secure, and how often they're right first time
		const rules = db.prepare(`
      SELECT w.rule, COUNT(*) total, SUM(p.box >= ${SECURE_BOX}) secure, SUM(p.last_seen IS NOT NULL) tried,
        (SELECT SUM(a.solved=1 AND a.tries=1 AND a.clues=0) FROM attempts a JOIN words w2 ON w2.id=a.word_id WHERE a.player_id=? AND w2.rule=w.rule) firsts,
        (SELECT COUNT(*) FROM attempts a JOIN words w2 ON w2.id=a.word_id WHERE a.player_id=? AND w2.rule=w.rule) attempts
      FROM words w LEFT JOIN progress p ON p.word_id=w.id AND p.player_id=?
      WHERE w.rule IS NOT NULL AND w.list IN (${lists}) GROUP BY w.rule`).all(p.id, p.id, p.id, ...p.lists) as
			{ rule: string; total: number; secure: number | null; tried: number | null; firsts: number | null; attempts: number }[];
		return { player: p, boxes, tricky, recent, rules: rules.map((r) => ({ ...r, name: RULES[r.rule] ?? r.rule, secure: r.secure ?? 0, tried: r.tried ?? 0, firsts: r.firsts ?? 0 })) };
	});
}

export function pastGames(household: string) {
	return db.prepare(`
    SELECT g.id, g.started_at, g.dome_score,
      (SELECT COUNT(*) FROM room_runs r WHERE r.game_id=g.id AND r.outcome='crystal') crystals,
      (SELECT COUNT(*) FROM room_runs r WHERE r.game_id=g.id AND r.outcome IS NOT NULL) rooms
    FROM games g WHERE g.ended_at IS NOT NULL AND g.household=? ORDER BY g.id DESC LIMIT 10`).all(household) as
		{ id: number; started_at: number; dome_score: number | null; crystals: number; rooms: number }[];
}

// ---- scores over time (for the chart) ----
export type RoomScore = { runId: number; playerId: string; roomId: string; at: number; score: number; first: number; solved: number; outcome: Outcome };

export function roomScores(household: string): RoomScore[] {
	closeOpenRuns(`started_at < ?`, now() - (ROOM_SECONDS + 90) * 1000);
	return db.prepare(`
    SELECT r.id runId, r.player_id playerId, r.room_id roomId, r.ended_at at, r.outcome,
      ${SCORE_SQL} score,
      (SELECT COUNT(*) FROM attempts a WHERE a.run_id=r.id AND a.solved=1 AND a.tries=1 AND a.clues=0) first,
      (SELECT COUNT(*) FROM attempts a WHERE a.run_id=r.id AND a.solved=1) solved
    FROM room_runs r JOIN games g ON g.id=r.game_id WHERE r.outcome IS NOT NULL AND g.household=? ORDER BY r.ended_at`).all(household) as RoomScore[];
}

export function domeScores(household: string): { at: number; score: number }[] {
	return db.prepare(`SELECT ended_at at, dome_score score FROM games WHERE dome_score IS NOT NULL AND household=? ORDER BY ended_at`).all(household) as { at: number; score: number }[];
}

// ---- parents: this week's words, pinned to a room ----
export type Pin = { playerId: string; roomId: string; words: string[]; createdAt: number };

export function listPins(household: string): Pin[] {
	const rows = db.prepare(`SELECT p.player_id playerId, p.room_id roomId, w.word, p.created_at createdAt FROM room_pins p JOIN words w ON w.id=p.word_id JOIN players pl ON pl.id=p.player_id WHERE pl.household=? ORDER BY p.player_id, p.room_id, p.pos`).all(household) as { playerId: string; roomId: string; word: string; createdAt: number }[];
	const by = new Map<string, Pin>();
	for (const r of rows) {
		const k = r.playerId + '|' + r.roomId;
		if (!by.has(k)) by.set(k, { playerId: r.playerId, roomId: r.roomId, words: [], createdAt: r.createdAt });
		by.get(k)!.words.push(r.word);
	}
	return [...by.values()];
}

/** Parse pasted text: one word per line (optionally "word | sentence"), or words separated by commas/spaces. */
export function parseWordList(text: string): { word: string; sentence?: string }[] {
	const out: { word: string; sentence?: string }[] = [];
	for (const line of text.split(/\r?\n/)) {
		const [head, sentence] = line.split('|');
		const words = head.split(/[,;\t]|\s+/).map((w) => w.trim().toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '')).filter((w) => /^[a-z][a-z'-]*$/.test(w));
		if (sentence?.trim() && words.length === 1) out.push({ word: words[0], sentence: sentence.trim() });
		else words.forEach((w) => out.push({ word: w }));
	}
	const seen = new Set<string>();
	return out.filter((w) => !seen.has(w.word) && seen.add(w.word));
}

export function setPins(playerId: string, roomId: string, text: string): { words: string[]; added: string[]; dropped: string[] } {
	const parsed = parseWordList(text);
	const keep = parsed.slice(0, WORDS_PER_ROOM), dropped = parsed.slice(WORDS_PER_ROOM).map((w) => w.word);
	const added: string[] = [];
	db.transaction(() => {
		db.prepare(`DELETE FROM room_pins WHERE player_id=? AND room_id=?`).run(playerId, roomId);
		keep.forEach((w, pos) => {
			let row = db.prepare(`SELECT id, list FROM words WHERE word=?`).get(w.word) as { id: number; list: string } | undefined;
			if (!row) {
				const sentence = w.sentence && new RegExp(`\\b${w.word}\\b`, 'i').test(w.sentence) ? w.sentence : `Can you spell the word ${w.word}?`;
				const id = Number(db.prepare(`INSERT INTO words (word, list, tricky, sentence) VALUES (?,?,?,?)`).run(w.word, `custom-${playerId}`, '', sentence).lastInsertRowid);
				row = { id, list: `custom-${playerId}` };
				added.push(w.word);
			} else if (w.sentence && row.list.startsWith('custom') && new RegExp(`\\b${w.word}\\b`, 'i').test(w.sentence)) {
				db.prepare(`UPDATE words SET sentence=? WHERE id=?`).run(w.sentence, row.id);
			}
			db.prepare(`INSERT INTO room_pins VALUES (?,?,?,?,?)`).run(playerId, roomId, row.id, pos, now());
		});
	})();
	return { words: keep.map((w) => w.word), added, dropped };
}

export function clearPins(playerId: string, roomId: string) {
	db.prepare(`DELETE FROM room_pins WHERE player_id=? AND room_id=?`).run(playerId, roomId);
}

/** Remove everything the Spelling Maze holds for a player (before deleting the account). */
export function forgetPlayer(id: string) {
	db.transaction(() => {
		const runs = (db.prepare(`SELECT id FROM room_runs WHERE player_id=?`).all(id) as { id: number }[]).map((r) => r.id);
		for (const r of runs) { db.prepare(`DELETE FROM attempts WHERE run_id=?`).run(r); db.prepare(`DELETE FROM run_words WHERE run_id=?`).run(r); }
		for (const t of ['attempts', 'room_runs', 'progress', 'room_pins']) db.prepare(`DELETE FROM ${t} WHERE player_id=?`).run(id);
	})();
}
