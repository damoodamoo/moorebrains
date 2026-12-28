// SATs Dash: fresh grammar, punctuation and vocabulary questions in the style of KS2 GPS Paper 1.
// Every question is built from a hand-written, tagged sentence bank, so the right answer is known
// by construction. Wording follows the real papers ("Tick **one**.", "Circle the adverb…").
import type { Q, QInput, QAnswer, Response } from '../q.ts';
import { punctuate } from '../marking.ts';

// ---------------------------------------------------------------- domains
export const DOMAINS: { code: string; name: string }[] = [
	{ code: 'G1.1', name: 'Nouns' },
	{ code: 'G1.2', name: 'Verbs' },
	{ code: 'G1.3', name: 'Adjectives' },
	{ code: 'G1.4', name: 'Conjunctions' },
	{ code: 'G1.5', name: 'Pronouns' },
	{ code: 'G1.5a', name: 'Possessive pronouns' },
	{ code: 'G1.5b', name: 'Relative pronouns' },
	{ code: 'G1.6', name: 'Adverbs' },
	{ code: 'G1.6a', name: 'Fronted adverbials' },
	{ code: 'G1.7', name: 'Prepositions' },
	{ code: 'G1.8', name: 'Determiners' },
	{ code: 'G1.9', name: 'Subject and object' },
	{ code: 'G2.1', name: 'Statements' },
	{ code: 'G2.2', name: 'Questions' },
	{ code: 'G2.3', name: 'Commands' },
	{ code: 'G2.4', name: 'Exclamations' },
	{ code: 'G3.1', name: 'Main and subordinate clauses' },
	{ code: 'G3.1a', name: 'Relative clauses' },
	{ code: 'G3.2', name: 'Noun phrases' },
	{ code: 'G3.3', name: 'Co-ordinating conjunctions' },
	{ code: 'G3.4', name: 'Subordinating conjunctions' },
	{ code: 'G4.1a', name: 'Simple past tense' },
	{ code: 'G4.1b', name: 'Present perfect' },
	{ code: 'G4.1c', name: 'Modal verbs' },
	{ code: 'G4.1d', name: 'Progressive tenses' },
	{ code: 'G4.2', name: 'Keeping the tense consistent' },
	{ code: 'G4.3', name: 'The subjunctive' },
	{ code: 'G4.4', name: 'Active and passive' },
	{ code: 'G5.1', name: 'Capital letters' },
	{ code: 'G5.3', name: 'Question marks' },
	{ code: 'G5.5', name: 'Commas in lists' },
	{ code: 'G5.6a', name: 'Commas for clarity' },
	{ code: 'G5.6b', name: 'Commas after a fronted adverbial or clause' },
	{ code: 'G5.7', name: 'Inverted commas' },
	{ code: 'G5.8', name: 'Apostrophes' },
	{ code: 'G5.9', name: 'Brackets and parenthesis' },
	{ code: 'G5.10', name: 'Colons' },
	{ code: 'G5.11', name: 'Semi-colons' },
	{ code: 'G5.12', name: 'Dashes' },
	{ code: 'G5.13', name: 'Hyphens' },
	{ code: 'G6.1', name: 'Synonyms and antonyms' },
	{ code: 'G6.2', name: 'Prefixes' },
	{ code: 'G6.3', name: 'Suffixes' },
	{ code: 'G6.4', name: 'Word families and roots' },
	{ code: 'G7.1', name: 'Standard English' },
	{ code: 'G7.2', name: 'Formal and informal' }
];

/** how often each code appears in the real 2016–2026 Paper 1s (drives the mock paper mix) */
const WEIGHT: Record<string, number> = {
	'G1.1': 14, 'G1.2': 17, 'G1.3': 14, 'G1.4': 18, 'G1.5': 9, 'G1.5a': 10, 'G1.5b': 11, 'G1.6': 17, 'G1.6a': 10, 'G1.7': 10, 'G1.8': 10, 'G1.9': 10,
	'G2.1': 7, 'G2.2': 18, 'G2.3': 12, 'G2.4': 7, 'G3.1': 15, 'G3.1a': 12, 'G3.2': 10, 'G3.3': 8, 'G3.4': 19,
	'G4.1a': 12, 'G4.1b': 8, 'G4.1c': 9, 'G4.1d': 10, 'G4.2': 8, 'G4.3': 5, 'G4.4': 19,
	'G5.1': 11, 'G5.3': 13, 'G5.5': 11, 'G5.6a': 12, 'G5.6b': 12, 'G5.7': 10, 'G5.8': 20, 'G5.9': 25, 'G5.10': 11, 'G5.11': 11, 'G5.12': 10, 'G5.13': 10,
	'G6.1': 22, 'G6.2': 16, 'G6.3': 13, 'G6.4': 12, 'G7.1': 10, 'G7.2': 10
};

// ---------------------------------------------------------------- seeded randomness
function rng(seed: number) {
	let a = (seed >>> 0) + 0x6d2b79f5;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
type R = () => number;
const pick = <T>(r: R, a: readonly T[]): T => a[Math.floor(r() * a.length)];
function shuffle<T>(r: R, a: readonly T[]): T[] {
	const b = [...a];
	for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
	return b;
}
/** choose a bank entry: entries carry a level 0 (easy) … 2 (hard); prefer ones near the requested difficulty */
function choose<T extends { lv?: number }>(r: R, bank: readonly T[], difficulty: number): T {
	const want = Math.round(Math.max(0, Math.min(1, difficulty)) * 2);
	const near = bank.filter((e) => Math.abs((e.lv ?? 1) - want) <= 1);
	return pick(r, near.length ? near : bank);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- question builders
/** the correct response for each generated question (used by tests and the "show me" button) */
const SOLUTIONS = new WeakMap<Q, Response>();
export const solution = (q: Q): Response | undefined => SOLUTIONS.get(q);

type Built = { prompt: string[]; target?: string; input: QInput; answer: QAnswer; method: string; solve: Response };

/** Tick one: options shuffled, exactly one correct */
function tick(r: R, prompt: string[], right: string, wrong: string[], method: string, target?: string): Built {
	const options = shuffle(r, [right, ...wrong.slice(0, 3)]);
	return { prompt: [...prompt, 'Tick **one**.'], target, input: { type: 'tick', options, pick: 1 }, answer: { options: [right] }, method, solve: { type: 'tick', picked: [right] } };
}

/** Circle: the sentence is written with the answers in [square brackets] */
function circle(prompt: string[], marked: string, method: string): Built {
	const raw = marked.split(/\s+/);
	const words: string[] = [], picked: number[] = [], answers: string[] = [];
	raw.forEach((w, i) => {
		const m = w.match(/^(\W*)\[([^\]]+)\](.*)$/);
		if (m) { words.push(m[1] + m[2] + m[3]); picked.push(i); answers.push(m[2]); } else words.push(w);
	});
	return { prompt, target: words.join(' '), input: { type: 'circle', words, pick: picked.length }, answer: { words: answers }, method, solve: { type: 'circle', picked } };
}

/** Punctuation: the sentence is written with the missing marks in {curly braces}, straight after the word they follow */
function punct(prompt: string[], marked: string, extra: string[], method: string): Built {
	const tokens: string[] = [], inserted: Record<number, string> = {};
	let pending = '';
	for (const w of marked.split(/\s+/)) {
		// an opening mark at the start of a word: {“}Help or {(}who → belongs in the gap before this word
		const open = w.match(/^\{([^}]+)\}(.+)$/);
		let word = w;
		if (open) { pending = open[1]; word = open[2]; }
		const parts = word.split(/\{([^}]+)\}/); // text, mark, text, mark…
		const text = parts.filter((_, i) => i % 2 === 0).join('');
		const marks = parts.filter((_, i) => i % 2 === 1).join('');
		if (!text) { // a free-standing mark like {–} becomes part of the previous gap
			inserted[tokens.length - 1] = (inserted[tokens.length - 1] ?? '') + ' ' + marks;
			continue;
		}
		if (pending) { inserted[tokens.length - 1] = (inserted[tokens.length - 1] ?? '') + pending; pending = ''; }
		tokens.push(text);
		if (marks) inserted[tokens.length - 1] = (inserted[tokens.length - 1] ?? '') + marks;
	}
	const used = [...new Set(Object.values(inserted))];
	const palette = [...new Set([...used, ...extra])].slice(0, 6);
	return { prompt, target: tokens.join(' '), input: { type: 'punct', tokens, palette }, answer: { punct: [punctuate(tokens, inserted)] }, method, solve: { type: 'punct', inserted } };
}

/** Write a word or sentence; all accepted answers listed */
function text(prompt: string[], target: string | undefined, accepted: string[], method: string, lines: 1 | 2 = 1, open = false): Built {
	return { prompt, target, input: { type: 'text', lines }, answer: { text: accepted, ...(open ? { open: true } : {}) }, method, solve: { type: 'text', value: accepted[0] } };
}

// ---------------------------------------------------------------- the sentence bank
type E<T> = T & { lv?: number };

// word classes: circle the [answer] words
const NOUNS: E<{ s: string }>[] = [
	{ s: 'The [dragon] guarded its [treasure] in a dark [cave].', lv: 0 },
	{ s: 'Our [class] visited the [museum] on a rainy [Tuesday].', lv: 1 },
	{ s: 'My [grandad] baked a [cake] for the [competition].', lv: 0 },
	{ s: 'The [astronauts] floated past the [window] of the [spaceship].', lv: 1 },
	{ s: 'After the [match], the [team] celebrated with their [coach].', lv: 2 },
	{ s: 'A [seagull] stole the [sandwich] from my [hand]!', lv: 1 }
];
const NOUN_FROM_VERB: E<{ verb: string; frame: string; ok: string[] }>[] = [
	{ verb: 'encourage', frame: 'My friends gave me lots of ________ before the race.', ok: ['encouragement'], lv: 1 },
	{ verb: 'decide', frame: 'It was a difficult ________ to make.', ok: ['decision'], lv: 1 },
	{ verb: 'explain', frame: 'The teacher gave a clear ________ of the experiment.', ok: ['explanation'], lv: 2 },
	{ verb: 'discover', frame: 'The scientists made an amazing ________.', ok: ['discovery'], lv: 1 },
	{ verb: 'arrive', frame: 'Everyone cheered at the ________ of the astronauts.', ok: ['arrival'], lv: 1 },
	{ verb: 'enjoy', frame: 'The children laughed with ________ at the funny play.', ok: ['enjoyment'], lv: 1 },
	{ verb: 'celebrate', frame: 'The whole village joined the ________.', ok: ['celebration', 'celebrations'], lv: 0 },
	{ verb: 'imagine', frame: 'Her story was full of ________.', ok: ['imagination'], lv: 2 },
	{ verb: 'agree', frame: 'The two teams finally reached an ________.', ok: ['agreement'], lv: 2 },
	{ verb: 'invent', frame: 'The robot was the best ________ at the science fair.', ok: ['invention'], lv: 0 }
];

// "Which sentence uses the word X as a verb?" – one verb use, three noun uses
const VERB_OR_NOUN: E<{ w: string; verb: string; nouns: string[] }>[] = [
	{ w: 'book', verb: 'We need to book the tickets for the show.', nouns: ['I left my book on the bus.', 'The book about dragons was exciting.', 'She wrote a book about her holiday.'], lv: 0 },
	{ w: 'train', verb: 'The coaches train the team every Saturday.', nouns: ['The train was late again.', 'We waved as the train left the station.', 'My uncle drives a train.'], lv: 0 },
	{ w: 'watch', verb: 'We watch the stars from the garden.', nouns: ['Grandma gave me a new watch.', 'My watch stopped at midnight.', 'His watch has a glow-in-the-dark face.'], lv: 1 },
	{ w: 'light', verb: 'Please light the candles on the cake.', nouns: ['The light in the hall flickered.', 'A bright light shone from the lighthouse.', 'Turn off the light when you leave.'], lv: 1 },
	{ w: 'point', verb: 'The guide will point to the oldest painting.', nouns: ['Our team scored a point in the final minute.', 'The pencil has a sharp point.', 'That is a very good point.'], lv: 2 },
	{ w: 'ring', verb: 'The bells ring loudly on Sunday mornings.', nouns: ['She lost her ring at the beach.', 'The boxers stepped into the ring.', 'A ring of mushrooms grew in the field.'], lv: 1 },
	{ w: 'park', verb: 'You can park the car next to the school.', nouns: ['We played football in the park.', 'The park has a new zip wire.', 'The ducks in the park are noisy.'], lv: 0 },
	{ w: 'face', verb: 'The team will face their old rivals on Friday.', nouns: ['Her face lit up when she saw the puppy.', 'He painted a tiger on his face.', 'The clock face was cracked.'], lv: 2 }
];
const VERBS_CIRCLE: E<{ s: string }>[] = [
	{ s: 'The puppy [chewed] my favourite slipper.', lv: 0 },
	{ s: 'Every morning, the rocket scientists [check] the engines.', lv: 1 },
	{ s: 'The excited children [sprinted] towards the ice-cream van.', lv: 0 },
	{ s: 'Before the storm, the fishermen [tied] their boats to the harbour wall.', lv: 2 },
	{ s: 'Our teacher [reads] a chapter of our class book every afternoon.', lv: 1 }
];

const ADJ_CIRCLE: E<{ s: string }>[] = [
	{ s: 'The [fierce] dragon had [shiny] scales.', lv: 0 },
	{ s: 'We found a [tiny] crab in a [rocky] pool.', lv: 0 },
	{ s: 'The [brave] astronaut stepped onto the [dusty] surface of the moon.', lv: 1 },
	{ s: 'Grandma made a [delicious] pie with [juicy] apples.', lv: 1 },
	{ s: 'The museum was [quiet] apart from a [noisy] group of tourists.', lv: 2 }
];
const ADJ_FROM: E<{ from: string; kind: 'verb' | 'noun'; frame: string; ok: string[] }>[] = [
	{ from: 'create', kind: 'verb', frame: 'The artist was very ________.', ok: ['creative'], lv: 1 },
	{ from: 'danger', kind: 'noun', frame: 'Climbing the cliff without a rope is ________.', ok: ['dangerous'], lv: 0 },
	{ from: 'fame', kind: 'noun', frame: 'One day she wants to be a ________ footballer.', ok: ['famous'], lv: 1 },
	{ from: 'mystery', kind: 'noun', frame: 'A ________ box appeared on the doorstep.', ok: ['mysterious'], lv: 2 },
	{ from: 'comfort', kind: 'noun', frame: 'The new sofa is really ________.', ok: ['comfortable'], lv: 1 },
	{ from: 'colour', kind: 'noun', frame: 'The festival was full of ________ costumes.', ok: ['colourful'], lv: 0 },
	{ from: 'enjoy', kind: 'verb', frame: 'We had a very ________ day at the seaside.', ok: ['enjoyable'], lv: 1 },
	{ from: 'nature', kind: 'noun', frame: 'Honey is a ________ sweetener.', ok: ['natural'], lv: 2 }
];

const CONJ_CIRCLE: E<{ s: string }>[] = [
	{ s: 'We stayed inside [because] it was pouring with rain.', lv: 0 },
	{ s: 'I wanted to go swimming, [but] the pool was closed.', lv: 0 },
	{ s: 'You can have a biscuit [if] you finish your homework.', lv: 1 },
	{ s: 'The crowd cheered [when] the goalkeeper saved the penalty.', lv: 1 },
	{ s: '[Although] the dragon looked scary, it was actually very friendly.', lv: 2 },
	{ s: 'We can play outside [until] the sun sets.', lv: 2 }
];

const PRONOUNS: E<{ s: string }>[] = [
	{ s: '[They] invited [us] to the party, so [we] baked a cake for [them].', lv: 1 },
	{ s: '[She] passed the ball to [him] and [he] scored.', lv: 0 },
	{ s: 'When the bus arrived, [it] was already full.', lv: 0 },
	{ s: 'Dad asked [me] to help [him] wash the car.', lv: 1 },
	{ s: '[We] told the teacher that [they] had found [it] under the bench.', lv: 2 }
];
const POSS_CIRCLE: E<{ s: string }>[] = [
	{ s: 'The red bike by the gate is [hers].', lv: 0 },
	{ s: 'Is this muddy football boot [yours]?', lv: 0 },
	{ s: 'The tallest sandcastle on the beach was [ours].', lv: 1 },
	{ s: 'My lunchbox is blue, but [theirs] is covered in stars.', lv: 2 },
	{ s: 'That rocket model is [mine], so please do not touch it.', lv: 1 }
];
const POSS_TEXT: E<{ frame: string; ok: string[]; who: string }>[] = [
	{ who: 'me', frame: 'This kite belongs to me. It is ________.', ok: ['mine'], lv: 0 },
	{ who: 'Ella', frame: 'The trophy belongs to Ella. It is ________.', ok: ['hers'], lv: 0 },
	{ who: 'Tom and Raj', frame: 'The tent belongs to Tom and Raj. It is ________.', ok: ['theirs'], lv: 1 },
	{ who: 'my class', frame: 'The prize belongs to my class and me. It is ________.', ok: ['ours'], lv: 2 },
	{ who: 'Sam', frame: 'The skateboard belongs to Sam. It is ________.', ok: ['his'], lv: 1 }
];
const REL_CIRCLE: E<{ s: string }>[] = [
	{ s: 'The dog [that] chased the ball is called Biscuit.', lv: 0 },
	{ s: 'My aunt, [who] lives in Cardiff, is a vet.', lv: 0 },
	{ s: 'The cake, [which] Mum baked yesterday, has already gone.', lv: 1 },
	{ s: 'The castle, [which] stands on a hill, is over 800 years old.', lv: 1 },
	{ s: 'The girl [whose] painting won the prize is in my class.', lv: 2 }
];
const REL_TICK: E<{ frame: string; right: string }>[] = [
	{ frame: 'The boy ________ kite got stuck in the tree was upset.', right: 'whose', lv: 2 },
	{ frame: 'The astronaut ________ visited our school had been to space twice.', right: 'who', lv: 1 },
	{ frame: 'The volcano, ________ last erupted in 1902, is now quiet.', right: 'which', lv: 1 }
];

const ADVERBS: E<{ s: string }>[] = [
	{ s: 'The dragon roared [loudly] at the knights.', lv: 0 },
	{ s: 'The cat crept [silently] across the garden.', lv: 0 },
	{ s: 'She [carefully] placed the last block on the tower.', lv: 1 },
	{ s: '[Suddenly], the lights in the hall went out.', lv: 1 },
	{ s: 'The team played [brilliantly] in the final.', lv: 1 },
	{ s: 'We will visit the aquarium [tomorrow].', lv: 2 }
];
const FRONTED: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'After lunch, we played rounders on the field.', wrong: ['We played rounders on the field after lunch.', 'The rounders match was very exciting.', 'Jamie, my best friend, hit the ball over the fence.'], lv: 0 },
	{ right: 'In the middle of the night, the dragon woke up.', wrong: ['The dragon woke up in the middle of the night.', 'The dragon was hungry and grumpy.', 'When the dragon woke up, it was hungry.'], lv: 2 },
	{ right: 'Without a sound, the fox slipped into the woods.', wrong: ['The fox slipped into the woods without a sound.', 'The fox, which was very hungry, slipped into the woods.', 'The quiet fox slipped into the woods.'], lv: 1 },
	{ right: 'Last Saturday, Mia went to the seaside.', wrong: ['Mia went to the seaside last Saturday.', 'Mia and her dad went to the seaside.', 'Mia loves going to the seaside.'], lv: 0 }
];
const PREPS: E<{ s: string }>[] = [
	{ s: 'The cat hid [under] the table [during] the storm.', lv: 1 },
	{ s: 'We walked [along] the beach and sat [beside] the lighthouse.', lv: 0 },
	{ s: 'The rocket flew [above] the clouds and [into] space.', lv: 0 },
	{ s: 'He put his trainers [behind] the door [before] tea.', lv: 2 },
	{ s: 'The squirrel ran [up] the tree [with] a nut.', lv: 1 }
];
const DETS: E<{ s: string }>[] = [
	{ s: '[The] children found [a] starfish on [the] beach.', lv: 0 },
	{ s: '[Every] pupil brought [a] packed lunch on [the] trip.', lv: 1 },
	{ s: '[Those] puppies need [some] water.', lv: 1 },
	{ s: 'Can I borrow [this] book for [an] hour?', lv: 2 }
];
const SUBJ_OBJ: E<{ s: string; subject: string; object: string; others: string[] }>[] = [
	{ s: 'My friend bought a cake from the bakery.', subject: 'My friend', object: 'a cake', others: ['the bakery', 'bought'], lv: 0 },
	{ s: 'On Tuesday, Mary plans to meet Aidan in Liverpool.', subject: 'Mary', object: 'Aidan', others: ['Tuesday', 'Liverpool'], lv: 2 },
	{ s: 'The goalkeeper caught the ball with both hands.', subject: 'The goalkeeper', object: 'the ball', others: ['both hands', 'caught'], lv: 0 },
	{ s: 'After school, my brother fed the rabbits in the garden.', subject: 'my brother', object: 'the rabbits', others: ['the garden', 'After school'], lv: 1 },
	{ s: 'The dragon frightened the villagers last night.', subject: 'The dragon', object: 'the villagers', others: ['last night', 'frightened'], lv: 1 }
];

// sentence functions
const FUNCS = {
	statement: ['The museum opens at nine o’clock.', 'Our class is going to the zoo next week.', 'Penguins cannot fly.', 'The match was cancelled because of the snow.'],
	question: ['Have you finished your painting?', 'Where did you put the scissors?', 'Can penguins swim underwater?', 'Why is the sky blue?'],
	command: ['Put your coat on the hook.', 'Close the door quietly.', 'Mix the flour and the butter together.', 'Take your seats, everyone.'],
	exclamation: ['What a brilliant goal that was!', 'How tall you have grown!', 'What an amazing rocket you have built!', 'How beautiful the sunset is!']
} as const;
type Fn = keyof typeof FUNCS;
/** must end with a question mark (shown without end punctuation); the traps are statements and commands about asking */
const NEEDS_QM: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'Can you pass me the glue', wrong: ['I wonder if it will snow tomorrow', 'Tell me where you live', 'We asked whether the shop was open'], lv: 1 },
	{ right: 'Would you like to come to the cinema', wrong: ['Ask Mum if you can come to the cinema', 'I would like to go to the cinema', 'She asked if we wanted to come'], lv: 1 },
	{ right: 'Is the swimming pool open today', wrong: ['Find out if the swimming pool is open', 'The swimming pool is open today', 'I wonder whether the pool is open'], lv: 2 },
	{ right: 'Where are my football boots', wrong: ['Help me find my football boots', 'My football boots are in the hall', 'I don’t know where my boots are'], lv: 0 }
];

// clauses and phrases
const SUBORD: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'We went home because it was raining.', wrong: ['We went home and had tea.', 'The rain fell all afternoon.', 'Mum made pancakes, but I was not hungry.'], lv: 0 },
	{ right: 'When the bell rang, everyone lined up.', wrong: ['The bell rang and everyone lined up.', 'Everyone lined up quickly.', 'The bell was loud, so everyone jumped.'], lv: 1 },
	{ right: 'The fans cheered as the players ran onto the pitch.', wrong: ['The fans cheered and waved their flags.', 'The players ran onto the pitch.', 'The players were nervous, yet they played well.'], lv: 2 }
];
const RELCL: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'The boy who sits next to me plays the drums.', wrong: ['The boy next to me plays the drums.', 'When the bell rings, the boy plays the drums.', 'The boy plays the drums and the piano.'], lv: 0 },
	{ right: 'Our school, which opened in 1960, has a huge field.', wrong: ['Our school has a huge field and a pond.', 'Because it is old, our school has a huge field.', 'Our old school has a huge field.'], lv: 1 },
	{ right: 'The shark that we saw at the aquarium was enormous.', wrong: ['The shark at the aquarium was enormous.', 'We saw a shark, and it was enormous.', 'When we saw the shark, it was enormous.'], lv: 2 }
];
const NPHRASE: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'the old wooden boat', wrong: ['sailed across the lake', 'very slowly indeed', 'because it was windy'], lv: 0 },
	{ right: 'a huge pile of muddy football kits', wrong: ['washed them on Monday', 'quite quickly', 'after the long match'], lv: 1 },
	{ right: 'the brave knight with the silver shield', wrong: ['rode bravely into battle', 'before the sun rose', 'was extremely tired'], lv: 2 }
];
const COORD: E<{ s: string }>[] = [
	{ s: 'I wanted to go swimming, [but] the pool was closed.', lv: 0 },
	{ s: 'You can have a sandwich [or] you can have soup.', lv: 0 },
	{ s: 'It was freezing outside, [so] we wore our gloves.', lv: 1 },
	{ s: 'The puzzle was tricky, [yet] Leo finished it in minutes.', lv: 2 }
];
const SUB_CONJ_TEXT: E<{ frame: string; ok: string[] }>[] = [
	{ frame: '________ it was raining, we played inside.', ok: ['Because', 'As', 'Since'], lv: 0 },
	{ frame: '________ football is his favourite sport, James also enjoys tennis.', ok: ['Although', 'Even though', 'While', 'Though', 'Whilst'], lv: 2 },
	{ frame: 'We must wait in the hall ________ the bell rings.', ok: ['until', 'till'], lv: 1 },
	{ frame: 'You can borrow my bike ________ you bring it back by six.', ok: ['if', 'as long as', 'provided', 'providing'], lv: 1 }
];
const SUB_CONJ_CIRCLE: E<{ s: string }>[] = [
	{ s: 'We cannot play outside [until] the rain stops.', lv: 0 },
	{ s: 'The dragon slept [while] the knights crept past.', lv: 1 },
	{ s: '[Although] he was tired, Max finished the race.', lv: 1 },
	{ s: 'I will help you [if] you tidy your room first.', lv: 2 }
];

// verbs: one bank drives tense, progressive, perfect and tense-consistency questions
type Verb = { subj: string; pl: boolean; base: string; s3: string; past: string; ing: string; pp: string; rest: string };
const VERBS: E<Verb>[] = [
	{ subj: 'The children', pl: true, base: 'sing', s3: 'sings', past: 'sang', ing: 'singing', pp: 'sung', rest: 'in the hall', lv: 0 },
	{ subj: 'Ava', pl: false, base: 'finish', s3: 'finishes', past: 'finished', ing: 'finishing', pp: 'finished', rest: 'her homework', lv: 0 },
	{ subj: 'The astronauts', pl: true, base: 'eat', s3: 'eats', past: 'ate', ing: 'eating', pp: 'eaten', rest: 'their dinner', lv: 1 },
	{ subj: 'My brother', pl: false, base: 'write', s3: 'writes', past: 'wrote', ing: 'writing', pp: 'written', rest: 'a story about a dragon', lv: 1 },
	{ subj: 'The team', pl: false, base: 'win', s3: 'wins', past: 'won', ing: 'winning', pp: 'won', rest: 'the cup', lv: 2 },
	{ subj: 'We', pl: true, base: 'build', s3: 'builds', past: 'built', ing: 'building', pp: 'built', rest: 'a sandcastle', lv: 1 }
];
const forms = (v: Verb) => ({
	present: `${v.subj} ${v.pl ? v.base : v.s3} ${v.rest}.`,
	past: `${v.subj} ${v.past} ${v.rest}.`,
	presProg: `${v.subj} ${v.pl ? (v.subj === 'We' ? 'are' : 'are') : 'is'} ${v.ing} ${v.rest}.`,
	pastProg: `${v.subj} ${v.pl ? 'were' : 'was'} ${v.ing} ${v.rest}.`,
	presPerf: `${v.subj} ${v.pl ? 'have' : 'has'} ${v.pp} ${v.rest}.`,
	pastPerf: `${v.subj} had ${v.pp} ${v.rest}.`,
	future: `${v.subj} will ${v.base} ${v.rest}.`
});
const PAST_TEXT: E<{ verb: string; frame: string; ok: string[] }>[] = [
	{ verb: 'swim', frame: 'Yesterday, we ________ in the sea.', ok: ['swam'], lv: 0 },
	{ verb: 'catch', frame: 'Last week, Ben ________ a huge fish.', ok: ['caught'], lv: 1 },
	{ verb: 'bring', frame: 'This morning, Amy ________ her hamster to school.', ok: ['brought'], lv: 1 },
	{ verb: 'freeze', frame: 'Last winter, the pond ________ solid.', ok: ['froze'], lv: 2 },
	{ verb: 'teach', frame: 'Last year, Mr Khan ________ us how to juggle.', ok: ['taught'], lv: 2 },
	{ verb: 'fly', frame: 'On Saturday, the kite ________ over the hill.', ok: ['flew'], lv: 0 },
	{ verb: 'choose', frame: 'Yesterday, Leah ________ the blue paint.', ok: ['chose'], lv: 1 }
];
const PERF_TEXT: E<{ verb: string; frame: string; ok: string[] }>[] = [
	{ verb: 'lose', frame: 'Tom ________ his football boots again.', ok: ['has lost'], lv: 1 },
	{ verb: 'finish', frame: 'We ________ our science project.', ok: ['have finished'], lv: 0 },
	{ verb: 'see', frame: 'Priya ________ the film three times.', ok: ['has seen'], lv: 1 },
	{ verb: 'grow', frame: 'The sunflowers ________ taller than the fence.', ok: ['have grown'], lv: 2 }
];
const MODALS: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'We might visit the zoo tomorrow.', wrong: ['We visited the zoo yesterday.', 'We are visiting the zoo tomorrow.', 'We love visiting the zoo.'], lv: 0 },
	{ right: 'You should wear a helmet when you ride your bike.', wrong: ['You wear a helmet when you ride your bike.', 'You wore a helmet when you rode your bike.', 'You are wearing a helmet on your bike.'], lv: 1 }
];
const CERTAIN: E<{ who: string; act: string }>[] = [
	{ who: 'Sam', act: 'win the race', lv: 1 },
	{ who: 'it', act: 'snow tonight', lv: 1 },
	{ who: 'the bus', act: 'be late', lv: 2 }
];
const CONSIST: E<{ frame: string; right: string; wrong: string[] }>[] = [
	{ frame: 'Last summer, we ________ to Wales and stayed in a caravan.', right: 'went', wrong: ['go', 'are going', 'will go'], lv: 0 },
	{ frame: 'Rosa usually ________ her dog before school, but today she is ill.', right: 'walks', wrong: ['walked', 'was walking', 'had walked'], lv: 1 },
	{ frame: 'Pluto ________ now called a dwarf planet, but once it was classified as a planet.', right: 'is', wrong: ['was', 'were', 'had been'], lv: 2 }
];
const SUBJUNCTIVE: E<{ frame: string; right: string; wrong: string[] }>[] = [
	{ frame: 'If I ________ you, I would say sorry.', right: 'were', wrong: ['was', 'am', 'be'], lv: 1 },
	{ frame: 'The head teacher insists that every pupil ________ a sun hat.', right: 'wear', wrong: ['wears', 'wearing', 'wore'], lv: 2 },
	{ frame: 'If she ________ to win the lottery, she would buy a castle.', right: 'were', wrong: ['was', 'is', 'will'], lv: 2 }
];
// active / passive: agent (lower-case if not a name) verb object
const VOICE: E<{ agent: string; name?: boolean; past: string; pp: string; obj: string; objPl: boolean }>[] = [
	{ agent: 'the children', past: 'grew', pp: 'grown', obj: 'vegetables', objPl: true, lv: 0 },
	{ agent: 'the detective', past: 'discovered', pp: 'discovered', obj: 'the vital clues', objPl: true, lv: 1 },
	{ agent: 'the dragon', past: 'burned', pp: 'burned', obj: 'the castle', objPl: false, lv: 0 },
	{ agent: 'Mrs Okafor', name: true, past: 'painted', pp: 'painted', obj: 'the mural', objPl: false, lv: 1 },
	{ agent: 'a huge wave', past: 'flooded', pp: 'flooded', obj: 'the beach huts', objPl: true, lv: 2 },
	{ agent: 'the referee', past: 'cancelled', pp: 'cancelled', obj: 'the match', objPl: false, lv: 2 }
];

// punctuation
const CAPITALS: E<{ s: string }>[] = [
	{ s: '[on] [monday], [mrs] [patel] took us to [london].', lv: 1 },
	{ s: '[my] cousin [sophie] lives in [edinburgh].', lv: 0 },
	{ s: '[in] [july], we went to [cornwall] with [grandad].', lv: 1 },
	{ s: '[the] [river] [thames] flows through [oxford].', lv: 2 }
];
const LISTS: E<{ s: string }>[] = [
	{ s: 'We packed sandwiches{,} crisps{,} apples and juice for the picnic.', lv: 0 },
	{ s: 'The recipe needs flour{,} sugar{,} eggs and butter.', lv: 0 },
	{ s: 'At the zoo we saw lions{,} giraffes{,} penguins and a sleepy sloth.', lv: 1 },
	{ s: 'For the trip you will need a coat{,} a packed lunch{,} a notebook and a pencil.', lv: 2 }
];
const LIST_TICK: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'I bought milk, bread, cheese and grapes.', wrong: ['I bought, milk bread, cheese and grapes.', 'I bought milk bread, cheese, and, grapes.', 'I bought milk, bread cheese, and grapes'], lv: 1 }
];
const COMMA_CLARITY: E<{ s: string }>[] = [
	{ s: 'Jenna{,} a very gifted singer{,} won the talent competition.', lv: 1 },
	{ s: 'Mr Lee{,} our football coach{,} gave us all medals.', lv: 0 },
	{ s: 'Our dog{,} who is twelve years old{,} still loves chasing balls.', lv: 2 },
	{ s: 'The castle{,} which was built in 1280{,} is now a museum.', lv: 2 }
];
const COMMA_FRONTED: E<{ s: string }>[] = [
	{ s: 'After the storm{,} the beach was covered in seaweed.', lv: 0 },
	{ s: 'Every night{,} Dad takes the dog for a walk.', lv: 0 },
	{ s: 'Limping slightly{,} the old man walked to the end of the pier.', lv: 2 },
	{ s: 'When the bell rang{,} everyone lined up quietly.', lv: 1 },
	{ s: 'Before we leave{,} we must tidy the classroom.', lv: 1 }
];
const SPEECH: E<{ s: string }>[] = [
	{ s: '{“}Can we go to the park?{”} asked Ruby.', lv: 0 },
	{ s: '{“}Watch out for the jellyfish!{”} shouted the lifeguard.', lv: 1 },
	{ s: '{“}Is it time to go home yet?{”} asked Ella.', lv: 1 },
	{ s: '{“}Look at that enormous wave!{”} gasped Leo.', lv: 2 },
	{ s: '{“}We need more sandcastles,{”} said Grandad.', lv: 2 }
];
const CONTRACT: E<{ full: string; ok: string[]; s: string }>[] = [
	{ full: 'do not', ok: ['don’t', "don't"], s: 'Please do not feed the ducks.', lv: 0 },
	{ full: 'we are', ok: ['we’re', "we're"], s: 'We are going to the beach.', lv: 0 },
	{ full: 'could not', ok: ['couldn’t', "couldn't"], s: 'I could not find my trainers.', lv: 1 },
	{ full: 'they have', ok: ['they’ve', "they've"], s: 'They have already eaten lunch.', lv: 1 },
	{ full: 'it is', ok: ['it’s', "it's"], s: 'It is raining again!', lv: 0 },
	{ full: 'should have', ok: ['should’ve', "should've"], s: 'You should have brought a coat.', lv: 2 },
	{ full: 'will not', ok: ['won’t', "won't"], s: 'The dragon will not wake up.', lv: 2 }
];
const APOS_TICK: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'The dog’s bowl was empty.', wrong: ['The dog’s were barking loudly.', 'The dogs bowl’ was empty.', 'The dogs’ is very noisy.'], lv: 0 },
	{ right: 'The children’s coats were soaking wet.', wrong: ['The childrens’ coats were soaking wet.', 'The children’s were soaking wet.', 'The childrens coat’s were soaking wet.'], lv: 2 },
	{ right: 'It’s time for the girls’ football match.', wrong: ['Its time for the girl’s’ football match.', 'It’s time for the girls football match’s.', 'Its’ time for the girls’ football match.'], lv: 2 },
	{ right: 'Jack’s rabbit has a fluffy tail.', wrong: ['Jacks rabbit’s has a fluffy tail.', 'Jack’s rabbit has a fluffy tail’s.', 'Jacks’ rabbit has a fluffy tail.'], lv: 1 }
];
const BRACKETS: E<{ s: string }>[] = [
	{ s: 'Lisa {(}who has played the piano since she was five{)} won the competition.', lv: 1 },
	{ s: 'The blue whale {(}the largest animal on Earth{)} eats tiny shrimp.', lv: 0 },
	{ s: 'Our class visited the castle {(}the oldest in the county{)} on Friday.', lv: 1 },
	{ s: 'My grandad {(}who is eighty-two{)} still swims every day.', lv: 2 }
];
const BRACKET_TICK: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'The rocket (which was bright red) shot into the sky.', wrong: ['The rocket (which was bright red shot into the sky.', 'The rocket (which was) bright red shot into the sky.', 'The (rocket which was bright red) shot into the sky.'], lv: 1 },
	{ right: 'Tigers (the largest wild cats) are very good swimmers.', wrong: ['Tigers (the largest wild cats are) very good swimmers.', '(Tigers the) largest wild cats are very good swimmers.', 'Tigers the largest (wild cats) are very good swimmers.'], lv: 2 }
];
const COLONS: E<{ s: string }>[] = [
	{ s: 'The school offered three clubs{:} art, drama and chess.', lv: 0 },
	{ s: 'You will need four things{:} a ruler, a pencil, a rubber and a sharpener.', lv: 1 },
	{ s: 'The weather was terrible{:} it rained all week.', lv: 2 },
	{ s: 'There was only one thing left to do{:} run!', lv: 2 }
];
const SEMIS: E<{ s: string }>[] = [
	{ s: 'There are Roman ruins near our village{;} they are nearly 2,000 years old.', lv: 1 },
	{ s: 'The sun was setting{;} the beach was almost empty.', lv: 0 },
	{ s: 'Come and see me tomorrow{;} I will not have time today.', lv: 2 },
	{ s: 'My sister loves team sports{;} I prefer swimming.', lv: 1 }
];
const DASHES: E<{ s: string }>[] = [
	{ s: 'African elephants are the largest land animals {–} they can weigh over six tonnes.', lv: 1 },
	{ s: 'We opened the box {–} it was empty!', lv: 0 },
	{ s: 'The match was cancelled {–} the pitch was flooded.', lv: 1 },
	{ s: 'Dragons are not real {–} or are they?', lv: 2 }
];
const HYPHENS: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'The man-eating shark swam past the boat.', wrong: ['The man eating-shark swam past the boat.', 'The man-eating-shark swam past the boat.', 'The man eating shark-swam past the boat.'], lv: 1 },
	{ right: 'My brother is a well-known footballer.', wrong: ['My brother is a well known-footballer.', 'My brother-is a well known footballer.', 'My-brother is a well known footballer.'], lv: 1 },
	{ right: 'We need to re-cover the old sofa.', wrong: ['We need-to recover the old sofa.', 'We need to re-cover-the old sofa.', 'We-need to recover the old sofa.'], lv: 2 },
	{ right: 'Our class has twenty-four pupils.', wrong: ['Our class has twenty four-pupils.', 'Our-class has twenty four pupils.', 'Our class-has twenty four pupils.'], lv: 0 }
];

// vocabulary
const SYN_CIRCLE: E<{ s: string; kind: 'synonyms' | 'antonyms' }>[] = [
	{ s: 'The [huge] castle stood beside an [enormous] lake.', kind: 'synonyms', lv: 0 },
	{ s: 'The [ancient] tower looked strange next to the [modern] shops.', kind: 'antonyms', lv: 1 },
	{ s: 'The puppy was [timid] at first, but soon became [bold].', kind: 'antonyms', lv: 2 },
	{ s: 'It was a [freezing] morning, so the teacher said it was too [icy] to play outside.', kind: 'synonyms', lv: 1 },
	{ s: 'The [cheerful] clown made the [miserable] children laugh.', kind: 'antonyms', lv: 0 },
	{ s: 'Sara was [delighted] with her medal and her dad was [thrilled] too.', kind: 'synonyms', lv: 2 }
];
const SYN_TICK: E<{ w: string; kind: 'synonym' | 'antonym'; right: string; wrong: string[] }>[] = [
	{ w: 'brave', kind: 'synonym', right: 'courageous', wrong: ['frightened', 'careful', 'lonely'], lv: 1 },
	{ w: 'ancient', kind: 'antonym', right: 'modern', wrong: ['old', 'huge', 'broken'], lv: 1 },
	{ w: 'begin', kind: 'synonym', right: 'start', wrong: ['finish', 'try', 'wait'], lv: 0 },
	{ w: 'generous', kind: 'antonym', right: 'mean', wrong: ['kind', 'rich', 'friendly'], lv: 2 },
	{ w: 'tiny', kind: 'synonym', right: 'minute', wrong: ['massive', 'slow', 'shiny'], lv: 2 }
];
// prefixes: the prefix that makes the opposite; distractors never make a real opposite of that root
const PREFIX: E<{ root: string; right: string; wrong: string[] }>[] = [
	{ root: 'appear', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 0 },
	{ root: 'kind', right: 'un', wrong: ['dis', 'mis', 'il'], lv: 0 },
	{ root: 'behave', right: 'mis', wrong: ['un', 'dis', 'im'], lv: 1 },
	{ root: 'possible', right: 'im', wrong: ['un', 'dis', 'mis'], lv: 1 },
	{ root: 'legal', right: 'il', wrong: ['un', 'dis', 'mis'], lv: 2 },
	{ root: 'regular', right: 'ir', wrong: ['un', 'dis', 'mis'], lv: 2 },
	{ root: 'correct', right: 'in', wrong: ['un', 'dis', 'mis'], lv: 1 },
	{ root: 'agree', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 0 },
	{ root: 'patient', right: 'im', wrong: ['un', 'dis', 'mis'], lv: 2 }
];
const SUFFIX: E<{ w: string; to: string; frame: string; ok: string[] }>[] = [
	{ w: 'care', to: 'an adjective', frame: 'Be ________ when you cross the road.', ok: ['careful'], lv: 0 },
	{ w: 'hope', to: 'an adjective', frame: 'Jake felt ________ that his team would win.', ok: ['hopeful'], lv: 0 },
	{ w: 'enjoy', to: 'a noun', frame: 'Reading gives me lots of ________.', ok: ['enjoyment'], lv: 1 },
	{ w: 'kind', to: 'a noun', frame: 'Thank you for your ________.', ok: ['kindness'], lv: 1 },
	{ w: 'quick', to: 'an adverb', frame: 'The fox ran ________ into the woods.', ok: ['quickly'], lv: 0 },
	{ w: 'danger', to: 'an adjective', frame: 'The broken ladder was ________.', ok: ['dangerous'], lv: 1 },
	{ w: 'friend', to: 'a noun', frame: 'Their ________ lasted for many years.', ok: ['friendship'], lv: 2 },
	{ w: 'thought', to: 'an adjective', frame: 'It was very ________ of you to bring me flowers.', ok: ['thoughtful'], lv: 2 }
];
const FAMILY: E<{ w: string; right: string; wrong: string[] }>[] = [
	{ w: 'sign', right: 'signature', wrong: ['sing', 'sight', 'single'], lv: 1 },
	{ w: 'child', right: 'childhood', wrong: ['chilly', 'chin', 'chill'], lv: 0 },
	{ w: 'help', right: 'helpful', wrong: ['hello', 'helmet', 'held'], lv: 0 },
	{ w: 'act', right: 'action', wrong: ['ace', 'ache', 'apt'], lv: 1 },
	{ w: 'friend', right: 'friendly', wrong: ['fried', 'frighten', 'fringe'], lv: 0 }
];
const ROOTS: E<{ root: string; words: string; right: string }>[] = [
	{ root: 'aqua', words: 'aquarium   aquatic   aqualung', right: 'water', lv: 0 },
	{ root: 'graph', words: 'autograph   paragraph   photograph', right: 'write', lv: 1 },
	{ root: 'tele', words: 'telescope   telephone   television', right: 'far', lv: 1 },
	{ root: 'bio', words: 'biology   biography   biodegradable', right: 'life', lv: 2 },
	{ root: 'micro', words: 'microscope   microphone   microchip', right: 'small', lv: 1 },
	{ root: 'struct', words: 'structure   construct   destruction', right: 'build', lv: 2 },
	{ root: 'port', words: 'transport   export   portable', right: 'carry', lv: 2 }
];
const ROOT_MEANINGS = ['water', 'write', 'far', 'life', 'small', 'build', 'carry', 'light', 'sound', 'see'];

// Standard English and formality
const STANDARD: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'We were late for school.', wrong: ['We was late for school.', 'Us was late for school.', 'We was being late for school.'], lv: 0 },
	{ right: 'I did my homework last night.', wrong: ['I done my homework last night.', 'I have did my homework last night.', 'Me done my homework last night.'], lv: 0 },
	{ right: 'There isn’t any milk left.', wrong: ['There isn’t no milk left.', 'There ain’t any milk left.', 'There isn’t none milk left.'], lv: 1 },
	{ right: 'Sam and I went to the cinema.', wrong: ['Me and Sam went to the cinema.', 'Sam and me went to the cinema.', 'Me and Sam goes to the cinema.'], lv: 2 },
	{ right: 'Those books are mine.', wrong: ['Them books are mine.', 'Those books is mine.', 'Them books is mine.'], lv: 1 }
];
const FORMAL: E<{ right: string; wrong: string[] }>[] = [
	{ right: 'Pupils are requested to arrive punctually.', wrong: ['Make sure you get here on time, guys!', 'Don’t be late, OK?', 'Try and turn up on time.'], lv: 1 },
	{ right: 'I would be grateful if you could reply soon.', wrong: ['Get back to me soon, yeah?', 'Can you write back quick?', 'Let me know ASAP!'], lv: 1 },
	{ right: 'Visitors must not feed the animals.', wrong: ['Don’t give the animals any grub.', 'No feeding the animals, OK?', 'Stop chucking food at the animals!'], lv: 0 },
	{ right: 'Should you require assistance, please ask a member of staff.', wrong: ['If you need help, just shout.', 'Need a hand? Grab someone!', 'Ask one of us if you’re stuck.'], lv: 2 }
];

// ---------------------------------------------------------------- templates per domain
type T = (r: R, d: number) => Built;
const say = (w: string) => `**${w}**`;

const TEMPLATES: Record<string, T[]> = {
	'G1.1': [
		(r, d) => { const e = choose(r, NOUNS, d); const n = (e.s.match(/\[/g) ?? []).length; return circle([`Circle the ${['', 'one', 'two', 'three', 'four'][n] ?? n} nouns in the sentence below.`], e.s, 'A noun names a person, place, thing or idea.'); },
		(r, d) => { const e = choose(r, NOUN_FROM_VERB, d); return text([`Complete the sentence below with a noun formed from the verb ${say(e.verb)}.`], e.frame, e.ok, `Adding a suffix like -ment, -ion or -al can turn the verb “${e.verb}” into a noun.`); }
	],
	'G1.2': [
		(r, d) => { const e = choose(r, VERB_OR_NOUN, d); return tick(r, [`Which sentence uses the word ${say(e.w)} as a verb?`], e.verb, e.nouns, `In the right answer, “${e.w}” is something someone does, so it is a verb. In the others it names a thing, so it is a noun.`); },
		(r, d) => { const e = choose(r, VERBS_CIRCLE, d); return circle(['Circle the verb in the sentence below.'], e.s, 'A verb is a doing or being word.'); }
	],
	'G1.3': [
		(r, d) => { const e = choose(r, ADJ_CIRCLE, d); return circle(['Circle the two adjectives in the sentence below.'], e.s, 'An adjective describes a noun.'); },
		(r, d) => { const e = choose(r, ADJ_FROM, d); return text([`Complete the sentence below with an adjective formed from the ${e.kind} ${say(e.from)}.`], e.frame, e.ok, `Suffixes like -ous, -ful, -ive, -able and -al can turn a ${e.kind} into an adjective.`); }
	],
	'G1.4': [(r, d) => { const e = choose(r, CONJ_CIRCLE, d); return circle(['Circle the conjunction in the sentence below.'], e.s, 'A conjunction joins words, phrases or clauses.'); }],
	'G1.5': [(r, d) => { const e = choose(r, PRONOUNS, d); return circle(['Circle all the pronouns in the sentence below.'], e.s, 'A pronoun (I, you, he, she, it, we, they, me, him, us, them…) replaces a noun.'); }],
	'G1.5a': [
		(r, d) => { const e = choose(r, POSS_CIRCLE, d); return circle(['Circle the possessive pronoun in the sentence below.'], e.s, 'Possessive pronouns (mine, yours, his, hers, ours, theirs) show who something belongs to.'); },
		(r, d) => { const e = choose(r, POSS_TEXT, d); return text(['Complete the sentence below with the correct possessive pronoun.'], e.frame, e.ok, 'Possessive pronouns (mine, yours, his, hers, ours, theirs) stand on their own to show who owns something.'); }
	],
	'G1.5b': [
		(r, d) => { const e = choose(r, REL_CIRCLE, d); return circle(['Circle the relative pronoun in the sentence below.'], e.s, 'A relative pronoun (who, which, that, whose) starts a relative clause about a noun.'); },
		(r, d) => { const e = choose(r, REL_TICK, d); const opts = ['who', 'which', 'whose', 'where'].filter((o) => o !== e.right); return tick(r, ['Which relative pronoun correctly completes the sentence below?'], e.right, shuffle(r, opts), '“Who” is for people, “which” for things, and “whose” shows belonging.', e.frame); }
	],
	'G1.6': [(r, d) => { const e = choose(r, ADVERBS, d); return circle(['Circle the adverb in the sentence below.'], e.s, 'An adverb tells you how, when, where or how often something happens.'); }],
	'G1.6a': [(r, d) => { const e = choose(r, FRONTED, d); return tick(r, ['Which sentence begins with a fronted adverbial?'], e.right, e.wrong, 'A fronted adverbial comes at the start of the sentence, says when, where or how, and is followed by a comma.'); }],
	'G1.7': [(r, d) => { const e = choose(r, PREPS, d); return circle(['Circle the two prepositions in the sentence below.'], e.s, 'A preposition shows where or when something is in relation to something else.'); }],
	'G1.8': [(r, d) => { const e = choose(r, DETS, d); return circle(['Circle all the determiners in the sentence below.'], e.s, 'A determiner (a, an, the, this, those, some, every…) comes before a noun.'); }],
	'G1.9': [
		(r, d) => { const e = choose(r, SUBJ_OBJ, d); return tick(r, ['What is the subject of the sentence below?'], e.subject, [e.object, ...e.others], 'The subject is who or what is doing the verb.', e.s); },
		(r, d) => { const e = choose(r, SUBJ_OBJ, d); return tick(r, ['What is the object of the sentence below?'], e.object, [e.subject, ...e.others], 'The object is who or what the verb is being done to.', e.s); }
	],
	'G2.1': [(r) => fnTick(r, 'statement')],
	'G2.2': [(r, d) => { const e = choose(r, NEEDS_QM, d); return tick(r, ['Which sentence must end with a question mark?'], e.right, e.wrong, 'A question asks something directly. Sentences that only tell or report a question end with a full stop.'); }],
	'G2.3': [(r) => fnTick(r, 'command')],
	'G2.4': [(r) => fnTick(r, 'exclamation')],
	'G3.1': [(r, d) => { const e = choose(r, SUBORD, d); return tick(r, ['Which sentence contains a subordinate clause?'], e.right, e.wrong, 'A subordinate clause (often starting with because, when, if, as, although) cannot stand on its own as a sentence.'); }],
	'G3.1a': [(r, d) => { const e = choose(r, RELCL, d); return tick(r, ['Which sentence contains a relative clause?'], e.right, e.wrong, 'A relative clause begins with a relative pronoun (who, which, that, whose) and adds information about a noun.'); }],
	'G3.2': [(r, d) => { const e = choose(r, NPHRASE, d); return tick(r, ['Which group of words is a noun phrase?'], e.right, e.wrong, 'A noun phrase is built around a noun: the noun plus the words describing it.'); }],
	'G3.3': [(r, d) => { const e = choose(r, COORD, d); return circle(['Circle the co-ordinating conjunction in the sentence below.'], e.s, 'Co-ordinating conjunctions (for, and, nor, but, or, yet, so) join two main clauses.'); }],
	'G3.4': [
		(r, d) => { const e = choose(r, SUB_CONJ_TEXT, d); return text(['Complete the sentence below with a suitable subordinating conjunction.'], e.frame, e.ok, 'Subordinating conjunctions (because, although, until, if, when…) introduce a subordinate clause.'); },
		(r, d) => { const e = choose(r, SUB_CONJ_CIRCLE, d); return circle(['Circle the subordinating conjunction in the sentence below.'], e.s, 'Subordinating conjunctions (because, although, until, if, while…) introduce a subordinate clause.'); }
	],
	'G4.1a': [
		(r, d) => { const e = choose(r, PAST_TEXT, d); return text([`Complete the sentence below with the simple past tense of the verb ${say(e.verb)}.`], e.frame, e.ok, `The simple past of “${e.verb}” is “${e.ok[0]}”.`); },
		(r, d) => { const v = choose(r, VERBS, d), f = forms(v); return tick(r, ['Which sentence is written in the simple past tense?'], f.past, shuffle(r, [f.present, f.presProg, f.future]), 'The simple past tense is one verb word that shows the action is finished, like “sang” or “wrote”.'); }
	],
	'G4.1b': [
		(r, d) => { const v = choose(r, VERBS, d), f = forms(v); return tick(r, ['Which sentence uses the present perfect form?'], f.presPerf, shuffle(r, [f.past, f.pastPerf, f.presProg]), 'The present perfect uses “has” or “have” with the past participle, e.g. “has finished”.'); },
		(r, d) => { const e = choose(r, PERF_TEXT, d); return text([`Complete the sentence below with the present perfect form of the verb ${say(e.verb)}.`], e.frame, e.ok, 'The present perfect is “has” or “have” plus the past participle.'); }
	],
	'G4.1c': [
		(r, d) => { const e = choose(r, MODALS, d); return tick(r, ['Which sentence contains a modal verb?'], e.right, e.wrong, 'Modal verbs (can, could, may, might, must, should, will, would) show how likely or necessary something is.'); },
		(r, d) => { const e = choose(r, CERTAIN, d); const s = (m: string) => `${cap(e.who)} ${m} ${e.act}.`; return tick(r, [`Which sentence shows that it is most certain that ${e.who} will ${e.act}?`], s('will'), [s('might'), s('could'), s('may')], '“Will” shows something is certain; “might”, “could” and “may” show it is only possible.'); }
	],
	'G4.1d': [
		(r, d) => { const v = choose(r, VERBS, d), f = forms(v); return tick(r, ['Which sentence uses the past progressive?'], f.pastProg, shuffle(r, [f.presProg, f.past, f.presPerf]), 'The past progressive is “was” or “were” plus a verb ending in -ing.'); },
		(r, d) => { const v = choose(r, VERBS, d), f = forms(v); return tick(r, ['Which sentence uses the present progressive?'], f.presProg, shuffle(r, [f.pastProg, f.present, f.presPerf]), 'The present progressive is “am”, “is” or “are” plus a verb ending in -ing.'); }
	],
	'G4.2': [(r, d) => { const e = choose(r, CONSIST, d); return tick(r, ['Which verb correctly completes the sentence below?'], e.right, e.wrong, 'Look for time clues (last summer, every morning, now) to choose the right tense.', e.frame); }],
	'G4.3': [(r, d) => { const e = choose(r, SUBJUNCTIVE, d); return tick(r, ['Which verb completes the sentence so that it uses the subjunctive form?'], e.right, e.wrong, 'The subjunctive uses “were” after “if I…” and the plain verb after words like “insists that”.', e.frame); }],
	'G4.4': [
		(r, d) => { const e = choose(r, VOICE, d); const active = `${cap(e.agent)} ${e.past} ${e.obj}.`; const passive = `${cap(e.obj)} ${e.objPl ? 'were' : 'was'} ${e.pp} by ${e.agent}.`; const short = `${cap(e.obj)} ${e.objPl ? 'were' : 'was'} ${e.pp}.`; return text(['Rewrite the sentence below in the passive.', 'Remember to punctuate your answer correctly.'], active, [passive, short], 'In the passive, the object comes first and the verb becomes “was/were” + past participle.', 2); },
		(r, d) => { const e = choose(r, VOICE, d); const active = `${cap(e.agent)} ${e.past} ${e.obj}.`; const passive = `${cap(e.obj)} ${e.objPl ? 'were' : 'was'} ${e.pp} by ${e.agent}.`; return text(['Rewrite the sentence below in the active.', 'Remember to punctuate your answer correctly.'], passive, [active], 'In the active, whoever does the action comes first.', 2); },
		(r, d) => {
			const e = choose(r, VOICE, d), others = shuffle(r, VOICE.filter((o) => o !== e)).slice(0, 3);
			const passive = `${cap(e.obj)} ${e.objPl ? 'were' : 'was'} ${e.pp} by ${e.agent}.`;
			return tick(r, ['Which sentence is written in the passive voice?'], passive, others.map((o) => `${cap(o.agent)} ${o.past} ${o.obj}.`), 'In a passive sentence, the thing the action happens to comes first: “…was/were + past participle (by…)”.');
		}
	],
	'G5.1': [(r, d) => { const e = choose(r, CAPITALS, d); return circle(['Circle all the words in the sentence below that should start with a capital letter.'], e.s, 'Capital letters start sentences and names of people, places, days and months.'); }],
	'G5.3': [(r, d) => { const e = choose(r, NEEDS_QM, d); return tick(r, ['Which sentence must end with a question mark?'], e.right, e.wrong, 'Only direct questions end with a question mark.'); }],
	'G5.5': [
		(r, d) => { const e = choose(r, LISTS, d); return punct(['Insert commas in the correct places in the sentence below.'], e.s, ['.', ';', ':'], 'In a list, put a comma between the items, but not before the final “and”.'); },
		(r, d) => { const e = choose(r, LIST_TICK, d); return tick(r, ['Which sentence is punctuated correctly?'], e.right, e.wrong, 'In a list, put a comma between the items, but not before the final “and”.'); }
	],
	'G5.6a': [(r, d) => { const e = choose(r, COMMA_CLARITY, d); return punct(['Insert a pair of commas in the correct places in the sentence below.'], e.s, ['.', ';', ':'], 'A pair of commas goes around extra information that the sentence still makes sense without.'); }],
	'G5.6b': [(r, d) => { const e = choose(r, COMMA_FRONTED, d); return punct(['Insert a comma in the correct place in the sentence below.'], e.s, ['.', ';', ':'], 'Put a comma after a fronted adverbial or a subordinate clause at the start of a sentence.'); }],
	'G5.7': [(r, d) => { const e = choose(r, SPEECH, d); return punct(['Insert the missing inverted commas in the sentence below.'], e.s, ['“', '”', ','], 'Inverted commas go around the words that are actually spoken, including their punctuation.'); }],
	'G5.8': [
		(r, d) => { const e = choose(r, CONTRACT, d); return text([`Write the contracted form of ${say(e.full)} in the sentence below.`], e.s, e.ok, 'In a contraction, the apostrophe shows where letters are missing.'); },
		(r, d) => { const e = choose(r, APOS_TICK, d); return tick(r, ['Which sentence uses apostrophes correctly?'], e.right, e.wrong, 'Apostrophes show missing letters (it’s = it is) or that something belongs to someone (the dog’s bowl). Plurals don’t need one.'); }
	],
	'G5.9': [
		(r, d) => { const e = choose(r, BRACKETS, d); return punct(['Insert a pair of brackets in the correct place in the sentence below.'], e.s, ['(', ')', ','], 'Brackets go around extra information; the sentence must still make sense without it.'); },
		(r, d) => { const e = choose(r, BRACKET_TICK, d); return tick(r, ['Which sentence uses brackets correctly?'], e.right, e.wrong, 'Brackets go around the extra information only; the sentence must still make sense without it.'); }
	],
	'G5.10': [(r, d) => { const e = choose(r, COLONS, d); return punct(['Insert a colon in the correct place in the sentence below.'], e.s, [';', ',', ' –'], 'A colon introduces a list or an explanation after a main clause.'); }],
	'G5.11': [(r, d) => { const e = choose(r, SEMIS, d); return punct(['Insert a semi-colon in the correct place in the sentence below.'], e.s, [':', ',', ' –'], 'A semi-colon joins two closely linked main clauses that could each be a sentence.'); }],
	'G5.12': [(r, d) => { const e = choose(r, DASHES, d); return punct(['Insert a dash in the correct place in the sentence below.'], e.s, [',', ';', ':'], 'A single dash can separate two main clauses, often adding a surprise or an explanation.'); }],
	'G5.13': [(r, d) => { const e = choose(r, HYPHENS, d); return tick(r, ['Which sentence uses a hyphen correctly?'], e.right, e.wrong, 'A hyphen joins words that work together as one describing word, or avoids confusion (re-cover / recover).'); }],
	'G6.1': [
		(r, d) => { const e = choose(r, SYN_CIRCLE, d); return circle([`Circle the two words in the sentence below that are ${e.kind} of each other.`], e.s, e.kind === 'synonyms' ? 'Synonyms are words with the same or a similar meaning.' : 'Antonyms are words with opposite meanings.'); },
		(r, d) => { const e = choose(r, SYN_TICK, d); return tick(r, [`Which word is an ${e.kind === 'antonym' ? 'antonym' : 'synonym'} of ${say(e.w)}?`].map((p) => p.replace('an synonym', 'a synonym')), e.right, e.wrong, e.kind === 'synonym' ? 'A synonym means the same or nearly the same.' : 'An antonym means the opposite.'); }
	],
	'G6.2': [(r, d) => { const e = choose(r, PREFIX, d); return tick(r, [`Which prefix can be added to the word ${say(e.root)} to make it mean the opposite?`], e.right, e.wrong, `“${e.right}${e.root}” means the opposite of “${e.root}”.`); }],
	'G6.3': [(r, d) => { const e = choose(r, SUFFIX, d); return text([`Add a suffix to the word ${say(e.w)} to make ${e.to} that completes the sentence below.`], e.frame, e.ok, 'A suffix goes at the end of a word and can change its word class.'); }],
	'G6.4': [
		(r, d) => { const e = choose(r, FAMILY, d); return tick(r, [`Which word is in the same word family as ${say(e.w)}?`], e.right, e.wrong, `Words in a word family share a root word and are linked in meaning: “${e.right}” comes from “${e.w}”.`); },
		(r, d) => { const e = choose(r, ROOTS, d); return tick(r, [`What does the root ${say(e.root)} mean in the word family below?`], e.right, shuffle(r, ROOT_MEANINGS.filter((m) => m !== e.right)).slice(0, 3), `All of these words are linked to the meaning “${e.right}”.`, e.words); }
	],
	'G7.1': [(r, d) => { const e = choose(r, STANDARD, d); return tick(r, ['Which sentence is written in Standard English?'], e.right, e.wrong, 'Standard English uses the verb form that agrees with the subject (we were, I did) and avoids double negatives.'); }],
	'G7.2': [(r, d) => { const e = choose(r, FORMAL, d); return tick(r, ['Which sentence is the most formal?'], e.right, e.wrong, 'Formal writing avoids slang, chatty words and contractions.'); }]
};

function fnTick(r: R, want: Fn): Built {
	const right = pick(r, FUNCS[want]);
	const others = (Object.keys(FUNCS) as Fn[]).filter((f) => f !== want).map((f) => pick(r, FUNCS[f]));
	const what = { statement: 'a statement', question: 'a question', command: 'a command', exclamation: 'an exclamation' }[want];
	const why = {
		statement: 'A statement tells you something and ends with a full stop.',
		question: 'A question asks something and ends with a question mark.',
		command: 'A command tells someone to do something; it often starts with a bossy verb.',
		exclamation: 'An exclamation starts with “What” or “How”, contains a verb and ends with an exclamation mark.'
	}[want];
	return tick(r, [`Which sentence is ${what}?`], right, others, why);
}

// ---------------------------------------------------------------- public API
/** A fresh question for one G-code. Same (domain, difficulty, seed) always gives the same question. */
export function generate(domain: string, difficulty: number, seed: number): Q {
	const ts = TEMPLATES[domain];
	if (!ts) throw new Error(`No GPS generator for ${domain}`);
	const r = rng(seed * 7919 + domain.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
	const t = ts[Math.floor(r() * ts.length)];
	const b = t(r, difficulty);
	const q: Q = {
		id: `gen-gps-${domain}-${seed}`,
		source: 'generated', subject: 'gps', paper: 'gps1', domains: [domain], marks: 1,
		prompt: b.prompt, target: b.target, input: b.input, answer: b.answer, method: [b.method],
		difficulty: Math.max(0, Math.min(1, difficulty))
	};
	if (q.target === undefined) delete q.target;
	SOLUTIONS.set(q, b.solve);
	return q;
}

/** A 50-mark mock Paper 1 with the real papers' mix of codes, getting harder as it goes. */
export function gpsPaper(seed: number): Q[] {
	const r = rng(seed);
	const codes = DOMAINS.map((d) => d.code);
	const total = codes.reduce((a, c) => a + (WEIGHT[c] ?? 1), 0);
	// allocate 50 questions by weight (largest remainders), at least one per common code
	const raw = codes.map((c) => ((WEIGHT[c] ?? 1) / total) * 50);
	const n = raw.map(Math.floor);
	let left = 50 - n.reduce((a, b) => a + b, 0);
	for (const i of raw.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i)) { if (left-- <= 0) break; n[i]++; }
	const list = shuffle(r, codes.flatMap((c, i) => Array(n[i]).fill(c) as string[]));
	const seen = new Set<string>();
	return list.map((code, i) => {
		const difficulty = i / (list.length - 1);
		for (let k = 0; k < 40; k++) {
			const g = generate(code, difficulty, Math.floor(r() * 1e9));
			const key = g.prompt.join('|') + '|' + (g.target ?? '') + '|' + (g.input.type === 'tick' ? [...g.input.options].sort().join('|') : '');
			if (seen.has(key)) continue;
			seen.add(key);
			const q = { ...g, id: `gen-gps-paper${seed}-${i + 1}` };
			SOLUTIONS.set(q, SOLUTIONS.get(g)!);
			return q;
		}
		throw new Error(`Could not find a fresh ${code} question`);
	});
}
