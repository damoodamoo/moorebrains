// Shared storage for every Moorebrains game: the database, the players, their avatars,
// and the points economy (a ledger of what each game paid out, minus what was spent in the Style Studio).
// Game-specific tables live in their own modules (spelling.ts for the Spelling Maze).
import Database from 'better-sqlite3';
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
if (!(db.prepare(`PRAGMA table_info(players)`).all() as { name: string }[]).some((c) => c.name === 'look'))
	db.exec(`ALTER TABLE players ADD COLUMN look TEXT`);

// ---- seed / sync ----
const seedPlayer = db.prepare(`INSERT OR IGNORE INTO players (id,name,year,avatar,colour,lists,input,crystal_at) VALUES (@id,@name,@year,@avatar,@colour,@lists,@input,@crystal_at)`);
seedPlayer.run({ id: 'pip', name: 'Pip', year: 6, avatar: '🦊', colour: '#338ced', lists: '["y56","y34","ks2","custom-pip"]', input: 'type', crystal_at: 8 });
seedPlayer.run({ id: 'elodie', name: 'Elodie', year: 2, avatar: '🦄', colour: '#e24d8b', lists: '["y2","y1","custom-elodie"]', input: 'tiles', crystal_at: 7 });
// colours validated for colour-blind separation on the chart surface; custom (parent-added) lists
db.prepare(`UPDATE players SET colour='#338ced', lists='["y56","y34","ks2","custom-pip"]' WHERE id='pip'`).run();
db.prepare(`UPDATE players SET colour='#e24d8b', lists='["y2","y1","custom-elodie"]' WHERE id='elodie'`).run();


export type Player = {
	id: string; name: string; year: number; avatar: string; colour: string;
	lists: ListId[]; input: 'type' | 'tiles'; crystal_at: number;
};
export type GameId = 'maze' | 'sats';
export const now = () => Date.now();

// ---- players ----
export function getPlayers(): (Player & { look: Look; points: number })[] {
	const rows = db.prepare(`SELECT * FROM players ORDER BY year DESC`).all() as (Omit<Player, 'lists'> & { lists: string; look: string | null })[];
	return rows.map((r) => ({ ...r, lists: JSON.parse(r.lists) as ListId[], look: normaliseLook(r.look ? JSON.parse(r.look) : null, r.id), points: wallet(r.id).balance }));
}
export function getPlayer(id: string) {
	return getPlayers().find((p) => p.id === id);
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
