// Grown-ups' review page for the SATs question bank (data/sats, built by scripts/sats/ingest.ts).
import { error } from '@sveltejs/kit';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Item, ReadingText } from '#lib/sats/types.ts';
import { isGrownup } from '#lib/server/auth.ts';

const DIR = resolve('data/sats');
const FILES = ['arithmetic', 'reasoning', 'gps', 'spelling', 'reading'] as const;
let cache: { items: Item[]; texts: Record<string, ReadingText>; at: number } | null = null;

function bank() {
	const stamp = existsSync(`${DIR}/summary.json`) ? readFileSync(`${DIR}/summary.json`, 'utf8').length : 0;
	if (cache && cache.at === stamp) return cache;
	const items = FILES.flatMap((f) => (existsSync(`${DIR}/${f}.json`) ? (JSON.parse(readFileSync(`${DIR}/${f}.json`, 'utf8')) as Item[]) : []));
	const texts: Record<string, ReadingText> = {};
	if (existsSync(`${DIR}/texts`)) for (const f of readdirSync(`${DIR}/texts`)) { const t = JSON.parse(readFileSync(`${DIR}/texts/${f}`, 'utf8')) as ReadingText; texts[t.id] = t; }
	cache = { items, texts, at: stamp };
	return cache;
}

const PER = 40;

export function load({ url, cookies }) {
	if (!isGrownup(cookies)) error(404, 'Not found'); // GROWNUP_PASSWORD (Grown-ups panel) in production
	const { items, texts } = bank();
	const q = url.searchParams;
	const paper = q.get('paper') ?? '';
	const year = q.get('year') ?? '';
	const domain = q.get('domain') ?? '';
	const flagged = q.get('flagged') === '1';
	const search = (q.get('q') ?? '').toLowerCase();
	const list = items.filter((i) =>
		(!paper || i.paper === paper || i.subject === paper) && (!year || i.year === year) &&
		(!domain || i.domains.some((d) => d === domain || d.startsWith(domain))) && (!flagged || i.issues?.length) &&
		(!search || `${i.id} ${i.stem} ${i.answer.values.join(' ')}`.toLowerCase().includes(search)));
	const page = Math.max(1, Number(q.get('page') ?? 1));
	const shown = list.slice((page - 1) * PER, page * PER);
	const textIds = [...new Set(shown.map((i) => i.textId).filter((x): x is string => !!x))];
	const years = [...new Set(items.map((i) => i.year))].sort((a, b) => (a === '2016-sample' ? '2015' : a).localeCompare(b === '2016-sample' ? '2015' : b));
	const domains = [...new Set(items.filter((i) => !paper || i.paper === paper || i.subject === paper).flatMap((i) => i.domains))].sort();
	const counts = Object.fromEntries(['arithmetic', 'reasoning2', 'reasoning3', 'gps1', 'spelling', 'reading'].map((p) => [p, items.filter((i) => i.paper === p).length]));
	return {
		items: shown, total: list.length, page, pages: Math.max(1, Math.ceil(list.length / PER)),
		flaggedTotal: items.filter((i) => i.issues?.length).length, counts,
		texts: Object.fromEntries(textIds.map((id) => [id, { title: texts[id]?.title, body: texts[id]?.body.slice(0, 1200) }])),
		filters: { paper, year, domain, flagged, q: q.get('q') ?? '' }, years, domains
	};
}
