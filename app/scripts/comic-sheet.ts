// Renders sample reward strips to PNGs for eyeballing:
//   node --experimental-strip-types scripts/comic-sheet.ts [outDir] [count] [jokeId…]
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { makeStrip, renderStrip, JOKES } from '../src/lib/comic/index.ts';
import { normaliseLook } from '../src/lib/avatar/catalog.ts';

const [out = '/tmp/comics', countArg = '8', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const LOOKS = [
	{ name: 'Pip', colour: '#338ced', look: normaliseLook({}, 'pip'), pet: null, topics: ['Fractions of amounts', 'Long division'] },
	{ name: 'Elodie', colour: '#e24d8b', look: normaliseLook({ head: 'head-cat', fur: 'fur-pink', hat: 'hat-crown', pet: 'pet-hamster' }, 'elodie'), pet: 'pet-hamster', topics: ['Commas in lists'] },
	{ name: 'Testy', colour: '#22c55e', look: normaliseLook({ head: 'head-shark', outfit: 'outfit-hero', glasses: 'glasses-shades', pet: 'pet-dragon' }, 'friend'), pet: 'pet-dragon', topics: ['Percentages of amounts'] },
	{ name: 'Mo', colour: '#ff8a00', look: normaliseLook({ hair: 'hair-puffs', hairColour: 'hc-purple', top: 'top-hoodie', ride: 'ride-hover', pet: 'pet-owl' }, 'friend'), pet: 'pet-owl', topics: ['Apostrophes for possession', 'Passive voice'] },
	{ name: 'Zara', colour: '#8b5cf6', look: normaliseLook({ head: 'head-frog', outfit: 'outfit-wizard', hat: 'hat-wizard' }, 'friend'), pet: null, topics: ['Inverted commas'] },
	{ name: 'Alfie', colour: '#e5484d', look: normaliseLook({ head: 'head-owl', top: 'top-stripe', bottom: 'bottom-shorts' }, 'friend'), pet: null, topics: ['Rounding to the nearest 1,000'] }
];
const n = Number(countArg);
const strips = [];
for (let i = 0; i < n; i++) {
	const kid = LOOKS[i % LOOKS.length];
	let s = makeStrip({ look: kid.look, name: kid.name, colour: kid.colour, petId: kid.pet, rideId: kid.look.ride, topics: kid.topics, stars: (i % 3) + 1, seed: 1000 + i * 7919 });
	if (only.length) {
		const id = only[i % only.length];
		for (let k = 0; k < 400 && s.jokeId !== id; k++) s = makeStrip({ look: kid.look, name: kid.name, colour: kid.colour, petId: kid.pet, rideId: kid.look.ride, topics: kid.topics, stars: (i % 3) + 1, seed: 5000 + k * 131 + i });
	}
	strips.push(s);
}
const html = `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Luckiest+Guy&family=Gochi+Hand&family=Permanent+Marker&family=Bangers&display=block"></head>
<body style="margin:0;background:#fffdf3">${strips.map((s, i) => `<div style="width:1200px">${renderStrip(s, 'k' + i)}</div>`).join('')}</body></html>`;
writeFileSync(`${out}/sheet.html`, html);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 440 } });
await p.goto(`file://${out}/sheet.html`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
const els = await p.locator('body > div').all();
for (const [i, el] of els.entries()) await el.screenshot({ path: `${out}/strip-${i}.png` });
console.log(`${strips.length} strips → ${out}`, strips.map((s) => `${s.jokeId}(${s.name})`).join(', '), `· library: ${JOKES.length} jokes`);
await b.close();
