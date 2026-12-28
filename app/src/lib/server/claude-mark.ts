// Marks open SATs answers (reading "explain…", "give two…", written GPS answers) with Claude,
// against the question's official mark scheme. Runs on Claude in Microsoft Foundry, next to the app in Azure.
//
// Configure with:
//   ANTHROPIC_FOUNDRY_API_KEY   the Foundry key (or use Entra ID; see the SDK README)
//   ANTHROPIC_FOUNDRY_RESOURCE  the Foundry resource name (or ANTHROPIC_FOUNDRY_BASE_URL)
//   CLAUDE_MARK_MODEL           deployment/model name, default claude-opus-5-5
//   CLAUDE_FALLBACK_MODEL       optional second deployment, tried if the first declines (refusal)
// Without them it returns null and the answer waits for a grown-up to mark it.
import { AnthropicFoundry } from '@anthropic-ai/foundry-sdk';
import { betaRefusalFallbackMiddleware } from '@anthropic-ai/sdk';
import type { MarkScheme } from '#lib/sats/types.ts';

export type MarkInput = {
	question: string; markScheme: MarkScheme; maxMarks: number; answer: string;
	/** the reading text the question is about (empty for non-reading questions) */
	text?: string;
	/** true when the question is about spelling (otherwise spelling mistakes don't cost marks) */
	spellingMatters?: boolean;
};
export type MarkResult = { marks: number; maxMarks: number; matched: 'award' | 'accept' | 'reject' | 'none'; reason: string; feedback: string };

export const MODEL = process.env.CLAUDE_MARK_MODEL || 'claude-opus-5-5';

const SYSTEM = `You are an experienced marker for the English key stage 2 national curriculum tests (SATs), marking a Year 6 child's answer.

Apply the official mark scheme you are given exactly, as a trained marker would:
- Award marks only for what the mark scheme credits. Its examples are illustrative: credit answers that make the same point in the child's own words.
- "Also accept" lines are creditworthy; "Do not accept" lines are not, even if they sound close.
- Where the scheme gives marks for a number of points (e.g. "up to a maximum of 2 marks"), count distinct creditworthy points.
- Answers must be supported by the text where the scheme requires evidence. Copying a large chunk of text without answering the question earns no marks.
- Ignore spelling, punctuation and grammar mistakes unless the question is about them, as long as the meaning is clear.
- Never give more than the maximum marks for the question.

Then write one short, kind sentence of feedback for the child (aged 10-11) saying what was good and, if marks were missed, what a full answer would add. Do not reveal the mark scheme wording verbatim. Address the child as "you".`;

/** the JSON Claude must return (structured outputs) */
export const SCHEMA = {
	type: 'object',
	properties: {
		marks: { type: 'integer', description: 'marks awarded, from 0 to the maximum' },
		matched: { type: 'string', enum: ['award', 'accept', 'reject', 'none'], description: 'which part of the mark scheme the answer matched best' },
		reason: { type: 'string', description: 'one or two sentences for a grown-up explaining the mark, referring to the mark scheme' },
		feedback: { type: 'string', description: 'one kind sentence for the child' }
	},
	required: ['marks', 'matched', 'reason', 'feedback'],
	additionalProperties: false
} as const;

const scheme = (m: MarkScheme) => [
	'Award:', ...m.award.map((l) => `  ${l}`),
	...(m.accept.length ? ['Also accept:', ...m.accept.map((l) => `  ${l}`)] : []),
	...(m.reject.length ? ['Do not accept:', ...m.reject.map((l) => `  ${l}`)] : []),
	...(m.guidance ? ['Guidance:', `  ${m.guidance}`] : [])
].join('\n');

/**
 * The request body. Stable content comes first so it can be cached: the system prompt, then the reading text
 * (shared by every question on that text, cache breakpoint), then the question + mark scheme, and the child's answer last.
 */
export function buildRequest(o: MarkInput) {
	const content: { type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }[] = [];
	if (o.text) content.push({ type: 'text', text: `<reading_text>\n${o.text}\n</reading_text>`, cache_control: { type: 'ephemeral' } });
	content.push({ type: 'text', text: `<question max_marks="${o.maxMarks}">\n${o.question}\n</question>\n\n<mark_scheme>\n${scheme(o.markScheme)}\n</mark_scheme>${o.spellingMatters ? '\n\nThis question is about spelling, punctuation or grammar: they count.' : ''}` });
	content.push({ type: 'text', text: `<child_answer>\n${o.answer.trim() || '(left blank)'}\n</child_answer>\n\nMark this answer.` });
	return {
		model: MODEL,
		max_tokens: 4000,
		system: [{ type: 'text' as const, text: SYSTEM, cache_control: { type: 'ephemeral' as const } }],
		messages: [{ role: 'user' as const, content }],
		output_config: { effort: 'low' as const, format: { type: 'json_schema' as const, schema: SCHEMA as unknown as Record<string, unknown> } }
	};
}

type Reply = { stop_reason: string | null; content: { type: string; text?: string }[] };
/** read Claude's reply; null when it declined, was cut off, broke the schema, or didn't make sense */
export function parseReply(r: Reply, maxMarks: number): MarkResult | null {
	if (r.stop_reason !== 'end_turn') return null; // refusal, max_tokens, schema_enforcement_failed…
	const text = r.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
	try {
		const j = JSON.parse(text) as Partial<MarkResult>;
		if (typeof j.marks !== 'number' || !Number.isFinite(j.marks)) return null;
		const matched = (['award', 'accept', 'reject', 'none'] as const).includes(j.matched as never) ? (j.matched as MarkResult['matched']) : 'none';
		return { marks: Math.max(0, Math.min(maxMarks, Math.round(j.marks))), maxMarks, matched, reason: String(j.reason ?? ''), feedback: String(j.feedback ?? '') };
	} catch {
		return null;
	}
}

export const configured = () => !!process.env.ANTHROPIC_FOUNDRY_API_KEY && !!(process.env.ANTHROPIC_FOUNDRY_RESOURCE || process.env.ANTHROPIC_FOUNDRY_BASE_URL);
let client: AnthropicFoundry | null | undefined;
function getClient(): AnthropicFoundry | null {
	if (client !== undefined) return client;
	if (!configured()) return (client = null);
	const fallback = process.env.CLAUDE_FALLBACK_MODEL;
	client = new AnthropicFoundry({ maxRetries: 1, ...(fallback ? { middleware: [betaRefusalFallbackMiddleware([{ model: fallback }])] } : {}) });
	return client;
}
type Send = (body: ReturnType<typeof buildRequest>) => Promise<Reply | null>;
let send: Send = async (body) => {
	const c = getClient();
	if (!c) return null;
	return (await c.beta.messages.create(body, { timeout: 20_000 })) as Reply;
};
/** for tests: replace the network call */
export function setSend(fn: Send) { send = fn; }

export async function claudeMark(o: MarkInput): Promise<MarkResult | null> {
	try {
		const r = await send(buildRequest(o));
		return r ? parseReply(r, o.maxMarks) : null;
	} catch (e) {
		console.error('claude-mark failed:', (e as Error).message);
		return null;
	}
}
