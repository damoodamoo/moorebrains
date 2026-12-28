// Past-paper pictures (Crown copyright, private use): for signed-in players and grown-ups, behind the app password.
// They live in data/sats/img, not static/, so nobody can load them without getting in first.
import { error } from '@sveltejs/kit';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { isGrownup } from '#lib/server/auth.ts';

const DIR = resolve('data/sats/img');

export function GET({ params, locals, cookies }) {
	if (!locals.player && !isGrownup(cookies)) error(404, 'Not found');
	if (!/^[\w.-]+\.png$/.test(params.file)) error(404, 'Not found');
	const path = `${DIR}/${params.file}`;
	if (!existsSync(path)) error(404, 'Not found');
	return new Response(readFileSync(path), { headers: { 'content-type': 'image/png', 'cache-control': 'private, max-age=86400' } });
}
