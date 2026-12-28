// Build the SATs question bank from the past papers in ../sats-papers (Crown copyright: private use only).
//
//   node scripts/sats/ingest.ts              # parse everything, write data/sats/*.json, render missing crops
//   node scripts/sats/ingest.ts --no-images  # JSON only (fast)
//   node scripts/sats/ingest.ts --force      # re-render every crop
//
// Output: data/sats/{arithmetic,reasoning,gps,spelling,reading}.json, data/sats/texts/<year>-<n>.json,
// data/sats/summary.json, and data/sats/img/<id>.png (+ <id>-ms.png mark-scheme crops).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import type { Item, ReadingText } from '../../src/lib/sats/types.ts';
import { arithmetic, reasoning } from './maths.ts';
import { gpsPaper1, spelling } from './gps.ts';
import { readingPaper } from './reading.ts';
import { BASE, OUT, IMG } from './util.ts';

const args = new Set(process.argv.slice(2));
type Roles = Record<string, { pdf: string; text: string }[]>;
const idx = JSON.parse(readFileSync(BASE + 'index.json', 'utf8')) as { maths: Record<string, Roles>; english: Record<string, Roles> };
const overrides = JSON.parse(readFileSync(new URL('./overrides.json', import.meta.url), 'utf8')) as Record<string, { values: string[] }>;
const order = (y: string) => (y === '2016-sample' ? '2015.5' : y);
const years = (o: Record<string, unknown>) => Object.keys(o).sort((a, b) => order(a).localeCompare(order(b)));

const out = { arithmetic: [] as Item[], reasoning: [] as Item[], gps: [] as Item[], spelling: [] as Item[], reading: [] as Item[] };
const texts: ReadingText[] = [];

for (const y of years(idx.maths)) {
	const r = idx.maths[y];
	process.stdout.write(`maths ${y}… `);
	out.arithmetic.push(...(await arithmetic(y, r.paper1_arithmetic[0].pdf, r.mark_scheme[0].pdf)));
	out.reasoning.push(...(await reasoning(y, '2', r.paper2_reasoning[0].pdf, r.mark_scheme[0].pdf)));
	out.reasoning.push(...(await reasoning(y, '3', r.paper3_reasoning[0].pdf, r.mark_scheme[0].pdf)));
}
console.log();
for (const y of years(idx.english)) {
	const r = idx.english[y];
	process.stdout.write(`english ${y}… `);
	out.gps.push(...(await gpsPaper1(y, r.gps_paper1_questions[0].pdf, r.gps_mark_scheme[0].pdf, r.gps_mark_scheme[0].text)));
	const rd = await readingPaper(y, r);
	out.reading.push(...rd.items);
	texts.push(...rd.texts);
}
console.log();
out.spelling = spelling();

// hand-checked answers for things the PDFs only show as ink (see overrides.json)
for (const list of Object.values(out)) for (const it of list) {
	const o = overrides[it.id];
	if (!o) continue;
	it.answer.values = o.values;
	if (it.kind === 'tick' || it.kind === 'circle') it.answer.options = o.values;
	it.issues = it.issues?.filter((x) => !/tick|circled|answer|OCR|matching|lines/i.test(x));
	if (!it.issues?.length) delete it.issues;
}

// images: question crops for anything that needs its picture; mark-scheme crops for drawn / flagged answers
{
	const render = !args.has('--no-images');
	const rd = render ? new (await import('./render.ts')).Renderer() : null;
	await rd?.start();
	mkdirSync(IMG, { recursive: true });
	let n = 0;
	const want = async (pdf: string, c: { page: number; y0: number; y1: number }, f: string, scale?: number) => {
		if (rd && (args.has('--force') || !existsSync(IMG + f))) { await rd.crop(pdf, c.page, c.y0, c.y1, IMG + f, scale); n++; }
		return existsSync(IMG + f) ? `/sats/img/${f}` : undefined;
	};
	for (const list of Object.values(out)) for (const it of list) {
		if (it.needsImage && it.crop && it.pdf) it.image = await want(it.pdf, it.crop, `${it.id}.png`);
		const drawn = it.issues?.length || it.kind === 'match' || (it.subject === 'maths' && it.paper !== 'arithmetic' && !/^[£\d(]/.test(it.answer.values[0] ?? ''));
		if (it.msCrop && drawn) it.msImage = await want(it.msCrop.pdf, it.msCrop, `${it.id}-ms.png`, 1.4);
	}
	await rd?.stop();
	if (rd) console.log(`rendered ${n} images`);
}

mkdirSync(OUT + 'texts', { recursive: true });
for (const [k, list] of Object.entries(out)) writeFileSync(`${OUT}${k}.json`, JSON.stringify(list, null, '\t'));
rmSync(OUT + 'texts', { recursive: true, force: true });
mkdirSync(OUT + 'texts', { recursive: true });
for (const t of texts) writeFileSync(`${OUT}texts/${t.id}.json`, JSON.stringify(t, null, '\t'));

// summary per subject/year
const summary: Record<string, Record<string, { items: number; marks: number; issues: number; images: number }>> = {};
for (const [k, list] of Object.entries(out)) {
	summary[k] = {};
	for (const it of list) {
		const s = (summary[k][it.year] ??= { items: 0, marks: 0, issues: 0, images: 0 });
		s.items++; s.marks += it.marks; if (it.issues?.length) s.issues++; if (it.image) s.images++;
	}
}
writeFileSync(OUT + 'summary.json', JSON.stringify({ built: new Date().toISOString(), texts: texts.length, summary }, null, '\t'));
for (const [k, ys] of Object.entries(summary)) {
	const tot = Object.values(ys).reduce((a, b) => ({ items: a.items + b.items, marks: a.marks + b.marks, issues: a.issues + b.issues, images: a.images + b.images }), { items: 0, marks: 0, issues: 0, images: 0 });
	console.log(`${k.padEnd(10)} ${String(tot.items).padStart(4)} items  ${String(tot.marks).padStart(4)} marks  ${String(tot.issues).padStart(3)} flagged  ${String(tot.images).padStart(4)} images`);
}
console.log(`texts      ${texts.length}`);
