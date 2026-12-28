// Real Practice images: every question as printed (<id>-page.png) and its mark-scheme entry (<id>-ms.png),
// written into the bank as `pageImage` / `msImage`. Run after ingest.ts (which rewrites the JSON).
//
//   node scripts/sats/render-pages.ts          # render missing images, update JSON
//   node scripts/sats/render-pages.ts --force  # re-render everything
//
// - `image` is left alone (it decides when a figure is shown inline); -page.png is a separate, smaller
//   (scale 1.4, bottom-trimmed, palette) render of the same crop.
// - Arithmetic items have no crop from ingest: derived here from the question-number positions
//   (same regions() as reasoning), along with an msCrop from the Paper 1 mark-scheme rows.
// - PNGs are palette-quantised with sharp when it's available (it's a transitive dev dep), else left as-is.
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import type { Item } from '../../src/lib/sats/types.ts';
import { regions, msRows } from './maths.ts';
import { Renderer } from './render.ts';
import { BASE, OUT, IMG } from './util.ts';

const force = process.argv.includes('--force');
const FILES = ['arithmetic', 'reasoning', 'gps', 'reading'] as const;
const bank = Object.fromEntries(FILES.map((f) => [f, JSON.parse(readFileSync(`${OUT}${f}.json`, 'utf8')) as Item[]])) as Record<(typeof FILES)[number], Item[]>;

// ---- arithmetic crops from question-number positions
{
	type Roles = Record<string, { pdf: string }[]>;
	const idx = JSON.parse(readFileSync(BASE + 'index.json', 'utf8')) as { maths: Record<string, Roles> };
	const byYear = new Map<string, Item[]>();
	for (const it of bank.arithmetic) (byYear.get(it.year) ?? byYear.set(it.year, []).get(it.year)!).push(it);
	for (const [y, items] of byYear) {
		const pdf = items[0].pdf!, ms = idx.maths[y]?.mark_scheme?.[0]?.pdf;
		const regs = await regions(pdf);
		const rows = ms ? await msRows(ms, /Mark schemes? for Paper 1/i, /Mark schemes? for Paper 2/i) : [];
		for (const it of items) {
			const r = regs.find((g) => g.number === it.number && g.page.n === it.page) ?? regs.find((g) => g.number === it.number);
			if (r) it.crop = { page: r.page.n, y0: r.y0 - 14, y1: r.y1 - 14 }; // box top sits ~41pt above the number baseline
			const row = rows.find((w) => w.qu === it.number);
			if (row && ms && !it.msCrop) it.msCrop = { pdf: ms, page: row.page, y0: row.y0 - 4, y1: row.y1 };
		}
	}
}

// ---- render
type Img = {
	png: (o: object) => Img; extract: (o: object) => Img; greyscale: () => Img; raw: () => Img;
	toBuffer: (o?: { resolveWithObject: true }) => Promise<Buffer & { data: Buffer; info: { width: number; height: number } }>;
};
const sharp = await import('sharp').then((m) => m.default as unknown as (b: Buffer) => Img).catch(() => null);
const shrink = async (f: string) => {
	if (!sharp) return;
	const buf = readFileSync(f);
	// trim empty space at the bottom (the last question on a page runs down to the footer). Background is
	// each column's most common shade, which copes with the grey margin bars down the page edges; a thin
	// band of footer text right at the bottom under a big gap is dropped too.
	const { data, info } = await sharp(buf).greyscale().raw().toBuffer({ resolveWithObject: true });
	const { width: w, height: h } = info;
	const bg = new Uint8Array(w);
	for (let x = 0; x < w; x++) {
		const hist = new Uint32Array(256);
		for (let y = 0; y < h; y++) hist[data[y * w + x]]++;
		bg[x] = hist.indexOf(Math.max(...hist));
	}
	const blank = (y: number) => { let n = 0; for (let x = 0; x < w; x++) if (Math.abs(data[y * w + x] - bg[x]) > 24 && ++n > w * 0.004) return false; return true; };
	let bottom = h - 1;
	while (bottom > 0 && blank(bottom)) bottom--;
	if (bottom > h - 40) {
		let c = bottom; while (c > 0 && !blank(c)) c--;
		let d = c; while (d > 0 && blank(d)) d--;
		if (bottom - c < 30 && c - d >= 40) bottom = d;
	}
	const keep = Math.min(h, bottom + 16);
	const img = keep < h - 8 ? sharp(buf).extract({ left: 0, top: 0, width: w, height: keep }) : sharp(buf);
	const small = await img.png({ palette: true, colours: 64, compressionLevel: 9, effort: 8 }).toBuffer();
	writeFileSync(f, small.length < buf.length || keep < h - 8 ? small : buf);
};

const rd = new Renderer();
await rd.start();
const stats: Record<string, { page: number; pageReused: number; ms: number; msReused: number; noCrop: string[]; noMs: string[] }> = {};
let bytes = 0;
const want = async (pdf: string, c: { page: number; y0: number; y1: number }, f: string, scale: number) => {
	if (force || !existsSync(IMG + f)) {
		await rd.crop(pdf, c.page, c.y0, c.y1, IMG + f, scale);
		await shrink(IMG + f);
		bytes += statSync(IMG + f).size;
		return true;
	}
	return false;
};
for (const f of FILES) {
	const s = (stats[f] = { page: 0, pageReused: 0, ms: 0, msReused: 0, noCrop: [], noMs: [] });
	for (const it of bank[f]) {
		if (it.crop && it.pdf) {
			const file = `${it.id}-page.png`;
			if (await want(it.pdf, it.crop, file, 1.4)) s.page++; else s.pageReused++;
			it.pageImage = `/sats/img/${file}`;
		} else s.noCrop.push(it.id);
		if (it.msCrop) {
			const file = `${it.id}-ms.png`;
			if (await want(it.msCrop.pdf, it.msCrop, file, 1.4)) s.ms++; else s.msReused++;
			it.msImage = `/sats/img/${file}`;
		} else s.noMs.push(it.id);
	}
	writeFileSync(`${OUT}${f}.json`, JSON.stringify(bank[f], null, '\t'));
}
await rd.stop();

for (const [f, s] of Object.entries(stats))
	console.log(`${f.padEnd(10)} page: ${s.page} rendered, ${s.pageReused} reused   ms: ${s.ms} rendered, ${s.msReused} reused   no crop: ${s.noCrop.length}   no msCrop: ${s.noMs.length}${s.noMs.length && s.noMs.length < 60 ? ' (' + s.noMs.join(', ') + ')' : ''}`);
console.log(`added ${(bytes / 1e6).toFixed(1)} MB${sharp ? ' (palette PNG)' : ''}`);
