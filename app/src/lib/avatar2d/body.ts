// Bodies: arms (posed), tops, bottoms, shoes and full costumes.
import { colourOf, type Look } from '#lib/avatar/catalog.ts';
import { S, S3, star, sparkle, tube } from './ink.ts';

export type ArmPose = 'down' | 'up' | 'out' | 'wave1' | 'wave2' | 'hip';
export type Pose = { l: ArmPose; r: ArmPose };

/** shoulder at (100 ± 30, 150); returns the arm curve and where the hand goes */
export function armPath(side: -1 | 1, p: ArmPose) {
	const s = side, x0 = 100 + 30 * s;
	const [cx, cy, hx, hy] = {
		down: [x0 + 22 * s, 168, x0 + 22 * s, 196],
		up: [x0 + 22 * s, 128, x0 + 30 * s, 102],
		out: [x0 + 30 * s, 150, x0 + 48 * s, 138],
		wave1: [x0 + 26 * s, 130, x0 + 42 * s, 104],
		wave2: [x0 + 24 * s, 126, x0 + 20 * s, 98],
		hip: [x0 + 30 * s, 172, x0 + 8 * s, 192]
	}[p];
	return { d: `M${x0} 150 Q${cx} ${cy} ${hx} ${hy}`, hx, hy, ex: (x0 + 2 * cx + hx) / 4, ey: (150 + 2 * cy + hy) / 4 };
}

/** what the clothes layer needs to know to draw arms and legs */
export type Dressed = {
	defs: string; back: string; legs: string; torso: string; over: string;
	sleeve: string | null; longSleeves: boolean; hand: string | null; hat: string | null;
};

const TORSO = 'M68 140 Q100 132 132 140 L136 196 Q100 204 64 196Z';
const torso = (fill: string) => `<path d="${TORSO}" fill="${fill}" ${S}/>`;
const clip = (u: string, id: string, inner: string) => `<g clip-path="url(#${u}-${id})">${inner}</g>`;

// ---- tops ----
function top(id: string | null, c: string, u: string): Pick<Dressed, 'back' | 'torso' | 'longSleeves'> {
	const T = torso(c);
	const inTorso = (inner: string) => clip(u, 'torso', inner) + `<path d="${TORSO}" fill="none" ${S}/>`;
	switch (id) {
		case 'top-tank': return { back: '', torso: T + `<path d="M84 138 Q100 152 116 138" fill="none" ${S3}/>`, longSleeves: false };
		case 'top-stripe': return { back: '', torso: T + inTorso([152, 168, 184, 200].map((y) => `<rect x="50" y="${y}" width="100" height="7" fill="#fff"/>`).join('')), longSleeves: false };
		case 'top-hoodie': return { back: `<path d="M64 146 Q60 110 100 112 Q140 110 136 146Z" fill="${c}" ${S}/>`, torso: T + `<path d="M80 176 L120 176 L123 194 L77 194Z" fill="none" ${S3}/><path d="M92 142 L90 166 M108 142 L110 166" ${S3}/>`, longSleeves: true };
		case 'top-sweater': return { back: '', torso: T + inTorso(`<path d="M50 164 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8" fill="none" stroke="#fff" stroke-width="4"/>`) + `<path d="M66 190 L134 190" stroke="#111" stroke-width="2.5" stroke-dasharray="3 4"/>`, longSleeves: true };
		case 'top-flame': return { back: '', torso: T + `<path d="M76 198 Q72 174 86 168 Q86 182 94 184 Q90 160 104 150 Q104 170 114 174 Q114 162 122 160 Q132 180 124 198Z" fill="#ff9a3c" ${S3}/><path d="M90 198 Q90 186 98 182 Q100 190 106 190 Q108 184 114 186 Q118 194 114 198Z" fill="#ffcc00"/>`, longSleeves: false };
		case 'top-jersey': return { back: '', torso: T + `<path d="M84 138 L100 156 L116 138" fill="#fff" ${S3}/>` + inTorso(`<rect x="50" y="182" width="100" height="6" fill="#fff"/>`) + `<circle cx="100" cy="176" r="10" fill="#fff" ${S3}/>${star(100, 176, 6, '#111', '')}`, longSleeves: false };
		case 'top-flannel': return { back: '', torso: T + inTorso([70, 86, 102, 118].map((x) => `<rect x="${x}" y="130" width="6" height="90" fill="#0004"/>`).join('') + [150, 166, 182, 198].map((y) => `<rect x="50" y="${y}" width="100" height="6" fill="#0004"/>`).join('')) + `<path d="M100 140 L100 200" ${S3}/>`, longSleeves: true };
		case 'top-bomber': return { back: '', torso: T + `<path d="M80 138 Q100 148 120 138" fill="none" stroke="#111" stroke-width="7"/><path d="M100 144 L100 198" stroke="#ccc" stroke-width="3"/><path d="M66 190 Q100 198 134 190" fill="none" stroke="#111" stroke-width="7"/>${star(80, 160, 6, '#ffcc00')}`, longSleeves: true };
		case 'top-denim': return { back: '', torso: T + `<path d="M82 138 L94 154 L100 142 L106 154 L118 138" fill="#fff8" ${S3}/><rect x="74" y="160" width="18" height="12" rx="2" fill="none" ${S3}/><rect x="108" y="160" width="18" height="12" rx="2" fill="none" ${S3}/><circle cx="100" cy="176" r="2.5" fill="#111"/><circle cx="100" cy="192" r="2.5" fill="#111"/>`, longSleeves: true };
		case 'top-galaxy': return { back: `<path d="M64 146 Q60 110 100 112 Q140 110 136 146Z" fill="${c}" ${S}/>`, torso: T + inTorso(`<rect x="50" y="130" width="100" height="90" fill="#1d1450aa"/>` + [[78, 158], [112, 150], [96, 176], [124, 186], [80, 194]].map(([x, y], i) => i % 2 ? star(x, y, 5, '#fff', '') : sparkle(x, y, 4, '#7ef9ff')).join('')), longSleeves: true };
		default: return { back: '', torso: T, longSleeves: false }; // top-tee
	}
}

// ---- bottoms (legs from y=200 to 232) ----
function bottom(id: string | null, c: string, skin: string, u: string): { legs: string; over: string } {
	const hips = (fill: string) => `<path d="M64 188 L136 188 L135 210 L65 210Z" fill="${fill}" ${S}/>`;
	const leg = (fill: string, y0 = 204) => `<rect x="78" y="${y0}" width="17" height="${232 - y0}" fill="${fill}" ${S}/><rect x="105" y="${y0}" width="17" height="${232 - y0}" fill="${fill}" ${S}/>`;
	const trousers = (fill: string) => leg(fill) + hips(fill);
	const shorts = (fill: string) => leg(skin) + `<path d="M64 188 L136 188 L137 220 L103 220 L100 212 L97 220 L63 220Z" fill="${fill}" ${S}/>`;
	const skirt = (fill: string, extra = '') => ({ legs: leg(skin), over: `<path d="M64 192 L136 192 L150 224 Q100 232 50 224Z" fill="${fill}" ${S}/>${extra}` });
	switch (id) {
		case 'bottom-shorts': return { legs: shorts(c), over: '' };
		case 'bottom-skirt': return skirt(c, `<path d="M84 196 L78 226 M100 196 L100 230 M116 196 L122 226" stroke="#0003" stroke-width="3"/>`);
		case 'bottom-joggers': return { legs: trousers(c) + `<rect x="78" y="224" width="17" height="8" fill="#fff" ${S3}/><rect x="105" y="224" width="17" height="8" fill="#fff" ${S3}/><path d="M84 210 L84 222 M116 210 L116 222" stroke="#fff" stroke-width="3"/>`, over: '' };
		case 'bottom-leggings': return { legs: `<rect x="80" y="204" width="14" height="28" fill="${c}" ${S}/><rect x="106" y="204" width="14" height="28" fill="${c}" ${S}/>` + hips(c), over: '' };
		case 'bottom-cargo': return { legs: shorts(c) + `<rect x="66" y="204" width="13" height="11" fill="none" ${S3}/><rect x="121" y="204" width="13" height="11" fill="none" ${S3}/>`, over: '' };
		case 'bottom-tutu': return { legs: leg('#ffe0ee'), over: `<path d="M58 190 Q50 206 62 212 Q66 226 82 218 Q90 230 100 220 Q110 230 118 218 Q134 226 138 212 Q150 206 142 190Z" fill="${c}" ${S}/><path d="M70 204 Q76 214 84 210 M100 206 L100 216 M116 210 Q124 214 130 204" fill="none" stroke="#fff8" stroke-width="3"/>` };
		case 'bottom-dungarees': return { legs: trousers(c), over: `<path d="M78 166 L122 166 L124 204 L76 204Z" fill="${c}" ${S}/><path d="M80 168 L74 142 M120 168 L126 142" ${S}/><circle cx="82" cy="171" r="3" fill="#ffcc00"/><circle cx="118" cy="171" r="3" fill="#ffcc00"/><rect x="92" y="178" width="16" height="12" fill="none" ${S3}/>` };
		case 'bottom-ripped': return { legs: trousers(c) + `<path d="M81 214 l6 2 l-2 3 l6 1 M108 220 l6 1 l-2 3 l6 1" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`, over: '' };
		case 'bottom-checker': return { legs: trousers(c) + clip(u, 'legs', [0, 1, 2, 3, 4, 5].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (r + k) % 2 ? `<rect x="${64 + k * 8}" y="${188 + r * 8}" width="8" height="8" fill="#111"/>` : '')).join('') + [0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4, 5, 6].map((k) => (r + k) % 2 ? `<rect x="${72 + k * 8}" y="${208 + r * 8}" width="8" height="8" fill="#111"/>` : '')).join('')) + `<path d="M64 188 L136 188 L135 210 L65 210Z" fill="none" ${S}/>`, over: '' };
		case 'bottom-sparkle': return skirt(c, [[72, 212], [96, 206], [118, 216], [136, 220], [86, 222], [110, 200]].map(([x, y]) => sparkle(x, y, 4)).join(''));
		default: return { legs: trousers(c) + `<path d="M100 200 L100 210" ${S3}/>`, over: '' }; // jeans
	}
}

// ---- shoes ----
export function shoes(id: string | null): string {
	const pair = (fill: string, extra = '', ry = 9) => `<ellipse cx="80" cy="236" rx="17" ry="${ry}" fill="${fill}" ${S}/><ellipse cx="120" cy="236" rx="17" ry="${ry}" fill="${fill}" ${S}/>${extra}`;
	const boot = (fill: string, h: number) => `<rect x="76" y="${232 - h}" width="21" height="${h + 2}" fill="${fill}" ${S}/><rect x="103" y="${232 - h}" width="21" height="${h + 2}" fill="${fill}" ${S}/>`;
	switch (id) {
		case 'shoes-hightops': return boot('#ff3b3b', 12) + pair('#ff3b3b', `<path d="M66 240 L94 240 M106 240 L134 240" stroke="#fff" stroke-width="3"/>`);
		case 'shoes-flats': return pair('#ff7ac8', `<circle cx="86" cy="232" r="3" fill="#fff"/><circle cx="114" cy="232" r="3" fill="#fff"/>`, 7);
		case 'shoes-wellies': return boot('#ffcc00', 20) + pair('#ffcc00');
		case 'shoes-boots': return boot('#8a5a2b', 16) + pair('#8a5a2b');
		case 'shoes-lightup': return pair('#fff', ['#ff3b3b', '#22c55e', '#2b6fff'].map((c, i) => `<circle cx="${72 + i * 7}" cy="241" r="2.5" fill="${c}"/><circle cx="${112 + i * 7}" cy="241" r="2.5" fill="${c}"/>`).join(''));
		case 'shoes-glitter': return pair('#b07dff', sparkle(76, 234, 4) + sparkle(124, 234, 4));
		case 'shoes-gold': return pair('#f5c542', `<path d="M70 232 Q78 228 86 232 M110 232 Q118 228 126 232" stroke="#fff8" stroke-width="3" fill="none"/>`);
		default: return pair('#fff', `<path d="M68 238 L92 238 M108 238 L132 238" stroke="#ff3b3b" stroke-width="3"/>`); // trainers
	}
}

// ---- costumes cover top and bottoms ----
function outfit(id: string, skin: string): Partial<Dressed> & { torso: string } | null {
	const legs = (fill: string) => `<rect x="78" y="204" width="17" height="28" fill="${fill}" ${S}/><rect x="105" y="204" width="17" height="28" fill="${fill}" ${S}/><path d="M64 188 L136 188 L135 210 L65 210Z" fill="${fill}" ${S}/>`;
	const robe = (fill: string) => `<path d="M68 140 Q100 132 132 140 L150 236 Q100 244 50 236Z" fill="${fill}" ${S}/>`;
	switch (id) {
		case 'outfit-ballerina': return { legs: legs('#ffd6e8'), torso: torso('#ff9ac8') + `<path d="M56 190 Q50 212 64 214 Q70 226 84 218 Q92 228 100 220 Q108 228 116 218 Q130 226 136 214 Q150 212 144 190Z" fill="#ffc2dd" ${S}/>`, sleeve: null, longSleeves: false };
		case 'outfit-princess': return { legs: '', torso: robe('#e58ee0') + `<path d="M68 140 Q100 132 132 140 L134 176 Q100 184 66 176Z" fill="#c45cc0" ${S}/>` + [[80, 212], [100, 224], [122, 210], [66, 228], [136, 228]].map(([x, y]) => sparkle(x, y, 5, '#fff')).join(''), sleeve: '#f8c6f4', longSleeves: false };
		case 'outfit-pirate': return { legs: legs('#26262b'), torso: torso('#fff') + `<path d="M68 140 L84 140 L87 198 L64 196Z M132 140 L116 140 L113 198 L136 196Z" fill="#7a3a1e" ${S3}/><rect x="63" y="184" width="74" height="10" fill="#ff3b3b" ${S3}/>`, sleeve: '#fff', longSleeves: true };
		case 'outfit-wizard': return { legs: '', torso: robe('#5b3aa8') + [[84, 172], [114, 196], [92, 222], [126, 222]].map(([x, y]) => star(x, y, 6)).join('') + `<path d="M84 140 L100 162 L116 140" fill="none" ${S3}/>`, sleeve: '#5b3aa8', longSleeves: true };
		case 'outfit-astronaut': return { back: `<rect x="58" y="146" width="84" height="54" rx="10" fill="#ccd3db" ${S}/>`, legs: legs('#fff'), torso: torso('#fff') + `<rect x="82" y="156" width="36" height="26" rx="4" fill="#ff9a3c" ${S}/><circle cx="92" cy="169" r="4" fill="#111"/><circle cx="108" cy="169" r="4" fill="#fff" stroke="#111" stroke-width="2.5"/><path d="M66 190 L134 190" stroke="#2b6fff" stroke-width="5"/>`, sleeve: '#fff', longSleeves: true, hand: '#8a96a3' };
		case 'outfit-knight': return { legs: legs('#aab4bf'), torso: torso('#aab4bf') + `<path d="M66 162 Q100 170 134 162 M64 184 Q100 192 136 184" fill="none" ${S3}/><path d="M92 150 L108 150 L108 160 Q100 168 92 160Z" fill="#ff3b3b" ${S3}/>`, sleeve: '#aab4bf', longSleeves: true, hand: '#8a96a3' };
		case 'outfit-hero': return { back: `<path d="M72 142 Q36 196 50 238 L150 238 Q164 196 128 142Z" fill="#8b5cf6" ${S}/>`, legs: legs('#2b6fff'), torso: torso('#ff3b3b') + `<circle cx="100" cy="170" r="16" fill="#ffcc00" ${S}/><path d="M104 158 L94 172 L102 172 L96 184" fill="none" stroke="#111" stroke-width="4" stroke-linejoin="round"/><rect x="64" y="186" width="72" height="9" fill="#ffcc00" ${S}/>`, sleeve: '#ff3b3b', longSleeves: true, hand: '#fff' };
		case 'outfit-chef': return { legs: legs('#555'), torso: torso('#fff') + `<path d="M84 140 L100 160 L116 140Z" fill="#ff3b3b" ${S}/>` + [[90, 170], [110, 170], [90, 186], [110, 186]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#111"/>`).join(''), sleeve: '#fff', longSleeves: true,
			hat: `<path d="M64 46 Q48 12 78 10 Q90 -14 112 4 Q142 -8 140 22 Q156 36 136 48Z" fill="#fff" ${S}/><rect x="66" y="40" width="68" height="14" rx="3" fill="#fff" ${S}/>` };
		case 'outfit-ninja': return { legs: legs('#2d2d3a'), torso: torso('#2d2d3a') + `<path d="M72 142 L128 194" stroke="#ff3b3b" stroke-width="10"/><rect x="64" y="184" width="72" height="9" fill="#ffcc00" ${S}/>`, sleeve: '#2d2d3a', longSleeves: true,
			hat: `<path d="M46 66 Q100 52 154 66 L154 78 Q100 64 46 78Z" fill="#ff3b3b" ${S}/><path d="M152 70 Q176 66 184 80 M152 74 Q170 84 172 98" fill="none" stroke="#ff3b3b" stroke-width="8" stroke-linecap="round"/>` };
		case 'outfit-robot': return { legs: legs('#b8c2cc'), torso: `<rect x="64" y="138" width="72" height="70" rx="8" fill="#b8c2cc" ${S}/><rect x="76" y="150" width="48" height="26" rx="4" fill="#1d3b2a" ${S}/><path d="M81 169 l5 -11 l5 11 M83 165 l6 0 M97 158 l0 11 l4 0 q4 0 4 -3 q0 -2.5 -4 -2.5 l-4 0 m4 0 q3 0 3 -2.5 q0 -3 -3 -3 l-4 0 M119 159 q-7 -2 -7 4.5 q0 6.5 7 4.5" fill="none" stroke="#7dff8a" stroke-width="2.5" stroke-linecap="round"/>` +
			[['#ffcc00', 84], ['#ff3b3b', 100], ['#2b6fff', 116]].map(([c, x]) => `<circle cx="${x}" cy="192" r="5" fill="${c}" ${S}/>`).join(''), sleeve: '#b8c2cc', longSleeves: true, hand: '#6b7785',
			hat: `<path d="M100 32 L100 6" ${S}/><circle cx="100" cy="2" r="7" fill="#ff3b3b" ${S}/>` };
	}
	void skin;
	return null;
}

export function dress(look: Look, skin: string, u: string): Dressed {
	const defs = `<clipPath id="${u}-torso"><path d="${TORSO}"/></clipPath><clipPath id="${u}-legs"><rect x="78" y="204" width="17" height="28"/><rect x="105" y="204" width="17" height="28"/><path d="M64 188 L136 188 L135 210 L65 210Z"/></clipPath>`;
	const o = look.outfit ? outfit(look.outfit, skin) : null;
	if (o) return { defs, back: o.back ?? '', legs: o.legs ?? '', torso: o.torso, over: '', sleeve: o.sleeve ?? null, longSleeves: o.longSleeves ?? false, hand: o.hand ?? null, hat: o.hat ?? null };
	const tc = colourOf(look.topColour, '#3a7fd8'), bc = colourOf(look.bottomColour, '#4a6fa5');
	const t = top(look.top, tc, u), b = bottom(look.bottom, bc, skin, u);
	return { defs, back: t.back, legs: b.legs, torso: t.torso, over: b.over, sleeve: look.top === 'top-tank' ? null : tc, longSleeves: t.longSleeves, hand: null, hat: null };
}

/** an arm: full sleeve, short sleeve (skin arm + sleeve cap) or bare */
export function arm(side: -1 | 1, pose: ArmPose, skin: string, sleeve: string | null, long: boolean, hand: string) {
	const a = armPath(side, pose);
	const body = long && sleeve ? tube(a.d, sleeve) : tube(a.d, skin) + (sleeve ? `<circle cx="${100 + 30 * side}" cy="150" r="11" fill="${sleeve}" ${S}/>` : '');
	return body + `<circle cx="${a.hx}" cy="${a.hy}" r="10" fill="${hand}" ${S}/>`;
}
