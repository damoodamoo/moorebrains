// Extracts the official KS2 raw-mark → scaled-score conversion tables from the text extracts
// in sats-papers/text/current/**/ *scaled* into app/data/sats/scaled.json.
// Usage: node --experimental-strip-types scripts/sats/scaled.ts
// Tables that don't come out complete and monotonic (e.g. the OCR'd 2019 sheets) are skipped.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TEXT = resolve(here, '../../../sats-papers/text/current');
const OUT = resolve(here, '../../data/sats/scaled.json');
type Subject = 'maths' | 'reading' | 'gps';
const MAX: Record<Subject, number> = { maths: 110, reading: 50, gps: 70 };

function subjectOf(line: string): Subject | null {
	const l = line.toLowerCase();
	if (/grammar|punctuation|spelling/.test(l)) return 'gps';
	if (/reading/.test(l)) return 'reading';
	if (/mathematics|\bmaths\b/.test(l)) return 'maths';
	return null;
}

function parse(text: string): Partial<Record<Subject, Map<number, number>>> {
	const out: Partial<Record<Subject, Map<number, number>>> = {};
	let cur: Subject | null = null;
	for (const raw of text.split('\n')) {
		const s = subjectOf(raw);
		// a heading line (few digits) switches the subject
		if (s && (raw.match(/\d+/g) ?? []).length < 2) { cur = s; continue; }
		if (!cur) continue;
		const nums = (raw.replace(/\d+\s*-\s*\d+/g, ' ').match(/\b\d{1,3}\b/g) ?? []).map(Number);
		// pairs of (raw, scaled): scaled is always 80–120
		for (let i = 0; i + 1 < nums.length; ) {
			const [a, b] = [nums[i], nums[i + 1]];
			if (a <= MAX[cur] && b >= 80 && b <= 120) { (out[cur] ??= new Map()).set(a, b); i += 2; } else i += 1;
		}
	}
	return out;
}

function valid(subject: Subject, m: Map<number, number>): [number, number][] | null {
	const rows: [number, number][] = [];
	for (let r = 3; r <= MAX[subject]; r++) { const v = m.get(r); if (v === undefined) return null; rows.push([r, v]); }
	for (let i = 1; i < rows.length; i++) if (rows[i][1] < rows[i - 1][1]) return null;
	if (rows[0][1] !== 80 && rows[0][1] > 85) return null;
	return rows;
}

const result: Record<string, Partial<Record<Subject, [number, number][]>>> = {};
const report: string[] = [];
for (const subjectDir of ['english', 'maths']) {
	for (const year of readdirSync(`${TEXT}/${subjectDir}`)) {
		const dir = `${TEXT}/${subjectDir}/${year}`;
		for (const f of readdirSync(dir).filter((f) => /scal/i.test(f))) {
			const tables = parse(readFileSync(`${dir}/${f}`, 'utf8'));
			for (const [subject, m] of Object.entries(tables) as [Subject, Map<number, number>][]) {
				const rows = valid(subject, m);
				if (rows) { (result[year] ??= {})[subject] = rows; }
				else report.push(`skipped ${year} ${subject} (${f}): ${m.size} pairs, incomplete or not monotonic`);
			}
		}
	}
}
for (const y of Object.keys(result).sort()) report.push(`${y}: ${Object.keys(result[y]).sort().join(', ')}`);
if (!existsSync(dirname(OUT))) throw new Error('run scripts/sats/ingest.ts first');
writeFileSync(OUT, JSON.stringify(result));
console.log(report.join('\n'));
