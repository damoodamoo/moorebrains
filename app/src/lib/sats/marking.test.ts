import { describe, expect, it } from 'vitest';
import { mark, punctuate, sameNumber } from './marking.ts';
import type { Q } from './q.ts';

const q = (over: Partial<Q>): Q => ({ id: 't', source: 'generated', subject: 'maths', paper: 'arithmetic', domains: [], marks: 1, prompt: [], input: { type: 'number', template: '□' }, answer: {}, difficulty: 0, ...over });

describe('numbers', () => {
	it('accepts equivalent forms', () => {
		expect(sameNumber('4,992', '4992')).toBe(true);
		expect(sameNumber('2/4', '1/2')).toBe(true);
		expect(sameNumber('0.5', '1/2')).toBe(true);
		expect(sameNumber('1 1/2', '3/2')).toBe(true);
		expect(sameNumber('−3', '-3')).toBe(true);
		expect(sameNumber('12 r 3', '12r3')).toBe(true);
		expect(sameNumber('12 r 4', '12r3')).toBe(false);
		expect(sameNumber('0.33', '1/3')).toBe(false);
	});
	it('gives both marks for a correct long multiplication', () => {
		expect(mark(q({ marks: 2, answer: { number: ['4992'] } }), { type: 'number', value: '4,992' }).marks).toBe(2);
	});
});

describe('grammar', () => {
	it('builds punctuated sentences', () => {
		expect(punctuate(['Jenna', 'a', 'gifted', 'singer', 'won'], { 0: ',', 3: ',' })).toBe('Jenna, a gifted singer, won');
		expect(punctuate(['Help', 'me', 'shouted', 'Sam'], { [-1]: '“', 1: '!”' })).toBe('“Help me!” shouted Sam');
		expect(punctuate(['a', 'build', 'up', 'of', 'snow'], { 1: '-' })).toBe('a build-up of snow');
		expect(punctuate(['The', 'game', 'was', 'cancelled', 'the', 'pitch', 'flooded'], { 3: ' –' })).toBe('The game was cancelled – the pitch flooded');
	});
	it('marks circles, ticks and text', () => {
		const c = q({ subject: 'gps', input: { type: 'circle', words: ['The', 'house', 'next', 'to', 'ours,', 'is'], pick: 1 }, answer: { words: ['ours'] } });
		expect(mark(c, { type: 'circle', picked: [4] }).correct).toBe(true);
		const t = q({ input: { type: 'tick', options: ['a', 'b', 'c'], pick: 1 }, answer: { options: ['b'] } });
		expect(mark(t, { type: 'tick', picked: ['b'] }).correct).toBe(true);
		expect(mark(t, { type: 'tick', picked: ['a', 'b'] }).correct).toBe(false);
		const caps = q({ input: { type: 'tick', options: ['On monday', 'On Monday'], pick: 1 }, answer: { options: ['On Monday'] } });
		expect(mark(caps, { type: 'tick', picked: ['On monday'] }).correct).toBe(false);
		const w = q({ input: { type: 'text', lines: 1 }, answer: { text: ['Vegetables were grown by the children.'] } });
		expect(mark(w, { type: 'text', value: 'vegetables were grown by the children' }).correct).toBe(true);
	});
});
