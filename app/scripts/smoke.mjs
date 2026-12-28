// End-to-end smoke test of the whole loop: room → crystal → exercise → map → Dome.
// Usage: `npm run smoke` (optionally `npm run smoke -- /tmp/shots` to save screenshots).
import { chromium } from 'playwright';
import Database from 'better-sqlite3';

import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

// Run against a throwaway database on its own dev server, never the real one.
const PORT = 5181, DB = 'data/smoke.db', BASE = `http://localhost:${PORT}`;
rmSync(DB, { force: true }); rmSync(DB + '-wal', { force: true }); rmSync(DB + '-shm', { force: true });
const server = spawn('npx', ['vite', 'dev', '--port', String(PORT), '--strictPort', '--bypass-lock'], { env: { ...process.env, SPELLING_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes('Local') && res()));
await fetch(BASE + '/'); // first request creates + seeds the DB
const SHOTS = process.argv[2];
let failed = false;
const fail = (m) => { console.error('✗', m); failed = true; };
const ok = (m) => console.log('✓', m);

const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
// Silence everything: music muted, and the speech voice stubbed (it bypasses Chrome's audio mute on macOS)
await page.addInitScript(() => {
	localStorage.setItem('muted', '1');
	if ('speechSynthesis' in window) speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(new Event('end')), 50);
});
page.on('pageerror', (e) => fail(`page error: ${e.message}`));
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
const db = new Database(DB, { readonly: true });
const lastAttempt = () => db.prepare('SELECT a.solved, w.word FROM attempts a JOIN words w ON w.id=a.word_id ORDER BY a.id DESC LIMIT 1').get();

await page.request.post(`${BASE}/api/maze/game`);

async function enterRoom(roomId, playerId) {
	await page.goto(`${BASE}/maze/room/${roomId}?player=${playerId}`, { waitUntil: 'networkidle' });
	await page.waitForTimeout(400);
	const runResp = page.waitForResponse((r) => r.url().endsWith('/api/maze/run'));
	await page.getByRole('button', { name: /Enter the room/ }).click();
	const { challenges } = await (await runResp).json();
	if (challenges.length !== 10) fail(`expected 10 challenges, got ${challenges.length}`);
	await page.waitForFunction(() => window.__roomReady, null, { timeout: 60000 });
	await page.waitForTimeout(1200);
	return challenges;
}


// Look around like a player (arrow keys) until a target is on screen, then really click it.
const VIEWS = [[0, 0], [0, -1], [0, 1]];
async function clickTarget(want) {
	for (let turn = 0; turn < 12; turn++) {
		for (const [, pitch] of VIEWS) {
			for (let k = 0; k < 3; k++) await page.keyboard.press(pitch < 0 ? 'ArrowDown' : pitch > 0 ? 'ArrowUp' : 'Escape');
			await page.waitForTimeout(700);
			const ts = (await page.evaluate(() => window.__roomTargets())).filter(want)
				.filter((t) => t.x > 80 && t.x < 1360 && t.y > 120 && t.y < 780);
			if (ts.length) { await page.mouse.click(ts[0].x, ts[0].y); return; }
			// level the view again
			for (let k = 0; k < 3; k++) await page.keyboard.press(pitch < 0 ? 'ArrowUp' : pitch > 0 ? 'ArrowDown' : 'Escape');
		}
		await page.keyboard.press('ArrowRight');
	}
	throw new Error('no clickable target found anywhere in the room');
}

const norm = (t) => t.replace(/[“”\s]/g, '');
const blanked = (c) => { const m = new RegExp(`\\b${c.word}\\b`, 'i').exec(c.sentence); return norm(c.sentence.slice(0, m.index) + c.sentence.slice(m.index + m[0].length)); };
const modesSeen = new Set();
async function solveOne(challenges, playerId, done = []) {
	await clickTarget((t) => t.id !== 'exit');
	await page.locator('.tablet').waitFor({ timeout: 3000 });
	// identify the word from the sentence (the word itself is blanked out)
	const shown = norm(await page.locator('.sentence').textContent());
	const c = challenges.find((c) => !done.includes(c.word) && blanked(c) === shown);
	if (!c) throw new Error('could not identify the puzzle word');
	modesSeen.add(`${playerId}:${c.mode}`);
	const tapTiles = async () => { for (const i of c.gaps) await page.locator('.tile:not(.used)', { hasText: new RegExp(`^${c.word[i]}$`) }).first().click(); };
	if (c.mode === 'choose') {
		const opts = await page.locator('.opt').count();
		if (opts !== c.options.length) fail(`choose shows ${opts} options, expected ${c.options.length}`);
		await page.locator('.opt').filter({ hasText: new RegExp(`^\\d${c.word}$`) }).click();
	} else if (c.mode === 'scramble' || playerId === 'elodie') await tapTiles();
	else if (c.mode === 'full') { await page.locator('.free').fill(c.word); await page.keyboard.press('Enter'); }
	else {
		for (const [k, i] of c.gaps.entries()) await page.locator('.word input').nth(k).fill(c.word[i]);
		await page.keyboard.press('Enter');
	}
	await page.locator('.tablet').waitFor({ state: 'detached', timeout: 5000 });
	const a = lastAttempt();
	if (a.word !== c.word || !a.solved) fail(`${playerId}: “${c.word}” (${c.mode}) not saved as solved`);
	return c.word;
}

// 0. Parents panel API: pin this week's words to a room
const pin = await (await page.request.post(`${BASE}/api/maze/parents`, { data: { action: 'pin', playerId: 'elodie', roomId: 'dragons-library', text: 'because\nwizard\nplanet | The rocket flew to a far planet.' } })).json();
if (pin.words?.length === 3) ok(`pinned ${pin.words.join(', ')} (added ${pin.added?.join(', ') || 'none'})`); else fail(`pin failed: ${JSON.stringify(pin)}`);

// 1. Pip clears a whole room
const pipWords = await enterRoom('sun-temple', 'pip');
await shot('room');
const solvedWords = [];
for (let n = 0; n < 10; n++) solvedWords.push(await solveOne(pipWords, 'pip', solvedWords));
ok(`pip found and solved all 10 with real mouse clicks: ${solvedWords.join(', ')}`);
await page.waitForTimeout(800);
await shot('exit-open');
await clickTarget((t) => t.id === 'exit');
await page.getByRole('heading', { name: 'Crystal won!' }).waitFor({ timeout: 5000 }).then(() => ok('crystal won'), () => fail('no crystal'));
await shot('result');
await page.getByRole('button', { name: /^Onwards/ }).evaluate((el) => el.click());
await page.locator('.emoji').waitFor();
await shot('exercise');
const onwards = page.getByRole('button', { name: /Done! Onwards/ });
await onwards.waitFor({ timeout: 25000 });
await onwards.evaluate((el) => el.click());
await page.waitForURL(/\/map/);
await page.waitForTimeout(1200);
const dots = await page.locator('.dot.on').count();
if (dots === 1) ok('map shows 1 room done'); else fail(`map shows ${dots} rooms done`);
await shot('map');

// 2. Elodie solves one word with tiles
const eloWords = await enterRoom('dragons-library', 'elodie');
const pinnedIn = eloWords.filter((c) => c.pinned).map((c) => c.word);
if (pinnedIn.length === 3 && pin.words?.every((w) => pinnedIn.includes(w))) ok('all 3 pinned words are in elodie’s room'); else fail(`pinned words missing: ${pinnedIn}`);
await shot('elodie-room');
const eloDone = [];
for (let n = 0; n < 3; n++) eloDone.push(await solveOne(eloWords, 'elodie', eloDone));
ok(`elodie solved ${eloDone.join(', ')}`);
ok(`modes seen: ${[...modesSeen].join(' ')}`);

// 3. The Dome
await page.goto(`${BASE}/maze/dome`);
await page.getByRole('button', { name: /Start the fans/ }).click();
let clicked = 0;
const deadline = Date.now() + 9000;
while (Date.now() < deadline) {
	const words = await page.locator('.arena .w:not(.good):not(.bad)').all();
	for (const w of words) {
		const t = (await w.textContent().catch(() => ''))?.trim();
		if (t && solvedWords.includes(t)) { await w.dispatchEvent('pointerdown').catch(() => {}); clicked++; }
	}
	if (clicked === 2) await shot('dome');
	await page.waitForTimeout(250);
}
await page.getByRole('heading', { name: "Time's up!" }).waitFor({ timeout: 6000 });
await page.getByRole('button', { name: /Finish the game/ }).waitFor();
await page.waitForTimeout(300);
await shot('dome-end');
const g = db.prepare('SELECT dome_score, ended_at FROM games ORDER BY id DESC LIMIT 1').get();
if (g.ended_at && g.dome_score !== null) ok(`dome finished, score ${g.dome_score} saved (${clicked} correct clicks attempted)`); else fail('dome score not saved');

await page.goto(`${BASE}/maze/scores`);
await page.locator('svg[role="img"]').first().waitFor({ timeout: 4000 }).then(() => ok('scores chart renders'), () => fail('no scores chart'));
await page.waitForTimeout(400);
await shot('scores');
await page.goto(`${BASE}/maze/map`);
await page.locator('button.tab').click();
await page.waitForTimeout(600);
await shot('parents-gate');

await page.goto(`${BASE}/maze/progress`);
await page.waitForTimeout(500);
await shot('progress');

// Skate Shop: pip earned points this game, so can buy a beanie (unlocks at 50) but not the crown
const api = (body) => page.request.post(`${BASE}/api/avatar`, { data: body }).then((r) => r.json());
await page.goto(`${BASE}/avatar?player=pip`, { waitUntil: 'networkidle' });
const before = Number(await page.getByTestId('balance').textContent());
const crown = await api({ action: 'buy', playerId: 'pip', itemId: 'hat-crown' });
const beanie = await api({ action: 'buy', playerId: 'pip', itemId: 'hat-beanie' });
if (before >= 50 && !crown.ok && beanie.ok && beanie.wallet.balance === before - 40) ok(`skate shop: ${before} pts, crown refused (${crown.reason}), beanie bought → ${beanie.wallet.balance}`);
else fail(`skate shop: before=${before} crown=${JSON.stringify(crown)} beanie=${JSON.stringify(beanie)}`);
const saved = await api({ action: 'save', playerId: 'pip', look: { hat: 'hat-crown' } });
const saved2 = await api({ action: 'save', playerId: 'pip', look: { hat: 'hat-beanie' } });
if (saved.look.hat !== 'hat-crown' && saved2.look.hat === 'hat-beanie') ok('can only save a look with owned items'); else fail(`save: ${JSON.stringify([saved.look.hat, saved2.look.hat])}`);
await browser.close();
server.kill();
if (failed) process.exit(1);
console.log('All good.');
