// Past-paper pictures (Crown copyright, private home use): only for the Moore household and grown-ups.
// They live in data/sats/img, not static/, so nobody else can load them by URL.
import { error } from '@sveltejs/kit';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { isGrownup } from '#lib/server/auth.ts';

const DIR = resolve('data/sats/img');

export function GET({ params, locals, cookies }) {
	if (locals.player?.household !== 'moore' && !isGrownup(cookies)) error(404, 'Not found');
	if (!/^[\w.-]+\.png$/.test(params.file)) error(404, 'Not found');
	const path = `${DIR}/${params.file}`;
	if (!existsSync(path)) error(404, 'Not found');
	return new Response(readFileSync(path), { headers: { 'content-type': 'image/png', 'cache-control': 'private, max-age=86400' } });
}
