// Garment-building helpers shared by clothes.ts, clothes-shoes.ts and clothes-outfits.ts.
import * as THREE from 'three';
import { V, clamp, tube, skinned, canvasTex, noise, shade, mix, Chain, type Ring } from './kit.ts';
import { torsoRings, armRings, legRings } from './body.ts';
import type { Ctx } from './parts.ts';

export const UP = V(0, 0, -1); // garment tubes: front at u = 0.5, back seam at u = 0

export type G = {
	ctx: Ctx; ix: Record<string, number>;
	add(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.SkinnedMesh;
	torso(grow: number, from?: number, to?: number, flat?: number): Ring[];
	arm(i: number, grow: number, to?: number, from?: number): Ring[];
	leg(i: number, grow: number, to?: number, from?: number): Ring[];
	/** put a rigid mesh on a bone, given its bind-pose world position */
	on(bone: THREE.Object3D, m: THREE.Object3D, worldPos: THREE.Vector3): THREE.Object3D;
};

export function garments(ctx: Ctx): G {
	const rig = ctx.rig, ix = rig.index;
	rig.root.updateMatrixWorld(true);
	return {
		ctx, ix,
		add: (geo, mat) => { geo.deleteAttribute('tangent'); return skinned(geo, mat, rig.skeleton, rig.root); }, // tube tangents run along v; let normal maps use uv derivatives
		torso: (g, from = 0.47, to = 0.775, flat = 1) => torsoRings(ix, g, from, to, flat),
		arm: (i, g, to = 1, from = 0) => armRings(ix, i, g, to, from),
		leg: (i, g, to = 1, from = 0) => legRings(ix, i, g, to, from),
		on(bone, m, p) { bone.updateMatrixWorld(true); m.position.copy(bone.worldToLocal(p.clone())); bone.add(m); m.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return m; }
	};
}

/** extra growth along a ring list (u = 0..1) */
export const shape = (rings: Ring[], f: (u: number, r: Ring, k: number) => number, fz?: (u: number, r: Ring) => number) =>
	rings.map((r, k) => { const u = rings.length > 1 ? k / (rings.length - 1) : 0; const g = f(u, r, k); const gz = fz ? fz(u, r) : g; return { ...r, p: r.p.clone(), rx: r.rx + g, rz: (r.rz ?? r.rx) + gz }; });
/** roll the open end of a garment inward (a hem with thickness) */
export function rollEnd(rings: Ring[], inner: number, back = 0.004) {
	const a = rings.at(-1)!, b = rings.at(-2)!;
	const d = a.p.clone().sub(b.p).normalize();
	return [...rings, { ...a, p: a.p.clone().addScaledVector(d, -back), rx: inner, rz: inner * ((a.rz ?? a.rx) / a.rx) }];
}
export function rollStart(rings: Ring[], inner: number, back = 0.004) {
	const a = rings[0], b = rings[1];
	const d = a.p.clone().sub(b.p).normalize();
	return [{ ...a, p: a.p.clone().addScaledVector(d, -back), rx: inner, rz: inner * ((a.rz ?? a.rx) / a.rx) }, ...rings];
}
/** an open sleeve/leg tube with rolled hem (and optionally a rolled top) */
export function openTube(rings: Ring[], inner: number, startInner?: number | 'cap') {
	let r = rollEnd(rings, inner);
	if (startInner === 'cap') return tube(r, { radial: 28, capEnd: false, up: UP });
	if (startInner !== undefined) r = rollStart(r, startInner);
	return tube(r, { radial: 28, open: true, up: UP });
}
/** a band (cuff, waistband, collar) around part of a ring list */
export function band(rings: Ring[], extra: number, inner?: number) {
	if (rings.length < 2) return new THREE.BufferGeometry();
	const r = shape(rings, () => extra);
	const inn = inner ?? Math.max(0.003, r[0].rx - extra - 0.004);
	return tube(rollStart(rollEnd(r, inn, 0.002), inn, 0.002), { radial: 28, open: true, up: UP });
}
const se = (v: number, n: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
/** point on a torso-style ring (vertical axis) at angle a (0 = front, +π/2 = left side) */
export const ringPoint = (r: Ring, a: number, out = 0) => V(r.p.x + se(Math.sin(a), r.n ?? 2) * (r.rx + out), r.p.y, r.p.z + se(Math.cos(a), r.n ?? 2) * ((r.rz ?? r.rx) + out));
/** a surface patch over torso rings k0..k1 and angles a0..a1 (front = 0); skinned with the rings' weights */
export function patch(rings: Ring[], a0: number, a1: number, out: number, o: { cols?: number; double?: boolean } = {}) {
	const cols = o.cols ?? 16, rows = rings.length;
	const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
	for (let k = 0; k < rows; k++) for (let c = 0; c <= cols; c++) {
		const a = a0 + (a1 - a0) * (c / cols);
		const p = ringPoint(rings[k], a, out);
		pos.push(p.x, p.y, p.z); uv.push(c / cols, k / (rows - 1));
		const w = rings[k].w ?? [[0, 1]];
		for (let q = 0; q < 4; q++) { si.push(w[q]?.[0] ?? 0); sw.push(w[q]?.[1] ?? 0); }
	}
	for (let k = 0; k < rows - 1; k++) for (let c = 0; c < cols; c++) {
		const a = k * (cols + 1) + c, b = a + cols + 1;
		idx.push(a, a + 1, b, b, a + 1, b + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
	g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
	g.setIndex(idx); g.computeVertexNormals();
	return g;
}
/** one torso ring at height y (world, bind pose) */
export const torsoAt = (g: G, grow: number, y: number) => g.torso(grow, y, y)[0];
/** a bind-pose point on the torso surface at height y, angle a (0 = front, +π/2 = left) plus its outward normal */
export function onTorso(g: G, grow: number, y: number, a: number, out = 0) {
	const r = torsoAt(g, grow, y), p = ringPoint(r, a, out);
	return { p, n: V(p.x - r.p.x, 0, p.z - r.p.z).normalize() };
}
/** the skin bone at a torso height */
export const torsoBone = (g: G, y: number) => (y > 0.66 ? g.ctx.rig.chest : y > 0.56 ? g.ctx.rig.spine : g.ctx.rig.hips);
/** points down the garment surface at angle a (for zips, plackets, seams), as tube rings */
export function seam(rings: Ring[], a: number, out: number, r = 0.003, k0 = 0, k1 = rings.length - 1): Ring[] {
	const res: Ring[] = [];
	for (let k = k0; k <= k1; k++) res.push({ p: ringPoint(rings[k], a, out), rx: r, rz: r, w: rings[k].w });
	return res;
}
/** tube rings through arbitrary points, all on one bone */
export const path = (pts: THREE.Vector3[], r: number | ((u: number) => number), w: [number, number][]): Ring[] =>
	pts.map((p, k) => { const rr = typeof r === 'number' ? r : r(k / (pts.length - 1)); return { p, rx: rr, rz: rr, w }; });
export const smoothPath = (pts: THREE.Vector3[], n = 24) => new THREE.CatmullRomCurve3(pts).getPoints(n);

// ---------------------------------------------------------------- skirts (verlet cloth)
export type SkirtOpts = {
	y: number; rx: number; rz: number; len: number; flare: number;
	cols?: number; segs?: number; folds?: number; foldAmp?: number; stiffness?: number; damping?: number;
	mat: THREE.Material; ruffle?: number; z?: number; gravity?: number;
};
/** A ring skirt hanging from the hips, simulated as a ring of chains. Geometry: grid in hips space. */
export function skirt(g: G, o: SkirtOpts) {
	const rig = g.ctx.rig;
	const cols = o.cols ?? 16, segs = o.segs ?? 4;
	const hy = rig.hips.position.y; // bind
	const y0 = o.y - hy, z0 = o.z ?? -0.004;
	const D = Math.hypot(1, o.flare);
	const root = (a: number) => V(Math.cos(a) * o.rx, y0, z0 + Math.sin(a) * o.rz);
	const dir = (a: number) => V(Math.cos(a) * o.flare / D, -1 / D, Math.sin(a) * o.flare / D);
	const roots: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
	for (let c = 0; c < cols; c++) { const a = (c / cols) * Math.PI * 2; roots.push(root(a)); dirs.push(dir(a)); }
	const chain = new Chain({ anchor: rig.hips, roots, dirs, length: o.len, segs, stiffness: o.stiffness ?? 0.09, damping: o.damping ?? 0.1, radius: 0.012, ring: true, gravity: o.gravity });
	g.ctx.sim.add(chain);
	// grid
	const R = cols * 4, S = segs * 4 + 1;
	const pos: number[] = [], uv: number[] = [], idx: number[] = [];
	const folds = o.folds ?? 9, amp = o.foldAmp ?? 0.012;
	for (let k = -1; k <= S; k++) {
		const s = k < 0 ? -0.06 : k / S;
		for (let j = 0; j <= R; j++) {
			const a = (j / R) * Math.PI * 2;
			const p = root(a).addScaledVector(dir(a), o.len * Math.max(0, s));
			if (k < 0) p.y += 0.012;
			const f = Math.sin(a * folds) * amp * Math.pow(Math.max(0, s), 0.8) + (o.ruffle ? Math.sin(a * folds * 3) * o.ruffle * smoothEdge(s) : 0);
			p.x += Math.cos(a) * f; p.z += Math.sin(a) * f;
			pos.push(p.x, p.y, p.z); uv.push(j / R, 1 - Math.max(0, s));
		}
	}
	for (let k = 0; k < S + 1; k++) for (let j = 0; j < R; j++) {
		const a = k * (R + 1) + j, b = a + R + 1;
		idx.push(a, b, a + 1, b, b + 1, a + 1);
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx); geo.computeVertexNormals();
	const L = o.len / D;
	const m = chain.skin(geo, o.mat, (v) => {
		let a = Math.atan2((v.z - z0) / o.rz, v.x / o.rx); if (a < 0) a += Math.PI * 2;
		return [(a / (Math.PI * 2)) * cols, (y0 - v.y) / L];
	});
	return { chain, mesh: m };
}
const smoothEdge = (s: number) => clamp((s - 0.75) / 0.25);

/** a short dangling chain (drawstring, sash tail, ribbon) anchored to a bone, built in the bone's space */
export function dangle(g: G, bone: THREE.Bone, worldAt: THREE.Vector3, o: { len: number; r: number | ((s: number) => number); mat: THREE.Material; dir?: THREE.Vector3; segs?: number; stiffness?: number; flat?: number; tip?: THREE.Material; tipLen?: number }) {
	bone.updateMatrixWorld(true);
	const at = bone.worldToLocal(worldAt.clone());
	const d = (o.dir ?? V(0, -1, 0)).clone().normalize();
	// the bone may be rotated in bind pose (it isn't here, but stay safe): express dir in bone space
	const q = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
	d.applyQuaternion(q);
	const chain = new Chain({ anchor: bone, roots: [at], dirs: [d], length: o.len, segs: o.segs ?? 4, stiffness: o.stiffness ?? 0.04, damping: 0.08, radius: 0.006 });
	g.ctx.sim.add(chain);
	const n = 14, rings: Ring[] = [];
	for (let k = 0; k <= n; k++) { const s = k / n; const r = typeof o.r === 'number' ? o.r : o.r(s); rings.push({ p: at.clone().addScaledVector(d, o.len * s), rx: r, rz: r * (o.flat ?? 1) }); }
	const upv = Math.abs(d.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0);
	const geo = tube(rings, { radial: 10, up: upv });
	const map = (v: THREE.Vector3): [number, number] => [0, v.clone().sub(at).dot(d) / o.len];
	if (o.tip) { // aglet: a shiny sleeve over the end, skinned to the same chain
		const tl = o.tipLen ?? 0.14, tr: Ring[] = [];
		for (let k = 0; k <= 4; k++) { const s = 1 - tl + (tl * k) / 4; const r = (typeof o.r === 'number' ? o.r : o.r(s)) * 1.18; tr.push({ p: at.clone().addScaledVector(d, o.len * s), rx: r, rz: r * (o.flat ?? 1) }); }
		chain.skin(tube(tr, { radial: 10, up: upv }), o.tip, map);
	}
	return chain.skin(geo, o.mat, map);
}

// ---------------------------------------------------------------- canvas prints (front of torso = u 0.5)
const W = 512, H = 256;
export const PRINT = {
	plain: (c: string) => canvasTex(256, 256, (x) => { x.fillStyle = c; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 0.025, 2500); }),
	stripes: (c: string, b = '#f7f5ef', n = 7) => canvasTex(W, H, (x) => { x.fillStyle = c; x.fillRect(0, 0, W, H); x.fillStyle = b; for (let i = 0; i < n; i++) x.fillRect(0, (i + 0.25) * (H / n), W, H / n / 2); noise(x, W, H, 0.03); }),
	plaid: (c: string) => canvasTex(256, 256, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, 256, 256);
		x.globalAlpha = 0.45; x.fillStyle = shade(c, 0.35);
		for (let i = 0; i < 256; i += 64) { x.fillRect(i, 0, 26, 256); x.fillRect(0, i, 256, 26); }
		x.globalAlpha = 0.55; x.fillStyle = '#f3ead2'; for (let i = 44; i < 256; i += 64) { x.fillRect(i, 0, 3, 256); x.fillRect(0, i, 256, 3); }
		x.globalAlpha = 1; noise(x, 256, 256, 0.04);
	}, [3, 2]),
	denim: (c: string) => canvasTex(256, 256, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, 256, 256);
		for (let i = -256; i < 256; i += 3) { x.strokeStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.06})`; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); }
		noise(x, 256, 256, 0.07, 5000);
	}, [3, 3]),
	checker: (a: string, b: string, n = 8) => canvasTex(256, 256, (x) => { for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { x.fillStyle = (i + y) % 2 ? a : b; x.fillRect((i * 256) / n, (y * 256) / n, 256 / n, 256 / n); } }, [3, 3]),
	flame: (c: string) => canvasTex(W, H, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, W, H);
		const gr = x.createLinearGradient(0, H, 0, 40); gr.addColorStop(0, '#ff3d00'); gr.addColorStop(0.55, '#ffa000'); gr.addColorStop(1, '#ffe14d');
		x.fillStyle = gr; x.beginPath(); x.moveTo(170, H);
		for (let i = 0; i <= 10; i++) { const px = 170 + i * 17.2, top = 60 + (i % 2 ? 60 : 0) + (i === 5 ? -30 : 0); x.quadraticCurveTo(px - 4, top, px + 8.6, H * 0.62); }
		x.lineTo(342, H); x.closePath(); x.fill();
		noise(x, W, H, 0.03);
	}),
	galaxy: () => canvasTex(W, H, (x) => {
		const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1b0b3a'); gr.addColorStop(0.5, '#4b1d7a'); gr.addColorStop(1, '#0b2a5a');
		x.fillStyle = gr; x.fillRect(0, 0, W, H);
		for (let i = 0; i < 14; i++) { const px = Math.random() * W, py = Math.random() * H, r = 30 + Math.random() * 70; const n = x.createRadialGradient(px, py, 0, px, py, r); n.addColorStop(0, `hsla(${270 + Math.random() * 90},90%,60%,.4)`); n.addColorStop(1, 'transparent'); x.fillStyle = n; x.fillRect(0, 0, W, H); }
		for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random()})`; const s = Math.random() < 0.05 ? 3 : 1.5; x.fillRect(Math.random() * W, Math.random() * H, s, s); }
	}),
	stars: (c: string, star = '#ffd84a') => canvasTex(W, H, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, W, H); noise(x, W, H, 0.03);
		x.fillStyle = star;
		for (let i = 0; i < 40; i++) { starPath(x, Math.random() * W, Math.random() * H, 5 + Math.random() * 7); x.fill(); }
		for (let i = 0; i < 14; i++) { const px = Math.random() * W, py = Math.random() * H; x.beginPath(); x.arc(px, py, 10, 0.6, Math.PI * 1.4 + 0.6); x.arc(px + 4, py - 2, 8, Math.PI * 1.4 + 0.6, 0.6, true); x.fill(); }
	}),
	sparkle: (c: string) => canvasTex(256, 256, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${0.3 + Math.random() * 0.7})` : mix(c, '#ffffff', 0.5); x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
	}, [3, 3]),
	jersey: (c: string, trim: string, num: string) => canvasTex(W, H, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, W, H); noise(x, W, H, 0.03);
		x.fillStyle = trim; x.fillRect(0, H * 0.06, W, 8); // hem stripe
		x.font = 'bold 78px Fredoka, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
		x.lineWidth = 10; x.strokeStyle = trim; x.fillStyle = '#fff';
		for (const cx of [W * 0.5, 0, W]) { x.strokeText(num, cx, H * 0.52); x.fillText(num, cx, H * 0.52); }
		// V neck trim at the front top
		x.strokeStyle = trim; x.lineWidth = 12; x.beginPath(); x.moveTo(W * 0.42, 0); x.lineTo(W * 0.5, H * 0.18); x.lineTo(W * 0.58, 0); x.stroke();
	}),
	knitBand: (c: string) => canvasTex(W, H, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, W, H);
		const a = mix(c, '#ffffff', 0.75), b = shade(c, 0.55);
		x.fillStyle = b; x.fillRect(0, H * 0.3, W, 10); x.fillRect(0, H * 0.48, W, 10);
		for (let i = 0; i < W; i += 32) { x.fillStyle = a; x.beginPath(); x.moveTo(i, H * 0.46); x.lineTo(i + 16, H * 0.34); x.lineTo(i + 32, H * 0.46); x.closePath(); x.fill(); x.fillStyle = b; x.beginPath(); x.arc(i + 16, H * 0.41, 3, 0, 7); x.fill(); }
		for (let i = 0; i < W; i += 16) { x.fillStyle = a; x.fillRect(i + 6, H * 0.22, 4, 4); x.fillRect(i + 6, H * 0.56, 4, 4); }
		noise(x, W, H, 0.03);
	}),
	jacket: (c: string, inner: string) => canvasTex(W, H, (x) => {
		x.fillStyle = c; x.fillRect(0, 0, W, H);
		for (let i = -W; i < W; i += 3) { x.strokeStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.05})`; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); }
		x.fillStyle = inner; x.fillRect(W * 0.5 - 22, 0, 44, H); // open front shows the tee
		x.fillStyle = shade(c, 0.6); x.fillRect(W * 0.5 - 26, 0, 4, H); x.fillRect(W * 0.5 + 22, 0, 4, H);
		x.strokeStyle = '#e09a3a'; x.setLineDash([6, 5]); x.lineWidth = 2;
		x.beginPath(); x.moveTo(0, H * 0.3); x.lineTo(W, H * 0.3); x.stroke(); // yoke stitching
		for (const px of [W * 0.5 - 34, W * 0.5 + 34]) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); }
		x.beginPath(); x.moveTo(0, H * 0.9); x.lineTo(W, H * 0.9); x.stroke();
		noise(x, W, H, 0.06, 5000);
	}),
	/** emblem on a transparent background, for patches */
	emblem: (draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256) => canvasTex(w, h, (x) => { x.clearRect(0, 0, w, h); draw(x, w, h); })
};
export function starPath(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, inner = 0.45, n = 5) {
	x.beginPath();
	for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * inner : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
	x.closePath();
}
