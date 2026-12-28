// Fine garment detail, all shared & cached:
//  • baked wrinkle/seam normal + crease-AO maps per garment layout (UV-specific, repeat 1)
//  • tiling surface textures (colour-variation "grain" + normal) per material type
//  • small hardware: buttons with thread, rivets, zips, stitching, labels, eyelets, lace bows, tread
import * as THREE from 'three';
import { V, canvasTex, mesh, metal, plastic, rand } from './kit.ts';

export type Layout = 'torso' | 'sleeveShort' | 'sleeveLong' | 'leg' | 'legShort' | 'pelvis' | 'drape';

type P = CanvasRenderingContext2D;
const SIZE: Record<Layout, [number, number]> = {
	torso: [1024, 512], sleeveShort: [512, 256], sleeveLong: [512, 512], leg: [512, 1024], legShort: [512, 512], pelvis: [1024, 256], drape: [1024, 512]
};

// ---------------------------------------------------------------- height-field painting
function fold(x: P, pts: [number, number][], w: number, depth = 1, blur = 0) {
	x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
	x.filter = `blur(${blur || w * 0.45}px)`;
	const line = (dy: number, col: string, lw: number) => {
		x.strokeStyle = col; x.lineWidth = lw; x.beginPath();
		pts.forEach(([a, b], i) => (i ? x.lineTo(a, b + dy) : x.moveTo(a, b + dy)));
		x.stroke();
	};
	const a = Math.min(1, 0.55 * depth);
	line(w * 0.55, `rgba(0,0,0,${a})`, w * 0.8);
	line(0, `rgba(255,255,255,${a})`, w);
	x.restore();
}
function seamLine(x: P, x0: number, y0: number, x1: number, y1: number, double = true) {
	x.save(); x.lineCap = 'butt';
	x.filter = 'blur(1px)'; x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = 4;
	x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
	x.filter = 'none'; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.2; x.setLineDash([6, 4]);
	const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1;
	for (const o of double ? [-7, 7] : [7]) { x.beginPath(); x.moveTo(x0 + (nx / l) * o, y0 + (ny / l) * o); x.lineTo(x1 + (nx / l) * o, y1 + (ny / l) * o); x.stroke(); }
	x.restore();
}
const hemStitch = (x: P, W: number, y: number) => seamLine(x, -10, y, W + 10, y, true);
function bunch(x: P, W: number, y0: number, y1: number, n: number, r: () => number, w = 12, depth = 0.8, x0 = 0, x1 = W) {
	for (let i = 0; i < n; i++) {
		const cx = x0 + r() * (x1 - x0), cy = y0 + r() * (y1 - y0), len = 60 + r() * 140, bend = (r() - 0.5) * 24;
		fold(x, [[cx - len / 2, cy + bend * 0.3], [cx, cy - bend], [cx + len / 2, cy + bend * 0.2]], w * (0.6 + r() * 0.6), depth * (0.5 + r() * 0.6));
	}
}

function paint(layout: Layout, x: P, W: number, H: number) {
	const r = rand(7 + layout.length * 13);
	x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, W, H);
	switch (layout) {
		case 'torso': { // u: 0 back, .25 side, .5 front, .75 side · canvas y = 0 is the neckline
			for (const sx of [W * 0.25, W * 0.75]) seamLine(x, sx, -5, sx, H + 5, false);
			hemStitch(x, W, H - 22); hemStitch(x, W, 16);
			for (const [ax, dir] of [[W * 0.31, 1], [W * 0.69, -1], [W * 0.19, -1], [W * 0.81, 1]] as const)
				for (let k = 0; k < 3; k++) fold(x, [[ax + dir * k * 10, 50 + k * 26], [ax + dir * (40 + k * 22), 170 + k * 30], [ax + dir * (70 + k * 30), 290 + k * 30]], 14 - k * 3, 0.9 - k * 0.2);
			bunch(x, W, H * 0.7, H * 0.93, 22, r, 11, 0.55);
			bunch(x, W, H * 0.18, H * 0.4, 6, r, 18, 0.35);
			break;
		}
		case 'sleeveShort': { // v: 0 shoulder (canvas bottom) → 1 hem (top)
			seamLine(x, 3, -5, 3, H + 5, false); seamLine(x, W - 3, -5, W - 3, H + 5, false);
			hemStitch(x, W, 18);
			for (let k = 0; k < 5; k++) fold(x, [[W * (0.05 + r() * 0.2), H * (0.3 + r() * 0.5)], [W * (0.25 + r() * 0.2), H * (0.2 + r() * 0.5)]], 12, 0.7);
			for (let k = 0; k < 5; k++) fold(x, [[W * (0.95 - r() * 0.2), H * (0.3 + r() * 0.5)], [W * (0.75 - r() * 0.2), H * (0.2 + r() * 0.5)]], 12, 0.7);
			break;
		}
		case 'sleeveLong': {
			seamLine(x, 3, -5, 3, H + 5, false); seamLine(x, W - 3, -5, W - 3, H + 5, false);
			for (let k = 0; k < 5; k++) { const y = H * (0.42 + k * 0.04); fold(x, [[W * 0.32, y + 10], [W * 0.5, y - 6], [W * 0.68, y + 10]], 12 - k, 1 - k * 0.12); }
			for (let k = 0; k < 3; k++) { const y = H * (0.45 + k * 0.05); fold(x, [[W * -0.05, y], [W * 0.12, y + 8]], 10, 0.6); fold(x, [[W * 0.88, y + 8], [W * 1.05, y]], 10, 0.6); }
			bunch(x, W, H * 0.04, H * 0.2, 12, r, 10, 0.8);
			bunch(x, W, H * 0.75, H * 0.95, 5, r, 14, 0.5);
			break;
		}
		case 'leg': case 'legShort': { // v: 0 hip (canvas bottom) → 1 ankle / hem (top)
			for (const sx of [W * 0.25, W * 0.75]) seamLine(x, sx, -5, sx, H + 5, true);
			hemStitch(x, W, 14);
			if (layout === 'leg') {
				for (let k = 0; k < 5; k++) { const y = H * (0.44 + k * 0.025 + r() * 0.01); fold(x, [[W * 0.34, y + 6], [W * 0.5, y - 5], [W * 0.66, y + 8]], 14 - k, 0.75); }
				for (let k = 0; k < 4; k++) { const y = H * (0.46 + k * 0.03); fold(x, [[W * -0.04, y + 6], [W * 0.15, y - 4]], 12, 1); fold(x, [[W * 0.85, y - 4], [W * 1.04, y + 6]], 12, 1); }
				bunch(x, W, H * 0.03, H * 0.14, 14, r, 14, 0.9);
			}
			// whiskers fanning from the crotch/hip crease at the top front
			for (let k = 0; k < 6; k++) { const y = H * (layout === 'leg' ? 0.9 : 0.8) + k * 9 + r() * 4; fold(x, [[W * (0.36 + r() * 0.05), y + 14], [W * (0.5 + r() * 0.06), y], [W * (0.6 + r() * 0.06), y - 10]], 7, 0.7); }
			for (let k = 0; k < 4; k++) { const y = H * (layout === 'leg' ? 0.86 + k * 0.025 : 0.6 + k * 0.07); fold(x, [[W * (0.36 + k * 0.03), y], [W * (0.52 + k * 0.03), y - 22]], 10, 0.6); }
			break;
		}
		case 'pelvis': {
			for (const sx of [W * 0.25, W * 0.75]) seamLine(x, sx, -5, sx, H + 5, true);
			seamLine(x, W * 0.5, -5, W * 0.5, H + 5, false); seamLine(x, 0, -5, 0, H + 5, false);
			bunch(x, W, H * 0.1, H * 0.6, 12, r, 12, 0.5);
			break;
		}
		case 'drape': { // skirts: v = 1 at the waist (canvas top), gathers fading toward the hem
			for (let i = 0; i < 46; i++) {
				const cx = (i / 46) * W + (r() - 0.5) * 10, len = H * (0.35 + r() * 0.55);
				x.save(); x.filter = 'blur(5px)';
				const gr = x.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
				x.fillStyle = gr; x.fillRect(cx - 5, 0, 10, len);
				const gd = x.createLinearGradient(0, 0, 0, len * 0.9); gd.addColorStop(0, 'rgba(0,0,0,.6)'); gd.addColorStop(1, 'rgba(0,0,0,0)');
				x.fillStyle = gd; x.fillRect(cx + 7, 0, 6, len * 0.9); x.restore();
			}
			hemStitch(x, W, H - 16); hemStitch(x, W, 10);
			break;
		}
	}
}

// ---------------------------------------------------------------- normal/AO bake
function bake(W: number, H: number, height: Float32Array, k: number, wrapY = false) {
	const nImg = new ImageData(W, H);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
		const i = py * W + px;
		const l = height[py * W + ((px - 1 + W) % W)], rr = height[py * W + ((px + 1) % W)];
		const yu = wrapY ? (py - 1 + H) % H : Math.max(0, py - 1), yd = wrapY ? (py + 1) % H : Math.min(H - 1, py + 1);
		const dx = (rr - l) * k, dy = (height[yu * W + px] - height[yd * W + px]) * k;
		const inv = 1 / Math.hypot(dx, dy, 1);
		nImg.data[i * 4] = (-dx * inv * 0.5 + 0.5) * 255; nImg.data[i * 4 + 1] = (-dy * inv * 0.5 + 0.5) * 255; nImg.data[i * 4 + 2] = (inv * 0.5 + 0.5) * 255; nImg.data[i * 4 + 3] = 255;
	}
	return nImg;
}
const toTex = (img: ImageData, srgb = false, wrapT = THREE.ClampToEdgeWrapping as THREE.Wrapping) => {
	const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d')!.putImageData(img, 0, 0);
	const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = wrapT; t.anisotropy = 8;
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	return t;
};
/** layout pixels per grain tile: the same physical weave size on every garment (~1700 layout px per metre) */
const tileOf = (g: Grain) => 1024 / grain(g).repeat;
const cache = new Map<string, { normal: THREE.Texture; ao: THREE.Texture }>();
/** baked wrinkles + seams + the grain's surface relief, for one garment layout */
export function detailMaps(layout: Layout, g: Grain) {
	const key = layout + ':' + g;
	const hit = cache.get(key); if (hit) return hit;
	const [W, H] = SIZE[layout];
	const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
	const x = cv.getContext('2d', { willReadFrequently: true })!;
	paint(layout, x, W, H);
	const src = x.getImageData(0, 0, W, H).data;
	const gr = grain(g), T = tileOf(g), S = 256, gs = S / T, amp = GRAIN_AMP[g] ?? 0.7;
	const h = new Float32Array(W * H);
	for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
		// bilinear sample of the grain height tile
		const fx = px * gs, fy = py * gs, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
		const q = (a: number, b: number) => gr.height[((b % S) + S) % S * S + ((a % S) + S) % S];
		const v = (q(x0, y0) * (1 - tx) + q(x0 + 1, y0) * tx) * (1 - ty) + (q(x0, y0 + 1) * (1 - tx) + q(x0 + 1, y0 + 1) * tx) * ty;
		h[py * W + px] = src[(py * W + px) * 4] + (v - 128) * amp;
	}
	const aImg = new ImageData(W, H);
	for (let i = 0; i < W * H; i++) { const ao = Math.max(0, Math.min(255, 255 - Math.max(0, 128 - src[i * 4]) * 1.1)); aImg.data[i * 4] = aImg.data[i * 4 + 1] = aImg.data[i * 4 + 2] = ao; aImg.data[i * 4 + 3] = 255; }
	const res = { normal: toTex(bake(W, H, h, 0.05)), ao: toTex(aImg) };
	cache.set(key, res);
	return res;
}
const GRAIN_AMP: Partial<Record<Grain, number>> = { rib: 1.4, knit: 1.4, cord: 1.2, denim: 1.0, heather: 0.8, jersey: 0.8, satin: 0.3, sequin: 0.9, mesh: 1.0, tulle: 0.5 };

// ---------------------------------------------------------------- tiling surface textures (white-based, multiply the garment colour)
export type Grain = 'rib' | 'jersey' | 'heather' | 'knit' | 'denim' | 'satin' | 'canvas' | 'cord' | 'leather' | 'suede' | 'mesh' | 'brushed' | 'sequin' | 'tulle' | 'twill';
const grainCache = new Map<Grain, { map: THREE.Texture; normal: THREE.Texture; rough?: THREE.Texture; repeat: number; height: Float32Array }>();
/** colour-variation map (near-white, tiling) + matching normal map */
export function grain(kind: Grain) {
	const hit = grainCache.get(kind); if (hit) return hit;
	const S = 256, r = rand(kind.length * 31 + 5);
	const col = new ImageData(S, S), h = new Float32Array(S * S);
	let rough: ImageData | undefined;
	const set = (i: number, v: number, tint: [number, number, number] = [1, 1, 1]) => { col.data[i * 4] = v * tint[0]; col.data[i * 4 + 1] = v * tint[1]; col.data[i * 4 + 2] = v * tint[2]; col.data[i * 4 + 3] = 255; };
	// low-frequency mottling, shared helper
	const lf = new Float32Array(S * S);
	{ const n = 6, g = Array.from({ length: n * n }, () => r()); for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const fx = (xx / S) * n, fy = (y / S) * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0; const q = (a: number, b: number) => g[((b + n) % n) * n + ((a + n) % n)]; const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); lf[y * S + xx] = (q(x0, y0) * (1 - sx) + q(x0 + 1, y0) * sx) * (1 - sy) + (q(x0, y0 + 1) * (1 - sx) + q(x0 + 1, y0 + 1) * sx) * sy; } }
	let repeat = 10;
	for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
		const i = y * S + xx, n = r(), m = lf[i];
		let v = 255, hh = 128;
		switch (kind) {
			case 'rib': { const w = Math.cos(((xx % 10) / 10) * Math.PI * 2); v = 222 + w * 26 + n * 8; hh = 128 + w * 70 + n * 6; repeat = 10; break; }
			case 'jersey': v = 238 + (xx % 3 === 0 ? -8 : 4) + n * 12 + m * 10; hh = 128 + Math.sin(xx * 2.1) * 10 + n * 6; repeat = 14; break;
			case 'heather': { const fleck = n > 0.93 ? 1 : n < 0.06 ? -1 : 0; v = 222 + m * 22 + fleck * 32 + (r() - 0.5) * 14; hh = 128 + (r() - 0.5) * 30 + m * 20; repeat = 9; break; }
			case 'knit': { const cx = xx % 16, cy = y % 14, hv = cx < 8 ? cx : 16 - cx; const lobe = Math.sin((Math.PI * cx) / 16) * (0.55 + 0.45 * Math.sin((2 * Math.PI * (cy + hv)) / 14)); v = 205 + lobe * 50 + n * 10; hh = 100 + lobe * 70; repeat = 7; break; }
			case 'denim': { const tw = (((xx - y) >> 1) & 3) < 2; v = (tw ? 236 : 200) + n * 18 + m * 25 + (r() > 0.985 ? 35 : 0); hh = (tw ? 150 : 106) + n * 10; repeat = 12; break; }
			case 'twill': { const tw = (((xx + y) >> 1) & 3) < 2; v = (tw ? 240 : 214) + n * 10; hh = tw ? 145 : 111; repeat = 12; break; }
			case 'satin': v = 245 + Math.sin(y * 0.6 + n) * 4 + m * 8; hh = 128 + Math.sin(y * 1.3) * 6; repeat = 8; break;
			case 'canvas': { const c = (((xx >> 1) & 1) ^ ((y >> 1) & 1)) ? 1 : 0; v = 222 + c * 22 + n * 12 + m * 12; hh = 110 + c * 36; repeat = 12; break; }
			case 'cord': { const w = Math.cos(((xx % 8) / 8) * Math.PI * 2); v = 210 + w * 30 + n * 8; hh = 128 + w * 60; repeat = 8; break; }
			case 'leather': { const cell = Math.sin(xx * 0.9 + Math.sin(y * 0.7) * 2) * Math.sin(y * 0.8 + Math.sin(xx * 0.6) * 2); v = 228 + m * 25 + cell * 8 + n * 6; hh = 128 + cell * 30 + n * 10; repeat = 6; break; }
			case 'suede': v = 215 + m * 30 + n * 22; hh = 128 + n * 26; repeat = 10; break;
			case 'mesh': { const d = ((xx % 10) - 5) ** 2 + ((y % 10) - 5) ** 2; const hole = d < 9; v = hole ? 150 : 245 - n * 8; hh = hole ? 60 : 150; repeat = 10; break; }
			case 'brushed': { const s = Math.sin(y * 3.1 + n * 0.5) * 0.5 + 0.5; const scratch = r() > 0.997; v = 225 + s * 18 + m * 12 - (scratch ? 50 : 0); hh = 128 + s * 12 - (scratch ? 30 : 0); repeat = 4; break; }
			case 'sequin': { const cx = xx % 12, cy = (y + ((xx / 12) | 0) % 2 * 6) % 12; const d = (cx - 6) ** 2 + (cy - 6) ** 2; const inside = d < 28; v = inside ? 215 + r() * 40 - d * 0.6 : 175; hh = inside ? 150 + (6 - cx) * 6 : 90; repeat = 9; break; }
			case 'tulle': { const a = (xx + (y % 12 < 6 ? 0 : 3)) % 6, b = y % 6; const thread = a < 1 || b < 1; v = thread ? 255 : 230; hh = thread ? 160 : 120; repeat = 16; break; }
		}
		set(i, Math.max(0, Math.min(255, v)));
		h[i] = hh;
	}
	if (kind === 'brushed') {
		rough = new ImageData(S, S); const rr = rand(4);
		for (let i = 0; i < S * S; i++) { const y = (i / S) | 0; const v = 120 + Math.sin(y * 3.1) * 25 + (rr() > 0.996 ? 110 : 0) + rr() * 15; rough.data[i * 4] = rough.data[i * 4 + 1] = rough.data[i * 4 + 2] = Math.min(255, v); rough.data[i * 4 + 3] = 255; }
	}
	const map = toTex(col, true, THREE.RepeatWrapping), normal = toTex(bake(S, S, h, 0.035, true), false, THREE.RepeatWrapping);
	map.repeat.set(repeat, repeat); normal.repeat.set(repeat, repeat);
	const res = { map, normal, rough: rough ? toTex(rough, false, THREE.RepeatWrapping) : undefined, repeat, height: h };
	if (res.rough) res.rough.repeat.set(repeat, repeat);
	grainCache.set(kind, res);
	return res;
}
/**
 * A copy of a garment material with a baked layout (wrinkles, seams, crease AO, weave relief) and a surface grain.
 * The grain's colour variation is multiplied in the shader, so it also shows through printed maps.
 */
export function detailed<T extends THREE.Material>(mat: T, layout: Layout | null, g: Grain = 'twill', strength = 1): T {
	const m = mat.clone() as T & THREE.MeshPhysicalMaterial;
	const gr = grain(g);
	const scale = new THREE.Vector2(1, 1);
	if (layout) {
		const d = detailMaps(layout, g);
		m.normalMap = d.normal; m.aoMap = d.ao; m.aoMapIntensity = 0.85;
		const [W, H] = SIZE[layout], T = tileOf(g); scale.set(W / T, H / T);
	} else m.normalMap = gr.normal;
	m.normalScale = new THREE.Vector2(strength, strength);
	m.onBeforeCompile = (sh) => {
		sh.uniforms.grainMap = { value: gr.map };
		sh.uniforms.grainScale = { value: scale };
		sh.fragmentShader = sh.fragmentShader
			.replace('#include <common>', '#include <common>\nuniform sampler2D grainMap;\nuniform vec2 grainScale;')
			.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= texture2D( grainMap, vNormalMapUv * grainScale ).rgb;');
	};
	m.customProgramCacheKey = () => 'grain';
	if (g === 'heather' || g === 'knit' || g === 'suede' || g === 'rib') { m.sheen = 1; m.sheenRoughness = 0.85; }
	if (g === 'satin') { m.roughness = 0.32; m.sheen = 1; m.sheenRoughness = 0.25; m.clearcoat = 0.15; }
	if (g === 'leather') { m.roughness = 0.5; m.clearcoat = 0.5; m.clearcoatRoughness = 0.45; }
	if (g === 'brushed') { m.roughnessMap = gr.rough ?? null; m.roughness = Math.max(m.roughness, 0.5); m.metalness = 1; }
	if (g === 'sequin') { m.metalness = 0.35; m.roughness = 0.25; m.clearcoat = 1; m.iridescence = 0.35; }
	m.needsUpdate = true;
	return m;
}
/** grain-only material tweak for rigid parts (pockets, cuffs, shoes): sets map (if empty) + tiling normal */
export function grained<T extends THREE.Material>(mat: T, g: Grain, strength = 0.8): T { return detailed(mat, null, g, strength); }

// ---------------------------------------------------------------- hardware
const dark = new THREE.MeshStandardMaterial({ color: '#1a1412', roughness: 0.9 });
/** a sewing button facing +z: dished face, raised rim, four holes and cross-stitched thread */
export function button(r: number, mat: THREE.Material, thread = '#f2ede2') {
	const g = new THREE.Group();
	const prof = [[0, 0.25], [0.55, 0.18], [0.82, 0.42], [1, 0.38], [1.02, 0], [0, 0]].map(([a, b]) => new THREE.Vector2(a * r, b * r));
	const lathe = new THREE.LatheGeometry(prof, 24); lathe.rotateX(Math.PI / 2);
	mesh(lathe, mat, g);
	const tm = new THREE.MeshStandardMaterial({ color: thread, roughness: 0.9 });
	for (const [hx, hy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) mesh(new THREE.CircleGeometry(r * 0.13, 10), dark, g, [hx * r * 0.28, hy * r * 0.28, r * 0.2], false);
	for (const s of [1, -1]) { const t = mesh(new THREE.BoxGeometry(r * 0.95, r * 0.11, r * 0.1), tm, g, [0, 0, r * 0.24], false); t.rotation.z = (s * Math.PI) / 4; }
	return g;
}
export function rivet(r: number, colour = '#c98a3a') {
	const g = new THREE.Group();
	const dome = mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal(colour, 0.32), g); dome.rotation.x = Math.PI / 2; dome.scale.set(1, 1, 0.5);
	return g;
}
export const eyelet = (r: number, colour = '#c8ccd2') => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.38, 8, 18), metal(colour, 0.3)); m.castShadow = false; return m; };

const stitchCache = new Map<string, THREE.Texture>();
/** dashed thread for tubes (TubeGeometry: u runs along the tube) */
export function stitchMat(colour: string, dashes: number) {
	let base = stitchCache.get(colour);
	if (!base) { base = canvasTex(64, 8, (x) => { x.clearRect(0, 0, 64, 8); x.fillStyle = colour; x.fillRect(6, 0, 40, 8); }); stitchCache.set(colour, base); }
	const t = base.clone(); t.repeat.set(dashes, 1); t.needsUpdate = true;
	return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.85 });
}
/** a stitched line through bind-pose world points, rigid on `bone` (dashPerM 0 = a solid cord) */
export function stitchLine(bone: THREE.Object3D, pts: THREE.Vector3[], colour: string, r = 0.0009, dashPerM = 230, closed = false) {
	const c = new THREE.CatmullRomCurve3(pts, closed);
	const geo = new THREE.TubeGeometry(c, Math.max(12, pts.length * 8), r, 4, closed);
	const m = rigidOn(bone, geo, dashPerM > 0 ? stitchMat(colour, Math.max(2, Math.round(c.getLength() * dashPerM))) : new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.35, metalness: 0.5, sheen: 1 }));
	m.castShadow = false;
	return m;
}
/** rigid geometry given in bind-pose world space, attached to a bone */
export function rigidOn(bone: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) {
	bone.updateMatrixWorld(true);
	geo.applyMatrix4(new THREE.Matrix4().copy(bone.matrixWorld).invert());
	const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; bone.add(m); return m;
}
/** place an object (built facing +z) on a bone at a bind-pose world point, facing `normal` */
export function placeOn(bone: THREE.Object3D, o: THREE.Object3D, at: THREE.Vector3, normal: THREE.Vector3) {
	bone.updateMatrixWorld(true);
	o.position.copy(bone.worldToLocal(at.clone()));
	o.quaternion.setFromUnitVectors(V(0, 0, 1), normal.clone().normalize());
	bone.add(o); o.traverse((c) => { c.castShadow = true; c.receiveShadow = true; });
	return o;
}

/** zip tape with interlocking teeth for flat zip tubes built with up = +z (u = 0 faces out, v along) */
const zipCache = new Map<string, THREE.Texture>();
export function zipMat(tape: string, teeth = '#cfd3d8', count = 60) {
	const k = tape + teeth;
	let t = zipCache.get(k);
	if (!t) {
		t = canvasTex(64, 32, (x) => {
			x.fillStyle = tape; x.fillRect(0, 0, 64, 32);
			x.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 64; i += 3) x.fillRect(i, 0, 1, 32);
			// teeth straddle u = 0 (wrapping), alternating left/right
			x.fillStyle = teeth;
			x.fillRect(56, 2, 8, 12); x.fillRect(0, 2, 4, 12); x.fillRect(60, 18, 4, 12); x.fillRect(0, 18, 8, 12);
			x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(56, 13, 8, 2); x.fillRect(0, 13, 4, 2); x.fillRect(60, 29, 4, 2); x.fillRect(0, 29, 8, 2);
			x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(56, 3, 8, 2); x.fillRect(0, 3, 4, 2); x.fillRect(60, 19, 4, 2); x.fillRect(0, 19, 8, 2);
			x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(10, 0, 1, 32); x.fillRect(53, 0, 1, 32);
		});
		zipCache.set(k, t);
	}
	const tt = t.clone(); tt.repeat.set(1, count); tt.needsUpdate = true;
	return new THREE.MeshPhysicalMaterial({ map: tt, roughness: 0.4, metalness: 0.4, clearcoat: 0.4 });
}
export function zipPull(colour = '#d9dde2') {
	const g = new THREE.Group();
	const m = metal(colour, 0.25);
	mesh(new THREE.BoxGeometry(0.011, 0.015, 0.005), m, g);
	const tab = new THREE.Group(); tab.position.set(0, -0.005, 0.004); g.add(tab);
	const shp = new THREE.Shape(); shp.moveTo(-0.0042, 0); shp.lineTo(0.0042, 0); shp.lineTo(0.0055, -0.02); shp.absarc(0, -0.02, 0.0055, 0, Math.PI, true); shp.closePath();
	const hole = new THREE.Path(); hole.absellipse(0, -0.015, 0.002, 0.0038, 0, Math.PI * 2, false, 0); shp.holes.push(hole);
	mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.0015, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 1 }), m, tab);
	tab.rotation.x = 0.25;
	return g;
}
/** a little woven label / patch with text, facing +z */
const labelCache = new Map<string, THREE.Texture>();
export function label(text: string, bg: string, fg: string, w = 0.03, h = 0.014, depth = 0.0015) {
	const key = text + bg + fg + w + h;
	let t = labelCache.get(key);
	if (!t) {
		t = canvasTex(256, Math.round(256 * (h / w)), (x, W, H) => {
			x.fillStyle = bg; x.fillRect(0, 0, W, H);
			for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 1); }
			x.strokeStyle = 'rgba(255,255,255,.6)'; x.setLineDash([8, 6]); x.lineWidth = 4; x.strokeRect(9, 9, W - 18, H - 18);
			x.fillStyle = fg; x.font = `bold ${Math.round(H * 0.5)}px Fredoka, Arial Black, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 2);
		});
		labelCache.set(key, t);
	}
	const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.75, sheen: 0.5 });
	const side = new THREE.MeshPhysicalMaterial({ color: bg, roughness: 0.75 });
	return new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), [side, side, side, side, mat, side]);
}
/** a shoelace bow: two loops and two dangling ends with aglets (local, bow lies in xz, up = +y) */
export function laceBow(mat: THREE.Material, s = 1) {
	const g = new THREE.Group();
	for (const side of [1, -1]) {
		const loop = new THREE.CatmullRomCurve3([V(0, 0, 0), V(side * 0.006, 0.004, -0.004), V(side * 0.014, 0.004, 0.0), V(side * 0.012, 0.002, 0.006), V(side * 0.002, 0.0, 0.002)].map((p) => p.multiplyScalar(s)), true);
		mesh(new THREE.TubeGeometry(loop, 24, 0.0016 * s, 6, true), mat, g);
		const end = new THREE.CatmullRomCurve3([V(0, 0, 0.001), V(side * 0.004, -0.003, 0.008), V(side * 0.006, -0.008, 0.014)].map((p) => p.multiplyScalar(s)));
		mesh(new THREE.TubeGeometry(end, 10, 0.0015 * s, 6), mat, g);
		const tip = mesh(new THREE.CylinderGeometry(0.0017 * s, 0.0017 * s, 0.004 * s, 8), plastic('#e8e8e8', 0.3), g, V(side * 0.0063, -0.009, 0.0155).multiplyScalar(s));
		tip.rotation.x = 1.0;
	}
	mesh(new THREE.SphereGeometry(0.0029 * s, 10, 8), mat, g);
	return g;
}
/** zigzag sole tread (colour + normal), for the underside of shoes */
let _tread: { map: THREE.Texture; normal: THREE.Texture } | null = null;
export function tread() {
	if (_tread) return _tread;
	const draw = (x: P, W: number, H: number, n: boolean) => {
		x.fillStyle = n ? 'rgb(128,128,255)' : '#fff'; x.fillRect(0, 0, W, H);
		x.strokeStyle = n ? 'rgb(70,70,225)' : 'rgba(0,0,0,.4)'; x.lineWidth = 8;
		for (let y = 10; y < H; y += 24) { x.beginPath(); for (let px = 0; px <= W; px += 16) x.lineTo(px, y + ((px / 16) % 2 ? 9 : 0)); x.stroke(); }
		x.fillStyle = n ? 'rgb(150,150,255)' : 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(W / 2, H * 0.8, 26, 0, 7); x.fill();
	};
	_tread = { map: canvasTex(128, 256, (x, W, H) => draw(x, W, H, false)), normal: canvasTex(128, 256, (x, W, H) => draw(x, W, H, true), [1, 1], false) };
	return _tread;
}
