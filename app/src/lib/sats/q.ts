// A question as SATs Dash shows and marks it. Past-paper items (bank Item), generated
// questions and authored questions all convert into this one shape.
import type { Paper } from './types.ts';

export type QInput =
	/** type a number into the box. `template` is the line with □ where the answer box goes, e.g. "48 ÷ 6 = □".
	 *  Answers can be whole numbers, decimals, fractions "3/4", mixed numbers "1 2/3", or "12 r 3". */
	| { type: 'number'; template: string; unit?: string }
	/** tick one (pick 1) or tick two (pick 2) of the options */
	| { type: 'tick'; options: string[]; pick: number }
	/** tap words in the target sentence to circle them. words = the sentence split into tokens */
	| { type: 'circle'; words: string[]; pick: number }
	/** tap the gaps between words to insert punctuation from the palette. tokens = the sentence's words (no punctuation that's being tested) */
	| { type: 'punct'; tokens: string[]; palette: string[] }
	/** write a word, phrase or sentence */
	| { type: 'text'; lines: 1 | 2; placeholder?: string }
	/** answered on spare paper (drawings, working, multi-part): the real page is shown and a grown-up marks it */
	| { type: 'paper' };

export type QAnswer = {
	/** number: exact accepted values as integers, decimals or "n/d" fractions (any equivalent form is accepted) */
	number?: string[];
	/** tick: the correct options (all of them must be ticked, nothing else) */
	options?: string[];
	/** circle: the correct words (as they appear in `words`, case-insensitive) */
	words?: string[];
	/** punct: the full corrected sentence(s); any one matching is correct */
	punct?: string[];
	/** text: accepted answers, compared ignoring case, extra spaces and trailing full stop. Empty = needs a marker (Claude, phase 4) */
	text?: string[];
	/** text: if true, an exact match isn't required: the answer goes for marking (phase 4) */
	open?: boolean;
};

export type Q = {
	id: string;
	source: 'past' | 'generated' | 'authored';
	subject: 'maths' | 'gps' | 'reading';
	paper: Paper; // which real paper it imitates: 'arithmetic' | 'gps1' | …
	domains: string[]; // curriculum codes ("4C6b") or G-codes ("G5.9")
	marks: number;
	/** instruction lines, exactly as a SATs paper words them ("Tick **one**." — **bold** allowed) */
	prompt: string[];
	/** the sentence or text the question is about, shown on its own line(s) */
	target?: string;
	input: QInput;
	answer: QAnswer;
	/** worked method / explanation shown after answering (one step per line) */
	method?: string[];
	image?: string;
	/** 0 (first questions on a paper) … 1 (last, hardest) */
	difficulty: number;
	/** reading: the text this question is about (data/sats/texts/<id>.json or an authored text) */
	textId?: string;
	/** a fresh question on the same topic and level, for "have another go" (generated questions only) */
	twin?: { subject: 'maths' | 'gps'; domain: string; difficulty: number };
	/** where it came from, for grown-ups ("2019 Paper 1 Q14") */
	ref?: string;
	/** Real Practice: the question as printed on the real page (shown for 'paper' items and in review) */
	pageImage?: string;
	/** Real Practice: the official mark-scheme entry, for review and grown-up marking */
	msImage?: string;
	/** mark-scheme wording, for review and grown-up / Claude marking */
	markScheme?: { award: string[]; accept: string[]; reject: string[] };
	/** spelling test: what's read aloud ("The word is X." → sentence → "The word is X.") */
	spoken?: { word: string; sentence: string };
};

export type Response =
	| { type: 'number'; value: string }
	| { type: 'tick'; picked: string[] }
	| { type: 'circle'; picked: number[] } // indexes into words
	| { type: 'punct'; inserted: Record<number, string> } // gap index (after token i) → mark
	| { type: 'text'; value: string }
	| { type: 'paper'; done: boolean };

export type Marked = { marks: number; correct: boolean; /** couldn't be marked automatically */ review?: boolean; expected?: string };
