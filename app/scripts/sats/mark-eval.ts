// How well does Claude agree with the official mark schemes? Uses the schemes' own examples:
// "award" examples on 1-mark questions should get the mark; "do not accept" examples should get 0.
//
//   ANTHROPIC_FOUNDRY_API_KEY=… ANTHROPIC_FOUNDRY_RESOURCE=… node --experimental-strip-types scripts/sats/mark-eval.ts [n=40]
//
// Costs roughly a penny per case on Claude Opus 5.5 (less once the reading texts are cached).
import { readFileSync } from 'node:fs';
import type { Item } from '../../src/lib/sats/types.ts';
import { claudeMark, configured, MODEL } from '../../src/lib/server/claude-mark.ts';
import { readingMarkInfo } from '../../src/lib/sats/present-reading.ts';

if (!configured()) { console.error('Set ANTHROPIC_FOUNDRY_API_KEY and ANTHROPIC_FOUNDRY_RESOURCE (or ANTHROPIC_FOUNDRY_BASE_URL) first.'); process.exit(1); }
const N = Number(process.argv[2] ?? 40);
const items = (JSON.parse(readFileSync('data/sats/reading.json', 'utf8')) as Item[]).filter((i) => (i.kind === 'short-text' || i.kind === 'explain') && i.marks === 1 && !i.needsImage);
const bullet = (l: string) => l.trim().startsWith('•') ? l.replace(/^\s*•\s*/, '').replace(/[.;,]\s*$/, '').trim() : null;

type Case = { id: string; answer: string; want: number };
const cases: Case[] = [];
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const i of [...items].sort(() => rnd() - 0.5)) {
	const award = (i.markScheme?.award ?? []).map(bullet).filter((x): x is string => !!x);
	const reject = (i.markScheme?.reject ?? []).map(bullet).filter((x): x is string => !!x);
	if (award.length) cases.push({ id: i.id, answer: award[Math.floor(rnd() * award.length)], want: 1 });
	if (reject.length) cases.push({ id: i.id, answer: reject[Math.floor(rnd() * reject.length)], want: 0 });
	if (cases.length >= N) break;
}

let agree = 0, failed = 0;
for (const c of cases) {
	const info = readingMarkInfo(c.id)!;
	const r = await claudeMark({ question: info.question, markScheme: info.markScheme, text: info.text, maxMarks: info.maxMarks, answer: c.answer });
	if (!r) { failed++; console.log(`?  ${c.id}  (no mark)`); continue; }
	const ok = r.marks === c.want; if (ok) agree++;
	console.log(`${ok ? '✓' : '✗'}  ${c.id}  want ${c.want} got ${r.marks}  "${c.answer}"  — ${r.reason}`);
}
console.log(`\n${MODEL}: agreed on ${agree}/${cases.length - failed} (${Math.round((100 * agree) / Math.max(1, cases.length - failed))}%), ${failed} unmarked`);
