// Checks the SATs question bank built by scripts/sats/ingest.ts against the real papers' structure.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Item, ReadingText } from './types.ts';
import { checks, evaluate } from '../../../scripts/sats/expr.ts';

const DIR = resolve(import.meta.dirname, '../../../data/sats');
const load = (f: string): Item[] => JSON.parse(readFileSync(`${DIR}/${f}.json`, 'utf8'));
const built = existsSync(`${DIR}/arithmetic.json`);
const byYear = (items: Item[]) => Object.groupBy(items, (i) => i.year) as Record<string, Item[]>;
const marks = (items: Item[]) => items.reduce((s, i) => s + i.marks, 0);
const YEARS = ['2016-sample', '2016', '2017', '2018', '2019', '2022', '2023', '2024', '2025', '2026'];

describe.skipIf(!built)('SATs question bank', () => {
	it('arithmetic: 10 papers, each 36 questions worth 40 marks, every answer recomputes exactly', () => {
		const ys = byYear(load('arithmetic'));
		expect(Object.keys(ys).sort()).toEqual([...YEARS].sort());
		for (const [y, items] of Object.entries(ys)) {
			expect(items.length, y).toBe(36);
			expect(marks(items), y).toBe(40);
			for (const i of items) {
				expect(i.domains.length, i.id).toBeGreaterThan(0);
				expect(i.answer.exact?.length, i.id).toBeGreaterThan(0);
				const ok = i.answer.exact!.some((e) => checks(i.stem, evaluate(e.replace('/', '÷'))));
				expect(ok, `${i.id}: ${i.stem} → ${i.answer.values.join(' | ')}`).toBe(true);
			}
		}
	});

	it('reasoning: papers 2 and 3 are worth 35 marks each, every year', () => {
		for (const [y, items] of Object.entries(byYear(load('reasoning')))) {
			for (const p of ['reasoning2', 'reasoning3']) expect(marks(items.filter((i) => i.paper === p)), `${y} ${p}`).toBe(35);
			expect(items.filter((i) => !i.domains.length).length, `${y} items without a content domain`).toBeLessThanOrEqual(1);
		}
	});

	it('GPS paper 1: 50 marks a year, G-codes and answers on (almost) everything', () => {
		const all = load('gps');
		for (const [y, items] of Object.entries(byYear(all))) {
			expect(marks(items), y).toBe(50);
			expect(items.length, y).toBeGreaterThanOrEqual(46);
		}
		expect(all.filter((i) => !i.domains.length).length).toBe(0);
		expect(all.filter((i) => !i.answer.values.length).length).toBeLessThanOrEqual(5);
		// tick questions should name one of their options as the answer
		const ticks = all.filter((i) => i.kind === 'tick' && i.options?.length && !i.answer.values.some((v) => v.includes('→')));
		const matched = ticks.filter((i) => i.answer.values.every((v) => i.options!.includes(v) || v.startsWith('after ')));
		expect(matched.length / ticks.length).toBeGreaterThan(0.9);
	});

	it('spelling: 20 words a year, each with its sentence', () => {
		for (const [y, items] of Object.entries(byYear(load('spelling')))) {
			expect(items.length, y).toBe(20);
			for (const i of items) expect(i.stem.includes('______'), i.id).toBe(true);
		}
	});

	it('reading: 50 marks a year, three texts, every question linked to a text', () => {
		const all = load('reading');
		const texts: ReadingText[] = readdirSync(`${DIR}/texts`).map((f) => JSON.parse(readFileSync(`${DIR}/texts/${f}`, 'utf8')));
		expect(texts.length).toBe(30);
		for (const [y, items] of Object.entries(byYear(all))) {
			expect(marks(items), y).toBe(50);
			expect(items.every((i) => i.textId), y).toBe(true);
			expect(texts.filter((t) => t.year === y).length, y).toBe(3);
		}
		for (const t of texts) { expect(t.body.length, t.id).toBeGreaterThan(800); expect(t.questions.length, t.id).toBeGreaterThan(5); }
		expect(all.filter((i) => !i.domains.length).length).toBeLessThanOrEqual(8);
	});
});
