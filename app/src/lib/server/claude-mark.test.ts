import { describe, expect, it } from 'vitest';
import { buildRequest, parseReply, claudeMark, setSend, SCHEMA } from './claude-mark.ts';

const input = {
	question: 'Why did Phiona play carelessly when she started playing chess?', maxMarks: 1, answer: 'she wanted to win really fast',
	markScheme: { award: ['Award 1 mark for reference to Phiona wanting to win quickly, e.g.', '• she wanted to win quickly'], accept: [], reject: ['• she was keen to win'] },
	text: 'A Life-changing Game\n\nChess is a game for two players…'
};
const reply = (o: object, stop = 'end_turn') => ({ stop_reason: stop, content: [{ type: 'text', text: JSON.stringify(o) }] });

describe('claude marking', () => {
	it('puts the stable parts first and caches them, with the answer last', () => {
		const r = buildRequest(input);
		expect(r.system[0].cache_control).toEqual({ type: 'ephemeral' });
		const c = r.messages[0].content;
		expect(c[0].text).toContain('<reading_text>');
		expect(c[0].cache_control).toEqual({ type: 'ephemeral' });
		expect(c[1].text).toContain('Do not accept:');
		expect(c.at(-1)!.text).toContain('she wanted to win really fast');
		expect(r.output_config.format.schema).toBe(SCHEMA);
		expect(r.output_config.effort).toBe('low');
	});
	it('reads a good reply and clamps marks', () => {
		expect(parseReply(reply({ marks: 1, matched: 'award', reason: 'wanting to win quickly', feedback: 'Spot on!' }), 1)).toMatchObject({ marks: 1, matched: 'award' });
		expect(parseReply(reply({ marks: 5, matched: 'award', reason: '', feedback: '' }), 2)!.marks).toBe(2);
	});
	it('gives up (null) on refusals, cut-offs, schema failures and junk', () => {
		expect(parseReply(reply({ marks: 1 }, 'refusal'), 1)).toBeNull();
		expect(parseReply(reply({ marks: 1 }, 'max_tokens'), 1)).toBeNull();
		expect(parseReply(reply({ marks: 1 }, 'schema_enforcement_failed'), 1)).toBeNull();
		expect(parseReply({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'not json' }] }, 1)).toBeNull();
	});
	it('falls back to null when the call fails or isn’t configured', async () => {
		setSend(async () => null);
		expect(await claudeMark(input)).toBeNull();
		setSend(async () => { throw new Error('network'); });
		expect(await claudeMark(input)).toBeNull();
		setSend(async () => reply({ marks: 1, matched: 'award', reason: 'ok', feedback: 'Great!' }));
		expect(await claudeMark(input)).toMatchObject({ marks: 1, feedback: 'Great!' });
	});
});
