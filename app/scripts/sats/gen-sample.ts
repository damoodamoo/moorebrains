// Print a generated arithmetic paper (or one topic) for eyeballing.
// Usage: node scripts/sats/gen-sample.ts [seed] [--methods] [--domain 6F4]
import { arithmeticPaper, generate, DOMAINS } from '../../src/lib/sats/gen/arithmetic.ts';

const args = process.argv.slice(2);
const seed = Number(args.find((a) => /^\d+$/.test(a)) ?? 1);
const methods = args.includes('--methods');
const di = args.indexOf('--domain');
const qs = di >= 0
	? [0, 0.25, 0.5, 0.75, 1].map((t, i) => generate(args[di + 1], t, seed + i))
	: arithmeticPaper(seed);
let marks = 0;
qs.forEach((q, i) => {
	marks += q.marks;
	const tpl = q.input.type === 'number' ? q.input.template : '';
	const name = DOMAINS.find((d) => d.code === q.domains[0])?.name;
	console.log(`${String(i + 1).padStart(2)}. ${tpl.padEnd(34)} ${q.answer.number?.join(' | ').padEnd(16)} [${q.domains[0]} ${name}${q.marks > 1 ? ', 2 marks' : ''}]`);
	if (methods) for (const l of q.method ?? []) console.log('      ' + l);
});
console.log(`\n${qs.length} questions, ${marks} marks`);
