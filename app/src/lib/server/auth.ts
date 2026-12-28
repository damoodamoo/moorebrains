// Who's playing. Behind the shared app password (hooks.server.ts), each device remembers which
// players have signed in on it (signed cookie `mb_dev`) and who is playing right now (`mb_me`).
// Switching between players already on a device is a tap; adding one to a new device needs
// their picture password. There is no personal data: just a nickname, a year and a colour.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { SECRET, checkPin, getPlayer } from './db.ts';

const YEAR = 60 * 60 * 24 * 365;
const sign = (v: string) => `${v}.${createHmac('sha256', SECRET).update(v).digest('base64url')}`;
function unsign(s: string | undefined): string | null {
	if (!s) return null;
	const i = s.lastIndexOf('.');
	if (i < 0) return null;
	const v = s.slice(0, i), a = Buffer.from(s), b = Buffer.from(sign(v));
	return a.length === b.length && timingSafeEqual(a, b) ? v : null;
}
const opts = (secure: boolean) => ({ path: '/', httpOnly: true, sameSite: 'lax' as const, secure, maxAge: YEAR });

export function readSession(cookies: Cookies) {
	const device = (unsign(cookies.get('mb_dev')) ?? '').split(',').filter((id) => id && getPlayer(id));
	const me = unsign(cookies.get('mb_me'));
	const player = me && device.includes(me) ? getPlayer(me) ?? null : null;
	return { device, player };
}

export function writeSession(cookies: Cookies, url: URL, device: string[], me: string | null) {
	const secure = url.protocol === 'https:';
	cookies.set('mb_dev', sign([...new Set(device)].slice(-8).join(',')), opts(secure));
	if (me) cookies.set('mb_me', sign(me), opts(secure));
	else cookies.delete('mb_me', { path: '/' });
}

// a gentle brake on guessing picture passwords: 5 tries, then wait a minute
const tries = new Map<string, { n: number; until: number }>();
export function tryPin(playerId: string, pin: number[]): 'ok' | 'wrong' | 'wait' {
	const t = tries.get(playerId) ?? { n: 0, until: 0 };
	if (Date.now() < t.until) return 'wait';
	if (checkPin(playerId, pin)) { tries.delete(playerId); return 'ok'; }
	t.n++; if (t.n >= 5) { t.n = 0; t.until = Date.now() + 60_000; }
	tries.set(playerId, t);
	return 'wrong';
}

/**
 * Grown-up powers (reset picture passwords, remove players, the SATs question bank).
 * In production set GROWNUP_PASSWORD; without it, grown-up powers are off in production and open in local dev.
 */
export function isGrownup(cookies: Cookies) {
	const pw = process.env.GROWNUP_PASSWORD;
	// no grown-up password: open in local dev, but closed in production (where APP_PASSWORD is set),
	// so a friend who knows the app password can never act as a grown-up
	if (!pw) return !process.env.APP_PASSWORD;
	return unsign(cookies.get('mb_grownup')) === createHmac('sha256', SECRET).update(pw).digest('hex').slice(0, 16);
}
export function grownupLogin(cookies: Cookies, url: URL, given: string) {
	const pw = process.env.GROWNUP_PASSWORD;
	if (!pw || given !== pw) return false;
	cookies.set('mb_grownup', sign(createHmac('sha256', SECRET).update(pw).digest('hex').slice(0, 16)), { ...opts(url.protocol === 'https:'), maxAge: 60 * 60 * 12 });
	return true;
}
