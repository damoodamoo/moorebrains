// Extras: hats, glasses, neck things, back things, pads and sidekick pets.
import { S, S3, star, sparkle, heart, both, tube } from './ink.ts';
import { armPath, type Pose } from './body.ts';

/** drawn for a kid head with its top at y≈30; the caller shifts it for animal heads */
export function hat(id: string | null): string {
	switch (id) {
		case 'hat-beanie': return `<path d="M44 66 Q44 12 100 12 Q156 12 156 66Z" fill="#ff3b3b" ${S}/><rect x="40" y="56" width="120" height="16" rx="6" fill="#ff3b3b" ${S}/><path d="M52 58 L52 70 M64 58 L64 70 M76 58 L76 70 M88 58 L88 70 M100 58 L100 70 M112 58 L112 70 M124 58 L124 70 M136 58 L136 70 M148 58 L148 70" stroke="#111" stroke-width="2"/><circle cx="100" cy="8" r="12" fill="#fff" ${S}/>`;
		case 'hat-bow': return `<g transform="translate(138 34) rotate(18)"><path d="M0 0 L-30 -18 L-30 18Z M0 0 L30 -18 L30 18Z" fill="#ff7ac8" ${S}/><circle r="8" fill="#ff3b8b" ${S}/></g>`;
		case 'hat-cap': return `<path d="M46 62 Q46 16 100 16 Q154 16 154 62Z" fill="#2b6fff" ${S}/><path d="M48 54 Q24 50 16 62 L50 66Z" fill="#2b6fff" ${S}/><circle cx="100" cy="16" r="5" fill="#2b6fff" ${S3}/><rect x="86" y="52" width="28" height="8" rx="3" fill="#fff" ${S3}/>`;
		case 'hat-bucket': return `<ellipse cx="100" cy="58" rx="72" ry="13" fill="#c9b77a" ${S}/><path d="M54 58 Q56 12 100 12 Q144 12 146 58Z" fill="#c9b77a" ${S}/><path d="M56 46 Q100 54 144 46" fill="none" stroke="#7a6a3a" stroke-width="5"/>`;
		case 'hat-cat': return `<path d="M48 54 Q100 34 152 54" fill="none" ${S}/>` + both(`<path d="M54 52 L58 14 L88 38Z" fill="#26262b" ${S}/><path d="M62 44 L64 26 L78 38Z" fill="#ff7ac8"/>`);
		case 'hat-helmet': return `<path d="M42 70 Q40 8 100 8 Q160 8 158 70 L42 70Z" fill="#22c55e" ${S}/><path d="M80 12 L80 34 M100 8 L100 32 M120 12 L120 34" stroke="#111" stroke-width="5" stroke-linecap="round"/><path d="M42 70 L158 70" ${S}/>`;
		case 'hat-bunny': return `<path d="M48 54 Q100 32 152 54" fill="none" stroke="#ff7ac8" stroke-width="8" stroke-linecap="round"/>` + both(`<path d="M66 46 Q52 -24 76 -28 Q98 -24 88 42Z" fill="#fff" ${S}/><path d="M74 30 Q66 -10 77 -14 Q86 -10 82 30Z" fill="#ffb3d6"/>`);
		case 'hat-flowers': return `<path d="M44 52 Q100 22 156 52" fill="none" stroke="#3fae5a" stroke-width="5"/>` + [[48, 52, '#ff7ac8'], [68, 38, '#ffcc00'], [88, 32, '#8b5cf6'], [112, 32, '#ff3b3b'], [132, 38, '#7ef9ff'], [152, 52, '#ffcc00']].map(([x, y, c]) =>
			[0, 1, 2, 3, 4].map((k) => `<circle cx="${+x + Math.cos(k * 1.26) * 7}" cy="${+y + Math.sin(k * 1.26) * 7}" r="6" fill="${c}" ${S3}/>`).join('') + `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#111" stroke-width="2"/>`).join('');
		case 'hat-tiara': return `<path d="M58 40 L66 18 L80 32 L100 6 L120 32 L134 18 L142 40 Q100 30 58 40Z" fill="#dfe6ee" ${S}/><circle cx="100" cy="24" r="6" fill="#ff7ac8" ${S3}/><circle cx="70" cy="30" r="4" fill="#7ef9ff" ${S3}/><circle cx="130" cy="30" r="4" fill="#7ef9ff" ${S3}/>`;
		case 'hat-wizard': return `<ellipse cx="100" cy="50" rx="74" ry="14" fill="#5b3aa8" ${S}/><path d="M56 50 L96 -42 Q104 -36 108 -26 L146 50Z" fill="#5b3aa8" ${S}/>${star(98, 10, 9)}${star(122, 34, 6)}${star(80, 34, 5)}`;
		case 'hat-pirate': return `<path d="M30 54 Q50 2 100 10 Q150 2 170 54 Q100 34 30 54Z" fill="#26262b" ${S}/><circle cx="100" cy="30" r="9" fill="#fff" ${S3}/><circle cx="97" cy="29" r="2" fill="#111"/><circle cx="103" cy="29" r="2" fill="#111"/><path d="M88 44 L112 36 M88 36 L112 44" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
		case 'hat-space': return `<circle cx="100" cy="88" r="74" fill="#bfe8ff44" ${S}/><path d="M56 56 Q70 34 94 28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/><path d="M48 146 Q100 168 152 146" fill="none" stroke="#ccd3db" stroke-width="12" stroke-linecap="round"/><path d="M48 146 Q100 168 152 146" fill="none" stroke="#111" stroke-width="3"/>`;
		case 'hat-crown': return `<path d="M54 52 L50 4 L74 26 L100 -6 L126 26 L150 4 L146 52Z" fill="#f5c542" ${S}/><circle cx="100" cy="36" r="7" fill="#ff3b3b" ${S3}/><circle cx="72" cy="40" r="5" fill="#2b6fff" ${S3}/><circle cx="128" cy="40" r="5" fill="#22c55e" ${S3}/>`;
		default: return '';
	}
}

export function glasses(id: string | null, y: number): string {
	const pair = (fn: (x: number) => string, bridge = true) => fn(80) + fn(120) + (bridge ? `<path d="M93 ${y} Q100 ${y - 5} 107 ${y}" fill="none" ${S3}/>` : '');
	switch (id) {
		case 'glasses-round': return pair((x) => `<circle cx="${x}" cy="${y}" r="15" fill="#ffffff22" stroke="#111" stroke-width="4"/>`);
		case 'glasses-shades': return pair((x) => `<rect x="${x - 17}" y="${y - 11}" width="34" height="22" rx="8" fill="#111" ${S3}/><path d="M${x - 10} ${y - 5} L${x - 2} ${y - 5}" stroke="#fff8" stroke-width="3" stroke-linecap="round"/>`);
		case 'glasses-heart': return pair((x) => heart(x, y - 2, 2.2, '#ff3b8bdd'));
		case 'glasses-star': return pair((x) => star(x, y, 19, '#ffcc00dd'));
		case 'glasses-goggles': return `<path d="M42 ${y} L158 ${y}" stroke="#26262b" stroke-width="9"/>` + pair((x) => `<circle cx="${x}" cy="${y}" r="16" fill="#19b3a688" stroke="#111" stroke-width="6"/>`);
		case 'glasses-visor': return `<path d="M56 ${y - 14} L144 ${y - 14} Q152 ${y} 144 ${y + 14} L56 ${y + 14} Q48 ${y} 56 ${y - 14}Z" fill="#7ef9ffaa" ${S}/><path d="M64 ${y - 6} L100 ${y - 6}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
		default: return '';
	}
}

export function neck(id: string | null): string {
	switch (id) {
		case 'neck-bandana': return `<path d="M74 140 Q100 148 126 140 L100 170Z" fill="#ff3b3b" ${S}/><circle cx="92" cy="150" r="2" fill="#fff"/><circle cx="106" cy="150" r="2" fill="#fff"/><circle cx="100" cy="160" r="2" fill="#fff"/>`;
		case 'neck-bowtie': return `<path d="M100 146 L80 136 L80 156Z M100 146 L120 136 L120 156Z" fill="#ff3b3b" ${S}/><circle cx="100" cy="146" r="6" fill="#ff3b3b" ${S3}/>`;
		case 'neck-scarf': return `<path d="M70 136 Q100 154 130 136 L132 148 Q100 166 68 148Z" fill="#ffcc00" ${S}/><path d="M112 150 L120 196 L104 198 L100 154Z" fill="#ffcc00" ${S}/><path d="M104 168 L118 166 M106 182 L120 180" stroke="#ff3b3b" stroke-width="4"/>`;
		case 'neck-headphones': return `<path d="M66 150 Q100 182 134 150" fill="none" stroke="#26262b" stroke-width="7"/><ellipse cx="66" cy="146" rx="10" ry="13" fill="#ff3b3b" ${S}/><ellipse cx="134" cy="146" rx="10" ry="13" fill="#ff3b3b" ${S}/>`;
		case 'neck-chain': return `<path d="M76 140 Q100 176 124 140" fill="none" stroke="#f5c542" stroke-width="6" stroke-dasharray="6 3"/><circle cx="100" cy="162" r="7" fill="#f5c542" ${S3}/>`;
		case 'neck-pearls': return [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = i / 8, x = 76 + t * 48, y = 140 + Math.sin(t * Math.PI) * 18; return `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="#111" stroke-width="2"/>`; }).join('');
		case 'neck-medal': return `<path d="M84 138 L100 172 L116 138" fill="none" stroke="#2b6fff" stroke-width="8"/><circle cx="100" cy="178" r="12" fill="#f5c542" ${S}/>${star(100, 178, 6, '#fff3', '')}`;
		default: return '';
	}
}

/** things worn on the back: `behind` is drawn before the body, `front` (straps) after the torso */
export function back(id: string | null): { behind: string; front: string } {
	const wing = (d: string, fill: string) => both(`<path d="${d}" fill="${fill}" ${S}/>`);
	switch (id) {
		case 'back-backpack': return { behind: `<rect x="40" y="150" width="34" height="48" rx="10" fill="#ff9a3c" ${S}/><rect x="126" y="150" width="34" height="48" rx="10" fill="#ff9a3c" ${S}/>`, front: `<path d="M80 142 L74 200 M120 142 L126 200" stroke="#7a3a1e" stroke-width="6" stroke-linecap="round"/>` };
		case 'back-cape': return { behind: `<path d="M72 142 Q36 196 50 238 L150 238 Q164 196 128 142Z" fill="#ff3b3b" ${S}/>`, front: '' };
		case 'back-guitar': return { behind: `<path d="M150 112 L64 196" stroke="#111" stroke-width="14" stroke-linecap="round"/><path d="M150 112 L64 196" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><rect x="144" y="98" width="20" height="16" rx="3" fill="#26262b" ${S3} transform="rotate(-45 154 106)"/><ellipse cx="58" cy="204" rx="26" ry="20" fill="#ff3b3b" ${S} transform="rotate(-45 58 204)"/><circle cx="62" cy="200" r="6" fill="#111"/>`, front: `<path d="M82 142 L120 206" stroke="#26262b" stroke-width="5"/>` };
		case 'back-fairy': return { behind: wing('M80 156 Q30 100 26 136 Q24 170 80 166Z M80 168 Q40 200 48 214 Q62 220 82 176Z', '#bfe8ffcc'), front: '' };
		case 'back-butterfly': return { behind: wing('M80 156 Q20 96 18 140 Q18 176 80 168Z', '#ff9a3c') + wing('M80 168 Q30 196 40 222 Q60 230 82 178Z', '#ff7ac8') + both(`<circle cx="42" cy="140" r="8" fill="#fff" ${S3}/>`), front: '' };
		case 'back-angel': return { behind: wing('M80 154 Q40 110 18 128 Q30 134 22 144 Q36 146 28 160 Q44 160 40 174 Q60 172 80 170Z', '#fff'), front: '' };
		case 'back-dragon': return { behind: wing('M80 156 L40 104 L36 128 L18 124 L26 150 L10 156 L34 172 L80 170Z', '#3fae5a'), front: '' };
		case 'back-jetpack': return { behind: both(`<rect x="52" y="142" width="26" height="58" rx="10" fill="#aab4bf" ${S}/><path d="M56 202 Q65 236 74 202Z" fill="#ff9a3c" ${S3}/><path d="M60 202 Q65 222 70 202Z" fill="#ffcc00"/>`), front: '' };
		default: return { behind: '', front: '' };
	}
}

export function pads(id: string | null, pose: Pose): string {
	if (!id) return '';
	const knees = `<rect x="76" y="208" width="21" height="13" rx="5" fill="#ff3b3b" ${S3}/><rect x="103" y="208" width="21" height="13" rx="5" fill="#ff3b3b" ${S3}/>`;
	if (id === 'pads-knee') return knees;
	const el = ([-1, 1] as const).map((s) => { const a = armPath(s, s < 0 ? pose.l : pose.r); return `<circle cx="${a.ex}" cy="${a.ey}" r="9" fill="#ff3b3b" ${S3}/>`; }).join('');
	return knees + el;
}

/** sidekicks sit or hover to the right of you */
export function pet(id: string | null, t: number): string {
	const bob = Math.sin(t * 2) * 4;
	switch (id) {
		case 'pet-hamster': return `<g transform="translate(184 222)"><ellipse rx="22" ry="16" fill="#e0b070" ${S}/><circle cx="-12" cy="-14" r="6" fill="#e0b070" ${S3}/><circle cx="12" cy="-14" r="6" fill="#e0b070" ${S3}/><ellipse cx="0" cy="4" rx="12" ry="8" fill="#fff4dc"/><circle cx="-7" cy="-4" r="3" fill="#111"/><circle cx="7" cy="-4" r="3" fill="#111"/><circle cx="0" cy="2" r="2" fill="#ff7ac8"/></g>`;
		case 'pet-kitten': return `<g transform="translate(186 208)"><ellipse cx="0" cy="18" rx="16" ry="14" fill="#8a8f98" ${S}/><path d="M14 22 Q32 16 26 0" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/><path d="M14 22 Q32 16 26 0" fill="none" stroke="#8a8f98" stroke-width="3" stroke-linecap="round"/><path d="M-16 -6 L-14 -24 L-4 -14Z M16 -6 L14 -24 L4 -14Z" fill="#8a8f98" ${S3}/><circle r="16" fill="#8a8f98" ${S}/><circle cx="-6" cy="-2" r="3" fill="#111"/><circle cx="6" cy="-2" r="3" fill="#111"/><path d="M-3 5 L3 5 L0 8Z" fill="#ff7ac8"/></g>`;
		case 'pet-owl': return `<g transform="translate(186 ${206 + bob * 0.3})"><ellipse rx="18" ry="22" fill="#a0703c" ${S}/><circle cx="-7" cy="-6" r="7" fill="#fff" ${S3}/><circle cx="7" cy="-6" r="7" fill="#fff" ${S3}/><circle cx="-6" cy="-5" r="3" fill="#111"/><circle cx="8" cy="-5" r="3" fill="#111"/><path d="M-3 2 L3 2 L0 7Z" fill="#ffcc00"/><path d="M-12 -18 L-14 -28 L-4 -20Z M12 -18 L14 -28 L4 -20Z" fill="#a0703c" ${S3}/></g>`;
		case 'pet-parrot': return `<g transform="translate(184 ${118 + bob})"><path d="M-6 10 Q-14 40 -2 46 Q4 30 6 12Z" fill="#2b6fff" ${S3}/><ellipse rx="16" ry="20" fill="#ff3b3b" ${S}/><path d="M-14 0 Q-34 -6 -30 14 Q-18 12 -10 8Z" fill="#22c55e" ${S3}/><circle cx="4" cy="-8" r="4" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="5" cy="-8" r="2" fill="#111"/><path d="M12 -6 Q24 -4 14 6Z" fill="#ffcc00" ${S3}/></g>`;
		case 'pet-robot': return `<g transform="translate(184 ${102 + bob})"><path d="M-22 -22 L22 -22" ${S}/><path d="M0 -22 L0 -12" ${S3}/><rect x="-16" y="-12" width="32" height="26" rx="8" fill="#b8c2cc" ${S}/><circle cx="-6" cy="0" r="4" fill="#7ef9ff" ${S3}/><circle cx="6" cy="0" r="4" fill="#7ef9ff" ${S3}/><path d="M-6 22 L0 28 L6 22" fill="none" stroke="#7ef9ff" stroke-width="3"/></g>`;
		case 'pet-dragon': return `<g transform="translate(186 204)"><path d="M-14 4 L-36 -16 L-30 4 L-40 10 L-14 14Z" fill="#7dff8a" ${S3}/><ellipse cx="0" cy="18" rx="16" ry="16" fill="#3fae5a" ${S}/><path d="M14 26 Q34 26 34 10 L28 16" fill="none" stroke="#3fae5a" stroke-width="6" stroke-linecap="round"/><circle cy="-6" r="15" fill="#3fae5a" ${S}/><path d="M-8 -18 L-10 -28 L-2 -20 M8 -18 L10 -28 L2 -20" fill="#ffcc00" ${S3}/><circle cx="-5" cy="-8" r="3" fill="#111"/><circle cx="6" cy="-8" r="3" fill="#111"/><path d="M-4 2 Q0 5 4 2" fill="none" stroke="#111" stroke-width="2"/></g>`;
		case 'pet-unicorn': return `<g transform="translate(184 210)"><rect x="-18" y="18" width="7" height="16" fill="#fff" ${S3}/><rect x="8" y="18" width="7" height="16" fill="#fff" ${S3}/><ellipse cx="0" cy="14" rx="22" ry="13" fill="#fff" ${S}/><path d="M-22 10 Q-34 18 -30 30" fill="none" stroke="#ff7ac8" stroke-width="6" stroke-linecap="round"/><ellipse cx="18" cy="-6" rx="11" ry="14" fill="#fff" ${S}/><path d="M18 -20 L24 -40 L26 -18Z" fill="#ffcc00" ${S3}/><path d="M10 -16 Q2 -4 8 8" fill="none" stroke="#b07dff" stroke-width="6" stroke-linecap="round"/><circle cx="22" cy="-6" r="2.5" fill="#111"/>${sparkle(36, -26, 4, '#ffcc00')}</g>`;
		default: return '';
	}
}

export { tube };
