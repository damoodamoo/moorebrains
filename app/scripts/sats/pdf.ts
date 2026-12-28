// Positioned text extraction from the past-paper PDFs (pdfjs). Coordinates are in PDF points,
// with y measured from the TOP of the page so "down the page" means larger y.
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export type Word = { s: string; x: number; y: number; w: number; h: number; font: string; page: number };
export type Page = { n: number; width: number; height: number; words: Word[] };

const cache = new Map<string, Promise<Page[]>>();

export function readPdf(path: string): Promise<Page[]> {
	let p = cache.get(path);
	if (!p) { p = load(path); cache.set(path, p); }
	return p;
}

async function load(path: string): Promise<Page[]> {
	const data = new Uint8Array(readFileSync(path));
	const doc = await getDocument({ data, verbosity: 0, useSystemFonts: false, disableFontFace: true }).promise;
	const pages: Page[] = [];
	for (let n = 1; n <= doc.numPages; n++) {
		const page = await doc.getPage(n);
		const vp = page.getViewport({ scale: 1 });
		const tc = await page.getTextContent();
		const words: Word[] = [];
		for (const it of tc.items as { str: string; transform: number[]; width: number; height: number; fontName: string }[]) {
			if (!it.str || !it.str.trim()) continue;
			const [a, b, , d, e, f] = it.transform;
			const size = Math.hypot(a, b) || Math.abs(d) || it.height;
			words.push({ s: it.str, x: e, y: vp.height - f, w: it.width, h: size, font: it.fontName, page: n });
		}
		pages.push({ n, width: vp.width, height: vp.height, words });
		page.cleanup();
	}
	await (doc as unknown as { cleanup?: () => Promise<void> }).cleanup?.();
	return pages;
}
