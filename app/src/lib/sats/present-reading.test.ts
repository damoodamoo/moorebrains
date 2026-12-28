import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Item, ReadingText } from './types.ts';
import { presentReading, readingSession, readingTexts, readingText, readingMarkInfo } from './present-reading.ts';
import { mark } from './marking.ts';

const items = JSON.parse(readFileSync('data/sats/reading.json', 'utf8')) as Item[];

describe('reading questions', () => {
	const shown = items.map((i) => presentReading(i)).filter((q) => !!q);
	it('presents most questions', () => {
		const byKind: Record<string, number> = {};
		for (const q of shown) byKind[q!.input.type] = (byKind[q!.input.type] ?? 0) + 1;
		console.log(`reading: ${shown.length} of ${items.length} playable`, byKind);
		expect(shown.length).toBeGreaterThan(items.length * 0.75);
	});
	it('marks the official tick answers right, and a wrong pick wrong', () => {
		for (const q of shown) {
			if (q!.input.type !== 'tick') continue;
			expect(mark(q!, { type: 'tick', picked: q!.answer.options! }).correct, q!.id).toBe(true);
			const wrong = q!.input.options.find((o) => !q!.answer.options!.includes(o))!;
			expect(mark(q!, { type: 'tick', picked: [wrong] }).correct).toBe(false);
		}
	});
	it('sends written answers for marking unless they match an official example', () => {
		const q = shown.find((x) => x!.input.type === 'text' && x!.answer.text!.length)!;
		expect(mark(q, { type: 'text', value: q.answer.text![0] }).correct).toBe(true);
		expect(mark(q, { type: 'text', value: 'something else entirely' }).review).toBe(true);
	});
	it('keeps prompts clean', () => {
		for (const q of shown) for (const l of q!.prompt) expect(l, q!.id).not.toMatch(/^\d\.\s*$/);
	});
});

describe('reading sessions', () => {
	it('only the Moore household gets past texts', () => {
		expect(readingTexts('someone-else')).toEqual([]);
		const texts = readingTexts('moore');
		expect(texts.length).toBe(30);
		const s = readingSession(texts[0].id, 'moore');
		expect(s.length).toBeGreaterThan(5);
		expect(s.every((q) => q.textId === texts[0].id)).toBe(true);
		expect(readingText(texts[0].id, 'moore')!.paragraphs.length).toBeGreaterThan(3);
		expect(readingMarkInfo(s[0].id)!.text.length).toBeGreaterThan(500);
	});
});
