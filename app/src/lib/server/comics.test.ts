import { beforeAll, describe, expect, it } from 'vitest';
import { rmSync } from 'node:fs';

const DB = 'data/comics-unit.db';
let C: typeof import('./comics.ts');
let D: typeof import('./db.ts');
let S: typeof import('./sats.ts');
beforeAll(async () => {
	for (const s of ['', '-wal', '-shm']) rmSync(DB + s, { force: true });
	process.env.SPELLING_DB = DB;
	delete process.env.ANTHROPIC_FOUNDRY_API_KEY; // library strips only
	D = await import('./db.ts');
	S = await import('./sats.ts');
	C = await import('./comics.ts');
});

function session(playerId: string, mode: string, ended: boolean, score: number, max: number, answers: string[][]) {
	const id = Number(D.db.prepare(`INSERT INTO sats_sessions (player_id, mode, label, qs, started_at, ended_at, score, max) VALUES (?,?,?,?,?,?,?,?)`)
		.run(playerId, mode, 'x', JSON.stringify(answers.map(() => ({}))), Date.now(), ended ? Date.now() : null, score, max).lastInsertRowid);
	answers.forEach((d, i) => D.db.prepare(`INSERT INTO sats_answers VALUES (?,?,?,?,?,?,?,?,?,0,1000,?)`).run(id, i, playerId, `q${i}`, JSON.stringify(d), '""', 1, 1, 1, Date.now()));
	return id;
}

describe('comic storage', () => {
	it('makes one strip per finished daily dash, keeps it, and lists newest first', async () => {
		const pip = D.getPlayer('pip')!;
		const [a, b] = S.TOPICS().map((t) => t.code);
		const id = session('pip', 'daily', true, 9, 10, [[a], [b], [a]]);
		const first = await C.stripForSession(id, pip);
		expect(first?.strip.panels).toHaveLength(3);
		expect(first?.strip.name).toBe(pip.name);
		const again = await C.stripForSession(id, pip);
		expect(again?.id).toBe(first?.id);
		expect(JSON.stringify(again?.strip)).toBe(JSON.stringify(first?.strip));
		const id2 = session('pip', 'daily', true, 1, 10, [[a]]);
		await C.stripForSession(id2, pip);
		expect(C.listStrips('pip').map((s) => s.sessionId)).toEqual([id2, id]);
	});
	it('refuses unfinished, non-daily and other players’ sessions', async () => {
		const pip = D.getPlayer('pip')!;
		const other = D.getPlayers().find((p) => p.id !== 'pip')!;
		expect(await C.stripForSession(session('pip', 'daily', false, 0, 0, []), pip)).toBeNull();
		expect(await C.stripForSession(session('pip', 'sprint', true, 5, 5, []), pip)).toBeNull();
		const mine = session('pip', 'daily', true, 5, 5, []);
		expect(await C.stripForSession(mine, other)).toBeNull();
		await C.stripForSession(mine, pip);
		expect(await C.stripForSession(mine, other)).toBeNull();
		expect(await C.stripForSession(999999, pip)).toBeNull();
	});
});
