import { beforeAll, describe, expect, it, vi } from 'vitest';
import { rmSync } from 'node:fs';

const DB = 'data/remove-unit.db';
let D: typeof import('./db.ts');
beforeAll(async () => {
	for (const s of ['', '-wal', '-shm']) rmSync(DB + s, { force: true });
	process.env.SPELLING_DB = DB;
	D = await import('./db.ts');
	await import('./sats.ts'); // creates the SATs tables
});

describe('removePlayer', () => {
	it('wipes everything of theirs, so a new sign-up with the same name starts fresh', () => {
		const id = D.createPlayer({ name: 'Zed', year: 6, colour: '#f00', pin: [1, 2, 3, 4] });
		const sid = D.db.prepare(`INSERT INTO sats_sessions (player_id, mode, label, qs, started_at) VALUES (?,?,?,?,?)`).run(id, 'daily', 'x', '[]', Date.now()).lastInsertRowid;
		D.db.prepare(`INSERT INTO sats_answers VALUES (?,?,?,?,?,?,?,?,?,0,1000,?)`).run(sid, 0, id, 'q0', '[]', '""', 1, 1, 1, Date.now());
		D.db.prepare(`INSERT INTO sats_bosses (session_id, player_id, villain, hits, won, at) VALUES (?,?,?,?,?,?)`).run(sid, id, 'bandit', 3, 1, Date.now());
		D.removePlayer(id);
		for (const t of ['players', 'sats_sessions', 'sats_answers', 'sats_bosses'])
			expect(D.db.prepare(`SELECT count(*) n FROM ${t} WHERE ${t === 'players' ? 'id' : 'player_id'}=?`).get(id)).toEqual({ n: 0 });
		expect(D.createPlayer({ name: 'Zed', year: 6, colour: '#f00', pin: [1, 2, 3, 4] })).toBe(id);
		expect(D.db.prepare(`SELECT count(*) n FROM sats_sessions WHERE player_id=?`).get(id)).toEqual({ n: 0 });
	});
	it('leaves other players alone', () => {
		const before = D.getPlayer('pip');
		D.removePlayer('nobody');
		expect(D.getPlayer('pip')).toEqual(before);
	});
});

describe('renamePlayer', () => {
	it('lets you change your name (or just its capitals) but not take someone else’s', () => {
		const id = D.createPlayer({ name: 'Ann', year: 6, colour: '#f00', pin: [1, 2, 3, 4] });
		D.createPlayer({ name: 'Bea', year: 6, colour: '#f00', pin: [1, 2, 3, 4] });
		expect(D.renamePlayer(id, 'ANN')).toEqual({ ok: true, name: 'ANN' });
		expect(D.renamePlayer(id, '  Annie   May ')).toEqual({ ok: true, name: 'Annie May' });
		expect(D.renamePlayer(id, 'bea').ok).toBe(false);
		expect(D.renamePlayer(id, 'x').ok).toBe(false);
		expect(D.renamePlayer(id, 'Poopy').ok).toBe(false);
		expect(D.getPlayer(id)!.name).toBe('Annie May');
	});
});

describe('nameProblem', () => {
	it('allows real names that happen to contain a silly word', () => {
		for (const n of ['Elodie', 'Killian', 'Peacock', 'Dickens', 'Essex', 'Hattie', 'Bumble', 'Diego', 'Weeks', 'Sasha'])
			expect(D.nameProblem(n), n).not.toBe('Hmm, pick a different name.');
	});
	it('still blocks rude names', () => {
		for (const n of ['Poopy', 'Poo Head', 'Fart Face', 'Stupid', 'Mr Bum', 'Fuckface', 'Dumb'])
			expect(D.nameProblem(n), n).toBe('Hmm, pick a different name.');
	});
});

describe('restart', () => {
	it('does not bring removed demo players back', async () => {
		D.removePlayer('pip');
		vi.resetModules();
		const again = await import('./db.ts'); // what happens when the app starts up again
		expect(again.getPlayer('pip')).toBeFalsy();
		expect(again.getPlayer('elodie')).toBeTruthy();
	});
});
