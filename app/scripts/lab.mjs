// Screenshot the avatar lab. Usage:
//   node scripts/lab.mjs out.png '{"hair":"hair-bob"}' [anim] [yaw] [zoom] [focus] [player] [waitMs]
// Uses the dev server at LAB_BASE (default http://localhost:5173). Audio muted.
import { chromium } from 'playwright';
const [out = '/tmp/lab.png', look = '{}', anim = 'idle', yaw = '0', zoom = '1', focus = '0.62', player = 'pip', wait = '1800'] = process.argv.slice(2);
const BASE = process.env.LAB_BASE ?? 'http://localhost:5173';
const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 900 } });
await p.addInitScript(() => localStorage.setItem('muted', '1'));
p.on('pageerror', (e) => console.error('page error:', e.message));
p.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.error('console:', m.text()));
const qs = new URLSearchParams({ look, anim, yaw, zoom, focus, player });
await p.goto(`${BASE}/avatar/lab?${qs}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(Number(wait));
await p.screenshot({ path: out });
await b.close();
