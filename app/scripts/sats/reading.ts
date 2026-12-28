// English reading: the three texts (reading booklet) and their questions (answer booklet + mark scheme).
import { readFileSync } from 'node:fs';
import type { Item, ReadingText } from '../../src/lib/sats/types.ts';
import { regions, msRows, type MsRow } from './maths.ts';
import { shapes } from './shapes.ts';
import { kindOf, groupOptions, spacedWords, readAnswer } from './gps.ts';
import { BASE, cleanText, lines, type Line } from './util.ts';
import { readPdf } from './pdf.ts';

type Section = { from: number; to: number; title: string; pages: [number, number] };

function sections(answerTxt: string): Section[] {
	const t = readFileSync(BASE + answerTxt, 'utf8');
	const out: Section[] = [];
	const re = /Questions?\s+(\d+)\s*[–-]\s*(\d+)\s+(?:are|is)\s+about\s+(.+?)(?:\s{2,}R\d{6}.*)?\n[\s\S]{0,400}?\(pages?\s*(\d+)\s*(?:[–-]\s*(\d+))?\)/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(t))) {
		const s = { from: +m[1], to: +m[2], title: m[3].replace(/R\d{6}.*$/, '').trim(), pages: [+m[4], +(m[5] ?? m[4])] as [number, number] };
		if (!out.some((o) => o.from === s.from)) out.push(s);
	}
	return out;
}

function bookletPages(bookTxt: string, [a, b]: [number, number]): string {
	const t = readFileSync(BASE + bookTxt, 'utf8');
	const pages = t.split(/===== PAGE (\d+)[^=]*=====/);
	const chunks: string[] = [];
	for (let i = 1; i < pages.length; i += 2) {
		const n = +pages[i];
		if (n < a || n > b) continue;
		chunks.push(pages[i + 1]);
	}
	return chunks.join('\n')
		.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => !/^\s*(Page \d+ of \d+|[A-Z]\d{5}[A-Z]\d{4}|R\d{6}.*Version \d|\d{1,2})\s*$/.test(l))
		.join('\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/** the text of booklet pages from the PDF itself: columns, then paragraphs */
async function bookletBody(pdf: string, [a, b]: [number, number]): Promise<string> {
	const pages = (await readPdf(BASE + pdf)).filter((p) => p.n >= a && p.n <= b);
	const paras: string[] = [];
	for (const p of pages) {
		const ws = p.words.filter((w) => w.y > 35 && w.y < p.height - 40 && !/^[A-Z]\d{5}[A-Z]\d{4}$|^Page \d|^R\d{6}/.test(w.s.trim()) && !(/^\d{1,2}$/.test(w.s.trim()) && w.y > p.height - 70));
		const mid = p.width / 2;
		// two columns when many lines have nothing crossing the middle and words on both sides
		const ls = lines(ws, 3);
		const split = ls.filter((l) => l.words.some((w) => w.x + w.w < mid - 5) && l.words.some((w) => w.x > mid + 5) && !l.words.some((w) => w.x < mid - 5 && w.x + w.w > mid + 5)).length > ls.length * 0.4;
		const cols = split ? [ws.filter((w) => w.x < mid), ws.filter((w) => w.x >= mid)] : [ws];
		for (const c of cols) {
			const cl = lines(c, 3);
			const h = cl.length > 1 ? cl.slice(1).map((l, i) => l.y - cl[i].y).sort((x, y) => x - y)[Math.floor((cl.length - 1) / 2)] : 14;
			let cur: Line[] = [];
			const flush = () => { if (cur.length) paras.push(cleanText(cur.map((l) => l.text).join(' ').replace(/(\w)- (\w)/g, '$1$2'))); cur = []; };
			cl.forEach((l, i) => {
				const prev = cl[i - 1];
				const big = l.words.some((w) => w.h > 17); // headings
				if (prev && (l.y - prev.y > h * 1.45 || l.x - prev.x > 8 || big || prev.words.some((w) => w.h > 17))) flush();
				cur.push(l);
			});
			flush();
		}
	}
	return paras.filter((t) => t.length > 1).join('\n\n');
}

/** "Questions 1 – 13 are about <title>" headers from the answer booklet PDF; pages found from the booklet's big titles */
async function sectionsFromPdf(answerPdf: string, bookPdf: string): Promise<Section[]> {
	const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '');
	const found: Section[] = [];
	for (const p of await readPdf(BASE + answerPdf)) {
		const head = lines(p.words.filter((w) => w.y < 110 && !/^R\d{6}/.test(w.s.trim())), 4).map((l) => l.text).join(' ').replace(/R\d{6}[^)]*?Version \d+/g, ' ');
		const m = head.match(/Questions?\s*(\d+)\s*[–-]\s*(\d+)\s*(?:are|is)\s*about\s*(.+?)\s*(?:\(pages?\b.*)?$/);
		if (!m) continue;
		const title = m[3].replace(/\s*\(pages?.*$/, '').replace(/\s+/g, ' ').trim();
		const pg = head.match(/\(pages?\s*(\d+)\s*(?:[–-]\s*(\d+))?\s*\)/);
		if (!found.some((f) => f.from === +m[1])) found.push({ from: +m[1], to: +m[2], title, pages: pg ? [+pg[1], +(pg[2] ?? pg[1])] : [0, 0] });
	}
	const book = await readPdf(BASE + bookPdf);
	const bigText = book.map((p) => norm(p.words.filter((w) => w.h >= 16 && w.y < 260).map((w) => w.s).join('')));
	const titles = found.map((f) => norm(f.title));
	// the contents/cover pages list every title: skip pages that mention more than one
	const isContents = bigText.map((b) => titles.filter((t) => t.length > 3 && b.includes(t.slice(0, 12))).length > 1);
	const starts = titles.map((t) => { const i = bigText.findIndex((b, k) => !isContents[k] && t.length > 3 && (b.includes(t) || b.includes(t.slice(0, 12)))); return i >= 0 ? book[i].n : 0; });
	found.forEach((f, i) => {
		if (f.pages[0]) return; // the answer booklet said which pages
		const a = starts[i];
		const nextStart = (found.slice(i + 1).map((g, k) => g.pages[0] || starts[i + 1 + k]).find((x) => x > a)) ?? book.length;
		let b = nextStart - 1;
		while (b > a && book[b - 1].words.length < 8) b--; // skip blank / "please do not write" pages
		f.pages = [a, Math.max(a, b)];
	});
	return found.filter((f) => f.pages[0] > 0);
}

export async function readingPaper(year: string, r: Record<string, { pdf: string; text: string }[]>): Promise<{ items: Item[]; texts: ReadingText[] }> {
	const answer = r.reading_answer_booklet[0], ms = r.reading_mark_scheme[0], book = r.reading_booklet[0];
	let secs = await sectionsFromPdf(answer.pdf, book.pdf);
	if (secs.length < 3) { const t = sections(answer.text); if (t.length > secs.length) secs = t; }
	const [regs, rows, sh] = await Promise.all([regions(answer.pdf, 12), msRows(ms.pdf, /^Section 1|Mark schemes? for the reading|Section 1:/i, /Appendix|^\d+\.\s+Mark scheme for Paper 2/i), shapes(BASE + ms.pdf)]);
	const byQu = new Map<string, MsRow[]>();
	for (const row of rows) { const k = row.qu.match(/^\d+/)![0]; if (!byQu.has(k)) byQu.set(k, []); if (!byQu.get(k)!.some((x) => x.qu === row.qu)) byQu.get(k)!.push(row); }
	const items: Item[] = [];
	const seen = new Set<string>();
	const textOf = (n: number) => secs.findIndex((s) => n >= s.from && n <= s.to) + 1;
	for (const reg of regs) {
		if (seen.has(reg.number)) continue;
		seen.add(reg.number);
		const ls = lines(reg.words.filter((w) => w.x > 70 && w.x < 505), 3);
		const text = ls.map((l) => l.text);
		const kind = kindOf(text.join(' '));
		let options: string[] | undefined;
		let stemLines = text;
		const ti = ls.findIndex((l) => /^Tick\b/.test(l.text));
		if (kind === 'tick' && ti >= 0 && !ls.slice(ti + 1).some((l) => l.words.length >= 3 && l.words.at(-1)!.x > 300)) {
			options = groupOptions(ls.slice(ti + 1));
			stemLines = text.slice(0, ti + 1);
		} else if (kind === 'circle') options = ls.map((l) => spacedWords(l)).find((x) => !!x) ?? undefined;
		const parts = byQu.get(reg.number) ?? [];
		const list = parts.filter((p) => /[a-d]$/.test(p.qu)).length ? parts.filter((p) => /[a-d]$/.test(p.qu)) : parts.slice(0, 1);
		if (!list.length) list.push({ qu: reg.number, req: [], guide: [], band: [], marks: reg.marks, page: 0, qx: 0, y0: 0, y1: 0 });
		const tn = textOf(+reg.number);
		for (const row of list) {
			const issues: string[] = [];
			if (!row.req.length) issues.push('no mark-scheme row');
			const ls2 = lines(row.req, 4);
			const di = ls2.findIndex((l) => /Content domain/i.test(l.text));
			const dom = ls2.slice(Math.max(0, di), di + 2).map((l) => l.text).join(' ').match(/\b2[a-h]\b/g) ?? [];
			// everything after the content-domain line is the marking guidance
			let gi = di + 1;
			if (di >= 0) { const k = ls2.findIndex((l, j) => j > di && /^(Award|Up to|Accept|[✓✔•■]|\d\.)/.test(l.text.trim()) || (j > di && l.words.some((w) => /[✓✔]/.test(w.s)))); if (k > 0) gi = k; }
			const guide = di >= 0 ? ls2.slice(gi) : ls2;
			const award: string[] = [], accept: string[] = [], reject: string[] = [];
			let bucket = award;
			for (const l of guide) {
				const t = cleanText(l.text.replace(/[✓✔]/g, '').trim());
				if (!t || /^(for evidence|from the text)$/.test(t)) continue;
				if (/^(Also accept|Accept)\b/i.test(t)) { bucket = accept; const rest = t.replace(/^(Also accept|Accept)\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
				if (/^Do not accept\b/i.test(t)) { bucket = reject; const rest = t.replace(/^Do not accept\b:?/i, '').trim(); if (rest) bucket.push(rest); continue; }
				if (/^[•■]/.test(t) || !bucket.length || /^(Award|Up to|\d\.)/i.test(t)) bucket.push(t);
				else bucket[bucket.length - 1] += ' ' + t; // a wrapped line
			}
			let values: string[] = [];
			if (kind === 'tick' || kind === 'circle' || row.req.some((w) => /[✓✔]/.test(w.s))) {
				const a = readAnswer({ ...row, req: row.req.filter((w) => di < 0 || w.y > (ls2[gi - 1]?.y ?? ls2[di].y) + 4) }, kind, sh.get(row.page) ?? [], options);
				values = a.values; issues.push(...a.issues);
			}
			if (!values.length) values = award.filter((a) => /^[•■]/.test(a)).map((a) => a.replace(/^[•■]\s*/, ''));
			if (!values.length) values = award.filter((a) => !/^Award/i.test(a)).slice(0, 3);
			if (!dom.length) issues.push('no content domain');
			const open = !['tick', 'circle', 'match', 'order', 'table'].includes(kind) && (row.marks > 1 || /explain|why|how do you know|give two|evidence|impression|suggest|describe|what does .* tell/i.test(text.join(' ')));
			items.push({
				id: `reading-${year}-reading-${row.qu}`, source: 'past', year, paper: 'reading', number: row.qu, subject: 'reading',
				domains: [...new Set(dom)], marks: Math.max(row.marks, list.length === 1 ? reg.marks : 1), kind: kind === 'rewrite' || kind === 'short-text' ? (open ? 'explain' : 'short-text') : kind,
				stem: cleanText(stemLines.join('\n')), options,
				answer: { values },
				markScheme: { award, accept, reject },
				needsImage: /\b(table|diagram|picture|arrows?|grid|draw lines|number the|order)\b/i.test(text.join(' ')) || kind === 'match' || kind === 'table',
				page: reg.page.n, pdf: answer.pdf, crop: { page: reg.page.n, y0: reg.y0 + 12, y1: reg.y1 - 40 }, msCrop: row.page ? { pdf: ms.pdf, page: row.page, y0: row.y0 - 4, y1: row.y1 } : undefined, textId: tn ? `${year}-${tn}` : undefined,
				issues: issues.length ? issues : undefined
			});
		}
	}
	const bodies = await Promise.all(secs.map(async (s) => { const b = await bookletBody(book.pdf, s.pages); return b.length > 200 ? b : bookletPages(book.text, s.pages); }));
	const texts: ReadingText[] = secs.map((s, i) => ({
		id: `${year}-${i + 1}`, year, n: i + 1, title: s.title, pages: Array.from({ length: s.pages[1] - s.pages[0] + 1 }, (_, k) => s.pages[0] + k),
		body: dedupeRuns(bodies[i]), questions: items.filter((it) => it.textId === `${year}-${i + 1}`).map((it) => it.id)
	}));
	return { items, texts };
}

/** the PDF text layer sometimes repeats a run of words straight after itself: keep one copy (per paragraph) */
function dedupeRuns(body: string) {
	return body.split(/\n\s*\n/).map((p) => {
		let t = p.replace(/\s*\n\s*/g, ' ').trim(), prev;
		do { prev = t; t = t.replace(/(\S.{24,}?)\s*\1/g, '$1'); } while (t !== prev);
		return t;
	}).filter(Boolean).join('\n\n');
}
