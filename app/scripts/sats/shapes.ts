// Drawn shapes on a PDF page (circles/ellipses around answers, underlines, ticks drawn as paths),
// in top-left page coordinates like pdf.ts.
import { readFileSync } from 'node:fs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

export type Shape = { x0: number; y0: number; x1: number; y1: number; curved: boolean };
const cache = new Map<string, Promise<Map<number, Shape[]>>>();

export function shapes(path: string): Promise<Map<number, Shape[]>> {
	let p = cache.get(path);
	if (!p) { p = load(path); cache.set(path, p); }
	return p;
}

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m: M, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

async function load(path: string) {
	const doc = await getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 }).promise;
	const out = new Map<number, Shape[]>();
	for (let n = 1; n <= doc.numPages; n++) {
		const page = await doc.getPage(n);
		const H = page.getViewport({ scale: 1 }).height;
		const ol = await page.getOperatorList();
		const list: Shape[] = [];
		let ctm: M = [1, 0, 0, 1, 0, 0];
		const stack: M[] = [];
		ol.fnArray.forEach((f, i) => {
			const a = ol.argsArray[i] as unknown[];
			if (f === OPS.save) stack.push(ctm);
			else if (f === OPS.restore) ctm = stack.pop() ?? [1, 0, 0, 1, 0, 0];
			else if (f === OPS.transform) ctm = mul(ctm, a as unknown as M);
			else if (f === OPS.constructPath) {
				const mm = (a[2] ?? a.at(-1)) as ArrayLike<number> | null;
				if (!mm || mm.length < 4) return;
				// newer pdfjs: a[1] holds the path data; detect curves by op codes or a Float32 path with curve markers
				const raw = JSON.stringify(Array.from((a[1] as ArrayLike<unknown>) ?? []).slice(0, 400));
				const opsArr = Array.from((a[0] as ArrayLike<number>) ?? []);
				const curved = opsArr.includes(OPS.curveTo) || opsArr.includes(OPS.curveTo2) || opsArr.includes(OPS.curveTo3) || /,1,/.test(raw) && raw.length > 120;
				const [x0, y0] = apply(ctm, mm[0], mm[1]);
				const [x1, y1] = apply(ctm, mm[2], mm[3]);
				list.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: H - Math.max(y0, y1), y1: H - Math.min(y0, y1), curved });
			}
		});
		out.set(n, list);
		page.cleanup();
	}
	return out;
}
