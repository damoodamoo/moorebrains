// Prints one generated reasoning question per domain (and writes the diagrams to an HTML page).
// Usage: node --experimental-strip-types scripts/sats/gen-reasoning-sample.ts [seed] [--html out.html]
import { writeFileSync } from 'node:fs';
import { DOMAINS, generate } from '../../src/lib/sats/gen/reasoning.ts';

const seed = Number(process.argv[2]) || 1;
const html = process.argv.includes('--html') ? process.argv[process.argv.indexOf('--html') + 1] : null;
const cards: string[] = [];
for (const d of DOMAINS) {
	const q = generate(d.code, 0.6, seed);
	const a = (q.answer.number ?? q.answer.text ?? []).slice(0, 3).join(' | ');
	const box = q.input.type === 'number' ? q.input.template + (q.input.unit ? ' ' + q.input.unit : '') : 'text';
	console.log(`\n[${d.code}] ${d.name}  (${q.marks} mark${q.marks > 1 ? 's' : ''})${q.image ? '  [diagram]' : ''}\n  ${q.prompt.join('\n  ')}\n  ${box}  →  ${a}\n  method: ${q.method?.join(' / ')}`);
	cards.push(`<div style="border:1px solid #111;padding:12px;margin:10px;width:520px;font-family:Arial"><b>${d.code}</b> ${q.prompt.join('<br>')}${q.image ? `<br><img src="${q.image}">` : ''}<br><i>${box} → ${a}</i></div>`);
}
if (html) writeFileSync(html, `<html><body style="display:flex;flex-wrap:wrap">${cards.join('')}</body></html>`);
