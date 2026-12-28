// Contact sheet of every 2D avatar item, so new drawings can be checked at a glance.
// Usage: node scripts/avatar2d-sheet.mjs [out-dir]   (writes sheet-0.png, sheet-1.png, …)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { ITEMS, DEFAULT_LOOKS } from '#lib/avatar/catalog.ts';
import { drawAvatar, VIEW } from '#lib/avatar2d/index.ts';

const OUT = process.argv[2] ?? '/tmp/avatar2d';
mkdirSync(OUT, { recursive: true });
const base = DEFAULT_LOOKS.pip;
const cell = (label, look, opts = {}) =>
	`<figure><svg viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}">${drawAvatar(look, { uid: 'u' + Math.random().toString(36).slice(2, 8), ...opts }).replace('<g class="ink">', '<g filter="url(#mb-boil0)">')}</svg><figcaption>${label}</figcaption></figure>`;

const cells = [
	cell('pose: wave', base, { pose: { l: 'down', r: 'wave1' } }),
	cell('pose: cheer', base, { pose: { l: 'up', r: 'up' } }),
	cell('pose: dance', base, { pose: { l: 'up', r: 'hip' } }),
	cell('pose: out', base, { pose: { l: 'out', r: 'out' } }),
	...ITEMS.filter((i) => !i.colour || i.slot === 'hairColour').map((i) => {
		const look = { ...base, [i.slot]: i.id };
		if (i.slot === 'hairColour') look.hair = 'hair-long';
		if (i.slot === 'bottom' || i.slot === 'top') look.outfit = null;
		return cell(`${i.slot}: ${i.name}`, look, i.slot === 'ride' ? { riding: true, pose: { l: 'out', r: 'out' } } : {});
	}),
	cell('shark + chef + shades', { ...base, head: 'head-shark', outfit: 'outfit-chef', glasses: 'glasses-shades' }),
	cell('owl + ninja + medal', { ...base, head: 'head-owl', outfit: 'outfit-ninja', neck: 'neck-medal' }),
	cell('bunny + robot + crown', { ...base, head: 'head-bunny', outfit: 'outfit-robot', hat: 'hat-crown' }),
	cell('frog + hero + cloud', { ...base, head: 'head-frog', outfit: 'outfit-hero', ride: 'ride-cloud' }, { riding: true, pose: { l: 'out', r: 'out' } })
];

const PER = 40, COLS = 8;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: COLS * 170, height: 800 } });
for (let i = 0; i * PER < cells.length; i++) {
	await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${COLS},170px);background:#fffdf3;font:12px sans-serif}
		figure{margin:0;padding:4px;border:1px solid #ddd}svg{width:160px;height:183px;display:block}figcaption{text-align:center}</style>${cells.slice(i * PER, (i + 1) * PER).join('')}`);
	await p.screenshot({ path: `${OUT}/sheet-${i}.png`, fullPage: true });
}
console.log(`${cells.length} cells → ${OUT}/sheet-*.png`);
await b.close();
