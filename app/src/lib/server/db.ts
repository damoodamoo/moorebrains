// Shared storage for every SATs Cats game: the database, the players, their avatars,
// and the points economy (a ledger of what each game paid out, minus what was spent in the Style Studio).
// Game-specific tables live in their own modules (spelling.ts for the Spelling Maze).
import Database from 'better-sqlite3';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { itemById, normaliseLook, type Look } from '#lib/avatar/catalog.ts';
import type { ListId } from '#lib/words/data.ts';

const PATH = process.env.SPELLING_DB ?? 'data/spelling.db';
mkdirSync(dirname(PATH), { recursive: true });
export const db = new Database(PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, year INTEGER NOT NULL, avatar TEXT NOT NULL,
  colour TEXT NOT NULL, lists TEXT NOT NULL, input TEXT NOT NULL, crystal_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS purchases (
  player_id TEXT NOT NULL REFERENCES players(id), item_id TEXT NOT NULL, price INTEGER NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (player_id, item_id)
);
CREATE TABLE IF NOT EXISTS earnings (
  player_id TEXT NOT NULL REFERENCES players(id), game TEXT NOT NULL, ref TEXT NOT NULL,
  points INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (player_id, game, ref)
);
`);
const cols = () => (db.prepare(`PRAGMA table_info(players)`).all() as { name: string }[]).map((c) => c.name);
for (const [col, def] of [['look', 'TEXT'], ['household', "TEXT NOT NULL DEFAULT 'moore'"], ['pin_hash', 'TEXT'], ['created_at', 'INTEGER'], ['thumb', 'TEXT']] as const)
	if (!cols().includes(col)) db.exec(`ALTER TABLE players ADD COLUMN ${col} ${def}`);
db.exec(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);

/** A per-install secret for signing cookies (generated once, kept in the database). */
export const SECRET: string = (() => {
	const row = db.prepare(`SELECT value FROM settings WHERE key='secret'`).get() as { value: string } | undefined;
	if (row) return row.value;
	const v = randomBytes(32).toString('hex');
	db.prepare(`INSERT INTO settings VALUES ('secret', ?)`).run(v);
	return v;
})();

// ---- seed ----
// a brand-new database (tests, a fresh local setup) starts with two demo players. Only then: on a real
// database, players who've been removed must stay removed, so a new sign-up with the same name starts fresh.
if (!db.prepare(`SELECT 1 FROM players LIMIT 1`).get()) {
	const seedPlayer = db.prepare(`INSERT INTO players (id,name,year,avatar,colour,lists,input,crystal_at) VALUES (@id,@name,@year,@avatar,@colour,@lists,@input,@crystal_at)`);
	seedPlayer.run({ id: 'pip', name: 'Pip', year: 6, avatar: '🦊', colour: '#338ced', lists: '["y56","y34","ks2","custom-pip"]', input: 'type', crystal_at: 8 });
	seedPlayer.run({ id: 'elodie', name: 'Elodie', year: 2, avatar: '🦄', colour: '#e24d8b', lists: '["y2","y1","custom-elodie"]', input: 'tiles', crystal_at: 7 });
}

export type Player = {
	id: string; name: string; year: number; avatar: string; colour: string;
	lists: ListId[]; input: 'type' | 'tiles'; crystal_at: number;
	/** players in the same household share Spelling Maze games and grown-up settings */
	household: string; hasPin: boolean; thumb: string | null;
};
export type GameId = 'maze' | 'sats';
export const now = () => Date.now();

// ---- players ----
type Row = Omit<Player, 'lists' | 'hasPin'> & { lists: string; look: string | null; pin_hash: string | null };
const toPlayer = ({ pin_hash, ...r }: Row) => ({ ...r, lists: JSON.parse(r.lists) as ListId[], hasPin: !!pin_hash, look: normaliseLook(r.look ? JSON.parse(r.look) : null, r.id), points: wallet(r.id).balance });
/** Everyone, or just one household. */
export function getPlayers(household?: string): (Player & { look: Look; points: number })[] {
	const rows = (household
		? db.prepare(`SELECT * FROM players WHERE household=? ORDER BY year DESC, name`).all(household)
		: db.prepare(`SELECT * FROM players ORDER BY year DESC, name`).all()) as Row[];
	return rows.map(toPlayer);
}
export function getPlayer(id: string) {
	const r = db.prepare(`SELECT * FROM players WHERE id=?`).get(id) as Row | undefined;
	return r ? toPlayer(r) : undefined;
}

// ---- accounts: nickname + picture password (no personal data) ----
/** The picture-password alphabet: a picture password is 4 of these, in order. */
export const PICS = ['🐶', '🐱', '🦊', '🐸', '🐙', '🦄', '🍕', '🍩', '⚽', '🚀', '🌈', '⭐'];
const hashPin = (pin: number[], salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(pin.join('-'), salt, 32).toString('hex')}`;
export function checkPin(playerId: string, pin: number[]) {
	const r = db.prepare(`SELECT pin_hash FROM players WHERE id=?`).get(playerId) as { pin_hash: string | null } | undefined;
	if (!r?.pin_hash) return false;
	const [salt, h] = r.pin_hash.split(':');
	const got = Buffer.from(hashPin(pin, salt).split(':')[1], 'hex'), want = Buffer.from(h, 'hex');
	return got.length === want.length && timingSafeEqual(got, want);
}
export function setPin(playerId: string, pin: number[]) {
	db.prepare(`UPDATE players SET pin_hash=? WHERE id=?`).run(hashPin(pin), playerId);
}
export const validPin = (pin: unknown): pin is number[] => Array.isArray(pin) && pin.length === 4 && pin.every((n) => Number.isInteger(n) && n >= 0 && n < PICS.length);

/** Word lists and Maze settings that suit each school year. */
const BY_YEAR: Record<number, { lists: ListId[]; input: 'type' | 'tiles'; crystal_at: number }> = {
	1: { lists: ['y1'], input: 'tiles', crystal_at: 6 }, 2: { lists: ['y2', 'y1'], input: 'tiles', crystal_at: 7 },
	3: { lists: ['y34', 'y2'], input: 'type', crystal_at: 7 }, 4: { lists: ['y34', 'y2'], input: 'type', crystal_at: 7 },
	5: { lists: ['y56', 'y34'], input: 'type', crystal_at: 8 }, 6: { lists: ['y56', 'y34', 'ks2'], input: 'type', crystal_at: 8 }
};
// really rude words are blocked anywhere in a name; milder ones only as a whole word (with a silly ending),
// so real names like Elodie, Killian, Peacock or Essex are fine
const RUDE = /(fuck|shit|cunt|bitch|nazi|wank|twat)/i;
const SILLY = /\b(poo|poop|wee|bum|butt|fart|sex|kill|die|dead|hate|stupid|idiot|dumb|crap|piss|dick|cock|willy)(s|y|ie|ies|er|head|face|hole)?\b/i;
const BAD = { test: (n: string) => RUDE.test(n) || SILLY.test(n) };
/** what's wrong with a name, if anything (`self` = the player renaming, who may keep or re-case their own) */
export function nameProblem(name: string, self?: string): string | null {
	const n = name.trim();
	if (n.length < 2 || n.length > 14) return 'Pick a name with 2 to 14 letters.';
	if (!/^[A-Za-z][A-Za-z '-]*$/.test(n)) return 'Just letters please (spaces and - are OK).';
	if (BAD.test(n)) return 'Hmm, pick a different name.';
	if (db.prepare(`SELECT 1 FROM players WHERE lower(name)=lower(?) AND id IS NOT ?`).get(n, self ?? null)) return 'Someone already has that name. Try adding a letter!';
	return null;
}
/** A player picks a new name (their id stays the same, so all their progress comes with them). */
export function renamePlayer(id: string, name: string): { ok: true; name: string } | { ok: false; reason: string } {
	const n = name.trim().replace(/\s+/g, ' ');
	const problem = nameProblem(n, id);
	if (problem) return { ok: false, reason: problem };
	db.prepare(`UPDATE players SET name=? WHERE id=?`).run(n, id);
	return { ok: true, name: n };
}
/** Sign up: every new player starts their own household. */
export function createPlayer(o: { name: string; year: number; colour: string; pin: number[] }) {
	const name = o.name.trim().replace(/\s+/g, ' ');
	let id = name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') || 'player';
	while (db.prepare(`SELECT 1 FROM players WHERE id=?`).get(id)) id = id.replace(/-\d+$/, '') + '-' + Math.floor(Math.random() * 900 + 100);
	const y = BY_YEAR[o.year] ?? BY_YEAR[6];
	db.prepare(`INSERT INTO players (id,name,year,avatar,colour,lists,input,crystal_at,household,pin_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
		.run(id, name, o.year, '⭐', o.colour, JSON.stringify([...y.lists, `custom-${id}`]), y.input, y.crystal_at, id, hashPin(o.pin), now());
	return id;
}
/** Remove a player and everything of theirs: every table with a player_id (points, shop, SATs runs,
 *  bosses, comics…), plus their household's maze games if nobody's left in it. Ids come from names,
 *  so anything left behind would be inherited by the next person to sign up with the same name.
 *  Foreign keys are on, so rows are deleted children-first (answers before sessions, and so on). */
export function removePlayer(id: string) {
	const tables = (db.prepare(`SELECT name FROM sqlite_master WHERE type='table'`).all() as { name: string }[]).map((r) => r.name);
	const parents = new Map(tables.map((t) => [t, (db.prepare(`SELECT "table" AS p FROM pragma_foreign_key_list(?)`).all(t) as { p: string }[]).map((r) => r.p)]));
	const hasPlayer = (t: string) => (db.prepare(`SELECT 1 FROM pragma_table_info(?) WHERE name='player_id'`).get(t) ? true : false);
	// children first: a table goes once nothing still waiting refers to it
	const order: string[] = [], waiting = new Set(tables);
	while (waiting.size) {
		const next = [...waiting].filter((t) => ![...waiting].some((o) => o !== t && parents.get(o)!.includes(t)));
		for (const t of next.length ? next : [...waiting]) { order.push(t); waiting.delete(t); }
	}
	db.transaction(() => {
		const household = (db.prepare(`SELECT household FROM players WHERE id=?`).get(id) as { household: string } | undefined)?.household;
		const maze = tables.includes('run_words') && tables.includes('room_runs') && tables.includes('games');
		if (maze) db.prepare(`DELETE FROM run_words WHERE run_id IN (SELECT id FROM room_runs WHERE player_id=?)`).run(id);
		for (const t of order) if (t !== 'players' && hasPlayer(t)) db.prepare(`DELETE FROM "${t}" WHERE player_id=?`).run(id);
		db.prepare(`DELETE FROM players WHERE id=?`).run(id);
		if (maze && household && !db.prepare(`SELECT 1 FROM players WHERE household=?`).get(household)) {
			db.prepare(`DELETE FROM run_words WHERE run_id IN (SELECT r.id FROM room_runs r JOIN games g ON g.id=r.game_id WHERE g.household=?)`).run(household);
			db.prepare(`DELETE FROM games WHERE household=?`).run(household);
		}
	})();
}
export function saveThumb(id: string, dataUrl: string) {
	if (/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) && dataUrl.length < 200_000) db.prepare(`UPDATE players SET thumb=? WHERE id=?`).run(dataUrl, id);
}

// ---- the leaderboard ----
export function board() {
	const week = now() - 7 * 864e5;
	const rows = db.prepare(`SELECT p.*,
	    COALESCE((SELECT SUM(points) FROM earnings e WHERE e.player_id=p.id AND e.at >= ?), 0) week,
	    COALESCE((SELECT SUM(points) FROM earnings e WHERE e.player_id=p.id), 0) total
	  FROM players p ORDER BY week DESC, total DESC, p.name`).all(week) as (Row & { week: number; total: number })[];
	// the look, so the board can draw each player's current head
	return rows.map((r) => ({ id: r.id, name: r.name, colour: r.colour, household: r.household, avatar: r.avatar, look: toPlayer(r).look, week: r.week, total: r.total }));
}

// ---- the points economy, shared by every game ----
/** Pay a player for something they did. `ref` makes it idempotent (one payout per room, per Dome, per dash…). */
export function earn(playerId: string, game: GameId, ref: string, points: number, at = now()) {
	db.prepare(`INSERT OR IGNORE INTO earnings VALUES (?,?,?,?,?)`).run(playerId, game, ref, Math.max(0, Math.round(points)), at);
}

export function wallet(playerId: string) {
	const byGame = Object.fromEntries((db.prepare(`SELECT game, SUM(points) n FROM earnings WHERE player_id=? GROUP BY game`).all(playerId) as { game: GameId; n: number }[]).map((r) => [r.game, r.n])) as Partial<Record<GameId, number>>;
	const bought = db.prepare(`SELECT item_id, price FROM purchases WHERE player_id=?`).all(playerId) as { item_id: string; price: number }[];
	const spent = bought.reduce((s, b) => s + b.price, 0);
	const earned = Object.values(byGame).reduce((a, b) => a + (b ?? 0), 0);
	return { earned, spent, balance: earned - spent, owned: bought.map((b) => b.item_id), byGame };
}

const owns = (playerId: string, itemId: string) => {
	const it = itemById(itemId);
	return !!it && (it.price === 0 && it.unlockAt === 0 || wallet(playerId).owned.includes(itemId));
};

export function buyItem(playerId: string, itemId: string): { ok: true } | { ok: false; reason: string } {
	const it = itemById(itemId);
	if (!it) return { ok: false, reason: 'No such item' };
	const w = wallet(playerId);
	if (w.owned.includes(itemId) || (it.price === 0 && it.unlockAt === 0)) return { ok: true };
	if (w.earned < it.unlockAt) return { ok: false, reason: `Unlocks at ${it.unlockAt} points` };
	if (w.balance < it.price) return { ok: false, reason: `You need ${it.price - w.balance} more points` };
	db.prepare(`INSERT INTO purchases VALUES (?,?,?,?)`).run(playerId, itemId, it.price, now());
	return { ok: true };
}

/** Save a look; anything not owned is swapped back to what they had. */
export function saveLook(playerId: string, look: Partial<Look>) {
	const current = getPlayers().find((p) => p.id === playerId)?.look;
	if (!current) return null;
	const want = normaliseLook(look, playerId);
	for (const k of Object.keys(want) as (keyof Look)[]) { const v = want[k]; if (v && !owns(playerId, v)) want[k] = current[k]; }
	db.prepare(`UPDATE players SET look=? WHERE id=?`).run(JSON.stringify(want), playerId);
	return want;
}
