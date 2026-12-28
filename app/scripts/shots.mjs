// Visual check: screenshots each zone's room from several angles, plus the map.
// Usage: node scripts/shots.mjs /tmp/shots [room-id ...]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const PORT = 5182, DB = 'data/shots.db', BASE = `http://localhost:${PORT}`;
const OUT = process.argv[2] ?? '/tmp/shots';
const ROOMS = process.argv.slice(3).length ? process.argv.slice(3) : ['sun-temple', 'boiler-room', 'star-bridge', 'great-hall', 'map'];
mkdirSync(OUT, { recursive: true });
for (const s of ['', '-wal', '-shm']) rmSync(DB + s, { force: true });
const server = spawn('npx', ['vite', 'dev', '--port', String(PORT), '--strictPort', '--bypass-lock'], { env: { ...process.env, SPELLING_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes('Local') && res()));
const bail = (e) => { console.error(e); server.kill(); process.exit(1); };
process.on('unhandledRejection', bail); process.on('uncaughtException', bail);
setTimeout(() => bail('timed out'), 240000).unref();
await fetch(BASE + '/');

const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
	localStorage.setItem('muted', '1');
	if ('speechSynthesis' in window) speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(new Event('end')), 50);
});
page.on('pageerror', (e) => console.error('page error:', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
page.on('response', (r) => r.status() >= 400 && console.error('HTTP', r.status(), r.url()));
// sign in: the family players get a picture password the first time (allowed without GROWNUP_PASSWORD)
for (const name of ['Elodie', 'Pip']) await page.request.post(`${BASE}/api/who`, { data: { action: 'login', name, pin: [0, 1, 2, 3] } });
await page.request.post(`${BASE}/api/maze/game`);

for (const id of ROOMS) {
	if (id === 'home') {
		await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
		await page.screenshot({ path: `${OUT}/home.png` });
		continue;
	}
	if (id === 'avatar') {
		// try on a load of (locked) gear: preview works without buying
		await page.goto(`${BASE}/avatar?player=pip`, { waitUntil: 'networkidle' }); await page.waitForTimeout(2000);
		await page.screenshot({ path: `${OUT}/avatar-0.png` });
		const G = { Hair: 'Me', Tops: 'Clothes', Costumes: 'Clothes', Hats: 'Extras', Glasses: 'Extras', Neck: 'Extras', Back: 'Extras', Pads: 'Extras', Sidekick: 'Fun', Rides: 'Fun' };
		const tryOn = async (slot, item) => { await page.locator('button.grp', { hasText: G[slot] }).click(); await page.locator('button.slot', { hasText: slot }).first().click(); await page.locator(`[data-item="${item}"]`).click(); };
		for (const [slot, item] of [['Hats', 'hat-cap'], ['Glasses', 'glasses-heart'], ['Tops', 'top-hoodie'], ['Neck', 'neck-scarf'], ['Pads', 'pads-knee'], ['Rides', 'board-flames']]) await tryOn(slot, item).catch((e) => console.error('try-on', item, e.message));
		await page.waitForTimeout(1200);
		await page.screenshot({ path: `${OUT}/avatar-1.png` });
		await page.getByRole('button', { name: /Ride!/ }).click(); await page.waitForTimeout(1800);
		await page.screenshot({ path: `${OUT}/avatar-2.png` });
		await page.getByRole('button', { name: /^Elodie$/ }).click(); await page.waitForTimeout(1500);
		for (const [slot, item] of [['Hair', 'hair-buns'], ['Costumes', 'outfit-princess'], ['Back', 'back-fairy'], ['Sidekick', 'pet-unicorn'], ['Hats', 'hat-tiara']]) await tryOn(slot, item).catch((e) => console.error('try-on', item, e.message));
		await page.waitForTimeout(1200);
		await page.screenshot({ path: `${OUT}/avatar-3.png` });
		continue;
	}
	if (id === 'chooser') {
		await page.goto(`${BASE}/maze/map`);
		await page.waitForFunction(() => window.__mapReady, null, { timeout: 90000 }).catch(() => console.error('map never ready'));
		await page.getByRole('button', { name: /Sun Temple/ }).first().click();
		await page.waitForTimeout(2200);
		await page.screenshot({ path: `${OUT}/chooser-0.png` });
		await page.waitForTimeout(1300);
		await page.screenshot({ path: `${OUT}/chooser-1.png` });
		continue;
	}
	if (id === 'map') {
		await page.goto(`${BASE}/maze/map`);
		await page.waitForFunction(() => window.__mapReady, null, { timeout: 90000 }).catch(() => console.error('map never ready'));
		await page.waitForTimeout(2500);
		await page.screenshot({ path: `${OUT}/map.png` });
		continue;
	}
	const t0 = Date.now();
	await page.goto(`${BASE}/maze/room/${id}?player=pip`, { waitUntil: 'networkidle' });
	await page.waitForTimeout(500);
	await page.getByRole('button', { name: /Enter the room/ }).click();
	await page.waitForFunction(() => window.__roomReady, null, { timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: `${OUT}/${id}-stuck.png` }); throw e; });
	console.log(`${id} ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
	await page.waitForTimeout(1500);
	for (let v = 0; v < 4; v++) {
		await page.screenshot({ path: `${OUT}/${id}-${v}.png` });
		for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowLeft');
		await page.waitForTimeout(1300);
	}
	await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
	await page.waitForTimeout(1200);
	await page.screenshot({ path: `${OUT}/${id}-up.png` });
}
await browser.close();
server.kill();
