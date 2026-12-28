// Reward comic strips: one per finished Daily Dash, kept in "My comics".
// The Strip JSON holds the child's look as it was that day, so old strips keep their old outfit.
import { makeStrip, type StripInput } from '#lib/comic/strip.ts';
import type { Strip } from '#lib/comic/types.ts';
import { db, now } from './db.ts';
import { TOPICS } from './sats.ts';
import { aiStrip } from './comic-ai.ts';

db.exec(`
CREATE TABLE IF NOT EXISTS comic_strips (
  id INTEGER PRIMARY KEY, player_id TEXT NOT NULL REFERENCES players(id), session_id INTEGER UNIQUE,
  strip TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comic_strips_player ON comic_strips(player_id, created_at);
`);

export type SavedStrip = { id: number; sessionId: number | null; strip: Strip; createdAt: number };
type Row = { id: number; player_id: string; session_id: number | null; strip: string; created_at: number };
const toSaved = (r: Row): SavedStrip => ({ id: r.id, sessionId: r.session_id, strip: JSON.parse(r.strip) as Strip, createdAt: r.created_at });

export function saveStrip(playerId: string, strip: Strip, sessionId: number | null = null): SavedStrip {
	const at = now();
	const id = Number(db.prepare(`INSERT INTO comic_strips (player_id, session_id, strip, created_at) VALUES (?,?,?,?) ON CONFLICT(session_id) DO NOTHING`)
		.run(playerId, sessionId, JSON.stringify(strip), at).lastInsertRowid);
	const row = sessionId != null ? (db.prepare(`SELECT * FROM comic_strips WHERE session_id=?`).get(sessionId) as Row) : (db.prepare(`SELECT * FROM comic_strips WHERE id=?`).get(id) as Row);
	return toSaved(row);
}

/** newest first */
export function listStrips(playerId: string, limit = 200): SavedStrip[] {
	return (db.prepare(`SELECT * FROM comic_strips WHERE player_id=? ORDER BY created_at DESC, id DESC LIMIT ?`).all(playerId, limit) as Row[]).map(toSaved);
}

/** same rule as the Daily Dash mission stars in sats.ts: ★ finish it (80%+ answered), ★★ 60%+, ★★★ 85%+ */
const stars = (score: number, max: number, answered: number, total: number) =>
	answered < Math.ceil(total * 0.8) ? 0 : score / Math.max(1, max) >= 0.85 ? 3 : score / Math.max(1, max) >= 0.6 ? 2 : 1;

type Who = { id: string; name: string; colour: string; look: StripInput['look'] };
const colourOk = (c: string) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#ff3b3b');

/**
 * The reward strip for a finished Daily Dash: the one already made, or a new one (Claude-written when configured,
 * otherwise from the joke library, seeded by the session so it is the same every time). null if the session
 * isn't this player's finished daily dash.
 */
export async function stripForSession(sessionId: number, player: Who): Promise<SavedStrip | null> {
	const have = db.prepare(`SELECT * FROM comic_strips WHERE session_id=?`).get(sessionId) as Row | undefined;
	if (have) return have.player_id === player.id ? toSaved(have) : null;
	const s = db.prepare(`SELECT player_id, mode, qs, ended_at, score, max FROM sats_sessions WHERE id=?`).get(sessionId) as { player_id: string; mode: string; qs: string; ended_at: number | null; score: number | null; max: number | null } | undefined;
	if (!s || s.player_id !== player.id || s.mode !== 'daily' || s.ended_at == null) return null;
	const rows = db.prepare(`SELECT domains, marks, max FROM sats_answers WHERE session_id=?`).all(sessionId) as { domains: string; marks: number; max: number }[];
	const names = new Map(TOPICS().map((t) => [t.code, t.name]));
	const topics = [...new Set(rows.flatMap((r) => JSON.parse(r.domains) as string[]))].map((c) => names.get(c) ?? '').filter(Boolean);
	const total = (JSON.parse(s.qs) as unknown[]).length;
	const input: StripInput = {
		look: player.look, name: player.name, colour: colourOk(player.colour), petId: player.look.pet ?? null, rideId: player.look.ride ?? null,
		topics, stars: stars(s.score ?? 0, s.max ?? 1, rows.length, total), seed: sessionId
	};
	const strip = (await aiStrip(input)) ?? makeStrip(input);
	return saveStrip(player.id, strip, sessionId);
}
