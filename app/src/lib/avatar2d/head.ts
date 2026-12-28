// Heads: you (skin, eyes, hair, face paint from the catalogue) or an animal-mashup head.
import { colourOf, tipOf, type Look } from '#lib/avatar/catalog.ts';
import { S, S3, eye, smile, heart, star, sparkle, both } from './ink.ts';

export type Head = {
	defs: string;
	/** drawn behind the body (long hair, ponytails) */
	back: string;
	/** the head itself, face paint and front hair */
	front: string;
	/** colour for hands */
	fur: string;
	/** where glasses sit, and how far hats move from the kid's head top (y≈30) */
	eyeY: number;
	hatDy: number;
	animal: boolean;
};

type Hair = { back?: string; front: string };
const FRINGE = 'M44 86 Q42 28 100 28 Q158 28 156 86 Q134 52 100 58 Q66 52 44 86Z';
const CAP = 'M42 92 Q38 26 100 26 Q162 26 158 92 Q150 60 120 54 Q104 70 76 60 Q56 66 42 92Z';

function hair(style: string, f: string): Hair {
	const p = (d: string) => `<path d="${d}" fill="${f}" ${S}/>`;
	const c = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${S}/>`;
	const tie = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="6" fill="#ff7ac8" ${S3}/>`;
	switch (style) {
		case 'hair-long': return { back: p('M40 90 Q34 30 100 26 Q166 30 160 90 L166 172 Q146 184 132 164 L68 164 Q54 184 34 172Z'), front: p(FRINGE) };
		case 'hair-bob': return { back: p('M38 88 Q36 28 100 26 Q164 28 162 88 L164 132 Q150 142 138 130 L62 130 Q50 142 36 132Z'), front: p(FRINGE) };
		case 'hair-ponytail': return { back: p('M146 44 Q204 56 184 140 Q170 112 148 66Z') + tie(148, 50), front: p(FRINGE) };
		case 'hair-pigtails': return { back: both(p('M46 74 Q6 92 18 150 Q34 126 52 98Z') + tie(46, 80)), front: p(FRINGE) };
		case 'hair-braids': {
			const braid = [104, 122, 140, 158, 176].map((y) => `<ellipse cx="50" cy="${y}" rx="11" ry="10" fill="${f}" ${S3}/>`).join('') + tie(50, 190);
			return { back: both(braid), front: p(FRINGE) };
		}
		case 'hair-buns': return { back: c(58, 38, 20) + c(142, 38, 20), front: p(FRINGE) };
		case 'hair-highpony': return { back: p('M94 26 Q122 -26 166 26 Q150 8 106 32Z') + tie(100, 24), front: p(FRINGE) };
		case 'hair-puffs': return { back: c(52, 46, 28) + c(148, 46, 28), front: p(FRINGE) };
		case 'hair-side': return { back: p('M40 92 Q36 30 100 26 Q164 30 160 92 L160 104 L40 104Z'), front: p('M42 96 Q38 22 112 26 Q164 30 158 84 Q126 40 62 98Z') };
		case 'hair-messybun': return { back: c(100, 24, 22) + `<path d="M88 8 Q80 -4 74 4 M114 6 Q122 -6 128 2" fill="none" ${S}/>`, front: p(FRINGE) };
		case 'hair-mohawk': return { front: p('M84 42 L76 2 L92 28 L100 -10 L108 28 L124 2 L116 42Z') };
		case 'hair-rapunzel': return { back: p('M40 90 Q34 30 100 26 Q166 30 160 90 L168 232 Q150 244 136 226 L64 226 Q50 244 32 232Z'), front: p(FRINGE) };
		case 'hair-wild': return { front: p('M40 94 L24 62 L48 58 L40 24 L70 38 L78 2 L100 28 L122 2 L130 38 L160 24 L152 58 L176 62 L160 94 Q142 56 100 58 Q58 56 40 94Z') };
		default: return { front: p(CAP) }; // hair-short
	}
}

/** face paint on the cheeks; animals pass where their cheeks are (cy) and how far apart (dx from the middle) */
function facePaint(id: string | null, cy = 112, dx = 32): string {
	const cheeks = (fn: (x: number) => string) => {
		// drawn for a kid's cheeks at y≈112, then shifted to this face's cheeks
		const out = fn(100 - dx) + fn(100 + dx);
		return cy === 112 ? out : `<g transform="translate(0 ${cy - 112})">${out}</g>`;
	};
	switch (id) {
		case 'face-freckles': return cheeks((x) => [[-5, -2], [2, 2], [6, -4]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${112 + dy}" r="2" fill="#8a4a2a"/>`).join(''));
		case 'face-rosy': return cheeks((x) => `<circle cx="${x}" cy="114" r="9" fill="#ff7ac866"/>`);
		case 'face-hearts': return cheeks((x) => heart(x, 113, 0.9));
		case 'face-stars': return cheeks((x) => star(x, 113, 8));
		case 'face-whiskers': return cheeks((x) => { const s = x < 100 ? -1 : 1; return `<path d="M${x - 6 * s} 108 L${x + 14 * s} 104 M${x - 6 * s} 114 L${x + 14 * s} 114 M${x - 6 * s} 120 L${x + 14 * s} 124" stroke="#111" stroke-width="2.5" stroke-linecap="round"/>`; });
		case 'face-rainbow': return `<g transform="translate(${100 - dx - 68} ${cy - 112})">` + ['#ff3b3b', '#ffcc00', '#22c55e', '#2b6fff'].map((c, i) => `<path d="M${56 + i * 3} 122 Q68 ${100 + i * 3} ${80 - i * 3} 122" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`).join('') + '</g>';
		case 'face-glitter': return [[-6, -4], [4, 6], [-2, 12]].flatMap(([ox, oy]) => [[100 - dx + ox, cy + oy], [100 + dx - ox, cy + oy]]).map(([x, y]) => sparkle(x, y, 4, '#ffe65c')).join('');
		default: return '';
	}
}

export const HEAD_IDS = ['head-kid', 'head-cat', 'head-shark', 'head-owl', 'head-bunny', 'head-frog'] as const;

/** an animal's natural fur, and a darker shade for fins and stripes */
const NATURAL: Record<string, string> = { 'head-cat': '#ff9a3c', 'head-shark': '#8fa3b8', 'head-owl': '#a0703c', 'head-bunny': '#f4f1ec', 'head-frog': '#56c26a' };

export function drawHead(look: Look, u: string): Head {
	const id = (look as Record<string, string | null>).head ?? 'head-kid';
	if (id in NATURAL) {
		const L = look as Record<string, string | null>;
		// Fur colour (optional): a dye, or the animal's own colour
		const dye = L.fur ? colourOf(L.fur, NATURAL[id]) : NATURAL[id], tip = L.fur ? tipOf(L.fur) : null;
		const defs = tip ? `<linearGradient id="${u}-fur" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="150"><stop offset="0.2" stop-color="${dye}"/><stop offset="1" stop-color="${tip}"/></linearGradient>` : '';
		const f = tip ? `url(#${u}-fur)` : dye;
		const dark = shade(dye, 0.85);
		const iris = colourOf(look.eyes, '#5b3520');
		const e = (x: number, y: number, r: number) => eye(x, y, r, iris);
		const head = animalHead(id, f, dark, e) + facePaint(look.face, ...CHEEKS[id]);
		return { ...animal(dye, ...SPOTS[id], head), defs };
	}
	// you
	const skin = colourOf(look.skin, '#f0c2a0'), iris = colourOf(look.eyes, '#5b3520');
	const base = colourOf(look.hairColour, '#6b4024'), tip = tipOf(look.hairColour);
	const defs = tip ? `<linearGradient id="${u}-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0.15" stop-color="${base}"/><stop offset="1" stop-color="${tip}"/></linearGradient>` : '';
	const h = hair(look.hair ?? 'hair-short', tip ? `url(#${u}-hair)` : base);
	const front = `<circle cx="100" cy="88" r="56" fill="${skin}" ${S}/>
		${eye(80, 94, 12, iris)}${eye(120, 94, 12, iris)}${smile(120)}${facePaint(look.face)}${h.front}`;
	return { defs, back: h.back ?? '', front, fur: skin, eyeY: 94, hatDy: 0, animal: false };
}

const animal = (fur: string, eyeY: number, hatDy: number, front: string): Head => ({ defs: '', back: '', front, fur, eyeY, hatDy, animal: true });

/** where glasses sit and how far hats move, per animal */
const SPOTS: Record<string, [number, number]> = { 'head-cat': [90, 8], 'head-shark': [76, 4], 'head-owl': [86, 6], 'head-bunny': [88, 6], 'head-frog': [46, 2] };
/** where face paint goes on each animal: cheek height and distance from the middle */
const CHEEKS: Record<string, [number, number]> = { 'head-cat': [114, 32], 'head-shark': [96, 40], 'head-owl': [118, 34], 'head-bunny': [110, 32], 'head-frog': [88, 40] };

const shade = (hex: string, k: number) => {
	const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
	return '#' + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
};

function animalHead(id: string, f: string, dark: string, eye: (x: number, y: number, r: number) => string): string {
	switch (id) {
		case 'head-cat': return `
			<path d="M52 66 L58 16 L94 42Z" fill="${f}" ${S}/><path d="M148 66 L142 16 L106 42Z" fill="${f}" ${S}/>
			<path d="M62 52 L64 30 L80 42Z M138 52 L136 30 L120 42Z" fill="#ff7ac8"/>
			<circle cx="100" cy="88" r="56" fill="${f}" ${S}/>
			<path d="M92 36 L94 52 M100 34 L100 54 M108 36 L106 52" fill="none" ${S}/>
			${eye(80, 90, 12)}${eye(120, 90, 12)}<path d="M93 106 L107 106 L100 114Z" fill="#ff7ac8" ${S}/>
			<path d="M100 114 Q92 126 82 118 M100 114 Q108 126 118 118" fill="none" ${S}/>
			<path d="M66 110 L34 104 M66 118 L36 122 M134 110 L166 104 M134 118 L164 122" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>`;
		case 'head-shark': return `
			<path d="M84 38 Q102 -10 130 36Z" fill="${dark}" ${S}/>
			<path d="M42 92 Q42 32 100 32 Q158 32 158 92 Q158 142 100 144 Q42 142 42 92Z" fill="${f}" ${S}/>
			<path d="M54 108 Q100 156 146 108 Q100 122 54 108Z" fill="#fff" ${S}/>
			<path d="M62 111 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -7 l6 9 l6 -8" fill="none" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
			<path d="M150 70 q-8 8 0 16 M142 66 q-8 10 0 22" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>
			${eye(80, 76, 11)}${eye(120, 76, 11)}<path d="M66 60 L92 66 M134 60 L108 66" ${S}/>`;
		case 'head-owl': return `
			<path d="M54 58 L44 18 L84 40Z" fill="${f}" ${S}/><path d="M146 58 L156 18 L116 40Z" fill="${f}" ${S}/>
			<circle cx="100" cy="88" r="56" fill="${f}" ${S}/>
			<circle cx="78" cy="86" r="24" fill="#f3d9a8" ${S}/><circle cx="122" cy="86" r="24" fill="#f3d9a8" ${S}/>
			${eye(78, 86, 14)}${eye(122, 86, 14)}
			<path d="M90 108 L110 108 L100 126Z" fill="#ffcc00" ${S}/>
			<path d="M74 128 q6 6 12 0 M114 128 q6 6 12 0" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>`;
		case 'head-bunny': return `
			<path d="M68 52 Q50 -22 76 -26 Q100 -22 90 46Z" fill="${f}" ${S}/><path d="M132 52 Q150 -22 124 -26 Q100 -22 110 46Z" fill="${f}" ${S}/>
			<path d="M76 34 Q66 -8 78 -12 Q88 -8 84 34Z M124 34 Q134 -8 122 -12 Q112 -8 116 34Z" fill="#ffb3d6"/>
			<circle cx="100" cy="90" r="54" fill="${f}" ${S}/>
			${eye(80, 88, 12)}${eye(120, 88, 12)}<ellipse cx="100" cy="106" rx="8" ry="6" fill="#ff7ac8" ${S}/>
			<path d="M100 112 Q90 124 82 116 M100 112 Q110 124 118 116" fill="none" ${S}/>
			<rect x="93" y="118" width="14" height="12" rx="2" fill="#fff" ${S}/><path d="M100 119 L100 129" stroke="#111" stroke-width="2.5"/>`;
		default: return ` 
			<circle cx="70" cy="48" r="24" fill="${f}" ${S}/><circle cx="130" cy="48" r="24" fill="${f}" ${S}/>
			<ellipse cx="100" cy="96" rx="64" ry="48" fill="${f}" ${S}/>
			<path d="M50 56 Q100 76 150 56" fill="${f}"/>
			${eye(70, 46, 14)}${eye(130, 46, 14)}
			<path d="M52 104 Q100 142 148 104" fill="#ff6b6b" ${S}/><path d="M84 116 Q100 112 116 116 Q100 132 84 116" fill="#ff9ab0"/>
			<circle cx="88" cy="80" r="3" fill="#111"/><circle cx="112" cy="80" r="3" fill="#111"/>`; // frog
	}
}
