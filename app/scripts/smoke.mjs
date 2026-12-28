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

// sign in: the family players get a picture password the first time (allowed without GROWNUP_PASSWORD)
for (const name of ['Elodie', 'Pip']) await page.request.post(`${BASE}/api/who`, { data: { action: 'login', name, pin: [0, 1, 2, 3] } });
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
// answer one question correctly through the paper UI (answers come from the database, never the browser)
const clean = (w) => w.toLowerCase().replace(/[^a-z0-9'-]/g, '');
async function fillQ(q) {
	const a = q.answer, inp = q.input;
	if (inp.type === 'number') await page.locator('.paper .box').fill(a.number[0]);
	else if (inp.type === 'tick') for (const o of a.options) await page.locator('.paper .tickrow').filter({ has: page.locator('.opt').getByText(o, { exact: true }) }).first().click();
	else if (inp.type === 'circle') { const used = new Set(); for (const w of a.words) { const k = inp.words.findIndex((x, j) => !used.has(j) && clean(x) === clean(w)); used.add(k); await page.locator('.paper .word').nth(k).click(); } }
	else if (inp.type === 'punct') {
		// work out which mark goes in which gap by walking the answer sentence token by token
		const s = a.punct[0]; let pos = 0; const put = {};
		for (let i = -1; i < inp.tokens.length; i++) {
		if (i >= 0) pos = s.indexOf(inp.tokens[i], pos) + inp.tokens[i].length;
		const next = i + 1 < inp.tokens.length ? s.indexOf(inp.tokens[i + 1], pos) : s.length;
		const between = s.slice(pos, next).trim();
		if (between) put[i] = between;
		pos = next;
		}
		for (const [g, m] of Object.entries(put)) {
		await page.locator('.paper .gap').nth(Number(g) + 1).click();
		await page.locator('.palette button', { hasText: m }).first().click();
		}
	} else if (inp.type === 'text') await page.locator('.paper .line, .paper .lines').first().fill(a.text[0]);
	if (inp.type === 'paper') await page.locator('.paper .onpaper').click();
}
// SATs Dash: play whole runs through the real paper UI, answering every question correctly
// (answers come from the session stored in the database — the browser never gets them)
async function solveSats(label) {
	await page.waitForURL(/\/sats\/play\/\d+/, { timeout: 10000 });
	const id = Number(page.url().match(/play\/(\d+)/)[1]);
	const qs = JSON.parse(db.prepare('SELECT qs FROM sats_sessions WHERE id=?').get(id).qs);
	let right = 0;
	for (let n = 0; ; n++) {
		// re-read each time: the dash adapts (later questions change after a streak) and retries get inserted
		const now = JSON.parse(db.prepare('SELECT qs FROM sats_sessions WHERE id=?').get(id).qs);
		if (n >= now.length) break;
		const q = now[n]; qs.length = 0; qs.push(...now);
		const inp = q.input;
		await fillQ(q);
		await page.getByRole('button', { name: /Check/ }).click();
		const fb = page.locator('.fb');
		await fb.waitFor({ timeout: 8000 });
		if (await fb.evaluate((e) => e.classList.contains('good'))) right++;
		else console.error(`  ✗ ${label} q${n + 1} (${inp.type}, ${q.id}) marked wrong: ${await fb.textContent()}`);
		if (n === 1) await shot(`sats-${label}`);
		await page.getByRole('button', { name: n === qs.length - 1 ? 'Finish 🏁' : 'Next →', exact: true }).click();
	}
	await page.locator('.end .big').waitFor({ timeout: 8000 });
	return { right, total: qs.length, id, kinds: [...new Set(qs.map((q) => q.input.type))] };
}
await page.goto(`${BASE}/sats`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: '10', exact: true }).click();
const sprint = await solveSats('sprint');
if (sprint.right === sprint.total) ok(`SATs Arithmetic Sprint: ${sprint.right}/${sprint.total} answered right through the paper UI`); else fail(`sprint: ${sprint.right}/${sprint.total}`);
await shot('sats-summary');
await page.goto(`${BASE}/sats`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Grammar Gym/ }).click();
const gym = await solveSats('gym');
if (gym.right === gym.total) ok(`SATs Grammar Gym: ${gym.right}/${gym.total} right, inputs used: ${gym.kinds.join(', ')}`); else fail(`grammar gym: ${gym.right}/${gym.total}`);
// a wrong answer: the worked method, "have another go" (a fresh twin question), and a spaced review booked
await page.goto(`${BASE}/sats`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: '10', exact: true }).click();
await page.waitForURL(/\/sats\/play\/\d+/);
await page.locator('.paper .box').fill('999999');
await page.getByRole('button', { name: /Check/ }).click();
await page.locator('.fb').waitFor();
await page.getByRole('button', { name: /Have another go/ }).click();
await page.locator('.tags', { hasText: 'Another go' }).waitFor({ timeout: 5000 }).then(() => ok('wrong answer → "Have another go" gave a fresh question on the same topic'), () => fail('no another-go question'));
const reviews = db.prepare(`SELECT COUNT(*) n FROM sats_review WHERE player_id='pip'`).get().n;
if (reviews >= 1) ok(`the mistake is booked for spaced review (${reviews} due back tomorrow)`); else fail('no spaced review booked');
const satsPts = db.prepare(`SELECT COALESCE(SUM(points),0) p FROM earnings WHERE player_id='pip' AND game='sats'`).get().p;
if (satsPts > 0) ok(`SATs Dash paid ${satsPts} points into the shared wallet`); else fail('no SATs points earned');
// Problem Solver (maths reasoning, Papers 2 & 3)
await page.goto(`${BASE}/sats`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Problem Solver/ }).click();
const probs = await solveSats('problems');
if (probs.right === probs.total) ok(`SATs Problem Solver: ${probs.right}/${probs.total} reasoning questions right`); else fail(`problem solver: ${probs.right}/${probs.total}`);
// a full Daily Dash: arithmetic, reasoning and grammar mixed; ends with mission stars and a reward comic
await page.goto(`${BASE}/sats`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Daily Dash/ }).click();
const daily = await solveSats('daily');
const dq = JSON.parse(db.prepare('SELECT qs FROM sats_sessions WHERE id=?').get(daily.id).qs);
const kinds = new Set(dq.map((q) => (q.subject === 'gps' ? 'grammar' : q.paper === 'arithmetic' ? 'arithmetic' : 'reasoning')));
if (daily.right === daily.total && kinds.size === 3) ok(`Daily Dash: ${daily.right}/${daily.total} right, mixing ${[...kinds].join(', ')}`); else fail(`daily: ${daily.right}/${daily.total}, kinds ${[...kinds]}`);
await page.locator('.end .stars i.on').first().waitFor({ timeout: 5000 }).then(async () => ok(`mission stars awarded: ${await page.locator('.end .stars i.on').count()} of 3`), () => fail('no mission stars'));
await page.locator('.comic-wrap svg').first().waitFor({ timeout: 15000 }).then(() => ok('reward comic strip drawn at the end of the Daily Dash'), () => fail('no reward comic'));
await page.waitForTimeout(4000); await shot('sats-daily-comic');
const strips = db.prepare(`SELECT COUNT(*) n FROM comic_strips WHERE player_id='pip'`).get().n;
await page.goto(`${BASE}/comics`, { waitUntil: 'networkidle' });
if (strips === 1 && (await page.locator('svg').count()) > 0) ok('the comic is saved in My comics'); else fail(`comics saved: ${strips}`);
// Reading Room: pick a text, the booklet and first question appear
await page.goto(`${BASE}/sats/reading`, { waitUntil: 'networkidle' });
await page.locator('button.book').first().click();
await page.waitForURL(/\/sats\/reading\/\d+/, { timeout: 10000 }).then(async () => {
	await page.locator('.paper').first().waitFor({ timeout: 8000 });
	ok('Reading Room opens a text with its questions'); await shot('sats-reading');
}, () => fail('Reading Room did not open a text'));

// Real Practice: whole timed papers, marked at the end, then reviewed (and grown-up marking for work done on paper)
async function sitTest(label) {
	await page.waitForURL(/\/sats\/practice\/\d+/, { timeout: 15000 });
	const id = Number(page.url().match(/practice\/(\d+)/)[1]);
	const t = db.prepare('SELECT qs, max FROM sats_tests WHERE id=?').get(id), qs = JSON.parse(t.qs);
	await page.locator('.cover-page .start').click();
	await page.locator('.strip').waitFor({ timeout: 8000 });
	for (let n = 0; n < qs.length; n++) {
		await fillQ(qs[n]);
		if (n === 1) await shot(`practice-${label}`);
		if (n < qs.length - 1) await page.getByRole('button', { name: 'Next →', exact: true }).click();
	}
	await page.getByRole('button', { name: 'Hand in 🏁' }).first().click();
	await page.locator('.modal').getByRole('button', { name: /Hand in/ }).click();
	await page.locator('.summary .big').waitFor({ timeout: 30000 });
	const r = db.prepare('SELECT score, max, pending FROM sats_tests WHERE id=?').get(id);
	return { ...r, id, onPaper: qs.filter((q) => q.input.type === 'paper').length, n: qs.length };
}
await page.goto(`${BASE}/sats/practice`, { waitUntil: 'networkidle' });
await shot('practice');
const row2024 = page.locator('tbody tr', { has: page.locator('th.yr', { hasText: /^2024$/ }) });
await row2024.locator('td').nth(0).getByRole('button', { name: 'Start' }).click();
const arithT = await sitTest('arithmetic');
if (arithT.score === arithT.max && arithT.max === 40) ok(`Real Practice: 2024 arithmetic paper, ${arithT.n} questions, ${arithT.score}/${arithT.max}`); else fail(`arithmetic test: ${JSON.stringify(arithT)}`);
await page.goto(`${BASE}/sats/practice`, { waitUntil: 'networkidle' });
await row2024.locator('td').nth(1).getByRole('button', { name: 'Start' }).click();
const r2 = await sitTest('reasoning2');
if (r2.max === 35 && r2.pending === r2.onPaper && r2.score === 35 - (await (async () => { const qs = JSON.parse(db.prepare('SELECT qs FROM sats_tests WHERE id=?').get(r2.id).qs); return qs.filter((q) => q.input.type === 'paper').reduce((a, q) => a + q.marks, 0); })())) ok(`2024 Paper 2: ${r2.score}/35 marked on screen, ${r2.onPaper} done on paper waiting for a grown-up`); else fail(`reasoning test: ${JSON.stringify(r2)}`);
await shot('practice-review');
// a grown-up marks the paper answers (allowed locally without GROWNUP_PASSWORD)
for (let k = 0; k < r2.onPaper; k++) {
	const card = page.locator('.rv.mark').first();
	await card.locator('.grade .c-btn').last().click();
	await page.waitForTimeout(150);
}
const r2b = db.prepare('SELECT score, pending FROM sats_tests WHERE id=?').get(r2.id);
if (r2b.score === 35 && r2b.pending === 0) ok('grown-up marked the paper answers: 35/35'); else fail(`after grading: ${JSON.stringify(r2b)}`);
await page.goto(`${BASE}/sats/practice`, { waitUntil: 'networkidle' });
await row2024.locator('td').nth(5).getByRole('button', { name: 'Start' }).click();
const spT = await sitTest('spelling');
if (spT.score === 20) ok('2024 spelling test, read aloud: 20/20'); else fail(`spelling test: ${JSON.stringify(spT)}`);
await page.goto(`${BASE}/sats/practice`, { waitUntil: 'networkidle' });
await row2024.locator('td').nth(3).getByRole('button', { name: 'Start' }).click();
await page.locator('.cover-page .start').click();
await page.locator('.booklet .btabs button').nth(2).waitFor({ timeout: 8000 }).then(async () => { ok(`2024 reading paper: booklet with ${await page.locator('.booklet .btabs button').count()} texts`); await shot('practice-reading'); }, () => fail('reading paper booklet missing'));
for (const [k, name] of [[0, 'arithmetic'], [1, 'reasoning2'], [3, 'gps1'], [4, 'spelling']]) {
	await page.goto(`${BASE}/sats/practice`, { waitUntil: 'networkidle' });
	await page.locator('.newgrid .paperbtn').nth(k).click();
	const m = await sitTest(`new-${name}`);
	if (m.score === m.max && m.max === { arithmetic: 40, reasoning2: 35, gps1: 50, spelling: 20 }[name]) ok(`brand-new ${name} paper: ${m.score}/${m.max}`); else fail(`new ${name} paper: ${JSON.stringify(m)}`);
}

await page.goto(`${BASE}/who`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500); await shot('who');
// Friends: sign up through the real form, then see yourself on The Board
await page.goto(`${BASE}/join`, { waitUntil: 'networkidle' });
await page.locator('input').fill('Testy');
await page.getByRole('button', { name: /Next/ }).click();
await page.getByRole('button', { name: 'Year 6' }).click();
await page.getByRole('button', { name: /Next/ }).click();
await page.getByRole('button', { name: /Next/ }).click();
for (const k of [1, 2, 3, 4, 1, 2, 3, 4]) await page.getByRole('button', { name: `picture ${k}`, exact: true }).click();
await shot('join');
await page.getByRole('button', { name: /Let's go/ }).click();
await page.waitForURL(/\/avatar/, { timeout: 8000 }).then(() => ok('friend signed up and landed in the Style Studio'), () => fail('sign-up did not reach the Style Studio'));
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200); await shot('hub-board');
const boardNames = await page.locator('.board .bn').allTextContents();
if (boardNames.includes('Testy') && boardNames.includes('Pip')) ok(`The Board shows ${boardNames.join(', ')}`); else fail(`board: ${boardNames}`);
const mazeSeen = await page.request.get(`${BASE}/maze/map`, { maxRedirects: 0 });
if (mazeSeen.status() === 303) ok("a friend's Maze is their own (no game in progress for Testy's household)"); else fail(`Testy saw a Maze map: ${mazeSeen.status()}`);
const dup = await page.request.post(`${BASE}/api/who`, { data: { action: 'join', name: 'pip', year: 6, colour: '#123456', pin: [0, 1, 2, 3] } }).then((r) => r.json());
if (!dup.ok) ok(`duplicate names refused ("${dup.reason}")`); else fail('duplicate name accepted');

await browser.close();
server.kill();
if (failed) process.exit(1);
console.log('All good.');
