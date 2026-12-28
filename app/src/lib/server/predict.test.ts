import { describe, expect, it, beforeAll } from 'vitest';
import { rmSync } from 'node:fs';

const DB = 'data/predict-unit.db';
let P: typeof import('./predict.ts');
let D: typeof import('./db.ts');
beforeAll(async () => {
	for (const s of ['', '-wal', '-shm']) rmSync(DB + s, { force: true });
	process.env.SPELLING_DB = DB;
	D = await import('./db.ts');
	await import('./spelling.ts'); // creates the Maze tables (spelling progress)
	P = await import('./predict.ts');
	D.db.exec(`CREATE TABLE IF NOT EXISTS sats_mastery (player_id TEXT NOT NULL, domain TEXT NOT NULL, rating REAL NOT NULL, n INTEGER NOT NULL, last_at INTEGER NOT NULL, PRIMARY KEY (player_id, domain))`);
});

describe('scaled scores', () => {
	it('uses the official tables', () => {
		const t = P.thresholds('maths');
		expect(t.expected).toBeGreaterThan(45); expect(t.expected).toBeLessThan(65);
		expect(P.toScaled('maths', t.expected!)).toBe(100);
		expect(P.toScaled('reading', 50)).toBe(120);
		expect(P.toScaled('gps', 0)).toBe(80);
	});
});

describe('predictions', () => {
	it('is cautious with no evidence', () => {
		const ps = P.predict('pip');
		for (const p of ps) { expect(p.confidence).toBe('low'); expect(p.raw.lo).toBeLessThanOrEqual(p.raw.mid); expect(p.raw.mid).toBeLessThanOrEqual(p.raw.hi); }
		expect(ps.find((p) => p.subject === 'reading')!.enough).toBe(false);
	});
	it('predicts greater depth when every topic is strong', () => {
		const codes = P.heatmap('pip').flatMap((g) => g.tiles.map((t) => t.code));
		const ins = D.db.prepare(`INSERT OR REPLACE INTO sats_mastery VALUES ('pip', ?, 1650, 20, ?)`);
		for (const c of codes) ins.run(c, Date.now());
		const maths = P.predict('pip').find((p) => p.subject === 'maths')!;
		expect(maths.confidence).toBe('high');
		expect(maths.scaled.mid!).toBeGreaterThanOrEqual(110);
		expect(P.predictionHistory('pip').some((h) => h.subject === 'maths')).toBe(true);
		expect(P.heatmap('pip').every((g) => g.tiles.every((t) => t.band === 5))).toBe(true);
	});
	it('summarises the week', () => {
		const w = P.weekly('moore');
		expect(w.map((x) => x.id).sort()).toEqual(['elodie', 'pip']);
		expect(w.find((x) => x.id === 'pip')!.together.length).toBe(3);
	});
	it('names ISO weeks', () => {
		expect(P.isoWeek(new Date('2027-01-04T12:00').getTime())).toBe('2027-W01');
		expect(P.isoWeek(new Date('2026-12-28T12:00').getTime())).toBe('2026-W53');
	});
});
