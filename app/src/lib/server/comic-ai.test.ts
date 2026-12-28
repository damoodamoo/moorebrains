import { afterAll, describe, expect, it } from 'vitest';
import { normaliseLook } from '#lib/avatar/catalog.ts';
import { renderStrip } from '#lib/comic/strip.ts';
import { aiStrip, parseStrip, setSend, setTesting, stripPrompt } from './comic-ai.ts';

const panel = (o: Record<string, unknown> = {}) => ({ bg: 'kitchen', caption: '', kid_pose: 'wave', kid_emote: 'none', kid_mess: 'none', cast: [{ id: 'robochef', mood: 'happy' }], props: ['pizza'], bubbles: [{ speaker: 'robochef', text: 'HALF A PIZZA COMING UP!', kind: 'shout' }], sfx: 'WHIRR!', ...o });
const reply = (j: unknown, stop = 'end_turn') => ({ stop_reason: stop, content: [{ type: 'text', text: JSON.stringify(j) }] });
const good = { title: 'The Pizza Panic', panels: [panel(), panel({ kid_mess: 'jelly', bubbles: [{ speaker: 'kid', text: 'Not the jelly!', kind: 'speech' }] }), panel({ bg: 'burst', bubbles: [{ speaker: 'pet', text: 'Squeak!', kind: 'speech' }] })] };
const input = { look: normaliseLook(null, 't'), name: 'Pip', colour: '#ff3b3b', petId: 'pet-hamster', topics: ['Fractions'], stars: 3, seed: 7 };

describe('comic-ai', () => {
	afterAll(() => setTesting(false));
	it('asks for a schema-bound strip at low effort', () => {
		const b = stripPrompt({ name: 'Pip', topics: ['Fractions'], stars: 3, pet: 'hamster' });
		expect(b.output_config.effort).toBe('low');
		expect(b.messages[0].content).toContain('Pip');
	});
	it('accepts a valid strip and lays it out', () => {
		expect(parseStrip(reply(good), true)?.beats).toHaveLength(3);
	});
	it.each([
		['refusal', reply(good, 'refusal'), true],
		['unknown cast member', reply({ ...good, panels: [panel({ cast: [{ id: 'batman', mood: 'happy' }] }), panel(), panel()] }), true],
		['speaker not in panel', reply({ ...good, panels: [panel({ bubbles: [{ speaker: 'dragon', text: 'Hi', kind: 'speech' }] }), panel(), panel()] }), true],
		['pet speaks but no pet', reply(good), false],
		['markup in text', reply({ ...good, title: '<script>' }), true],
		['two panels', reply({ ...good, panels: [panel(), panel()] }), true],
		['not JSON', { stop_reason: 'end_turn', content: [{ type: 'text', text: 'nope' }] }, true]
	])('rejects %s', (_n, r, pet) => expect(parseStrip(r as never, pet as boolean)).toBeNull());
	it('aiStrip returns a renderable strip, or null when Claude misbehaves', async () => {
		setTesting(true);
		setSend(async () => reply(good));
		const s = await aiStrip(input);
		expect(s?.jokeId).toBe('ai');
		expect(renderStrip(s!)).toContain('PIZZA PANIC');
		setSend(async () => { throw new Error('timeout'); });
		expect(await aiStrip(input)).toBeNull();
	});
});
