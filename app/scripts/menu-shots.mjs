// Screenshot the Moorebrains hub and the Spelling Maze menu: node scripts/menu-shots.mjs [outDir]
import { chromium } from 'playwright';
const out = process.argv[2] ?? '/tmp', BASE = process.env.LAB_BASE ?? 'http://localhost:5173';
const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => { localStorage.setItem('muted', '1'); if ('speechSynthesis' in window) speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(new Event('end')), 50); });
p.on('pageerror', (e) => console.error('page error:', e.message));
for (const [name, path] of [['hub', '/'], ['maze', '/maze']]) {
	await p.goto(BASE + path, { waitUntil: 'networkidle' });
	await p.waitForTimeout(3000);
	await p.screenshot({ path: `${out}/menu-${name}.png` });
}
await b.close();
