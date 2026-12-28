// Shared fine-detail helpers for accessories & rides: stitching, cut gems with sparkles, rivets,
// fur / grip / feather textures. Everything here is cached or instanced so the detail stays cheap.
import * as THREE from 'three';
import { V, canvasTex, noise, knit as knitN } from './kit.ts';
import type { Ctx } from './parts.ts';

const up = V(0, 1, 0);

/** Instanced little dashes (running stitch) following a polyline of points. */
export function stitches(parent: THREE.Object3D, pts: THREE.Vector3[], o: { color?: THREE.ColorRepresentation; len?: number; gap?: number; r?: number; closed?: boolean } = {}) {
	const len = o.len ?? 0.008, gap = o.gap ?? 0.005, r = o.r ?? 0.0011;
	const curve = new THREE.CatmullRomCurve3(pts, o.closed ?? false);
	const L = curve.getLength(), n = Math.max(1, Math.floor(L / (len + gap)));
	const geo = new THREE.CapsuleGeometry(r, len, 2, 5);
	const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: o.color ?? '#f4ecd8', roughness: 0.85 }), n);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion();
	for (let i = 0; i < n; i++) {
		const u = (i + 0.5) / n;
		q.setFromUnitVectors(up, curve.getTangentAt(u));
		m.compose(curve.getPointAt(u), q, new THREE.Vector3(1, 1, 1));
		im.setMatrixAt(i, m);
	}
	im.castShadow = false;
	parent.add(im);
	return im;
}

/** Points around an ellipse in a plane (for stitch rings, rivet rows). */
export const ringPts = (r: number, y: number, n = 48, rz = r, a0 = 0, a1 = Math.PI * 2) =>
	Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return V(Math.sin(a) * r, y, Math.cos(a) * rz); });

// ---------------------------------------------------------------- gems
let _gem: THREE.BufferGeometry | undefined;
/** Brilliant-cut gem, unit radius, table facing +y. Flat-shaded so each facet catches light. */
export function gemGeo() {
	if (_gem) return _gem;
	const prof = [[0.0001, 0.42], [0.56, 0.42], [1, 0.12], [1, 0.05], [0.0001, -0.78]].map(([x, y]) => new THREE.Vector2(x, y));
	const g = new THREE.LatheGeometry(prof, 8).toNonIndexed();
	g.computeVertexNormals();
	return (_gem = g);
}
const _gm = new Map<string, THREE.MeshPhysicalMaterial>();
export function gemMat(col: string) {
	let m = _gm.get(col);
	if (!m) {
		m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.0, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0, iridescence: 0.8, iridescenceIOR: 1.8, specularIntensity: 1, emissive: col, emissiveIntensity: 0.22, flatShading: true, envMapIntensity: 3 });
		_gm.set(col, m);
	}
	return m;
}
/** A gem mesh: r = girdle radius, stretch scales the height. */
export function gem(parent: THREE.Object3D, col: string, r: number, pos: THREE.Vector3 | [number, number, number], stretch = 1) {
	const m = new THREE.Mesh(gemGeo(), gemMat(col));
	m.scale.set(r, r * stretch, r);
	if (Array.isArray(pos)) m.position.set(...pos); else m.position.copy(pos);
	parent.add(m);
	return m;
}

let _spark: THREE.Texture | undefined;
const sparkTex = () => _spark ??= canvasTex(64, 64, (g) => {
	g.clearRect(0, 0, 64, 64);
	const gr = g.createRadialGradient(32, 32, 0, 32, 32, 10); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
	g.fillStyle = '#fff';
	for (const [w, h] of [[2.2, 30], [30, 2.2]]) { g.beginPath(); g.ellipse(32, 32, w, h, 0, 0, 7); g.fill(); }
	g.globalAlpha = 0.5; for (const a of [Math.PI / 4, -Math.PI / 4]) { g.beginPath(); g.ellipse(32, 32, 1.4, 14, a, 0, 7); g.fill(); }
});
/** Little 4-point star glints that twinkle on and off at the given local positions. */
export function sparkles(ctx: Ctx, parent: THREE.Object3D, at: THREE.Vector3[], o: { size?: number; color?: string } = {}) {
	const size = o.size ?? 0.035;
	const sp = at.map((p, i) => {
		const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: o.color ?? '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
		s.position.copy(p); s.userData.seed = i * 1.37 + Math.random() * 3; s.renderOrder = 6; parent.add(s);
		return s;
	});
	ctx.tick((s) => sp.forEach((x) => {
		const ph = (s.t * 0.7 + x.userData.seed) % 2.2, k = ph < 0.35 ? Math.sin((ph / 0.35) * Math.PI) : 0;
		x.visible = k > 0.01; x.scale.setScalar(size * k); x.material.rotation = s.t * 1.5 + x.userData.seed;
	}));
	return sp;
}

// ---------------------------------------------------------------- rivets / bolts
let _rivet: THREE.BufferGeometry | undefined, _bolt: THREE.BufferGeometry | undefined;
/** Instanced domed rivets (or hex bolts) at points, each facing along its normal. */
export function rivets(parent: THREE.Object3D, pts: THREE.Vector3[], normals: THREE.Vector3[] | THREE.Vector3, mat: THREE.Material, r = 0.004, hex = false) {
	const geo = hex ? (_bolt ??= (() => { const g = new THREE.CylinderGeometry(1, 1, 0.6, 6); g.translate(0, 0.3, 0); return g; })())
		: (_rivet ??= new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2));
	const im = new THREE.InstancedMesh(geo, mat, pts.length);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(r, r, r);
	pts.forEach((p, i) => { q.setFromUnitVectors(up, Array.isArray(normals) ? normals[i] : normals); m.compose(p, q, sc); im.setMatrixAt(i, m); });
	im.castShadow = false;
	parent.add(im);
	return im;
}

// ---------------------------------------------------------------- textures
let _fur: THREE.Texture | undefined;
/** Tileable short-fur normal map (tangent-space strokes). */
export const furNormal = () => _fur ??= canvasTex(256, 256, (g, w, h) => {
	g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 2600; i++) {
		const x = Math.random() * w, y = Math.random() * h, a = Math.PI / 2 + (Math.random() - 0.5) * 0.8, l = 5 + Math.random() * 7;
		const nx = 128 + Math.cos(a + Math.PI / 2) * 70, ny = 128 + Math.sin(a + Math.PI / 2) * 70;
		g.strokeStyle = `rgba(${nx | 0},${ny | 0},235,0.55)`; g.lineWidth = 1.2;
		for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
	}
}, [4, 4], false);

let _furMap: THREE.Texture | undefined;
/** Soft fur colour variation (multiply over a base colour). */
export const furMap = () => _furMap ??= canvasTex(256, 256, (g, w, h) => {
	g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 2200; i++) {
		const x = Math.random() * w, y = Math.random() * h, l = 4 + Math.random() * 6, v = 200 + Math.random() * 55;
		g.strokeStyle = `rgba(${v},${v},${v},0.6)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 2, y + l); g.stroke();
	}
}, [4, 4]);

let _grip: { map: THREE.Texture; n: THREE.Texture } | undefined;
/** Sandpaper-like grip tape colour + bumpy normal map. */
export const gripTape = () => _grip ??= {
	map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.35, 9000, 1); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, [1, 4]),
	n: canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = 'rgb(170,170,240)'; g.fillRect(x, y, 1, 1); g.fillStyle = 'rgb(86,86,240)'; g.fillRect(x + 1, y + 1, 1, 1); } }, [1, 4], false)
};

let _feather: THREE.Texture | undefined;
/** Feather with a quill and fine barbs; white so it can be tinted by material colour. Alpha outside. */
export const featherTex = () => _feather ??= canvasTex(128, 256, (g, w, h) => {
	g.clearRect(0, 0, w, h);
	g.save(); g.beginPath(); g.ellipse(w / 2, h * 0.52, w * 0.46, h * 0.47, 0, 0, 7); g.clip();
	const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#d8dbe6'); gr.addColorStop(0.6, '#ffffff'); gr.addColorStop(1, '#f4f6ff');
	g.fillStyle = gr; g.fillRect(0, 0, w, h);
	for (let y = 8; y < h; y += 2.2) for (const s of [-1, 1]) {
		g.strokeStyle = `rgba(150,155,175,${0.18 + Math.random() * 0.2})`; g.lineWidth = 0.8;
		g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * 0.25, y - 10, w / 2 + s * w * 0.5, y - 26); g.stroke();
	}
	// a couple of splits in the vane
	g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2;
	for (const [s, y] of [[-1, 0.35], [1, 0.62], [-1, 0.8]]) { g.beginPath(); g.moveTo(w / 2 + s * w * 0.18, h * y); g.lineTo(w / 2 + s * w * 0.5, h * y - 22); g.stroke(); }
	g.restore(); g.globalCompositeOperation = 'source-over';
	g.strokeStyle = '#b9bccb'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke();
});

// ---------------------------------------------------------------- surface library (shared, cached)
const _t = new Map<string, THREE.Texture>();
const cached = (k: string, f: () => THREE.Texture) => { let t = _t.get(k); if (!t) _t.set(k, (t = f())); return t; };
const N0 = 'rgb(128,128,255)';
/** draw a tangent-space bump: brighter red = slope toward +x */
const nrm = (dx: number, dy: number, a = 1) => `rgba(${(128 + dx * 110) | 0},${(128 + dy * 110) | 0},235,${a})`;

export const tex = {
	/** fuzzy felt: random short fibres */
	feltN: () => cached('feltN', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = N0; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const a = Math.random() * 6.28, x = Math.random() * w, y = Math.random() * h; g.strokeStyle = nrm(Math.cos(a + 1.57) * 0.5, Math.sin(a + 1.57) * 0.5, 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); g.stroke(); } }, [3, 3], false)),
	/** cordura / canvas: chunky basket weave */
	canvasN: () => cached('canvasN', () => canvasTex(128, 128, (g) => { g.fillStyle = N0; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { const o = ((x + y) / 8) % 2; const gr = o ? g.createLinearGradient(x, 0, x + 8, 0) : g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, o ? nrm(-0.6, 0) : nrm(0, -0.6)); gr.addColorStop(0.5, N0); gr.addColorStop(1, o ? nrm(0.6, 0) : nrm(0, 0.6)); g.fillStyle = gr; g.fillRect(x + 0.5, y + 0.5, 7, 7); } }, [16, 16], false)),
	/** subtle cloth colour mottling (multiplies the base colour) */
	mottle: () => cached('mottle', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = 215 + Math.random() * 40; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 0, 7); g.fill(); } noise(g, w, h, 0.06, 6000, 1); }, [2, 2])),
	/** brushed + scratched metal roughness (green channel used by three) */
	brushedR: () => cached('brushedR', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { const v = 90 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(0, y, w, 1); } for (let i = 0; i < 70; i++) { const v = Math.random() < 0.5 ? 30 : 200; g.strokeStyle = `rgba(${v},${v},${v},.7)`; g.lineWidth = 0.7; g.beginPath(); const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28, l = 8 + Math.random() * 40; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, [2, 2], false)),
	brushedN: () => cached('brushedN', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = N0; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = nrm(0, (Math.random() - 0.5) * 0.25, 0.8); g.fillRect(0, y, w, 1); } for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28, l = 8 + Math.random() * 40; g.strokeStyle = nrm(Math.cos(a + 1.57), Math.sin(a + 1.57), 0.8); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, [2, 2], false)),
	/** painted metal with chips + scuffs showing bare silver (colour map, white = paint colour) */
	chips: () => cached('chips', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.05, 4000, 1); for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = Math.random() * h, r = 0.8 + Math.random() * 1.8; g.fillStyle = '#e8e4e0'; g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28, rr = r * (0.5 + Math.random()); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(160,165,175,.6)'; g.lineWidth = 0.6; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30); g.stroke(); } }, [1, 1])),
	/** rubber: fine pebble normal */
	rubberN: () => cached('rubberN', () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = N0; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = nrm(-0.5, -0.5, 0.6); g.fillRect(x, y, 1, 1); g.fillStyle = nrm(0.5, 0.5, 0.6); g.fillRect(x + 1, y + 1, 1, 1); } }, [6, 6], false)),
	/** rubber grip with knurled ribs */
	gripN: () => cached('gripN', () => canvasTex(64, 64, (g) => { g.fillStyle = N0; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { g.fillStyle = nrm(0, -0.8); g.fillRect(x + 1, y + 1, 6, 3); g.fillStyle = nrm(0, 0.8); g.fillRect(x + 1, y + 4, 6, 3); } }, [8, 4], false)),
	/** wood grain colour (white-ish, multiplies) + normal */
	wood: () => cached('wood', () => canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x0 = Math.random() * w, v = 150 + Math.random() * 80; g.strokeStyle = `rgba(${v * 0.9 | 0},${v * 0.75 | 0},${v * 0.6 | 0},${0.25 + Math.random() * 0.35})`; g.lineWidth = 0.6 + Math.random() * 2.2; g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * 0.02 + i) * 4 + Math.sin(y * 0.004 + i * 3) * 10, y); g.stroke(); } for (let i = 0; i < 3; i++) { const x = Math.random() * w, y = Math.random() * h; for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(120,80,50,${0.12 * k / 6 + 0.1})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, k * 2, k * 6, 0, 0, 7); g.stroke(); } } }, [1, 1])),
	woodN: () => cached('woodN', () => canvasTex(128, 512, (g, w, h) => { g.fillStyle = N0; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x0 = Math.random() * w; g.strokeStyle = nrm(Math.random() < 0.5 ? -0.5 : 0.5, 0, 0.5); g.lineWidth = 1; g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * 0.02 + i) * 4, y); g.stroke(); } }, [1, 1], false)),
	/** butterfly-wing scale rows, iridescent shimmer via normal */
	scalesN: () => cached('scalesN', () => canvasTex(128, 128, (g) => { g.fillStyle = N0; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 136; y += 5) for (let x = (y / 5) % 2 ? 3 : 0; x < 132; x += 6) { const gr = g.createLinearGradient(0, y - 3, 0, y + 3); gr.addColorStop(0, nrm(0, -0.7)); gr.addColorStop(1, nrm(0, 0.7)); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 3, 3.2, 0, 0, Math.PI); g.fill(); } }, [10, 10], false)),
	/** ceramic-ish plastic micro-scratches for robots / helmets */
	plasticR: () => cached('plasticR', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#555'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { g.strokeStyle = 'rgba(190,190,190,.5)'; g.lineWidth = 0.5; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); } noise(g, w, h, 0.15, 3000, 2); }, [2, 2], false))
};

/** a copy of a shared texture with its own repeat (shares the image on the GPU) */
export const rep = (t: THREE.Texture, x: number, y = x) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

type Surf = 'felt' | 'canvas' | 'knit' | 'metal' | 'paint' | 'rubber' | 'grip' | 'wood' | 'fur' | 'plastic' | 'scales';
/** Give a material a real surface: colour variation + normal + roughness maps. Returns the material. */
export function surface<M extends THREE.MeshStandardMaterial>(m: M, kind: Surf, scale = 1): M {
	const s = (t: THREE.Texture) => (scale === 1 ? t : rep(t, t.repeat.x * scale, t.repeat.y * scale));
	const ns = (k: number) => m.normalScale.set(k, k);
	switch (kind) {
		case 'felt': m.normalMap = s(tex.feltN()); ns(0.6); if (!m.map) m.map = s(tex.mottle()); m.roughness = Math.max(m.roughness, 0.9); break;
		case 'canvas': m.normalMap = s(tex.canvasN()); ns(0.7); if (!m.map) m.map = s(tex.mottle()); break;
		case 'knit': m.normalMap = s(knitN()); ns(1); if (!m.map) m.map = s(tex.mottle()); break;
		case 'metal': m.roughnessMap = s(tex.brushedR()); m.normalMap = s(tex.brushedN()); ns(0.25); m.roughness = Math.max(0.5, m.roughness * 2); break;
		case 'paint': if (!m.map) m.map = s(tex.chips()); m.roughnessMap = s(tex.plasticR()); m.roughness = Math.max(0.6, m.roughness); break;
		case 'rubber': m.normalMap = s(tex.rubberN()); ns(0.6); m.roughness = 0.85; break;
		case 'grip': m.normalMap = s(tex.gripN()); ns(1); m.roughness = 0.8; break;
		case 'wood': if (!m.map) m.map = s(tex.wood()); m.normalMap = s(tex.woodN()); ns(0.5); break;
		case 'fur': m.normalMap = s(furNormal()); ns(0.9); if (!m.map) m.map = s(furMap()); break;
		case 'plastic': m.roughnessMap = s(tex.plasticR()); m.roughness = Math.max(0.45, m.roughness * 1.5); break;
		case 'scales': m.normalMap = s(tex.scalesN()); ns(0.5); break;
	}
	m.needsUpdate = true;
	return m;
}

/** Run a builder, then stop tiny new meshes casting shadows (halves their draw calls; invisible at this scale). */
export function lean<T>(root: THREE.Object3D, build: () => T, minR = 0.012): T {
	const before = new Set<THREE.Object3D>(); root.traverse((o) => before.add(o));
	const out = build();
	root.traverse((o) => {
		if (before.has(o) || !(o as THREE.Mesh).isMesh) return;
		const m = o as THREE.Mesh; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
		const sc = m.getWorldScale(new THREE.Vector3()).x;
		if ((m as THREE.InstancedMesh).isInstancedMesh || m.geometry.boundingSphere!.radius * sc < minR) m.castShadow = false;
	});
	return out;
}
