// SATs Cats villains: each one is a kind of SATs slip-up. A villain turns up for the boss round
// at the end of a short SATs Dash run (never in Real Practice papers: they need fewer distractions).
// Wrong answers get a silly line instead of a plain "not this time", always kind about the child and
// always followed by the real answer.

export type Villain = {
	id: string;
	name: string;
	/** what they do, for the intro panel */
	crime: string;
	/** said when they appear */
	intro: string;
	/** said when she gets one wrong in the boss round */
	taunts: string[];
	/** said when they're beaten / when they get away */
	defeat: string;
	escape: string;
	svg: string;
};

const S = 'stroke="#111" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const svg = (body: string) => `<svg viewBox="0 0 120 120" aria-hidden="true"><g ${S}>${body}</g></svg>`;

// a scribbly, fuzzy ball outline (the same every time)
const fuzz = (() => {
	const pts: string[] = [];
	for (let k = 0; k < 30; k++) {
		const a = (k / 30) * Math.PI * 2, r = k % 2 ? 40 : 50 + ((k * 7) % 5);
		pts.push(`${(60 + r * Math.cos(a)).toFixed(1)} ${(64 + r * Math.sin(a)).toFixed(1)}`);
	}
	return `M${pts.join(' L')} Z`;
})();

export const VILLAINS: Record<string, Villain> = {
	bandit: {
		id: 'bandit', name: 'The Apostrophe Bandit',
		crime: 'Steals apostrophes, then sticks them where they don’t belong. (“Banana’s for sale!”)',
		intro: 'Your apostrophes are MINE, kitty-cat!',
		taunts: ['Mwa-ha-ha! That’s going in my swag bag!', 'Another apostrophe for my collection!', 'Its or it’s? HA! Even I don’t know!'],
		defeat: 'Curses! All my apostrophes are going back where they belong!',
		escape: 'You’ll never catch me! (Not until tomorrow, anyway.)',
		svg: svg(`<circle cx="98" cy="90" r="15" fill="#d8b47a"/><path d="M92 76 L104 76" /><path d="M98 84 c4 0 4 5 1 9" fill="none" stroke-width="5"/>
			<path d="M60 12 C 88 12, 96 44, 76 62 C 66 72, 62 86, 46 106 C 52 86, 38 76, 34 56 C 28 30, 40 12, 60 12 Z" fill="#8b5cf6"/>
			<path d="M32 38 Q 60 28 90 38 L 88 54 Q 60 46 34 54 Z" fill="#111"/>
			<ellipse cx="50" cy="45" rx="7" ry="5" fill="#fff" stroke-width="2"/><ellipse cx="72" cy="45" rx="7" ry="5" fill="#fff" stroke-width="2"/>
			<path d="M48 62 Q 60 70 72 62" fill="none"/>`)
	},
	comma: {
		id: 'comma', name: 'Professor Comma-Splice',
		crime: 'A mad scientist who glues sentences together with commas, and leaves full stops out of everything.',
		intro: 'I shall glue ALL your sentences together, there is nothing you can do!',
		taunts: ['Splice! Splice! SPLICE!', 'My glue is working, punctuation is doomed, mwa-ha-ha', 'Who needs full stops anyway'],
		defeat: 'Noooo! My sentences… they’re… coming… apart.',
		escape: 'I’ll be back, with even MORE glue, mwa-ha-ha',
		svg: svg(`<rect x="92" y="62" width="18" height="30" rx="4" fill="#fff"/><path d="M95 62 L101 50 L107 62 Z" fill="#ff8a00"/><path d="M96 74 H106" stroke-width="3"/>
			<path d="M70 72 Q 74 98 44 110 Q 58 92 50 74 Z" fill="#22c55e"/>
			<path d="M28 40 L22 20 L38 28 L42 10 L54 24 L62 6 L70 24 L82 10 L84 28 L100 20 L92 42 Z" fill="#fff"/>
			<circle cx="60" cy="50" r="30" fill="#22c55e"/>
			<path d="M30 48 H90" stroke-width="5"/>
			<circle cx="48" cy="48" r="11" fill="#a5f3fc"/><circle cx="72" cy="48" r="11" fill="#a5f3fc"/>
			<circle cx="50" cy="49" r="4" fill="#111"/><circle cx="74" cy="49" r="4" fill="#111"/>
			<path d="M46 66 Q 60 76 74 66" fill="none"/>`)
	},
	muncher: {
		id: 'muncher', name: 'The Word-Muncher',
		crime: 'Gobbles up nouns, verbs and adverbs, and burps out nonsense.',
		intro: 'I’m HUNGRY! And grammar is my favourite snack!',
		taunts: ['NOM NOM NOM! Delicious adverb!', 'BURRRP! Pardon me.', 'Mmm, crunchy conjunctions!'],
		defeat: 'Urgh… I ate too many words. I’m going for a lie down.',
		escape: 'BURP! See you at snack time tomorrow!',
		svg: svg(`<path d="M44 30 L38 12 M76 30 L82 12" />
			<circle cx="38" cy="12" r="8" fill="#fff"/><circle cx="82" cy="12" r="8" fill="#fff"/><circle cx="40" cy="13" r="3.5" fill="#111"/><circle cx="80" cy="13" r="3.5" fill="#111"/>
			<circle cx="60" cy="66" r="44" fill="#ff8a00"/>
			<path d="M26 62 Q 60 116 94 62 Z" fill="#7a1f3d"/>
			<path d="M30 62 L36 72 L42 62 L48 72 L54 62 L60 72 L66 62 L72 72 L78 62 L84 72 L90 62" fill="#fff" stroke-width="3"/>
			<text x="46" y="94" font-family="Luckiest Guy, sans-serif" font-size="14" fill="#ffcc00" stroke-width="1.5">Ab</text>
			<path d="M40 44 Q 46 38 52 44 M68 44 Q 74 38 80 44" fill="none"/>`)
	},
	remainder: {
		id: 'remainder', name: 'Dr Remainder',
		crime: 'A fancy long-division villain who always has something left over.',
		intro: 'Good day! Do you have a moment? I have a little something… left over.',
		taunts: ['Remainder 3! Always remainder 3! Ha!', 'Carry the one? I CARRY NOTHING!', 'Tsk tsk. Did you check your times tables?'],
		defeat: 'Impossible! It divides… EXACTLY! Nothing left over!',
		escape: 'Toodle-oo! Something is always left over…',
		svg: svg(`<rect x="24" y="38" width="72" height="72" rx="30" fill="#ff3b3b"/>
			<rect x="38" y="6" width="44" height="28" fill="#111"/><rect x="28" y="30" width="64" height="8" rx="3" fill="#111"/><path d="M38 24 H82" stroke="#ff3b3b" stroke-width="4"/>
			<circle cx="46" cy="60" r="7" fill="#fff"/><circle cx="47" cy="61" r="3" fill="#111"/>
			<circle cx="74" cy="60" r="11" fill="#e0f2fe"/><circle cx="75" cy="61" r="3.5" fill="#111"/><path d="M84 66 Q 92 80 86 92" fill="none" stroke-width="2"/>
			<path d="M38 80 Q 50 70 60 78 Q 70 70 82 80 Q 78 90 70 84 Q 60 90 50 84 Q 42 90 38 80 Z" fill="#111"/>
			<text x="47" y="106" font-family="Luckiest Guy, sans-serif" font-size="18" fill="#fff" stroke-width="1.5">r3</text>`)
	},
	fractionstein: {
		id: 'fractionstein', name: 'Mr Fractionstein',
		crime: 'Built from mismatched halves and quarters. Adds fractions without a common denominator. Shocking.',
		intro: 'HALF of me wants to beat you. The other HALF… ALSO wants to beat you!',
		taunts: ['One half plus one third is two fifths! ARRGH-HA-HA!', 'Bottom numbers? Never heard of them!', 'I am PART of something BIGGER!'],
		defeat: 'You… simplified me… I feel… whole again.',
		escape: 'You only beat a FRACTION of me!',
		svg: svg(`<rect x="10" y="64" width="16" height="12" fill="#9ca3af"/><rect x="94" y="64" width="16" height="12" fill="#9ca3af"/>
			<rect x="26" y="20" width="34" height="80" fill="#22c55e" stroke="none"/><rect x="60" y="20" width="34" height="80" fill="#00c2d1" stroke="none"/>
			<rect x="26" y="20" width="68" height="80" rx="6" fill="none"/>
			<rect x="22" y="12" width="76" height="16" fill="#111"/>
			<path d="M60 28 V100 M55 40 H65 M55 56 H65 M55 72 H65 M55 88 H65" stroke-width="3"/>
			<circle cx="44" cy="50" r="10" fill="#fff"/><circle cx="45" cy="51" r="4" fill="#111"/>
			<circle cx="76" cy="52" r="6" fill="#fff"/><circle cx="76" cy="53" r="2.5" fill="#111"/>
			<path d="M38 80 L46 76 L54 82 L62 76 L70 82 L78 76 L84 80" fill="none"/>`)
	},
	hairball: {
		id: 'hairball', name: 'The Hairball of Doom',
		crime: 'The grossest villain of all. Grows bigger every time you rush a question.',
		intro: 'HRRRK-HRRRK… BLEURGH! The Hairball of Doom has arrived!',
		taunts: ['Ha! I just got 10% hairier!', 'HRRRK! Rushing makes me STRONGER!', 'Smell my fuzzy power!'],
		defeat: 'Blech! I’ve been… brushed… away…',
		escape: 'HRRRK! I’ll be back in the next cough!',
		svg: svg(`<path d="${fuzz}" fill="#9ca3af"/>
			<path d="M34 60 C 44 52, 52 70, 60 60 M64 84 C 74 76, 80 92, 90 82" fill="none" stroke="#6b7280" stroke-width="3"/>
			<path d="M32 42 L54 52 M88 42 L66 52" stroke-width="5"/>
			<circle cx="46" cy="58" r="8" fill="#fff"/><circle cx="74" cy="58" r="8" fill="#fff"/><circle cx="47" cy="59" r="3.5" fill="#ff3b3b"/><circle cx="73" cy="59" r="3.5" fill="#ff3b3b"/>
			<path d="M42 82 L50 76 L58 84 L66 76 L74 84 L80 78" fill="none"/>`)
	}
};

export const BOSS_QS = 5, BOSS_HP = 3;

/** where the boss round starts: the last BOSS_QS questions of the run, plus any "have another go"
 *  retries slotted in among them (a retry of a question before the boss round stays outside it) */
export function bossStart(qs: { retryOf?: number }[]): number {
	let n = 0;
	for (let k = qs.length - 1; k >= 0; k--) if (qs[k].retryOf === undefined && ++n === BOSS_QS) return k;
	return 0;
}

/** which villain a question belongs to, from its topic code */
export function villainFor(q: { subject: string; domains?: string[] }): string {
	const d = q.domains?.[0] ?? '';
	if (q.subject === 'gps') {
		if (/^G5\.(8|9)/.test(d)) return 'bandit';
		if (/^G5/.test(d)) return 'comma';
		return 'muncher';
	}
	if (q.subject === 'reading') return 'muncher';
	const strand = d.match(/^\d+([A-Z])/)?.[1];
	if (strand === 'C') return 'remainder';
	if (strand === 'F') return 'fractionstein';
	return 'hairball';
}

/** the boss for a run: whoever the boss-round questions belong to most (ties broken by the run id) */
export function pickVillain(qs: { subject: string; domains?: string[] }[], seed: number): Villain {
	const n = new Map<string, number>();
	for (const q of qs) { const v = villainFor(q); n.set(v, (n.get(v) ?? 0) + 1); }
	const top = Math.max(0, ...n.values());
	const ids = [...n].filter(([, c]) => c === top).map(([v]) => v);
	return VILLAINS[ids.length ? ids[seed % ids.length] : 'hairball'];
}

// silly (never mean) lines for a wrong answer; the real answer is always shown straight after
export const WRONG_LINES = [
	'Nope! That answer belongs in the litter tray.',
	'So close I can smell it. (It smells like tuna.)',
	'Whoopsie-whiskers!',
	'Hairball! Cough that one up and try the next.',
	'Even cats land on their faces sometimes.',
	'Not quite! Your brain was busy chasing a laser dot.',
	'Uh-oh! That answer fell off the sofa.',
	'Meow-ch! Nearly!',
	'That one got away, like a mouse with a jetpack.',
	'Oops! Somebody sat on the answer.',
	'Brain-fart! Happens to the best cats.',
	'Nearly purr-fect… but not quite.'
];
export const wrongLine = () => WRONG_LINES[Math.floor(Math.random() * WRONG_LINES.length)];
export const VILLAIN_IDS = Object.keys(VILLAINS);
export const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
