import { error } from '@sveltejs/kit';
import { createPlayer, db, getPlayer, nameProblem, setPin, validPin } from '#lib/server/db.ts';
import { isGrownup, tryPin, writeSession } from '#lib/server/auth.ts';

const COLOURS = /^#[0-9a-f]{6}$/i;

export async function POST({ request, cookies, url, locals }) {
	const b = await request.json();
	const add = (id: string) => writeSession(cookies, url, [...locals.device.filter((d) => d !== id), id], id);

	switch (b.action) {
		// tap someone already signed in on this device
		case 'switch': {
			if (!locals.device.includes(b.id)) error(403, 'Not on this device');
			writeSession(cookies, url, locals.device, b.id);
			return Response.json({ ok: true });
		}
		// "I've played before": nickname + picture password
		case 'login': {
			const row = db.prepare(`SELECT id FROM players WHERE lower(name)=lower(?)`).get(String(b.name ?? '').trim()) as { id: string } | undefined;
			if (!row) return Response.json({ ok: false, reason: "We can't find that name. Check the spelling, or sign up as new!" });
			const p = getPlayer(row.id)!;
			if (!p.hasPin) {
				// family players from before sign-up existed: a grown-up lets them in once, then they pick a picture password
				if (!isGrownup(cookies)) return Response.json({ ok: false, reason: 'Ask a grown-up to set your picture password first (Grown-ups → Players).' });
				if (validPin(b.pin)) setPin(p.id, b.pin);
				add(p.id);
				return Response.json({ ok: true, id: p.id });
			}
			if (!validPin(b.pin)) return Response.json({ ok: false, reason: 'Pick your 4 pictures.' });
			const r = tryPin(p.id, b.pin);
			if (r === 'wait') return Response.json({ ok: false, reason: 'Too many tries! Wait a minute and try again.' });
			if (r === 'wrong') return Response.json({ ok: false, reason: "That's not quite your picture password. Try again!" });
			add(p.id);
			return Response.json({ ok: true, id: p.id });
		}
		// "I'm new!"
		case 'join': {
			const name = String(b.name ?? '');
			const problem = nameProblem(name);
			if (problem) return Response.json({ ok: false, reason: problem });
			const year = Number(b.year);
			if (!(year >= 1 && year <= 6)) return Response.json({ ok: false, reason: 'Pick your school year.' });
			if (!COLOURS.test(String(b.colour))) return Response.json({ ok: false, reason: 'Pick a colour.' });
			if (!validPin(b.pin)) return Response.json({ ok: false, reason: 'Pick 4 pictures for your picture password.' });
			const id = createPlayer({ name, year, colour: b.colour, pin: b.pin });
			add(id);
			// the look, so the sign-up comic can star their (default) character straight away
			return Response.json({ ok: true, id, look: getPlayer(id)?.look });
		}
		// take yourself off this device
		case 'leave': {
			const device = locals.device.filter((d) => d !== b.id);
			writeSession(cookies, url, device, device[0] ?? null);
			return Response.json({ ok: true });
		}
	}
	error(400, 'Unknown action');
}
