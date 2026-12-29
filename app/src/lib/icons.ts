// Hand-drawn comic icons (thick black ink, bright fills) to use instead of emoji.
// Each is an SVG string on a 64×64 grid: render with {@html ICONS.x} and size it with CSS.
const S = 'stroke="#111" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const svg = (body: string) => `<svg class="cico" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
	/** Arithmetic Sprint: a lightning bolt with speed lines and a plus */
	sprint: svg(`<path d="M6 22 H18 M3 32 H15 M7 42 H17" ${S} fill="none" stroke="#2b6fff"/>
		<path d="M38 4 L20 34 H32 L26 60 L50 26 H37 L44 4 Z" fill="#ffcc00" ${S}/>
		<path d="M36 10 L28 26" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
		<circle cx="54" cy="50" r="8" fill="#ff3b3b" ${S}/><path d="M54 46 V54 M50 50 H58" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
	/** Problem Solver: a jigsaw piece with a question mark */
	probs: svg(`<path d="M10 18 H24 C22 8 38 8 36 18 H50 V30 C60 28 60 44 50 42 V56 H10 V42 C20 44 20 28 10 30 Z" fill="#22c55e" ${S}/>
		<path d="M25 30 C25 23 37 23 36 30 C36 35 30 35 30 40" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
		<circle cx="30" cy="48" r="2.6" fill="#fff"/>`),
	/** Grammar Gym: a chunky purple dumbbell */
	gym: svg(`<rect x="18" y="28" width="28" height="8" rx="3" fill="#ddd" ${S}/>
		<rect x="5" y="16" width="10" height="32" rx="4" fill="#8b5cf6" ${S}/><rect x="13" y="21" width="8" height="22" rx="3" fill="#a78bfa" ${S}/>
		<rect x="49" y="16" width="10" height="32" rx="4" fill="#8b5cf6" ${S}/><rect x="43" y="21" width="8" height="22" rx="3" fill="#a78bfa" ${S}/>
		<path d="M8 22 V30" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>`),
	/** Reading Room: an open pink book */
	reading: svg(`<path d="M32 16 C24 10 12 10 4 14 V52 C12 48 24 48 32 54 C40 48 52 48 60 52 V14 C52 10 40 10 32 16 Z" fill="#ff7ac8" ${S}/>
		<path d="M32 16 C25 12 15 12 9 15 V47 C15 45 25 45 32 50 C39 45 49 45 55 47 V15 C49 12 39 12 32 16 Z" fill="#fff" ${S}/>
		<path d="M32 16 V50" ${S}/><path d="M14 24 H26 M14 31 H26 M14 38 H23 M38 24 H50 M38 31 H50 M38 38 H47" stroke="#888" stroke-width="2.5" stroke-linecap="round"/>`),
	/** Real practice papers: an exam paper with A+ and a pencil */
	paper: svg(`<path d="M10 6 H40 L50 16 V58 H10 Z" fill="#fff" ${S}/><path d="M40 6 V16 H50" fill="#ddd" ${S}/>
		<path d="M17 24 H35 M17 32 H40 M17 40 H30" stroke="#888" stroke-width="3" stroke-linecap="round"/>
		<text x="15" y="55" font-family="Luckiest Guy, sans-serif" font-size="15" fill="#ff3b3b">A+</text>
		<g transform="rotate(35 50 40)"><rect x="45" y="18" width="10" height="34" fill="#ffcc00" ${S}/><path d="M45 52 L50 62 L55 52 Z" fill="#ffd9a8" ${S}/><rect x="45" y="14" width="10" height="6" fill="#ff7ac8" ${S}/></g>`),
	/** Topic training: a target with an arrow in the bullseye */
	target: svg(`<circle cx="28" cy="36" r="24" fill="#fff" ${S}/><circle cx="28" cy="36" r="16" fill="#ff3b3b" ${S}/><circle cx="28" cy="36" r="7" fill="#fff" ${S}/>
		<path d="M28 36 L56 8" ${S}/><path d="M50 4 L56 8 L60 14 L54 12 Z M46 8 L52 10 L54 16 L50 14 Z" fill="#2b6fff" ${S} stroke-width="2.5"/>`),
	/** My comics: a little comic page of panels with a POW */
	comics: svg(`<rect x="8" y="6" width="48" height="52" rx="3" fill="#fff" ${S}/>
		<rect x="13" y="11" width="18" height="18" fill="#7ef9ff" stroke="#111" stroke-width="3"/><rect x="34" y="11" width="17" height="18" fill="#ffcc00" stroke="#111" stroke-width="3"/>
		<rect x="13" y="32" width="38" height="21" fill="#ff7ac8" stroke="#111" stroke-width="3"/>
		<path d="M42 14 L44 19 L49 18 L46 22 L49 26 L44 25 L42 29 L40 25 L35 26 L38 22 L35 18 L40 19 Z" fill="#ff3b3b" stroke="#111" stroke-width="1.5"/>
		<circle cx="22" cy="21" r="4" fill="#fff" stroke="#111" stroke-width="2"/><path d="M18 46 C24 38 34 38 40 46" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>`),
	/** Style Studio: a paint palette and brush */
	studio: svg(`<path d="M32 6 C14 6 4 20 6 34 C8 48 22 58 34 56 C42 55 40 48 36 45 C32 42 36 36 42 38 C52 41 60 34 58 24 C56 13 46 6 32 6 Z" fill="#ffd9a8" ${S}/>
		<circle cx="20" cy="22" r="5" fill="#ff3b3b" stroke="#111" stroke-width="3"/><circle cx="34" cy="16" r="5" fill="#ffcc00" stroke="#111" stroke-width="3"/>
		<circle cx="47" cy="23" r="5" fill="#2b6fff" stroke="#111" stroke-width="3"/><circle cx="17" cy="37" r="5" fill="#22c55e" stroke="#111" stroke-width="3"/>`),
	/** a streak: a wobbly flame */
	flame: svg(`<path d="M32 4 C36 16 50 22 50 40 C50 52 42 60 32 60 C22 60 14 52 14 41 C14 32 19 27 22 22 C23 30 27 32 29 32 C26 22 28 12 32 4 Z" fill="#ff8a00" ${S}/>
		<path d="M32 30 C35 38 42 42 42 49 C42 55 37 58 32 58 C27 58 22 55 22 49 C22 44 26 41 28 38 C29 42 31 42 32 42 C31 38 31 34 32 30 Z" fill="#ffcc00" stroke="#111" stroke-width="3" stroke-linejoin="round"/>`),
	/** SATs Dash fun tab: a game pad */
	pad: svg(`<path d="M14 20 H50 C58 20 62 30 62 40 C62 50 56 54 50 50 L44 44 H20 L14 50 C8 54 2 50 2 40 C2 30 6 20 14 20 Z" fill="#2b6fff" ${S}/>
		<path d="M16 30 V40 M11 35 H21" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
		<circle cx="44" cy="31" r="3.5" fill="#ffcc00" stroke="#111" stroke-width="2"/><circle cx="51" cy="37" r="3.5" fill="#ff3b3b" stroke="#111" stroke-width="2"/>`),
	/** change my name: a pencil */
	pencil: svg(`<g transform="rotate(45 32 32)"><rect x="24" y="2" width="16" height="44" fill="#ffcc00" ${S}/><path d="M24 46 L32 62 L40 46 Z" fill="#ffd9a8" ${S}/><path d="M29.5 57 L32 62 L34.5 57 Z" fill="#111"/>
		<rect x="24" y="2" width="16" height="9" fill="#ff7ac8" ${S}/><path d="M32 13 V44" stroke="#e0a800" stroke-width="2.5"/></g>`),
	/** sound on: a loudspeaker with wobbly waves */
	soundOn: svg(`<path d="M6 24 H16 L30 12 V52 L16 40 H6 Z" fill="#ffcc00" ${S}/>
		<path d="M38 24 C42 28 42 36 38 40 M45 18 C52 26 52 38 45 46 M52 12 C62 24 62 40 52 52" fill="none" ${S} stroke="#2b6fff"/>`),
	/** sound off: the loudspeaker with a big red cross */
	soundOff: svg(`<path d="M6 24 H16 L30 12 V52 L16 40 H6 Z" fill="#ddd" ${S}/>
		<path d="M38 22 L58 42 M58 22 L38 42" fill="none" stroke="#111" stroke-width="10" stroke-linecap="round"/>
		<path d="M38 22 L58 42 M58 22 L38 42" fill="none" stroke="#ff3b3b" stroke-width="5" stroke-linecap="round"/>`),
	/** go full screen: four corner brackets pointing out */
	fullOn: svg(`<path d="M6 22 V6 H22 M42 6 H58 V22 M58 42 V58 H42 M22 58 H6 V42" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M6 22 V6 H22 M42 6 H58 V22 M58 42 V58 H42 M22 58 H6 V42" fill="none" stroke="#ffcc00" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M14 14 L24 24 M50 14 L40 24 M50 50 L40 40 M14 50 L24 40" stroke="#111" stroke-width="4" stroke-linecap="round"/>`),
	/** leave full screen: the brackets pointing in */
	fullOff: svg(`<path d="M22 6 V22 H6 M58 22 H42 V6 M42 58 V42 H58 M6 42 H22 V58" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M22 6 V22 H6 M58 22 H42 V6 M42 58 V42 H58 M6 42 H22 V58" fill="none" stroke="#7ef9ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`),
} as const;
