// The comic's co-stars, props and backgrounds, drawn in the same fat-marker ink as the 2D avatars.
// Every co-star draws with its feet at (0, 0), about 150 units tall, facing right.
import type { BgId, CastId, Mood, PropId } from './types.ts';

const S = 'stroke="#111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const S3 = 'stroke="#111" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

/** eyes + mouth for a mood, centred on (x, y), size k */
export function face(x: number, y: number, mood: Mood, k = 1): string {
	const e = (ex: number, r = 7) => `<ellipse cx="${x + ex * k}" cy="${y}" rx="${r * k}" ry="${(r + 1) * k}" fill="#fff" ${S3}/>`;
	const p = (ex: number, dy = 1, r = 3.4) => `<circle cx="${x + ex * k}" cy="${y + dy * k}" r="${r * k}" fill="#111"/>`;
	const brows = (tilt: number) => `<path d="M${x - 16 * k} ${y - (12 + tilt) * k} L${x - 4 * k} ${y - (12 - tilt) * k} M${x + 16 * k} ${y - (12 + tilt) * k} L${x + 4 * k} ${y - (12 - tilt) * k}" ${S3} fill="none"/>`;
	const m = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}" ${S3}/>`;
	const X = (ex: number) => `<path d="M${x + (ex - 5) * k} ${y - 5 * k} L${x + (ex + 5) * k} ${y + 5 * k} M${x + (ex + 5) * k} ${y - 5 * k} L${x + (ex - 5) * k} ${y + 5 * k}" ${S3}/>`;
	switch (mood) {
		case 'shock': return e(-10, 9) + e(10, 9) + p(-10, 0, 2.6) + p(10, 0, 2.6) + `<ellipse cx="${x}" cy="${y + 20 * k}" rx="${7 * k}" ry="${9 * k}" fill="#3a0d14" ${S3}/>`;
		case 'angry': return e(-10) + e(10) + p(-9, 2) + p(9, 2) + brows(-5) + m(`M${x - 10 * k} ${y + 20 * k} Q${x} ${y + 12 * k} ${x + 10 * k} ${y + 20 * k}`);
		case 'sly': return e(-10) + e(10) + `<path d="M${x - 18 * k} ${y - 2 * k} L${x + 18 * k} ${y - 2 * k}" ${S3}/>` + p(-7, 3) + p(13, 3) + brows(4) + m(`M${x - 12 * k} ${y + 15 * k} Q${x + 2 * k} ${y + 24 * k} ${x + 14 * k} ${y + 12 * k}`);
		case 'dizzy': return X(-10) + X(10) + m(`M${x - 10 * k} ${y + 18 * k} q${5 * k} -${5 * k} ${10 * k} 0 t${10 * k} 0`);
		case 'sad': return e(-10) + e(10) + p(-10, 3) + p(10, 3) + brows(3) + m(`M${x - 10 * k} ${y + 22 * k} Q${x} ${y + 14 * k} ${x + 10 * k} ${y + 22 * k}`) + `<path d="M${x + 16 * k} ${y + 6 * k} q${3 * k} ${8 * k} 0 ${10 * k} q-${3 * k} -${2 * k} 0 -${10 * k}Z" fill="#7ef9ff" ${S3}/>`;
		case 'love': return heart(x - 10 * k, y, 0.9 * k) + heart(x + 10 * k, y, 0.9 * k) + m(`M${x - 12 * k} ${y + 14 * k} Q${x} ${y + 26 * k} ${x + 12 * k} ${y + 14 * k}`);
		default: return e(-10) + e(10) + p(-8) + p(12) + m(`M${x - 14 * k} ${y + 14 * k} Q${x} ${y + 28 * k} ${x + 14 * k} ${y + 14 * k}`, '#ff6b6b');
	}
}
export const heart = (x: number, y: number, s = 1, fill = '#ff3b6b') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-10 -2 -8 -10 -2 -8 Q0 -7 0 -4 Q0 -7 2 -8 C8 -10 10 -2 0 6Z" fill="${fill}" ${S3}/>`;
export function star(x: number, y: number, r: number, fill = '#ffcc00') {
	let d = '';
	for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`; }
	return `<path d="${d}Z" fill="${fill}" ${S3}/>`;
}
const legs = (w = 18, h = 26, col = '#111') => `<path d="M${-w} -${h} L${-w - 4} -2 L${-w - 14} 0 M${w} -${h} L${w + 4} -2 L${w + 14} 0" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const arms = (y: number, w: number, up = false) => `<path d="M${-w} ${y} Q${-w - 22} ${y + (up ? -28 : 6)} ${-w - 26} ${y + (up ? -44 : 22)} M${w} ${y} Q${w + 22} ${y + (up ? -28 : 6)} ${w + 26} ${y + (up ? -44 : 22)}" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/>`;

/** draw a co-star; returns its svg and where its mouth is (for speech-bubble tails) */
export function castSvg(id: CastId, mood: Mood): { svg: string; mouth: [number, number]; top: number } {
	const up = mood === 'angry' || mood === 'shock' || mood === 'love';
	switch (id) {
		case 'sandwich': return { top: -140, mouth: [0, -78], svg: legs() + arms(-70, 46, up) +
			`<path d="M-48 -40 Q-50 -60 -44 -64 L44 -64 Q50 -60 48 -40 Q0 -30 -48 -40Z" fill="#e8b46a" ${S}/>` +
			`<path d="M-54 -64 Q-40 -76 -26 -66 Q-12 -78 2 -66 Q16 -78 30 -66 Q44 -78 54 -64 Z" fill="#5fd068" ${S}/>` +
			`<path d="M-46 -70 L46 -70 L44 -78 L-44 -78Z" fill="#ff5a5a" ${S3}/>` +
			`<path d="M-50 -80 Q-52 -136 0 -138 Q52 -136 50 -80Z" fill="#f2c27a" ${S}/><path d="M-36 -112 l4 -4 M-10 -124 l4 -4 M20 -118 l4 -4" ${S3}/>` + face(0, -100, mood, 1.1) };
		case 'homeworkbot': return { top: -170, mouth: [0, -106], svg: legs(16, 30, '#111') + arms(-80, 38, up) +
			`<rect x="-40" y="-92" width="80" height="62" rx="4" fill="#f4f1ea" ${S}/><path d="M-30 -80 H30 M-30 -68 H30 M-30 -56 H20 M-30 -44 H24" stroke="#7aa7ff" stroke-width="2.5"/><path d="M-22 -86 L-22 -34" stroke="#ff6b6b" stroke-width="2"/>` +
			`<rect x="-36" y="-138" width="72" height="46" rx="6" fill="#d9dee5" ${S}/><path d="M0 -138 L0 -156" ${S3}/><circle cx="0" cy="-160" r="6" fill="#ff3b3b" ${S3}/>` +
			`<text x="26" y="-42" font-family="Permanent Marker" font-size="16" fill="#ff3b3b" transform="rotate(-12 26 -42)">A+</text>` + face(0, -118, mood, 0.95) };
		case 'stapler': return { top: -110, mouth: [34, -54], svg: legs(26, 18) +
			`<path d="M-60 -18 L60 -18 L60 -4 L-60 -4Z" fill="#555" ${S}/><path d="M-60 -22 Q-60 -66 -10 -70 L64 -60 Q70 -40 60 -24Z" fill="#d6283a" ${S}/>` +
			`<path d="M-10 -70 L64 -60" ${S3}/>` + face(24, -46, mood === 'happy' ? 'sly' : mood, 0.85) +
			`<path d="M8 -66 L20 -58 M40 -66 L30 -58" ${S3}/>` };
		case 'pigeon': return { top: -190, mouth: [36, -140], svg:
			`<path d="M-10 -6 L-14 0 M10 -6 L14 0" stroke="#ff9a3c" stroke-width="6" stroke-linecap="round"/><path d="M-10 -40 L-10 -6 M10 -40 L10 -6" stroke="#ff9a3c" stroke-width="5"/>` +
			`<ellipse cx="0" cy="-80" rx="52" ry="48" fill="#9aa3b5" ${S}/><path d="M-40 -90 Q-80 -70 -60 -40 Q-40 -56 -30 -64Z" fill="#7d879a" ${S3}/>` +
			`<path d="M18 -110 Q20 -150 44 -150 Q66 -148 64 -120 Q60 -100 34 -100Z" fill="#9aa3b5" ${S}/><path d="M20 -112 Q40 -96 60 -112" fill="none" stroke="#8fd0a8" stroke-width="6"/>` +
			`<path d="M62 -132 L82 -126 L62 -120Z" fill="#ffcc00" ${S3}/>` + face(42, -134, mood, 0.7) };
		case 'potato': return { top: -150, mouth: [2, -64], svg: legs(18, 22) + arms(-60, 40, up) +
			`<path d="M-44 -30 Q-58 -100 -10 -116 Q48 -124 48 -60 Q50 -20 -44 -30Z" fill="#c9965a" ${S}/><circle cx="-20" cy="-50" r="3" fill="#8a5a2a"/><circle cx="24" cy="-40" r="3" fill="#8a5a2a"/>` +
			`<path d="M-50 -110 Q0 -150 50 -110 Q0 -122 -50 -110Z" fill="#222" ${S}/><path d="M-4 -128 l6 6 m0 -6 l-6 6" stroke="#fff" stroke-width="3"/>` +
			face(2, -80, mood, 1) + `<path d="M-22 -92 L-4 -84 M-22 -80 Q-10 -76 -4 -82" fill="#111" ${S3}/><ellipse cx="-12" cy="-80" rx="8" ry="7" fill="#111"/>` };
		case 'jellyking': return { top: -170, mouth: [0, -60], svg:
			`<path d="M-56 0 Q-62 -86 -40 -106 Q0 -124 40 -106 Q62 -86 56 0 Q40 8 28 0 Q14 8 0 0 Q-14 8 -28 0 Q-40 8 -56 0Z" fill="#6fe07a" ${S}/>` +
			`<path d="M-30 -92 Q-20 -100 -10 -96" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>` +
			`<path d="M-30 -110 L-34 -142 L-16 -124 L0 -150 L16 -124 L34 -142 L30 -110Z" fill="#ffcc00" ${S}/><circle cx="0" cy="-128" r="5" fill="#ff3b3b" ${S3}/>` + face(0, -70, mood, 1.15) };
		case 'calculator': return { top: -160, mouth: [0, -96], svg: legs(18, 24) + arms(-70, 38, up) +
			`<rect x="-38" y="-150" width="76" height="126" rx="10" fill="#4a5568" ${S}/><rect x="-28" y="-138" width="56" height="26" rx="3" fill="#b6f5c9" ${S3}/>` +
			`<text x="0" y="-118" text-anchor="middle" font-family="Bangers" font-size="18" fill="#111">58008</text>` +
			[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${-26 + c * 19}" y="${-70 + r * 15}" width="14" height="10" rx="2" fill="#e2e8f0" stroke="#111" stroke-width="2"/>`).join('')).join('') + face(0, -96, mood, 0.85) };
		case 'pencil': return { top: -200, mouth: [0, -110], svg: legs(12, 24) + arms(-96, 22, up) +
			`<path d="M-20 -24 L-20 -160 L20 -160 L20 -24Z" fill="#ffcc00" ${S}/><path d="M-20 -24 L0 0 L20 -24Z" fill="#f2c27a" ${S}/><path d="M-6 -8 L0 0 L6 -8Z" fill="#111"/>` +
			`<rect x="-22" y="-178" width="44" height="18" fill="#c0c6cc" ${S3}/><path d="M-22 -178 Q-22 -198 0 -198 Q22 -198 22 -178Z" fill="#ff7ac8" ${S}/>` + face(0, -116, mood, 0.85) };
		case 'gremlin': return { top: -110, mouth: [0, -48], svg: legs(12, 16) + arms(-40, 26, true) +
			`<path d="M-30 -14 Q-40 -76 0 -80 Q40 -76 30 -14 Q0 -4 -30 -14Z" fill="#a57cff" ${S}/><path d="M-26 -66 L-48 -96 L-14 -76Z M26 -66 L48 -96 L14 -76Z" fill="#a57cff" ${S}/>` +
			face(0, -52, mood === 'happy' ? 'sly' : mood, 0.85) + `<path d="M40 -96 q10 4 4 14 q-4 6 -10 4" fill="#111" ${S3}/>` };
		case 'dragon': return { top: -170, mouth: [44, -116], svg: legs(22, 22, '#2e9e5b') +
			`<path d="M-60 -60 L-110 -110 L-90 -60 L-120 -40 L-60 -40Z" fill="#7dff8a" ${S}/><ellipse cx="-4" cy="-56" rx="52" ry="44" fill="#3fae5a" ${S}/><ellipse cx="0" cy="-48" rx="30" ry="26" fill="#c9f5c2"/>` +
			`<path d="M-50 -30 Q-90 -20 -96 10" fill="none" stroke="#3fae5a" stroke-width="14" stroke-linecap="round"/>` +
			`<circle cx="36" cy="-118" r="32" fill="#3fae5a" ${S}/><path d="M20 -146 L14 -170 L32 -150 M48 -148 L58 -170 L54 -146" fill="#ffcc00" ${S3}/>` + face(38, -120, mood, 0.8) };
		case 'robochef': return { top: -200, mouth: [0, -112], svg: legs(18, 26) + arms(-80, 42, up) +
			`<rect x="-42" y="-96" width="84" height="70" rx="12" fill="#c0c6cc" ${S}/><rect x="-26" y="-82" width="52" height="34" rx="6" fill="#fff" ${S3}/>` +
			`<rect x="-34" y="-140" width="68" height="46" rx="10" fill="#c0c6cc" ${S}/>` +
			`<path d="M-30 -140 Q-46 -170 -20 -172 Q-14 -196 6 -186 Q28 -200 32 -172 Q50 -168 30 -140Z" fill="#fff" ${S}/>` + face(0, -122, mood, 0.85) };
		case 'cloud': return { top: -150, mouth: [0, -86], svg:
			`<path d="M-60 -60 Q-80 -60 -76 -86 Q-80 -116 -46 -112 Q-40 -146 -4 -136 Q20 -156 44 -128 Q78 -130 72 -96 Q92 -80 70 -60Z" fill="#8a94a6" ${S}/>` +
			`<path d="M-40 -46 L-48 -26 M-10 -46 L-18 -26 M20 -46 L12 -26 M48 -46 L40 -26" stroke="#2b6fff" stroke-width="5" stroke-linecap="round"/>` + face(0, -94, mood === 'happy' ? 'sad' : mood, 1) };
		case 'alien': return { top: -160, mouth: [0, -86], svg: legs(14, 24, '#3fae5a') + arms(-64, 26, up) +
			`<path d="M-26 -30 Q-30 -70 0 -72 Q30 -70 26 -30Z" fill="#7dff8a" ${S}/><ellipse cx="0" cy="-104" rx="40" ry="36" fill="#7dff8a" ${S}/>` +
			`<path d="M-16 -136 L-26 -158 M16 -136 L26 -158" ${S3}/><circle cx="-26" cy="-160" r="6" fill="#ffcc00" ${S3}/><circle cx="26" cy="-160" r="6" fill="#ffcc00" ${S3}/>` +
			`<ellipse cx="0" cy="-108" rx="16" ry="14" fill="#fff" ${S3}/><circle cx="2" cy="-106" r="7" fill="#111"/>` + `<path d="M-12 -86 Q0 ${mood === 'sad' || mood === 'angry' ? -92 : -78} 12 -86" fill="none" ${S3}/>` };
		case 'sock': return { top: -170, mouth: [6, -96], svg:
			`<path d="M-30 -168 L30 -168 L30 -50 Q30 -8 -20 -4 Q-56 -2 -54 -26 Q-52 -46 -30 -50Z" fill="#ff7ac8" ${S}/>` +
			`<path d="M-30 -150 H30 M-30 -136 H30" stroke="#fff" stroke-width="6"/><circle cx="-34" cy="-22" r="5" fill="#111"/>` + face(4, -100, mood, 0.95) };
		case 'owl': return { top: -170, mouth: [0, -96], svg: legs(14, 12, '#ff9a3c') +
			`<ellipse cx="0" cy="-70" rx="50" ry="62" fill="#a0703c" ${S}/><ellipse cx="0" cy="-54" rx="30" ry="34" fill="#f3d9a8"/>` +
			`<path d="M-40 -118 L-52 -150 L-20 -126Z M40 -118 L52 -150 L20 -126Z" fill="#a0703c" ${S}/>` +
			`<circle cx="-18" cy="-102" r="16" fill="#fff" ${S3}/><circle cx="18" cy="-102" r="16" fill="#fff" ${S3}/><path d="M-36 -102 H36" ${S3}/>` +
			`<circle cx="-16" cy="-100" r="5" fill="#111"/><circle cx="20" cy="-100" r="5" fill="#111"/><path d="M-6 -86 L6 -86 L0 -76Z" fill="#ffcc00" ${S3}/>` +
			`<path d="M-20 -140 L20 -140 L28 -130 L-28 -130Z" fill="#111" ${S3}/><path d="M24 -134 L34 -116" stroke="#ffcc00" stroke-width="3"/>` };
		case 'duck': return { top: -130, mouth: [40, -86], svg:
			`<path d="M-50 -40 Q-60 -4 0 -2 Q60 -4 54 -40 Q40 -70 0 -66 Q-30 -64 -50 -40Z" fill="#ffd23a" ${S}/><path d="M-60 -44 Q-74 -60 -56 -58" fill="#ffd23a" ${S3}/>` +
			`<circle cx="20" cy="-90" r="28" fill="#ffd23a" ${S}/><path d="M42 -88 Q70 -86 66 -76 Q52 -70 40 -78Z" fill="#ff9a3c" ${S3}/>` + face(18, -96, mood, 0.65) };
	}
}

/** props, drawn centred on (0, 0) */
export function propSvg(id: PropId): string {
	switch (id) {
		case 'pizza': return `<circle r="40" fill="#e8b46a" ${S}/><circle r="32" fill="#ff6b3a"/><path d="M0 0 L0 -40 M0 0 L35 20 M0 0 L-35 20" stroke="#111" stroke-width="4"/>${[[-14, -16], [14, -8], [-6, 16], [18, 18], [-20, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#c0392b" stroke="#111" stroke-width="2"/>`).join('')}`;
		case 'jelly': return `<path d="M-44 20 Q-50 -30 -30 -40 Q0 -50 30 -40 Q50 -30 44 20Z" fill="#ff5a8a" ${S}/><path d="M-50 20 L50 20 L44 30 L-44 30Z" fill="#fff" ${S3}/><path d="M-24 -26 q8 -6 14 -2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`;
		case 'pie': return `<path d="M-40 0 L40 0 L32 16 L-32 16Z" fill="#c0c6cc" ${S}/><path d="M-44 0 Q-40 -30 0 -32 Q40 -30 44 0Z" fill="#fff" ${S}/><circle cx="0" cy="-30" r="8" fill="#ff3b3b" ${S3}/>`;
		case 'rocket': return `<path d="M0 -60 Q26 -30 20 30 L-20 30 Q-26 -30 0 -60Z" fill="#e5484d" ${S}/><circle cy="-14" r="10" fill="#7ef9ff" ${S3}/><path d="M-20 10 L-36 34 L-20 30 M20 10 L36 34 L20 30" fill="#ffcc00" ${S3}/><path d="M-12 32 Q0 70 12 32Z" fill="#ffcc00" ${S3}/>`;
		case 'books': return [0, 1, 2, 3].map((i) => `<rect x="${-40 + (i % 2) * 6}" y="${-i * 18}" width="80" height="18" rx="3" fill="${['#2b6fff', '#e5484d', '#22c55e', '#ffcc00'][i]}" ${S3}/>`).join('');
		case 'treasure': return `<rect x="-40" y="-20" width="80" height="44" rx="4" fill="#a0522d" ${S}/><path d="M-40 -20 Q0 -60 40 -20Z" fill="#c47a3a" ${S}/><rect x="-6" y="-10" width="12" height="14" fill="#ffcc00" ${S3}/>${star(-24, -40, 8)}${star(26, -46, 7)}<circle cx="0" cy="-44" r="8" fill="#ffcc00" ${S3}/>`;
		case 'banana': return `<path d="M-30 6 Q0 26 32 -10 Q36 -16 30 -16 Q4 8 -26 -2 Q-34 0 -30 6Z" fill="#ffd23a" ${S}/><path d="M30 -16 L36 -22" ${S3}/>`;
		case 'cake': return `<rect x="-40" y="-30" width="80" height="44" rx="6" fill="#ff9ad0" ${S}/><path d="M-40 -16 Q-30 -6 -20 -16 Q-10 -6 0 -16 Q10 -6 20 -16 Q30 -6 40 -16" fill="none" stroke="#fff" stroke-width="5"/><rect x="-4" y="-56" width="8" height="26" fill="#7ef9ff" ${S3}/><path d="M0 -58 Q-6 -68 0 -76 Q6 -68 0 -58Z" fill="#ffcc00" ${S3}/>`;
		case 'balloons': return ['#e5484d', '#2b6fff', '#ffcc00'].map((c, i) => `<path d="M${(i - 1) * 4} 40 Q${(i - 1) * 20} 0 ${(i - 1) * 26} -20" fill="none" stroke="#111" stroke-width="2"/><ellipse cx="${(i - 1) * 26}" cy="${-40 - (i % 2) * 10}" rx="18" ry="22" fill="${c}" ${S3}/>`).join('');
		case 'trophy': return `<path d="M-26 -50 L26 -50 Q26 -10 0 -6 Q-26 -10 -26 -50Z" fill="#ffcc00" ${S}/><path d="M-26 -42 Q-44 -40 -30 -22 M26 -42 Q44 -40 30 -22" fill="none" ${S3}/><rect x="-6" y="-8" width="12" height="18" fill="#ffcc00" ${S3}/><rect x="-22" y="10" width="44" height="12" rx="2" fill="#a0522d" ${S3}/>${star(0, -32, 10, '#fff')}`;
		case 'duckie': return `<ellipse cx="0" cy="0" rx="24" ry="16" fill="#ffd23a" ${S}/><circle cx="14" cy="-18" r="12" fill="#ffd23a" ${S}/><path d="M24 -18 L34 -16 L24 -12Z" fill="#ff9a3c" ${S3}/><circle cx="16" cy="-20" r="2.5" fill="#111"/>`;
		case 'umbrella': return `<path d="M-50 0 Q-50 -50 0 -52 Q50 -50 50 0 Q38 -10 25 0 Q12 -10 0 0 Q-12 -10 -25 0 Q-38 -10 -50 0Z" fill="#e5484d" ${S}/><path d="M0 0 L0 50 Q0 60 -10 56" fill="none" ${S}/>`;
		case 'magnet': return `<path d="M-30 30 L-30 -10 Q-30 -40 0 -40 Q30 -40 30 -10 L30 30 L12 30 L12 -10 Q12 -22 0 -22 Q-12 -22 -12 -10 L-12 30Z" fill="#e5484d" ${S}/><rect x="-30" y="18" width="18" height="12" fill="#c0c6cc" stroke="#111" stroke-width="2"/><rect x="12" y="18" width="18" height="12" fill="#c0c6cc" stroke="#111" stroke-width="2"/>`;
		case 'comma': return `<path d="M0 -30 Q22 -30 20 0 Q16 30 -14 40 Q4 20 0 8 Q-20 6 -18 -12 Q-16 -30 0 -30Z" fill="#111"/>`;
		case 'clock': return `<circle r="36" fill="#fff" ${S}/><path d="M0 0 L0 -24 M0 0 L18 8" ${S}/><path d="M-30 -36 L-40 -46 M30 -36 L40 -46" ${S}/><circle cx="-38" cy="-44" r="8" fill="#ffcc00" ${S3}/><circle cx="38" cy="-44" r="8" fill="#ffcc00" ${S3}/>`;
		case 'sandwichstack': return [0, 1, 2, 3, 4].map((i) => `<rect x="-40" y="${-i * 14}" width="80" height="12" rx="5" fill="${['#f2c27a', '#5fd068', '#ff5a5a', '#ffe14d', '#f2c27a'][i]}" ${S3}/>`).join('');
		case 'trampoline': return `<path d="M-60 0 Q0 22 60 0" fill="none" stroke="#2b6fff" stroke-width="10"/><path d="M-60 0 L-60 30 M60 0 L60 30 M-30 8 L-36 30 M30 8 L36 30" ${S}/><path d="M-60 0 Q0 22 60 0" fill="none" ${S3}/>`;
		case 'cannon': return `<path d="M-40 0 L30 -30 L38 -12 L-32 18Z" fill="#8a5cf6" ${S}/><circle cx="-20" cy="20" r="14" fill="#a0522d" ${S}/><path d="M40 -26 L60 -40 M44 -16 L66 -18 M42 -6 L62 4" stroke="#ff3b3b" stroke-width="4" stroke-linecap="round"/>`;
		case 'crown': return `<path d="M-30 10 L-34 -24 L-16 -6 L0 -30 L16 -6 L34 -24 L30 10Z" fill="#ffcc00" ${S}/><circle cx="0" cy="-2" r="5" fill="#2b6fff" ${S3}/>`;
		case 'rainbow': return ['#ff3b3b', '#ff9a2b', '#ffe14d', '#4dd96b', '#3b8cff', '#8a4dff'].map((c, i) => `<path d="M${-120 + i * 12} 0 A${120 - i * 12} ${100 - i * 10} 0 0 1 ${120 - i * 12} 0" fill="none" stroke="${c}" stroke-width="12"/>`).join('') + `<path d="M-126 0 A126 106 0 0 1 126 0 M-54 0 A54 44 0 0 1 54 0" fill="none" ${S3}/>`;
		case 'socks': return `<path d="M-30 -30 L-10 -30 L-10 10 Q-10 24 -26 24 Q-40 24 -38 12 L-30 0Z" fill="#22c55e" ${S3}/><path d="M10 -30 L30 -30 L30 10 Q30 24 14 24 Q0 24 2 12 L10 0Z" fill="#ff9a3c" ${S3}/>`;
	}
}

/** panel backgrounds, 380×380 */
export function bgSvg(id: BgId, tint: string): string {
	const floor = (c: string, y = 300) => `<rect x="0" y="${y}" width="380" height="${380 - y}" fill="${c}"/><path d="M0 ${y} H380" ${S3}/>`;
	switch (id) {
		case 'kitchen': return `<rect width="380" height="380" fill="#fff3c4"/>` + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 64 + 8}" y="40" width="54" height="70" rx="4" fill="#ffd8a8" ${S3}/>`).join('') + floor('#e8d2b0') + `<path d="M0 300 L380 300" ${S}/>` + Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="${300 + (i % 2) * 40}" width="40" height="40" fill="#fff8ec"/>`).join('');
		case 'classroom': return `<rect width="380" height="380" fill="#eaf4ff"/><rect x="40" y="36" width="300" height="130" rx="6" fill="#2e5e4e" ${S}/><path d="M70 80 q20 -14 40 0 M140 70 h60 M220 96 l40 -20" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><text x="70" y="140" font-family="Gochi Hand" font-size="26" fill="#fff">2 + 2 = 🐟</text>` + floor('#c9a46a');
		case 'space': return `<rect width="380" height="380" fill="#1b1340"/>` + Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 97) % 380}" cy="${(i * 53) % 300}" r="${1 + (i % 3)}" fill="#fff"/>`).join('') + `<circle cx="320" cy="70" r="34" fill="#ff9a3c" ${S}/><ellipse cx="320" cy="70" rx="58" ry="12" fill="none" stroke="#ffd23a" stroke-width="5"/>` + floor('#8a8fa8') + `<circle cx="80" cy="330" r="14" fill="#6c7088" ${S3}/><circle cx="260" cy="350" r="10" fill="#6c7088" ${S3}/>`;
		case 'park': return `<rect width="380" height="380" fill="#bfe6ff"/><circle cx="320" cy="60" r="30" fill="#ffe14d" ${S}/><path d="M40 70 q20 -20 40 0 q20 -20 40 0Z" fill="#fff" ${S3}/><path d="M60 300 L60 220" stroke="#8a5a2a" stroke-width="14"/><circle cx="60" cy="200" r="46" fill="#3fae5a" ${S}/>` + floor('#7ccf6a');
		case 'castle': return `<rect width="380" height="380" fill="#ffd9ec"/><path d="M220 300 V140 H240 V120 H260 V140 H280 V120 H300 V140 H320 V120 H340 V140 H360 V300Z" fill="#b8b2c8" ${S}/><path d="M270 300 V250 Q290 230 310 250 V300Z" fill="#6a4a3a" ${S3}/><path d="M290 120 V80 L320 90 L290 100" fill="#e5484d" ${S3}/>` + floor('#9fd86a');
		case 'lab': return `<rect width="380" height="380" fill="#e6fff7"/><rect x="20" y="180" width="340" height="20" fill="#c0c6cc" ${S3}/>` + [[60, '#7dff8a'], [130, '#ff7ac8'], [290, '#7ef9ff']].map(([x, c]) => `<path d="M${x} 180 L${x} 130 L${(x as number) - 16} 130 L${(x as number) - 16} 120 L${(x as number) + 16} 120 L${(x as number) + 16} 130 L${x} 130" fill="none" ${S3}/><path d="M${(x as number) - 24} 180 L${(x as number) - 8} 140 L${(x as number) + 8} 140 L${(x as number) + 24} 180Z" fill="${c}" ${S3}/>`).join('') + floor('#d7dde5');
		case 'beach': return `<rect width="380" height="380" fill="#9ee3ff"/><circle cx="70" cy="70" r="32" fill="#ffe14d" ${S}/><rect x="0" y="230" width="380" height="70" fill="#3f9bff"/><path d="M0 240 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fff" stroke-width="4"/>` + floor('#ffe0a0');
		case 'sky': return `<rect width="380" height="380" fill="#8fd3ff"/>` + [[60, 90], [260, 60], [180, 260]].map(([x, y]) => `<path d="M${x} ${y} q20 -26 46 -6 q26 -16 40 8 q20 2 10 18 h-96 q-16 -4 0 -20Z" fill="#fff" ${S3}/>`).join('');
		case 'underwater': return `<rect width="380" height="380" fill="#1f8fd6"/>` + Array.from({ length: 12 }, (_, i) => `<circle cx="${(i * 71) % 380}" cy="${(i * 37) % 260 + 20}" r="${3 + (i % 4)}" fill="none" stroke="#fff" stroke-width="2"/>`).join('') + `<path d="M40 300 q-10 -60 10 -90 M60 300 q16 -50 -4 -80" stroke="#22c55e" stroke-width="10" fill="none" stroke-linecap="round"/>` + floor('#f2d38a');
		case 'stage': return `<rect width="380" height="380" fill="#3a1a4a"/><path d="M0 0 H70 Q60 160 0 300Z M380 0 H310 Q320 160 380 300Z" fill="#d6283a" ${S}/><ellipse cx="190" cy="300" rx="150" ry="20" fill="#ffe14d55"/>` + floor('#a0522d');
		case 'bedroom': return `<rect width="380" height="380" fill="#efe6ff"/><rect x="250" y="50" width="90" height="80" fill="#bfe6ff" ${S3}/><path d="M295 50 V130 M250 90 H340" ${S3}/><rect x="20" y="220" width="160" height="60" rx="10" fill="#ff9ad0" ${S}/><rect x="20" y="200" width="50" height="30" rx="8" fill="#fff" ${S3}/>` + floor('#d9c6a5');
		default: { // burst: radial action lines
			const rays = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, b = a + Math.PI / 18; return `<path d="M190 190 L${190 + Math.cos(a) * 400} ${190 + Math.sin(a) * 400} L${190 + Math.cos(b) * 400} ${190 + Math.sin(b) * 400}Z" fill="${i % 2 ? '#fff' : tint}"/>`; }).join('');
			return `<rect width="380" height="380" fill="${tint}"/>${rays}`;
		}
	}
}

/** little marks around a head: shock lines, sweat drops, dizzy stars… (centred on the head) */
export function emoteSvg(e: string, x: number, y: number, r: number): string {
	switch (e) {
		case 'shock': return `<path d="M${x - r - 10} ${y - r} l-14 -14 M${x} ${y - r - 14} l0 -18 M${x + r + 10} ${y - r} l14 -14" stroke="#111" stroke-width="5" stroke-linecap="round"/>`;
		case 'confused': return `<text x="${x + r}" y="${y - r}" font-family="Luckiest Guy" font-size="46" fill="#2b6fff" stroke="#111" stroke-width="2.5" paint-order="stroke">?</text>`;
		case 'dizzy': return [0, 1, 2].map((i) => star(x + Math.cos(i * 2.1) * (r + 6), y - r * 0.9 + Math.sin(i * 2.1) * 10, 9)).join('') + `<ellipse cx="${x}" cy="${y - r * 0.9}" rx="${r + 6}" ry="12" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="6 6"/>`;
		case 'love': return heart(x - r, y - r, 1.6) + heart(x + r, y - r - 12, 1.2);
		case 'sweat': return `<path d="M${x + r} ${y - r * 0.4} q10 18 0 22 q-10 -4 0 -22Z" fill="#7ef9ff" ${S3}/><path d="M${x + r + 18} ${y - r * 0.8} q8 14 0 18 q-8 -4 0 -18Z" fill="#7ef9ff" ${S3}/>`;
		case 'sleep': return `<text x="${x + r}" y="${y - r}" font-family="Luckiest Guy" font-size="30" fill="#fff" stroke="#111" stroke-width="2" paint-order="stroke">Z z z</text>`;
		case 'idea': return `<circle cx="${x}" cy="${y - r - 34}" r="18" fill="#ffe14d" ${S3}/><rect x="${x - 8}" y="${y - r - 18}" width="16" height="10" fill="#c0c6cc" ${S3}/><path d="M${x - 30} ${y - r - 44} l-10 -6 M${x + 30} ${y - r - 44} l10 -6 M${x} ${y - r - 62} l0 -12" stroke="#111" stroke-width="4" stroke-linecap="round"/>`;
		case 'angry': return `<path d="M${x + r - 6} ${y - r - 6} l10 10 m0 -10 l-10 10 M${x + r + 8} ${y - r - 6} l10 10 m0 -10 l-10 10" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/>`;
		default: return '';
	}
}

/** slime / pie / confetti splatted over someone (centred on body) */
export function messSvg(m: string, x: number, y: number, s: number): string {
	switch (m) {
		case 'jelly': return `<path transform="translate(${x} ${y}) scale(${s})" d="M-70 -190 Q-40 -220 0 -200 Q40 -224 70 -190 L66 -150 Q74 -120 60 -116 Q54 -140 46 -120 L40 -160 Q20 -150 0 -158 Q-20 -150 -40 -160 L-44 -110 Q-56 -100 -60 -130 Q-76 -140 -70 -190Z" fill="#6fe07a" fill-opacity=".85" ${S}/>`;
		case 'pie': return `<path transform="translate(${x} ${y}) scale(${s})" d="M-56 -190 Q-30 -214 0 -200 Q30 -216 56 -190 Q64 -170 48 -158 Q52 -140 36 -146 Q30 -128 18 -140 Q4 -124 -6 -142 Q-22 -126 -30 -146 Q-48 -138 -46 -158 Q-64 -168 -56 -190Z" fill="#fff" ${S}/><circle transform="translate(${x} ${y}) scale(${s})" cx="0" cy="-200" r="12" fill="#ff3b3b" ${S3}/>`;
		case 'confetti': return Array.from({ length: 24 }, (_, i) => `<rect x="${x + ((i * 37) % 160) - 80}" y="${y - 260 + ((i * 53) % 220)}" width="10" height="5" fill="${['#ff3b3b', '#ffcc00', '#2b6fff', '#22c55e', '#ff7ac8'][i % 5]}" stroke="#111" stroke-width="1.5" transform="rotate(${(i * 47) % 180} ${x + ((i * 37) % 160) - 80} ${y - 260 + ((i * 53) % 220)})"/>`).join('');
		case 'soot': return `<g transform="translate(${x} ${y}) scale(${s})" opacity=".55"><circle cx="-20" cy="-160" r="30" fill="#333"/><circle cx="24" cy="-170" r="26" fill="#333"/><circle cx="0" cy="-120" r="28" fill="#333"/></g><path d="M${x - 30} ${y - 240 * s} q-6 -20 6 -34 M${x + 20} ${y - 240 * s} q8 -20 -4 -36" stroke="#555" stroke-width="5" fill="none" stroke-linecap="round"/>`;
		case 'feathers': return Array.from({ length: 8 }, (_, i) => `<path transform="translate(${x + ((i * 43) % 180) - 90} ${y - 250 + ((i * 61) % 200)}) rotate(${i * 40})" d="M0 -14 Q10 0 0 14 Q-10 0 0 -14Z M0 -14 L0 14" fill="#fff" ${S3}/>`).join('');
		case 'water': return `<path d="M${x - 90} ${y - 250} q30 40 0 80 M${x + 90} ${y - 250} q-30 40 0 80" stroke="#3f9bff" stroke-width="10" fill="none" stroke-linecap="round"/>` + Array.from({ length: 10 }, (_, i) => `<path transform="translate(${x + ((i * 41) % 180) - 90} ${y - 230 + ((i * 59) % 200)})" d="M0 -8 q6 10 0 14 q-6 -4 0 -14Z" fill="#7ef9ff" ${S3}/>`).join('');
		default: return '';
	}
}
