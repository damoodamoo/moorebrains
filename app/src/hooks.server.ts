import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Handle } from '@sveltejs/kit/hooks';
import { db } from '#lib/server/db.ts';
import { readSession } from '#lib/server/auth.ts';

// Close SQLite cleanly when the container is stopped (see server.js).
process.on('sveltekit:shutdown', () => db.close());

// Family password gate. Only active when APP_PASSWORD is set (i.e. in Azure),
// so local dev is unaffected. Static files (/assets, /_app) bypass hooks.
const COOKIE = 'mb_auth';
const token = (pw: string) => createHmac('sha256', pw).update('moorebrains-v1').digest('hex');

function same(a: string, b: string) {
	const x = Buffer.from(a), y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

const page = (error = false) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Moorebrains</title>
<style>body{font-family:system-ui,sans-serif;background:#1b1530;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0}
form{display:grid;gap:12px;background:#2a2147;padding:28px;border-radius:14px;min-width:260px}
input,button{font-size:18px;padding:10px;border-radius:8px;border:0}button{background:#f5c542;font-weight:700;cursor:pointer}
p{margin:0;color:#ff8a8a}</style></head><body><form method="post" action="/__login">
<h1 style="margin:0 0 4px">🧠 Moorebrains</h1><input type="password" name="password" placeholder="App password" autofocus required>
${error ? '<p>Not quite, try again.</p>' : ''}<button>Let me in!</button></form></body></html>`;

// Pages you can use before choosing who's playing.
const OPEN = ['/who', '/join', '/api/who', '/avatar/lab', '/sats/bank', '/sats/img'];

/** After the app password: who's playing? Pages need a player; the API answers 401 without one. */
const withPlayer: Handle = async ({ event, resolve }) => {
	const { device, player } = readSession(event.cookies);
	event.locals.device = device;
	event.locals.player = player;
	const path = event.url.pathname;
	if (!player && !OPEN.some((p) => path === p || path.startsWith(p + '/'))) {
		if (path.startsWith('/api/')) return new Response('Choose who is playing first', { status: 401 });
		return new Response(null, { status: 303, headers: { location: '/who' } });
	}
	return resolve(event);
};

export const handle: Handle = async ({ event, resolve }) => {
	const pw = process.env.APP_PASSWORD;
	if (!pw) return withPlayer({ event, resolve });

	const expected = token(pw);
	if (event.url.pathname === '/__login' && event.request.method === 'POST') {
		const given = String((await event.request.formData()).get('password') ?? '');
		if (!same(token(given), expected)) return html(page(true), 401);
		// event.cookies isn't applied to responses built here, so set the header directly.
		const cookie = `${COOKIE}=${expected}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`;
		return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': cookie } });
	}

	if (same(event.cookies.get(COOKIE) ?? '', expected)) return withPlayer({ event, resolve });
	if (event.url.pathname.startsWith('/api/')) return new Response('Unauthorised', { status: 401 });
	return html(page(), 401);
};

const html = (body: string, status: number) =>
	new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
