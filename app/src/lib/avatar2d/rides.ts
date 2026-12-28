// Rides, drawn side-on under your feet. While riding, the body is lifted by RIDE_LIFT.
import { S, S3, star, sparkle } from './ink.ts';

export const RIDE_LIFT = 14;

const wheels = (fill = '#ffcc00', y = 252) => `<circle cx="62" cy="${y}" r="8" fill="${fill}" ${S}/><circle cx="138" cy="${y}" r="8" fill="${fill}" ${S}/>`;
const deck = (fill: string, inner = '', clip = '') =>
	`<path d="M30 230 Q36 242 50 242 L150 242 Q164 242 170 230" fill="none" stroke="#111" stroke-width="17" stroke-linecap="round"/>` +
	`<path d="M30 230 Q36 242 50 242 L150 242 Q164 242 170 230" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round"/>${clip}${inner}`;

/** a skateboard deck with a pattern painted along it */
function board(fill: string, marks: string) { return wheels() + deck(fill, marks); }

export function ride(id: string | null, t: number): string {
	const flick = Math.sin(t * 18) > 0;
	switch (id) {
		case 'board-flames': return board('#ff3b3b', [70, 100, 130].map((x) => `<path d="M${x - 8} 242 Q${x - 4} 236 ${x} 240 Q${x + 4} 234 ${x + 8} 242" fill="#ffcc00"/>`).join(''));
		case 'board-checker': return board('#fff', [44, 60, 76, 92, 108, 124, 140].map((x) => `<rect x="${x}" y="238" width="8" height="8" fill="#111"/>`).join(''));
		case 'board-galaxy': return board('#25305e', [60, 90, 120, 146].map((x, i) => i % 2 ? sparkle(x, 242, 3, '#7ef9ff') : `<circle cx="${x}" cy="242" r="2" fill="#fff"/>`).join(''));
		case 'board-rainbow': return wheels() + ['#ff3b3b', '#ffcc00', '#22c55e', '#2b6fff'].map((c, i) => `<path d="M${32 + i} ${229 + i * 2} Q38 ${239 + i * 2} 50 ${239 + i * 2} L150 ${239 + i * 2} Q162 ${239 + i * 2} ${168 - i} ${229 + i * 2}" fill="none" stroke="${c}" stroke-width="2.5"/>`).join('') + `<path d="M30 230 Q36 242 50 242 L150 242 Q164 242 170 230" fill="none" stroke="#111" stroke-width="3"/>`;
		case 'board-gold': return wheels('#fff') + deck('#f5c542', `<path d="M60 239 L90 239" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${sparkle(140, 236, 5)}`);
		case 'ride-scooter': return wheels('#26262b') + `<rect x="44" y="236" width="118" height="10" rx="4" fill="#2b6fff" ${S}/><path d="M156 238 L152 140" stroke="#111" stroke-width="12" stroke-linecap="round"/><path d="M156 238 L152 140" stroke="#ccd3db" stroke-width="5" stroke-linecap="round"/><path d="M136 140 L168 140" stroke="#111" stroke-width="10" stroke-linecap="round"/>`;
		case 'ride-skates': return [80, 120].map((x) => `<rect x="${x - 18}" y="230" width="36" height="12" rx="4" fill="#ff7ac8" ${S}/><circle cx="${x - 10}" cy="248" r="5" fill="#ffcc00" ${S3}/><circle cx="${x + 10}" cy="248" r="5" fill="#ffcc00" ${S3}/>`).join('');
		case 'ride-hover': return `<ellipse cx="100" cy="258" rx="58" ry="${flick ? 7 : 5}" fill="#7ef9ff55"/><ellipse cx="100" cy="240" rx="70" ry="11" fill="#b8c2cc" ${S}/><path d="M50 240 L150 240" stroke="#7ef9ff" stroke-width="4" stroke-linecap="round"/>`;
		case 'ride-broom': return `<path d="M10 238 L176 236" stroke="#111" stroke-width="14" stroke-linecap="round"/><path d="M10 238 L176 236" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M14 230 L-30 218 L-34 238 L-30 258 L14 248Z" fill="#e0b040" ${S}/><path d="M14 234 L14 244" stroke="#ff3b3b" stroke-width="6"/><path d="M-6 226 L-22 222 M-6 238 L-26 238 M-6 250 L-22 254" stroke="#8a6a2e" stroke-width="2.5" stroke-linecap="round"/>`;
		case 'ride-carpet': { const w = flick ? 4 : -4; return `<path d="M20 236 Q60 ${236 + w} 100 236 Q140 ${236 - w} 180 236 L182 250 Q140 ${250 - w} 100 250 Q60 ${250 + w} 18 250Z" fill="#c83a5a" ${S}/><path d="M30 243 L170 243" stroke="#ffcc00" stroke-width="3" stroke-dasharray="8 6"/><path d="M18 238 L8 236 M18 244 L6 244 M18 250 L8 252 M182 238 L192 236 M182 244 L194 244 M182 250 L192 252" stroke="#ffcc00" stroke-width="3" stroke-linecap="round"/>`; }
		case 'ride-cloud': return `<path d="M30 248 Q18 230 40 226 Q46 206 72 216 Q86 198 108 214 Q132 202 144 222 Q172 220 168 244 Q170 258 150 256 L46 256 Q28 258 30 248Z" fill="#fff" ${S}/>${star(150, 210, 6)}`;
		default: return board('#c98a4a', `<path d="M50 239 L80 239" stroke="#fff6" stroke-width="3" stroke-linecap="round"/>`); // board-plain
	}
}
