// Words for generated spelling papers (GPS Paper 2), each with a child-friendly context sentence and a
// difficulty score. Drawn from the app's statutory Y3/4 and Y5/6 lists and KS2 spelling-rule words
// (src/lib/words), which already have sentences. The 200 words used in the real 2016–2026 papers are
// left out: they belong to the real papers.
import { SEED_WORDS, type SeedWord } from '../../words/data.ts';

/** every word from the real spelling papers (sats-papers/spelling_words.json), kept out of new papers */
export const REAL_PAPER_WORDS = new Set((
	'abundance accidentally adventure adventurous affordable alteration anchor angrily antique architect attention banned ' +
	'brilliant bruise caution cautious ceiling chaos character chorus coarse confidently confusion cough council country ' +
	'couple courage cousin creature crumb crystal curiously currant deceive delicious descendant developed differed ' +
	'disagreement disappointed discover disobeyed disorder disrespect dissolve distance division dough drawer edible elegant ' +
	'enough essential examination examiner excellent explosion facial famous fascinating ferociously flour flourish ' +
	'frequently generous glorious gymnastics hazardous illusion impossible inconceivable increase inspiring invisible island ' +
	'jealousy knight knitting knock lamb league lightweight likely loose lyrics machine machines measure mechanic memorable ' +
	'misconduct misplaced mission mixture monarch muscle nationality navigation nervous numb numbered nutritious obey ' +
	'obtained offered offering official ominous operation optician ordering originally ought parachute passed passion ' +
	'percussion persuasion plaque pleasure polishing portable possession posture potential preference previous prey probable ' +
	'probably protein puncture pyramid queue re-enter receipt receiving reception reference referring registration reindeer ' +
	'reluctance reluctantly replacing residential rewarded ridiculous rough scenario scene scenic scent science sensation ' +
	'sensibly session sighed sign sleigh social solution special steadily straight substance substantial suffered suggestion ' +
	'survey suspicious symbol sympathetic syrup television texture thorough thoughtful thoughtless through thumb tongue ' +
	'touch toughest transferred trouble typical unavoidably undrinkable unique usually vague variation veins violence vision ' +
	'washable weightless young '
).split(' ').filter(Boolean));

/** how hard each KS2 rule's words are, judged by where the real papers put them (word 1 … word 20 → 0 … 1) */
const RULE_DIFFICULTY: Record<string, number> = {
	silent: 0.1, ou: 0.12, y: 0.25, ly: 0.2, double: 0.2, prefix: 0.2, ture: 0.15, ough: 0.2,
	sion: 0.3, ous: 0.3, tion: 0.35, ation: 0.35, able: 0.45, sc: 0.45, chsh: 0.5, ei: 0.5,
	chk: 0.55, gue: 0.55, cial: 0.6, hyphen: 0.6, homo: 0.6, ant: 0.65, cious: 0.65, fer: 0.8, iec: 0.85
};
const LIST_DIFFICULTY = { y34: 0.35, y56: 0.7 } as const;

export type SpellWord = { word: string; sentence: string; difficulty: number; /** KS2 rule id ('' for the statutory lists): a paper uses each rule at most once */ group: string };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
/** the word appears exactly once, as written (so it can be gapped), and not capitalised at the start */
const gappable = (w: SeedWord) => (w.sentence.match(new RegExp(`(?<![\\w’'-])${esc(w.word)}(?![\\w’'-])`, 'g')) ?? []).length === 1;

function score(w: SeedWord): number {
	const base = w.list === 'ks2' ? (RULE_DIFFICULTY[w.rule ?? ''] ?? 0.5) : LIST_DIFFICULTY[w.list as 'y34' | 'y56'];
	const tricky = w.tricky ? w.tricky.split(',').length : 1;
	return Math.max(0, Math.min(1, base + (w.word.length - 8) * 0.03 + (tricky - 1) * 0.04));
}

/** the pool, easiest first */
export const SPELL_WORDS: SpellWord[] = (() => {
	const seen = new Set<string>(), out: SpellWord[] = [];
	for (const w of SEED_WORDS) {
		if (w.list !== 'y34' && w.list !== 'y56' && w.list !== 'ks2') continue;
		const key = w.word.toLowerCase();
		if (REAL_PAPER_WORDS.has(key) || seen.has(key) || !gappable(w)) continue;
		seen.add(key);
		out.push({ word: w.word, sentence: w.sentence, difficulty: score(w), group: w.list === 'ks2' ? w.rule ?? '' : '' });
	}
	return out.sort((a, b) => a.difficulty - b.difficulty || a.word.localeCompare(b.word));
})();
