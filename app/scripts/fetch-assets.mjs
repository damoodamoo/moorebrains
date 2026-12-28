// Downloads the CC0 Poly Haven assets listed in src/lib/three/manifest.json and
// optimises them into static/assets/ (meshopt geometry + WebP textures).
// Re-runnable: anything already in static/assets is skipped.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const M = JSON.parse(readFileSync('src/lib/three/manifest.json', 'utf8'));
const CACHE = '.asset-cache', OUT = 'static/assets';
const api = async (id) => (await fetch(`https://api.polyhaven.com/files/${id}`)).json();

async function download(url, path) {
	if (existsSync(path)) return;
	mkdirSync(dirname(path), { recursive: true });
	for (let t = 0; t < 4; t++) {
		try {
			const r = await fetch(url);
			if (!r.ok) throw new Error(`${r.status} ${url}`);
			writeFileSync(path, Buffer.from(await r.arrayBuffer()));
			return;
		} catch (e) { if (t === 3) throw e; await new Promise((s) => setTimeout(s, 1000 * (t + 1))); }
	}
}

async function model(id) {
	const out = `${OUT}/models/${id}.glb`;
	if (existsSync(out)) return;
	const f = (await api(id)).gltf?.['1k']?.gltf;
	if (!f) throw new Error(`no 1k gltf for ${id}`);
	const dir = `${CACHE}/models/${id}`;
	const src = join(dir, `${id}.gltf`);
	await download(f.url, src);
	await Promise.all(Object.entries(f.include).map(([rel, v]) => download(v.url, join(dir, rel))));
	mkdirSync(`${OUT}/models`, { recursive: true });
	execFileSync('npx', ['gltf-transform', 'optimize', src, out, '--compress', 'meshopt', '--texture-compress', 'webp',
		'--texture-size', '1024', '--simplify-error', '0.0008', '--palette', 'false'], { stdio: 'ignore' });
	console.log(`  model ${id}  ${(statSync(out).size / 1e6).toFixed(1)} MB`);
}

async function texture(id) {
	const d = `${OUT}/tex/${id}`;
	if (existsSync(`${d}/diff.jpg`)) return;
	const f = await api(id);
	const pick = (...keys) => keys.map((k) => f[k]?.['1k']?.jpg?.url).find(Boolean);
	await download(pick('Diffuse'), `${d}/diff.jpg`);
	await download(pick('nor_gl'), `${d}/nor.jpg`);
	const arm = pick('arm');
	if (arm) await download(arm, `${d}/arm.jpg`);
	else await download(pick('Rough'), `${d}/rough.jpg`);
	console.log(`  texture ${id}`);
}

async function hdri(id) {
	const f = (await api(id)).hdri['1k'].hdr;
	await download(f.url, `${OUT}/hdri/${id}.hdr`);
}

async function pool(items, fn, n = 5) {
	const q = [...items], errs = [];
	await Promise.all(Array.from({ length: n }, async () => {
		while (q.length) { const it = q.shift(); try { await fn(it); } catch (e) { errs.push(`${it}: ${e.message}`); } }
	}));
	return errs;
}

const props = Object.values(M.props).flatMap(Object.keys);
const models = [...new Set([...props, ...M.decor])];
console.log(`Fetching ${models.length} models, ${M.textures.length} textures, ${M.hdris.length} HDRIs…`);
const errs = [
	...(await pool(M.hdris, hdri)),
	...(await pool(M.textures, texture)),
	...(await pool(models, model, 3))
];
if (errs.length) { console.error('Failed:\n' + errs.join('\n')); process.exit(1); }
console.log('Done.');
