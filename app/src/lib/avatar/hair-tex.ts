// Strand detail for hair: a colour-variation map and a matching normal map made of many fine
// fibres running along the strand (texture y = along the clump, x = across it).
import * as THREE from 'three';
import { rand } from './kit.ts';

const W = 256, H = 64;
let cache: { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } | null = null;

/** height profile across the clump: many fibres of widely varying width/brightness, with the
 *  odd light or dark streak and broad sub-lock banding (dark-to-light between neighbouring locks) */
function profile() {
	const r = rand(4242);
	const h = new Float32Array(W), c = new Float32Array(W), streak = new Float32Array(W);
	let x = 0;
	while (x < W) {
		// mostly fine fibres, some medium, the occasional thick one
		const q = r(), w = q < 0.55 ? 1 + Math.floor(r() * 2) : q < 0.9 ? 3 + Math.floor(r() * 3) : 6 + Math.floor(r() * 3);
		const bright = 0.8 + r() * 0.2, dep = 0.25 + r() * 0.75;
		const st = r() < 0.07 ? 0.22 + r() * 0.12 : r() < 0.06 ? -0.2 : 0; // sun-lightened / darker streaks
		for (let i = 0; i < w && x + i < W; i++) {
			const t = (i + 0.5) / w;
			h[x + i] = Math.sin(t * Math.PI) * dep;
			c[x + i] = bright * (0.85 + 0.15 * Math.sin(t * Math.PI));
			streak[x + i] = st;
		}
		x += w;
		if (r() < 0.14) { const g = 1 + Math.floor(r() * 2); for (let i = 0; i < g && x < W; i++, x++) { h[x] = 0; c[x] = 0.66; streak[x] = 0; } } // dark gaps between fibre bundles
	}
	// broad clump banding (sub-locks), irregular widths so neighbouring locks differ in value
	for (let i = 0; i < W; i++) c[i] *= 0.86 + 0.08 * Math.sin((i / W) * Math.PI * 6 + 1.3) + 0.06 * Math.sin((i / W) * Math.PI * 10 + 0.4);
	return { h, c, streak };
}

export function strandTextures() {
	if (cache) return cache;
	const { h, c, streak } = profile();
	const r = rand(99);
	const mk = (fill: (img: ImageData) => void, srgb: boolean) => {
		const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
		const g = cv.getContext('2d')!; const img = g.createImageData(W, H); fill(img); g.putImageData(img, 0, 0);
		const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		t.repeat.set(3, 1);
		return t;
	};
	// slow variation along the strand so fibres aren't perfectly straight-lit; streaks fade in and out
	const along = Array.from({ length: H }, () => 0.94 + r() * 0.06);
	const ph = Array.from({ length: W }, () => r() * Math.PI * 2);
	const map = mk((img) => {
		for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
			const fade = 0.55 + 0.45 * Math.sin((y / H) * Math.PI * 2 + ph[x]);
			const v = Math.min(1, c[x] * along[y] * (1 + streak[x] * fade)) * 255;
			// lighter streaks lean slightly warm (sun-kissed), darker ones slightly cool
			const k = (y * W + x) * 4, wv = streak[x] * fade;
			img.data[k] = Math.min(255, v * (1 + wv * 0.08)); img.data[k + 1] = v; img.data[k + 2] = Math.min(255, v * (1 - wv * 0.1)); img.data[k + 3] = 255;
		}
	}, true);
	const normal = mk((img) => {
		for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
			const d = (h[(x + 1) % W] - h[(x + W - 1) % W]) * 0.9; // slope across the fibres
			// fibres vary across u; tubes carry the strand direction as their tangent, so the
			// across-strand slope goes in the bitangent (green) channel
			const k = (y * W + x) * 4;
			img.data[k] = 128; img.data[k + 1] = Math.max(0, Math.min(255, 128 + d * 127)); img.data[k + 2] = 245; img.data[k + 3] = 255;
		}
	}, false);
	cache = { map, normal };
	return cache;
}

/** Glossy stylised hair: strand maps + vertex colours + strong anisotropic highlight across the strands. */
export function hairMaterial() {
	const { map, normal } = strandTextures();
	return new THREE.MeshPhysicalMaterial({
		color: '#ffffff', vertexColors: true, map, normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.45),
		roughness: 0.46, anisotropy: 0.8, anisotropyRotation: Math.PI / 2,
		sheen: 0.12, sheenRoughness: 0.4, sheenColor: new THREE.Color('#fff2e0').multiplyScalar(0.15),
		envMapIntensity: 0.35, side: THREE.DoubleSide
	});
}

// ------------------------------------------------------------------ hair ties

let fabric: { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } | null = null;
/** shared knit/weave for fabric scrunchies: fine interlocking stitches, greyscale (tinted by the material) */
function fabricTextures() {
	if (fabric) return fabric;
	const N = 128, r = rand(77);
	const hgt = new Float32Array(N * N);
	for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
		// a plain weave: alternating over/under threads in both directions, slightly irregular
		const u = (x / N) * 32, v = (y / N) * 32;
		const over = (Math.floor(u) + Math.floor(v)) % 2 === 0;
		const a = Math.sin((u % 1) * Math.PI), b = Math.sin((v % 1) * Math.PI);
		hgt[y * N + x] = (over ? 0.55 + 0.45 * b * a : 0.35 * a * b) + r() * 0.06;
	}
	const mk = (f: (k: number, x: number, y: number) => [number, number, number], srgb: boolean) => {
		const cv = document.createElement('canvas'); cv.width = cv.height = N;
		const g = cv.getContext('2d')!; const img = g.createImageData(N, N);
		for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; const [a, b, c] = f(y * N + x, x, y); img.data[k] = a; img.data[k + 1] = b; img.data[k + 2] = c; img.data[k + 3] = 255; }
		g.putImageData(img, 0, 0);
		const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		return t;
	};
	const H = (x: number, y: number) => hgt[((y + N) % N) * N + ((x + N) % N)];
	const map = mk((k) => { const v = 175 + hgt[k] * 80; return [v, v, v]; }, true);
	const normal = mk((_, x, y) => [128 + (H(x - 1, y) - H(x + 1, y)) * 90, 128 + (H(x, y - 1) - H(x, y + 1)) * 90, 240], false);
	fabric = { map, normal };
	return fabric;
}

/** soft gathered fabric (scrunchie) */
export function fabricMaterial(colour: THREE.Color) {
	const { map, normal } = fabricTextures();
	return new THREE.MeshPhysicalMaterial({ color: colour, map, normalMap: normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.78, sheen: 0.6, sheenRoughness: 0.5, sheenColor: colour.clone().lerp(new THREE.Color('#fff'), 0.5), envMapIntensity: 0.4 });
}

/** glossy plastic bobble */
export function bobbleMaterial(colour: THREE.Color) {
	return new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 });
}

/** a ruffled, gathered torus: the tube bunches into soft pleats around the ring.
 *  Built around the z axis; uv.x runs around the ring (weave repeats), uv.y around the tube. */
export function scrunchieGeometry(R: number, r: number, pleats = 14) {
	const ru = 72, rv = 14;
	const pos: number[] = [], uv: number[] = [], idx: number[] = [];
	for (let i = 0; i <= ru; i++) {
		const a = (i / ru) * Math.PI * 2;
		const bulge = 1 + 0.32 * Math.pow(Math.abs(Math.sin(a * pleats * 0.5)), 0.6) - 0.12;
		const wob = 0.004 * Math.sin(a * pleats + 0.7);
		for (let j = 0; j <= rv; j++) {
			const b = (j / rv) * Math.PI * 2;
			const tr = r * bulge * (1 + 0.06 * Math.sin(b * 3 + a * 5));
			const rr = R + Math.cos(b) * tr + wob;
			pos.push(Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(b) * tr * 1.15);
			uv.push((i / ru) * 18, (j / rv) * 3);
		}
	}
	for (let i = 0; i < ru; i++) for (let j = 0; j < rv; j++) {
		const a = i * (rv + 1) + j, b = a + rv + 1;
		idx.push(a, b, a + 1, b, b + 1, a + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx); g.computeVertexNormals();
	return g;
}
