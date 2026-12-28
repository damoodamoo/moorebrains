// Shared bits for the 2D comic avatar: marker strokes, eyes, little shapes and the "line boil" filters.
// Everything draws into one 200-wide frame: head centred on (100, 88), feet on y≈236.

export const INK = '#111';
/** the fat marker outline every shape gets */
export const S = 'stroke="#111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
/** a thinner pen for details */
export const S3 = 'stroke="#111" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

/** Three hand-drawn "frames" of wobble. Cycling them makes the lines boil like a cartoon.
 *  Same ids in every avatar on the page: they're identical, so whichever the browser finds first is fine. */
export const BOIL_DEFS = [1, 7, 13]
	.map((seed, i) => `<filter id="mb-boil${i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>`)
	.join('');

/** a cartoon eye: white, optional coloured iris, pupil and a glint */
export const eye = (x: number, y: number, r = 12, iris?: string, look = 2) =>
	`<ellipse cx="${x}" cy="${y}" rx="${r - 1}" ry="${r + 1}" fill="#fff" ${S}/>` +
	(iris ? `<circle cx="${x + look}" cy="${y + 2}" r="${r * 0.55}" fill="${iris}"/>` : '') +
	`<circle cx="${x + look}" cy="${y + 2}" r="${r * (iris ? 0.28 : 0.42)}" fill="#111"/><circle cx="${x + look + r * 0.3}" cy="${y - r * 0.15}" r="${r * 0.15}" fill="#fff"/>`;

export const smile = (y = 118, w = 16) => `<path d="M${100 - w} ${y} Q100 ${y + 14} ${100 + w} ${y}" fill="none" ${S}/>`;

export const heart = (x: number, y: number, s = 1, fill = '#ff3b6b', stroke = S3) =>
	`<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-10 -2 -8 -10 -2 -8 Q0 -7 0 -4 Q0 -7 2 -8 C8 -10 10 -2 0 6Z" fill="${fill}" ${stroke}/>`;

export function star(x: number, y: number, r: number, fill = '#ffcc00', stroke = S3, points = 5) {
	let d = '';
	for (let i = 0; i < points * 2; i++) {
		const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
		d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
	}
	return `<path d="${d}Z" fill="${fill}" ${stroke}/>`;
}

export const sparkle = (x: number, y: number, r = 5, fill = '#fff') =>
	`<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${fill}" stroke="#111" stroke-width="1.5"/>`;

/** a thick inked line (outline + colour), used for arms, straps, sticks */
export const tube = (d: string, colour: string, w = 8) =>
	`<path d="${d}" fill="none" stroke="#111" stroke-width="${w + 9}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const mirror = (svg: string) => `<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;
export const both = (svg: string) => svg + mirror(svg);
