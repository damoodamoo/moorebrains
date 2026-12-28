// Builds and draws the 3-panel reward strip. makeStrip() picks a gag from the joke library and lays it out;
// renderStrip() turns the Strip data into one self-contained SVG (1200×440).
import { drawAvatar } from '#lib/avatar2d/index.ts';
import type { Look } from '#lib/avatar/catalog.ts';
import { bgSvg, castSvg, emoteSvg, messSvg, propSvg } from './cast.ts';
import { JOKES, themeOf, type BeatSpec, type Ctx } from './jokes.ts';
import { ARM, CAST, EMOTES, MESSES, MOODS, PROPS, type PropId, type Actor, type Bubble, type CastId, type Mood, type Panel, type Sfx, type Strip } from './types.ts';

export const W = 1200, H = 440, PW = 380, PY = 52;
const PX = [12, 410, 808];
const TINTS = ['#ffe14d', '#7ef9ff', '#ff9ad0', '#b6f5c9', '#ffc078', '#c9b6ff'];
const SFX_COLOURS = ['#ff3b3b', '#ffcc00', '#2b6fff', '#22c55e', '#ff7ac8', '#ff8a00'];

/** mulberry32: small seeds that differ by 1 still give unrelated sequences */
export const rng = (seed: number) => () => {
	seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const PETS: Record<string, string> = { 'pet-hamster': 'hamster', 'pet-kitten': 'kitten', 'pet-owl': 'owl', 'pet-parrot': 'parrot', 'pet-robot': 'robot drone', 'pet-dragon': 'baby dragon', 'pet-unicorn': 'tiny unicorn' };

export type StripInput = { look: Look; name: string; colour: string; petId?: string | null; rideId?: string | null; topics: string[]; stars: number; seed: number };

/** pick a gag (one that fits what she practised today when we can), fill it in and lay it out */
export function makeStrip(o: StripInput): Strip {
	const r = rng(Math.floor(o.seed));
	const topics = o.topics.length ? o.topics : ['brain power'];
	const topic = topics[Math.floor(r() * topics.length)];
	const theme = themeOf(topic);
	const fits = JOKES.filter((j) => j.themes.includes(theme));
	const pool = fits.length && r() < 0.75 ? fits : JOKES.filter((j) => j.themes.includes('general'));
	const joke = pool[Math.floor(r() * pool.length)];
	const ctx: Ctx = { name: o.name, topic, theme, pet: (o.petId && PETS[o.petId]) || null, stars: Math.max(0, Math.min(3, o.stars)), r, ride: !!o.rideId };
	const { title, beats } = joke.make(ctx);
	return assemble(o, ctx, title, beats, joke.id);
}

/** lay out beats written elsewhere (e.g. by Claude, see server/comic-ai.ts) exactly like library gags */
export function stripFromBeats(o: StripInput, title: string, beats: [BeatSpec, BeatSpec, BeatSpec], jokeId = 'ai'): Strip {
	const r = rng(Math.floor(o.seed));
	const topic = o.topics[0] ?? 'brain power';
	const ctx: Ctx = { name: o.name, topic, theme: themeOf(topic), pet: (o.petId && PETS[o.petId]) || null, stars: Math.max(0, Math.min(3, o.stars)), r, ride: !!o.rideId };
	return assemble(o, ctx, title, beats, jokeId);
}

function assemble(o: StripInput, ctx: Ctx, title: string, beats: BeatSpec[], jokeId: string): Strip {
	const r = ctx.r;
	const tint = TINTS[Math.floor(r() * TINTS.length)];
	return { v: 1, title, name: o.name, look: o.look, colour: o.colour, jokeId, seed: o.seed, panels: beats.map((b, i) => layout(b, ctx, i === 2 ? tint : TINTS[(Math.floor(r() * 6) + i) % 6])) as Strip['panels'] };
}

// ---------------------------------------------------------------- beat → panel layout
function layout(b: BeatSpec, c: Ctx, tint: string): Panel {
	const actors: Actor[] = [];
	const ids: string[] = [];
	if (b.kid !== 'none') {
		const k = parseKid(b.kid ?? 'down');
		actors.push({ who: 'kid', x: k.x, y: k.y, s: k.s, pose: k.pose, emote: k.emote, mess: k.mess, riding: k.riding && c.ride, flip: k.flip, rot: k.rot });
		ids.push('kid');
	}
	for (const spec of (b.cast ?? '').split(/\s+/).filter(Boolean)) {
		const m = mods(spec);
		if (!(CAST as readonly string[]).includes(m.name)) throw new Error(`comic: unknown cast "${spec}"`);
		const mood = m.tags[0] ?? 'happy';
		if (!(MOODS as readonly string[]).includes(mood) || m.tags.length > 1) throw new Error(`comic: bad mood in "${spec}"`);
		actors.push({ who: m.name as CastId, mood: mood as Mood, x: m.x ?? 285, y: m.y ?? 345, s: (m.s ?? 1) * 1.2, flip: !m.bang, rot: m.rot ?? 0 });
		ids.push(m.name);
	}
	// keep every head below the bubbles: nobody's top higher than y≈125 (flying clouds and pigeons get nudged down)
	for (const act of actors) {
		const top = act.who === 'kid' ? act.y - 276 * act.s : act.y + castSvg(act.who, act.mood).top * act.s;
		if (top < 125) act.y += 125 - top;
	}
	const props = (b.props ?? '').split(/\s+/).filter(Boolean).flatMap((spec) => {
		const m = mods(spec);
		if (!(PROPS as readonly string[]).includes(m.name) || m.tags.length || m.x == null || m.y == null) throw new Error(`comic: bad prop "${spec}"`);
		return [{ id: m.name as PropId, x: m.x, y: m.y, s: m.s ?? 1, rot: m.rot ?? 0 }];
	});
	const bubbles: Bubble[] = (b.say ?? []).map(([who, text, kind]) => ({ speaker: who === 'pet' ? ids.indexOf('kid') : ids.indexOf(who), text, kind: kind ?? (/!$/.test(text) && text === text.toUpperCase() ? 'shout' : 'speech') }));
	// sound effects go across the floor, below the faces and bubbles (two of them split left/right)
	const sfx: Sfx[] = (b.sfx ?? '').split('|').filter(Boolean).map((t, i, all) => ({
		text: t, size: Math.min(54, Math.floor((all.length > 1 ? 190 : 350) / (t.length * 0.62))), rot: Math.round((c.r() - 0.5) * 14),
		x: all.length > 1 ? (i ? 285 : 100) : 190, y: 362 - (all.length > 1 && i ? 6 : 0), colour: SFX_COLOURS[Math.floor(c.r() * SFX_COLOURS.length)]
	}));
	return { bg: b.bg, tint, caption: b.cap, actors, props, bubbles, sfx, fx: b.fx };
}
/** "name[:tag…][+ride][!][@x,y][*s][~rot]", modifiers in any order; throws on anything it doesn't understand */
function mods(spec: string) {
	const name = spec.match(/^[a-z]+/)?.[0] ?? '';
	let rest = spec.slice(name.length);
	const take = (re: RegExp) => { const m = rest.match(re); if (m) rest = rest.replace(m[0], ''); return m; };
	const at = take(/@(-?\d+)(?:,(-?\d+))?/), sc = take(/\*([\d.]+)/), rot = take(/~(-?\d+)/), ride = take(/\+ride/), bang = take(/!/);
	const tags = (take(/^(?::[a-z]+)+/)?.[0] ?? '').split(':').filter(Boolean);
	if (!name || rest) throw new Error(`comic: can't read "${spec}"`);
	return { name, tags, x: at ? Number(at[1]) : undefined, y: at?.[2] ? Number(at[2]) : undefined, s: sc ? Number(sc[1]) : undefined, rot: rot ? Number(rot[1]) : undefined, ride: !!ride, bang: !!bang };
}
function parseKid(spec: string) {
	const m = mods(spec);
	if (!Object.keys(ARM).includes(m.name)) throw new Error(`comic: unknown kid pose "${spec}"`);
	const emote = m.tags.find((e) => (EMOTES as readonly string[]).includes(e)), mess = m.tags.find((e) => (MESSES as readonly string[]).includes(e));
	if (m.tags.length !== +!!emote + +!!mess) throw new Error(`comic: bad kid tag in "${spec}"`);
	return { pose: m.name as keyof typeof ARM, emote: emote as never, mess: mess as never, riding: m.ride, flip: m.bang, x: m.x ?? 110, y: m.y ?? 352, s: m.s ?? 0.8, rot: m.rot ?? 0 };
}

// ---------------------------------------------------------------- rendering
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** split text into lines that fit `width` (rough character widths for the hand-lettered font) */
function wrap(text: string, width: number, size: number) {
	const per = Math.max(6, Math.floor(width / (size * 0.52)));
	const lines: string[] = [];
	let line = '';
	for (const w of text.split(/\s+/)) {
		if ((line + ' ' + w).trim().length > per && line) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
	}
	if (line) lines.push(line);
	return lines;
}

/** where an actor's head/mouth is, in panel coordinates */
function mouthOf(a: Actor): [number, number, number] {
	if (a.who === 'kid') return [a.x + (a.flip ? -6 : 6) * a.s, a.y - 200 * a.s, 70 * a.s];
	const c = castSvg(a.who, a.mood);
	return [a.x + (a.flip ? -1 : 1) * c.mouth[0] * a.s, a.y + c.mouth[1] * a.s, Math.abs(c.top) * a.s * 0.3];
}

function actorSvg(a: Actor, uid: string, look: Look): string {
	const rot = a.rot ? ` rotate(${a.rot})` : '';
	if (a.who === 'kid') {
		// avatar frame: 200 wide, feet at y≈246, head centred on (100, 88)
		const fx = a.flip ? -1 : 1;
		const body = drawAvatar(look, { pose: ARM[a.pose], riding: a.riding, t: 0, uid });
		const head: [number, number] = [a.x, a.y - (246 - 88) * a.s];
		return `<g transform="translate(${a.x} ${a.y})${rot} scale(${fx * a.s} ${a.s}) translate(-100 ${a.riding ? -266 : -246})">${body}</g>` +
			(a.mess ? messSvg(a.mess, a.x, a.y, a.s) : '') + (a.emote ? emoteSvg(a.emote, head[0], head[1], 62 * a.s) : '');
	}
	const c = castSvg(a.who, a.mood);
	return `<g transform="translate(${a.x} ${a.y})${rot} scale(${(a.flip ? -1 : 1) * a.s} ${a.s})">${c.svg}</g>`;
}

type Placed = { x: number; y: number; w: number; h: number; lines: string[]; size: number };
/** size every bubble, then place them top-down near their speaker without overlapping */
function placeBubbles(p: Panel): Placed[] {
	const placed: Placed[] = [];
	const n = p.bubbles.length;
	for (const [i, b] of p.bubbles.entries()) {
		const size = b.kind === 'shout' ? 23 : 21;
		const maxW = n > 1 ? 210 : 300;
		const lines = wrap(b.text, maxW - (b.kind === 'shout' ? 56 : 28), size);
		const pad = b.kind === 'shout' ? 40 : 26;
		const w = Math.min(maxW + (b.kind === 'shout' ? 30 : 0), Math.max(...lines.map((l) => l.length)) * size * 0.52 + pad);
		const h = lines.length * (size + 4) + (b.kind === 'shout' ? 34 : 20);
		const speaker = p.actors[b.speaker];
		const [mx] = speaker ? mouthOf(speaker) : [i % 2 ? PW - 20 : 20];
		const clampX = (x: number) => Math.min(PW - w - 8, Math.max(8, x));
		const tries = [clampX(mx - w / 2), clampX(i % 2 ? PW - w - 8 : 8), clampX(i % 2 ? 8 : PW - w - 8)];
		let y = p.caption ? 50 : 10, x = tries[0];
		const hits = (x: number, y: number) => placed.some((q) => x < q.x + q.w + 6 && x + w + 6 > q.x && y < q.y + q.h + 6 && y + h + 6 > q.y);
		for (let guard = 0; guard < 40; guard++) {
			const free = tries.find((tx) => !hits(tx, y));
			if (free !== undefined) { x = free; break; }
			y += 12;
		}
		placed.push({ x, y, w, h, lines, size });
	}
	return placed;
}

function bubbleSvg(b: Bubble, at: Placed, p: Panel): string {
	const { x, y, w, h, lines, size } = at, kind = b.kind;
	const speaker = p.actors[b.speaker];
	const [mx, my] = speaker ? mouthOf(speaker) : [x + w / 2, y + h];
	const cx = x + w / 2, by = y + h - (kind === 'shout' ? 6 : 0);
	// tail towards the speaker's mouth (stops short of the head)
	const tx = Math.max(x + 22, Math.min(x + w - 22, mx)), ty = Math.max(by + 14, Math.min(my - 12, by + 70));
	const text = lines.map((l, k) => `<tspan x="${cx}" dy="${k ? size + 4 : 0}">${esc(l)}</tspan>`).join('');
	const font = kind === 'shout' ? 'Luckiest Guy' : 'Gochi Hand';
	const tail = speaker ? (kind === 'think'
		? `<circle cx="${(cx + tx) / 2}" cy="${(by + ty) / 2}" r="7" fill="#fff" stroke="#111" stroke-width="3"/><circle cx="${tx}" cy="${ty - 6}" r="4" fill="#fff" stroke="#111" stroke-width="3"/>`
		: `<path d="M${tx - 12} ${by - 4} L${tx + (tx > cx ? 6 : -6)} ${ty} L${tx + 12} ${by - 4}" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`) : '';
	const shape = kind === 'shout'
		? `<path d="${spiky(x, y, w, h)}" fill="#fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`
		: kind === 'think' ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff" stroke="#111" stroke-width="4"/>`
		: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#fff" stroke="#111" stroke-width="4"/>`;
	const textTop = y + (kind === 'shout' ? 17 : 13) + size;
	// tail first (under the bubble edge), then bubble, then a patch hiding the tail's join
	return tail + shape + (speaker && kind !== 'think' ? `<path d="M${tx - 9} ${by - 5} L${tx + 9} ${by - 5}" stroke="#fff" stroke-width="6"/>` : '') +
		`<text x="${cx}" y="${textTop}" text-anchor="middle" font-family="${font}" font-size="${size}" fill="#111"${kind === 'whisper' ? ' font-style="italic" opacity=".8"' : ''}>${text}</text>`;
}
function spiky(x: number, y: number, w: number, h: number) {
	const pts: string[] = [], n = 18, cx = x + w / 2, cy = y + h / 2;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2, k = i % 2 ? 1 : 1.14;
		pts.push(`${(cx + Math.cos(a) * (w / 2) * k).toFixed(1)} ${(cy + Math.sin(a) * (h / 2 + 6) * k).toFixed(1)}`);
	}
	return 'M' + pts.join(' L') + 'Z';
}
function sfxSvg(s: Sfx): string {
	return `<text x="${s.x}" y="${s.y}" text-anchor="middle" transform="rotate(${s.rot} ${s.x} ${s.y})" font-family="Luckiest Guy" font-size="${s.size}" fill="${s.colour}" stroke="#111" stroke-width="7" paint-order="stroke" letter-spacing="1">${esc(s.text)}</text>` +
		`<text x="${s.x + 4}" y="${s.y + 5}" text-anchor="middle" transform="rotate(${s.rot} ${s.x} ${s.y})" font-family="Luckiest Guy" font-size="${s.size}" fill="none" stroke="#111" stroke-width="2" opacity=".35">${esc(s.text)}</text>`;
}
function fxSvg(fx: Panel['fx']): string {
	if (fx === 'speed') return Array.from({ length: 12 }, (_, i) => `<path d="M${10 + (i * 53) % 120} ${40 + i * 26} H${80 + (i * 53) % 120}" stroke="#111" stroke-width="3" stroke-linecap="round" opacity=".6"/>`).join('');
	if (fx === 'burst') return Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<path d="M${190 + Math.cos(a) * 130} ${190 + Math.sin(a) * 130} L${190 + Math.cos(a) * 190} ${190 + Math.sin(a) * 190}" stroke="#111" stroke-width="4" stroke-linecap="round" opacity=".55"/>`; }).join('');
	if (fx === 'stars') return Array.from({ length: 9 }, (_, i) => `<path transform="translate(${30 + (i * 97) % 320} ${30 + (i * 41) % 150}) scale(.9)" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3Z" fill="#fff" stroke="#111" stroke-width="2"/>`).join('');
	return '';
}

export function renderStrip(s: Strip, uid = 'cs'): string {
	const panels = s.panels.map((p, i) => {
		const id = `${uid}p${i}`;
		const actors = p.actors.map((a, k) => actorSvg(a, `${id}a${k}`, s.look)).join('');
		const behind = p.props.filter((x) => x.y < 300).map(propG).join(''), front = p.props.filter((x) => x.y >= 300).map(propG).join('');
		const cap = p.caption ? `<rect x="-2" y="-2" width="${Math.min(PW, p.caption.length * 10.5 + 30)}" height="40" fill="#ffe14d" stroke="#111" stroke-width="4"/><text x="12" y="27" font-family="Permanent Marker" font-size="18" fill="#111">${esc(p.caption)}</text>` : '';
		const spots = placeBubbles(p);
		const bubbles = p.bubbles.map((b, k) => bubbleSvg(b, spots[k], p)).join('');
		return `<g class="cs-panel" style="--i:${i}"><g transform="translate(${PX[i]} ${PY}) rotate(${[-0.8, 0.6, -0.4][i]} 190 190)">
			<clipPath id="${id}c"><rect width="${PW}" height="${PW}"/></clipPath>
			<g clip-path="url(#${id}c)">${bgSvg(p.bg, p.tint)}<rect width="${PW}" height="${PW}" fill="url(#${uid}dots)"/>${fxSvg(p.fx)}${behind}${actors}${front}${p.sfx.map(sfxSvg).join('')}${cap}${bubbles}</g>
			<rect width="${PW}" height="${PW}" fill="none" stroke="#111" stroke-width="7" filter="url(#${uid}wob)"/>
		</g></g>`;
	}).join('');
	const title = `<text x="${W / 2}" y="40" text-anchor="middle" font-family="Luckiest Guy" font-size="${Math.min(34, Math.floor(1150 / (s.title.length * 0.62)))}" fill="${s.colour}" stroke="#111" stroke-width="6" paint-order="stroke">${esc(s.title.toUpperCase())}</text>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(s.title)}: a comic strip starring ${esc(s.name)}">
		<defs>
			<pattern id="${uid}dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.4" fill="#000" opacity=".13"/></pattern>
			<filter id="${uid}wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
		</defs>
		<rect width="${W}" height="${H}" fill="#fffdf3"/>${title}${panels}</svg>`;
}
const propG = (p: Strip['panels'][number]['props'][number]) => `<g transform="translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${p.s})">${propSvg(p.id)}</g>`;
