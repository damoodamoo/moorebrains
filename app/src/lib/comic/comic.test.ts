import { describe, expect, it } from 'vitest';
import { normaliseLook } from '#lib/avatar/catalog.ts';
import { JOKES, makeStrip, renderStrip, themeOf } from './index.ts';
import { rng, stripFromBeats } from './strip.ts';
import type { Ctx } from './jokes.ts';
import type { Strip } from './types.ts';

const look = normaliseLook(null, 'test');
const BAD = /undefined|NaN|null|\$\{|[{}]|\[object/;

/** every bit of text in a strip that a child will read */
const texts = (s: Strip) => [s.title, ...s.panels.flatMap((p) => [p.caption ?? 'ok', ...p.bubbles.map((b) => b.text), ...p.sfx.map((x) => x.text)])];

describe('comic joke library', () => {
	it('has 100+ gags with unique ids', () => {
		expect(JOKES.length).toBeGreaterThanOrEqual(100);
		expect(new Set(JOKES.map((j) => j.id)).size).toBe(JOKES.length);
	});

	const variants = [
		{ name: 'Pip', pet: 'hamster', stars: 3, ride: true, topic: 'Fractions' },
		{ name: 'Elodie-Rose', pet: null, stars: 1, ride: false, topic: 'Commas' },
		{ name: 'Mo', pet: 'baby dragon', stars: 0, ride: false, topic: 'Percentages' },
		{ name: 'Zara', pet: null, stars: 2, ride: true, topic: 'Inverted commas' }
	];
	for (const j of JOKES) {
		it(`${j.id}: every slot filled in, every speaker in the panel`, () => {
			for (const [k, v] of variants.entries()) {
				const ctx: Ctx = { name: v.name, topic: v.topic, theme: themeOf(v.topic), pet: v.pet, stars: v.stars, r: rng(k + 1), ride: v.ride };
				const { title, beats } = j.make(ctx);
				expect(beats).toHaveLength(3);
				expect(title.trim()).not.toBe('');
				for (const b of beats) {
					for (const [who, text] of b.say ?? []) {
						expect(text.trim(), `${j.id} empty bubble`).not.toBe('');
						expect(text, `${j.id}: "${text}"`).not.toMatch(BAD);
						if (who === 'kid' || who === 'pet') expect(b.kid, `${j.id}: kid speaks but isn't drawn`).not.toBe('none');
						else expect((b.cast ?? '').split(/\s+/).map((c) => c.split(/[:@*!~]/)[0]), `${j.id}: ${who} speaks but isn't drawn`).toContain(who);
					}
					for (const t of [b.cap ?? '', ...(b.sfx ?? '').split('|')]) expect(t, `${j.id}: "${t}"`).not.toMatch(BAD);
				}
				expect(title).not.toMatch(BAD);
				// the real layout: every spec parses (it throws otherwise) and every bubble has its speaker drawn
				const strip = stripFromBeats({ look, name: v.name, colour: '#f00', petId: v.pet ? 'pet-hamster' : null, rideId: v.ride ? 'board-plain' : null, topics: [v.topic], stars: v.stars, seed: k }, title, beats, j.id);
				strip.panels.forEach((p, i) => p.bubbles.forEach((bb, n) => {
					if (beats[i].say![n][0] !== 'off') expect(p.actors[bb.speaker], `${j.id} panel ${i + 1}: "${bb.text}" has no speaker`).toBeTruthy();
				}));
			}
		});
	}
});

describe('makeStrip / renderStrip', () => {
	it('renders hundreds of seeds into valid-looking SVG with every bubble attached to someone', () => {
		const seen = new Set<string>();
		for (let seed = 1; seed <= 400; seed++) {
			const s = makeStrip({ look, name: 'Pip', colour: '#ff3b3b', petId: seed % 2 ? 'pet-owl' : null, rideId: seed % 3 ? null : 'board-plain', topics: ['Fractions', 'Commas', 'Rounding'], stars: seed % 4, seed });
			seen.add(s.jokeId);
			for (const t of texts(s)) expect(t, `${s.jokeId}: "${t}"`).not.toMatch(BAD);
			for (const p of s.panels) for (const b of p.bubbles) expect(b.speaker === -1 || !!p.actors[b.speaker], `${s.jokeId} speaker`).toBe(true);
			const svg = renderStrip(s, `t${seed}`);
			expect(svg.startsWith('<svg')).toBe(true);
			expect(svg).not.toMatch(/undefined|NaN/);
		}
		expect(seen.size).toBeGreaterThan(40);
	});

	it('is deterministic by seed', () => {
		const o = { look, name: 'Pip', colour: '#2b6fff', petId: 'pet-hamster', topics: ['Decimals'], stars: 3, seed: 42 };
		expect(renderStrip(makeStrip(o))).toBe(renderStrip(makeStrip(o)));
		expect(makeStrip({ ...o, seed: 43 }).jokeId === makeStrip(o).jokeId && renderStrip(makeStrip({ ...o, seed: 43 })) === renderStrip(makeStrip(o))).toBe(false);
	});

	it('fits jokes to what she practised', () => {
		let fit = 0;
		for (let seed = 1; seed <= 100; seed++) if (JOKES.find((j) => j.id === makeStrip({ look, name: 'A', colour: '#000', topics: ['Percentages'], stars: 2, seed }).jokeId)!.themes.includes('percent')) fit++;
		expect(fit).toBeGreaterThan(50);
	});
});
