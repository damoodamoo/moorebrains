// Contact sheet of avatar looks (clothes worker helper).
// Usage: node scripts/clothes-sheet.mjs out.png '[{"top":"top-tee"},…]' [anim] [yaw] [zoom] [focus] [player]
import { chromium } from 'playwright';
const [out = '/tmp/sheet.png', looks = '[{}]', anim = 'idle', yaw = '0.4', zoom = '1', focus = '0.55', player = 'pip'] = process.argv.slice(2);
const list = JSON.parse(looks);
const BASE = process.env.LAB_BASE ?? 'http://localhost:5173';
const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 420, height: 560 } });
await p.addInitScript(() => localStorage.setItem('muted', '1'));
p.on('pageerror', (e) => console.error('page error:', e.message));
const shots = [];
for (const look of list) {
	const l = { ...look }; const pl = l._player ?? player; const an = l._anim ?? anim; const yw = l._yaw ?? yaw; delete l._player; delete l._anim; delete l._yaw;
	const qs = new URLSearchParams({ look: JSON.stringify(l), anim: an, yaw: String(yw), zoom, focus, player: pl });
	await p.goto(`${BASE}/avatar/lab?${qs}`, { waitUntil: 'networkidle' });
	await p.waitForTimeout(an === 'idle' ? 1500 : 2300);
	shots.push({ img: (await p.screenshot()).toString('base64'), label: Object.values(l).join(' ') });
}
const cols = Math.min(4, shots.length);
const s = await b.newPage({ viewport: { width: cols * 420, height: Math.ceil(shots.length / cols) * 560 } });
await s.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},420px);background:#111">${shots.map((x) => `<div style="position:relative"><img src="data:image/png;base64,${x.img}" style="display:block"><span style="position:absolute;top:6px;left:8px;color:#fff;font:14px sans-serif;background:#0008;padding:2px 6px">${x.label}</span></div>`).join('')}</body>`);
await s.screenshot({ path: out, fullPage: true });
await b.close();
