// Optional: Claude writes a fresh reward-comic gag instead of picking one from the joke library.
// It uses the same Foundry set-up as claude-mark.ts (ANTHROPIC_FOUNDRY_API_KEY + ANTHROPIC_FOUNDRY_RESOURCE / _BASE_URL,
// model CLAUDE_COMIC_MODEL, then CLAUDE_MARK_MODEL, defaulting to claude-opus-5-5). Claude only chooses from the cast, props,
// backgrounds and poses we can draw. The layout is ours. Anything odd in the reply → null, and the caller uses the library.
import { AnthropicFoundry } from '@anthropic-ai/foundry-sdk';
import { stripFromBeats, type StripInput } from '#lib/comic/strip.ts';
import type { BeatSpec } from '#lib/comic/jokes.ts';
import { BGS, CAST, EMOTES, KID_POSES, MESSES, MOODS, PROPS, type Strip } from '#lib/comic/types.ts';
import { configured } from './claude-mark.ts';

export const MODEL = process.env.CLAUDE_COMIC_MODEL || process.env.CLAUDE_MARK_MODEL || 'claude-opus-5-5';
const SPEAKERS = ['kid', 'pet', ...CAST] as const;
const KINDS = ['speech', 'shout', 'think', 'whisper'] as const;
const str = (max: number, description: string) => ({ type: 'string', maxLength: max, description });
const en = (values: readonly string[], description?: string) => ({ type: 'string', enum: [...values], ...(description ? { description } : {}) });

const PANEL = {
	type: 'object',
	properties: {
		bg: en(BGS, 'background'),
		caption: str(32, 'optional narrator box, e.g. "Meanwhile…" (empty string for none)'),
		kid_pose: en([...KID_POSES, 'none'], 'the hero child; "none" = off-panel'),
		kid_emote: en([...EMOTES, 'none']),
		kid_mess: en([...MESSES, 'none'], 'slapstick mess on the child (jelly, pie, confetti…)'),
		cast: { type: 'array', maxItems: 2, items: { type: 'object', properties: { id: en(CAST), mood: en(MOODS) }, required: ['id', 'mood'], additionalProperties: false } },
		props: { type: 'array', maxItems: 2, items: en(PROPS) },
		bubbles: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'object', properties: { speaker: en(SPEAKERS, '"kid", "pet" (only if she has one) or a cast id in THIS panel'), text: str(70, 'short! under 12 words'), kind: en(KINDS) }, required: ['speaker', 'text', 'kind'], additionalProperties: false } },
		sfx: str(14, 'one sound effect like "KA-SPLAT!" or empty')
	},
	required: ['bg', 'caption', 'kid_pose', 'kid_emote', 'kid_mess', 'cast', 'props', 'bubbles', 'sfx'],
	additionalProperties: false
};
/** the JSON Claude must return (structured outputs) */
export const STRIP_SCHEMA = {
	type: 'object',
	properties: { title: str(30, 'the strip title'), panels: { type: 'array', minItems: 3, maxItems: 3, items: PANEL } },
	required: ['title', 'panels'],
	additionalProperties: false
} as const;

const SYSTEM = `You write a 3-panel reward comic for a child aged 7-11 who just finished their daily SATs practice.
Style: manic, ridiculous, kid-drawn comic. Big silly energy, cartoon slapstick, and words in CAPITALS when shouting.
Structure: panel 1 sets up a situation built on the topic they practised. In panel 2 it gets out of hand. Panel 3 is the absurd twist or punchline, and the child is the hero.
Rules:
- Totally original: no characters, names or catchphrases from existing books, films or games.
- Kind and age-appropriate. Mess and bonks are fine. No real violence, fear, bodies, toilet humour, romance, brands or real people. Never mock the child.
- The maths or grammar in the joke must be correct.
- Use only the cast, props and backgrounds in the schema. A speaker must be "kid", "pet" (only if they have a pet) or a cast member drawn in that panel. Use at most 2 co-stars per strip.
- Keep each bubble under 12 words, with 1-2 bubbles per panel.`;

/** the request body: system prompt first (cached), then this child's details */
export function stripPrompt(o: { name: string; topics: string[]; stars: number; pet?: string | null }) {
	const mood = o.stars >= 3 ? 'They got 3 stars: the ending is a glorious TRIUMPH.' : o.stars >= 1 ? `They got ${o.stars} star${o.stars > 1 ? 's' : ''}: the ending is a lovable mishap that still goes their way.` : 'They tried hard: the ending is a lovable mishap and a cheer for trying.';
	return {
		model: MODEL,
		max_tokens: 2000,
		system: [{ type: 'text' as const, text: SYSTEM, cache_control: { type: 'ephemeral' as const } }],
		messages: [{ role: 'user' as const, content: `The hero is ${o.name}. They practised: ${o.topics.join(', ') || 'mixed questions'}.${o.pet ? ` Their pet sidekick is a ${o.pet}.` : ' They have no pet.'} ${mood}\nWrite the strip.` }],
		output_config: { effort: 'low' as const, format: { type: 'json_schema' as const, schema: STRIP_SCHEMA as unknown as Record<string, unknown> } }
	};
}

type AiPanel = { bg: string; caption: string; kid_pose: string; kid_emote: string; kid_mess: string; cast: { id: string; mood: string }[]; props: string[]; bubbles: { speaker: string; text: string; kind: string }[]; sfx: string };
const BAD = /undefined|null|NaN|[{}<>$\\]|https?:/i;
const okText = (t: unknown, max: number): t is string => typeof t === 'string' && t.trim().length > 0 && t.length <= max && !BAD.test(t);
const one = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === 'string' && list.includes(v as T);
const CAST_AT = ['@290', '@205,340*0.7'], PROP_AT = ['@205,250', '@320,170*0.8'];

/** check Claude's panel strictly and turn it into the joke library's layout language; null if anything is off */
export function toBeat(p: AiPanel, hasPet: boolean): BeatSpec | null {
	if (!p || !one(p.bg, BGS) || !one(p.kid_pose, [...KID_POSES, 'none']) || !one(p.kid_emote, [...EMOTES, 'none']) || !one(p.kid_mess, [...MESSES, 'none'])) return null;
	if (!Array.isArray(p.cast) || p.cast.length > 2 || !p.cast.every((c) => one(c?.id, CAST) && one(c?.mood, MOODS))) return null;
	if (new Set(p.cast.map((c) => c.id)).size !== p.cast.length) return null;
	if (!Array.isArray(p.props) || p.props.length > 2 || !p.props.every((x) => one(x, PROPS))) return null;
	if (!Array.isArray(p.bubbles) || p.bubbles.length < 1 || p.bubbles.length > 2) return null;
	const here = new Set<string>(p.cast.map((c) => c.id));
	if (p.kid_pose !== 'none') { here.add('kid'); if (hasPet) here.add('pet'); }
	for (const b of p.bubbles) if (!one(b?.speaker, SPEAKERS) || !here.has(b.speaker) || !okText(b.text, 70) || !one(b.kind, KINDS)) return null;
	if (p.caption && !okText(p.caption, 32)) return null;
	if (p.sfx && !okText(p.sfx, 14)) return null;
	const kid = p.kid_pose === 'none' ? 'none' : [p.kid_pose, p.kid_emote, p.kid_mess].filter((x) => x !== 'none').join(':') + '+ride';
	return {
		bg: p.bg, kid, cap: p.caption || undefined,
		cast: p.cast.map((c, i) => `${c.id}:${c.mood}${CAST_AT[i]}`).join(' '),
		props: p.props.map((x, i) => `${x}${PROP_AT[i]}`).join(' '),
		say: p.bubbles.map((b) => [b.speaker, b.text.trim(), b.kind as (typeof KINDS)[number]]),
		sfx: p.sfx || undefined
	};
}

type Reply = { stop_reason: string | null; content: { type: string; text?: string }[] };
/** read Claude's reply into beats; null when it declined, was cut off or broke any rule */
export function parseStrip(r: Reply, hasPet: boolean): { title: string; beats: [BeatSpec, BeatSpec, BeatSpec] } | null {
	if (r.stop_reason !== 'end_turn') return null;
	try {
		const j = JSON.parse(r.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('')) as { title?: unknown; panels?: AiPanel[] };
		if (!okText(j.title, 30) || !Array.isArray(j.panels) || j.panels.length !== 3) return null;
		const beats = j.panels.map((p) => toBeat(p, hasPet));
		if (beats.some((b) => !b)) return null;
		if (new Set(j.panels.flatMap((p) => p.cast.map((c) => c.id))).size > 2) return null;
		return { title: j.title.trim(), beats: beats as [BeatSpec, BeatSpec, BeatSpec] };
	} catch {
		return null;
	}
}

let client: AnthropicFoundry | null | undefined;
type Send = (body: ReturnType<typeof stripPrompt>) => Promise<Reply | null>;
let send: Send = async (body) => {
	if (client === undefined) client = configured() ? new AnthropicFoundry({ maxRetries: 0 }) : null;
	if (!client) return null;
	return (await client.beta.messages.create(body, { timeout: 12_000 })) as Reply;
};
/** for tests: replace the network call */
export function setSend(fn: Send) { send = fn; }

const PET_NAMES: Record<string, string> = { 'pet-hamster': 'hamster', 'pet-kitten': 'kitten', 'pet-owl': 'owl', 'pet-parrot': 'parrot', 'pet-robot': 'robot drone', 'pet-dragon': 'baby dragon', 'pet-unicorn': 'tiny unicorn' };

/** a Claude-written strip, or null (not configured, slow, declined or invalid) */
export async function aiStrip(o: StripInput): Promise<Strip | null> {
	if (!configured() && !testing) return null;
	try {
		const pet = (o.petId && PET_NAMES[o.petId]) || null;
		const r = await send(stripPrompt({ name: o.name, topics: o.topics, stars: o.stars, pet }));
		const parsed = r && parseStrip(r, !!pet);
		return parsed ? stripFromBeats(o, parsed.title, parsed.beats, 'ai') : null;
	} catch (e) {
		console.error('comic-ai failed:', (e as Error).message);
		return null;
	}
}
let testing = false;
/** for tests: run aiStrip even without Foundry credentials (with setSend) */
export function setTesting(on: boolean) { testing = on; }
