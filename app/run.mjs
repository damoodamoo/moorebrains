// Container supervisor: guarantees a single SQLite writer across container overlaps.
//
// Container Apps starts the new container before stopping the old one (restarts, deploys).
// If both ran Litestream against the same replica, their histories would diverge and writes
// would be lost. So we hold an Azure blob lease while running:
//   1. serve a "waking up" page on :3000 (keeps the startup probe happy, so Azure can stop the
//      old container instead of waiting on us forever)
//   2. acquire the lease (old container releases it after its final Litestream sync, or it
//      expires 60s after the old container died)
//   3. litestream restore, then `litestream replicate -exec "node server.js"`
//   4. on exit, release the lease
// Without AZURE_STORAGE_ACCOUNT (local docker run) it just runs the app.
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const ACCOUNT = process.env.AZURE_STORAGE_ACCOUNT;
const DB = process.env.SPELLING_DB ?? '/data/spelling.db';
const CONFIG = '/app/litestream.yml';
const PORT = Number(process.env.PORT ?? 3000);
const LOCK = `https://${ACCOUNT}.blob.core.windows.net/litestream/spelling.lock`;
const LEASE_SECONDS = 60, RENEW_MS = 15_000, ACQUIRE_TIMEOUT_MS = 10 * 60_000;
const log = (...a) => console.log('[run]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!ACCOUNT) {
	log('AZURE_STORAGE_ACCOUNT not set - running without Litestream (data is not persisted)');
	await supervise(spawn('node', ['server.js'], { stdio: 'inherit' }));
}

// ---- Azure blob lease via the managed identity ----
let token = { value: '', expires: 0 };
async function storageToken() {
	if (Date.now() < token.expires - 300_000) return token.value;
	const url = `${process.env.IDENTITY_ENDPOINT}?resource=https://storage.azure.com/&api-version=2019-08-01`;
	const r = await fetch(url, { headers: { 'X-IDENTITY-HEADER': process.env.IDENTITY_HEADER ?? '' } });
	if (!r.ok) throw new Error(`managed identity token: ${r.status} ${await r.text()}`);
	const j = await r.json();
	token = { value: j.access_token, expires: Number(j.expires_on) * 1000 };
	return token.value;
}

async function blob(query, headers = {}) {
	return fetch(LOCK + query, {
		method: 'PUT',
		headers: { authorization: `Bearer ${await storageToken()}`, 'x-ms-version': '2021-08-06', 'content-length': '0', ...headers }
	});
}

const leaseId = randomUUID();
const lease = (action, extra = {}) => blob('?comp=lease', { 'x-ms-lease-action': action, 'x-ms-lease-id': leaseId, ...extra });

async function acquire() {
	// Create the lock blob once; 409 = already exists, 412 = exists and leased.
	const c = await blob('', { 'x-ms-blob-type': 'BlockBlob', 'if-none-match': '*' });
	if (![201, 409, 412].includes(c.status)) throw new Error(`create lock blob: ${c.status} ${await c.text()}`);
	const deadline = Date.now() + ACQUIRE_TIMEOUT_MS;
	for (let i = 0; ; i++) {
		const r = await blob('?comp=lease', {
			'x-ms-lease-action': 'acquire', 'x-ms-lease-duration': String(LEASE_SECONDS), 'x-ms-proposed-lease-id': leaseId
		});
		if (r.status === 201) return;
		if (r.status !== 409) throw new Error(`acquire lease: ${r.status} ${await r.text()}`);
		if (Date.now() > deadline) throw new Error('timed out waiting for the database lease');
		if (i % 6 === 0) log('another container holds the database lease; waiting...');
		await sleep(5000);
	}
}

// ---- "waking up" placeholder while we wait ----
const holding = http.createServer((_req, res) => {
	res.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'retry-after': '3', 'cache-control': 'no-store' });
	res.end(`<!doctype html><meta http-equiv="refresh" content="3"><title>The Spelling Maze</title>
<body style="font-family:system-ui;background:#1b1530;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0">
<h1>🔮 Opening the maze…</h1></body>`);
});
await new Promise((r) => holding.listen(PORT, '0.0.0.0', r));

let child = null, stopping = false, renew;
const onSignal = (sig) => {
	stopping = true;
	if (child) child.kill(sig); // Litestream forwards to the app, then does a final sync
	else process.exit(0);       // still waiting for the lease: nothing to flush
};
process.on('SIGTERM', () => onSignal('SIGTERM'));
process.on('SIGINT', () => onSignal('SIGINT'));

try {
	await acquire();
} catch (e) {
	log(String(e));
	process.exit(1);
}
log('database lease acquired');
if (stopping) await releaseAndExit(0);

renew = setInterval(async () => {
	try {
		const r = await lease('renew');
		if (r.status === 200) return;
		log(`lease renew failed (${r.status}); stopping so two writers never overlap`);
		if (r.status === 409 || r.status === 412) child?.kill('SIGTERM');
	} catch (e) {
		log('lease renew error (will retry):', String(e));
	}
}, RENEW_MS);

const restore = spawnSync('litestream', ['restore', '-config', CONFIG, '-if-db-not-exists', '-if-replica-exists', DB], { stdio: 'inherit' });
if (restore.status !== 0) {
	log('litestream restore failed');
	await releaseAndExit(1);
}

await new Promise((r) => { holding.closeAllConnections(); holding.close(r); });
child = spawn('litestream', ['replicate', '-config', CONFIG, '-exec', 'node server.js'], { stdio: 'inherit' });
await supervise(child);

async function supervise(proc) {
	const code = await new Promise((r) => proc.on('exit', (c, s) => r(c ?? (s ? 1 : 0))));
	if (ACCOUNT) await releaseAndExit(code);
	process.exit(code);
}

async function releaseAndExit(code) {
	clearInterval(renew);
	try {
		const r = await lease('release');
		log(`database lease released (${r.status})`);
	} catch (e) {
		log('lease release failed (it will expire):', String(e));
	}
	process.exit(code);
}
