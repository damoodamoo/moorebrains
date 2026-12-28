// A 3-panel reward comic strip: data only, so it can be stored, re-rendered and written by Claude.
import type { Look } from '#lib/avatar/catalog.ts';
import type { ArmPose } from '#lib/avatar2d/index.ts';

export const CAST = ['sandwich', 'homeworkbot', 'stapler', 'pigeon', 'potato', 'jellyking', 'calculator', 'pencil', 'gremlin', 'dragon', 'robochef', 'cloud', 'alien', 'sock', 'owl', 'duck'] as const;
export type CastId = (typeof CAST)[number];
export const PROPS = ['pizza', 'jelly', 'pie', 'rocket', 'books', 'treasure', 'banana', 'cake', 'balloons', 'trophy', 'duckie', 'umbrella', 'magnet', 'comma', 'clock', 'sandwichstack', 'trampoline', 'cannon', 'crown', 'socks', 'rainbow'] as const;
export type PropId = (typeof PROPS)[number];
export const BGS = ['kitchen', 'classroom', 'space', 'park', 'castle', 'lab', 'beach', 'sky', 'underwater', 'stage', 'burst', 'bedroom'] as const;
export type BgId = (typeof BGS)[number];
export const MOODS = ['happy', 'shock', 'angry', 'sly', 'dizzy', 'sad', 'love'] as const;
export type Mood = (typeof MOODS)[number];
export const EMOTES = ['shock', 'confused', 'dizzy', 'love', 'sweat', 'sleep', 'idea', 'angry'] as const;
export type Emote = (typeof EMOTES)[number];
export const MESSES = ['jelly', 'pie', 'confetti', 'soot', 'feathers', 'water'] as const;
export type Mess = (typeof MESSES)[number];
export type KidPose = 'down' | 'up' | 'out' | 'wave' | 'hip' | 'point' | 'shrug';
export const KID_POSES: KidPose[] = ['down', 'up', 'out', 'wave', 'hip', 'point', 'shrug'];
export const ARM: Record<KidPose, { l: ArmPose; r: ArmPose }> = {
	down: { l: 'down', r: 'down' }, up: { l: 'up', r: 'up' }, out: { l: 'out', r: 'out' }, wave: { l: 'down', r: 'wave1' },
	hip: { l: 'hip', r: 'hip' }, point: { l: 'down', r: 'out' }, shrug: { l: 'out', r: 'up' }
};

/** someone in a panel. x = centre, y = where their feet are (panel coordinates, 0–380) */
export type Actor =
	| { who: 'kid'; x: number; y: number; s: number; flip?: boolean; rot?: number; pose: KidPose; emote?: Emote; mess?: Mess; riding?: boolean }
	| { who: CastId; x: number; y: number; s: number; flip?: boolean; rot?: number; mood: Mood };
export type Prop = { id: PropId; x: number; y: number; s: number; rot?: number };
/** speaker: index into actors, or -1 for someone off-panel */
export type Bubble = { speaker: number; text: string; kind: 'speech' | 'shout' | 'think' | 'whisper' };
export type Sfx = { text: string; x: number; y: number; rot: number; size: number; colour: string };
export type Panel = { bg: BgId; tint: string; caption?: string; actors: Actor[]; props: Prop[]; bubbles: Bubble[]; sfx: Sfx[]; fx?: 'speed' | 'burst' | 'stars' };
export type Strip = { v: 1; title: string; name: string; look: Look; colour: string; panels: [Panel, Panel, Panel]; jokeId: string; seed: number };
