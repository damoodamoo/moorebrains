// The SATs question bank: one record per question (or question part). Built offline by
// scripts/sats/ingest.ts from the past papers in sats-papers/ (Crown copyright, private use only).

export type Subject = 'maths' | 'gps' | 'reading';
export type Paper = 'arithmetic' | 'reasoning2' | 'reasoning3' | 'gps1' | 'spelling' | 'reading';
export type Kind =
	| 'number' // a calculation or numeric answer
	| 'long-mult' | 'long-div' // 2-mark formal methods
	| 'tick' // tick one / tick two
	| 'circle' // circle / underline one or more words
	| 'match' // draw lines to match
	| 'order' // number / order items
	| 'insert-punct' // insert or correct punctuation
	| 'rewrite' // rewrite / write a sentence
	| 'short-text' // a word or short phrase
	| 'explain' // explain / give reasons (open)
	| 'table' // complete a table
	| 'spelling' // GPS paper 2
	| 'multi'; // anything else / several answer parts

export type Answer = {
	/** canonical answer(s) as written in the mark scheme, e.g. ["4,992"] or ["10/30", "1/3"] */
	values: string[];
	/** exact numeric value(s) for maths, as "n/d" or integer strings */
	exact?: string[];
	/** extra rules from the guidance column, e.g. "equivalent fractions", "exact decimal" */
	accept?: string[];
	/** the correct options for tick / circle questions */
	options?: string[];
};

export type MarkScheme = { award: string[]; accept: string[]; reject: string[]; guidance?: string };

export type Item = {
	id: string; // e.g. "maths-2025-arithmetic-14", "gps-2019-gps1-23", "reading-2024-reading-7b"
	source: 'past' | 'generated' | 'authored';
	year: string; // "2016-sample" | "2016" | … | "2026"
	paper: Paper;
	number: string; // "14", "7b"
	subject: Subject;
	domains: string[]; // maths content codes ("4C6b"), G-codes ("G1.2"), reading domains ("2d")
	marks: number;
	kind: Kind;
	stem: string; // question text; maths uses □ for answer boxes and a^b for powers
	options?: string[];
	answer: Answer;
	markScheme?: MarkScheme;
	needsImage: boolean; // the question depends on a picture / diagram / table on the page
	image?: string; // /sats/img/<id>.png when cropped
	page?: number; // page in the question paper PDF (for crops / review)
	crop?: { page: number; y0: number; y1: number }; // area of the page this question occupies (PDF points from the top)
	/** where the official answer is drawn in the mark scheme (for drawn answers / review) */
	msCrop?: { pdf: string; page: number; y0: number; y1: number };
	msImage?: string; // /sats/img/<id>-ms.png
	pdf?: string; // path of the question paper, relative to sats-papers/
	textId?: string; // reading: which text (see texts/<year>-<n>.json)
	/** set when the ingest couldn't fully trust what it parsed; shown on the review page */
	issues?: string[];
};

export type ReadingText = {
	id: string; // "2024-1"
	year: string;
	n: number; // 1..3, rising difficulty
	title: string;
	pages: number[]; // pages in the reading booklet
	body: string; // plain text, paragraphs separated by blank lines
	questions: string[]; // item ids
};

export type SpellingItem = Item & { word: string; sentence: string; position: number };
