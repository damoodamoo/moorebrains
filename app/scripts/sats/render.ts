// Render PDF page areas to PNG with pdf.js in headless Chrome (Playwright). No poppler needed.
// A tiny local HTTP server hands pdf.js its module files and the PDFs (file:// can't load ES modules).
import { createServer, type Server } from 'node:http';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { BASE } from './util.ts';

const here = dirname(fileURLToPath(import.meta.url));
const PDFJS = resolve(here, '../../node_modules/pdfjs-dist/legacy/build') + '/';
const TYPES: Record<string, string> = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.pdf': 'application/pdf', '.html': 'text/html', '.map': 'application/json' };

const HTML = `<!doctype html><html><body><canvas id="c"></canvas><script type="module">
import * as pdfjs from '/pdfjs/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.mjs';
const docs = new Map();
window.crop = async (pdf, n, y0, y1, scale) => {
  let d = docs.get(pdf); if (!d) { d = await pdfjs.getDocument({ url: '/pdf/' + encodeURIComponent(pdf) }).promise; docs.set(pdf, d); }
  const page = await d.getPage(n); const vp = page.getViewport({ scale });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  const top = Math.max(0, Math.floor(y0 * scale)), h = Math.min(c.height - top, Math.ceil((y1 - y0) * scale));
  const out = document.createElement('canvas'); out.width = c.width; out.height = Math.max(1, h);
  out.getContext('2d').drawImage(c, 0, top, c.width, h, 0, 0, c.width, h);
  return out.toDataURL('image/png');
};
window.ready = true;
</script></body></html>`;

export class Renderer {
	private server!: Server; private browser!: Browser; private page!: Page; private port = 0;
	async start() {
		this.server = createServer((req, res) => {
			const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
			let file = '';
			if (url === '/' || url === '/index.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(HTML); return; }
			if (url.startsWith('/pdfjs/')) file = PDFJS + url.slice(7);
			else if (url.startsWith('/pdf/')) file = BASE + url.slice(5);
			if (!file || !existsSync(file)) { res.writeHead(404); res.end(); return; }
			res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
			res.end(readFileSync(file));
		});
		await new Promise<void>((r) => this.server.listen(0, '127.0.0.1', () => r()));
		this.port = (this.server.address() as { port: number }).port;
		this.browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
		this.page = await this.browser.newPage();
		await this.page.goto(`http://127.0.0.1:${this.port}/`);
		await this.page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready);
	}
	/** render [y0, y1] (PDF points from the top) of page n to a PNG file */
	async crop(pdf: string, n: number, y0: number, y1: number, out: string, scale = 1.7) {
		const data = await this.page.evaluate(([p, nn, a, b, s]) => (window as unknown as { crop: (...x: unknown[]) => Promise<string> }).crop(p, nn, a, b, s), [pdf, n, y0, y1, scale] as const);
		mkdirSync(dirname(out), { recursive: true });
		writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
	}
	async stop() { await this.browser?.close(); this.server?.close(); }
}
