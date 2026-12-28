// Print a generated GPS mock paper to eyeball: node scripts/sats/gen-gps-sample.ts [seed]
import { gpsPaper, solution } from '../../src/lib/sats/gen/gps.ts';
import { punctuate } from '../../src/lib/sats/marking.ts';

const seed = Number(process.argv[2] ?? 1);
for (const [i, q] of gpsPaper(seed).entries()) {
	const s = solution(q)!;
	const ans = q.input.type === 'tick' ? q.answer.options!.join(' / ')
		: q.input.type === 'circle' ? q.answer.words!.join(', ')
		: q.input.type === 'punct' ? punctuate(q.input.tokens, (s as { inserted: Record<number, string> }).inserted)
		: q.answer.text!.join(' | ');
	console.log(`\n${i + 1}. [${q.domains[0]}] ${q.prompt.join(' ')}`);
	if (q.target) console.log(`     ${q.target}`);
	if (q.input.type === 'tick') q.input.options.forEach((o) => console.log(`     ☐ ${o}`));
	if (q.input.type === 'punct') console.log(`     palette: ${q.input.palette.map((p) => `"${p}"`).join(' ')}`);
	console.log(`   → ${ans}`);
}
