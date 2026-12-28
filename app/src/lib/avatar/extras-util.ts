// Small helpers shared by the extras modules.
import * as THREE from 'three';
import { V, mesh, tube, type Ring } from './kit.ts';

/** Shape → mesh with uvs normalised to 0..1 over the shape's bounds. */
export function shapeGeo(shape: THREE.Shape, depth = 0, bevel = 0.002) {
	const g = depth > 0
		? new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 24 })
		: new THREE.ShapeGeometry(shape, 24);
	g.computeBoundingBox();
	const b = g.boundingBox!, p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x || 1), (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1));
	return g;
}
/** Plain (unskinned) tube through points with a radius function. */
export function pipe(pts: THREE.Vector3[], r: (s: number) => number, o: { radial?: number; rz?: (s: number) => number; up?: THREE.Vector3; smoothN?: number; caps?: boolean } = {}) {
	const curve = new THREE.CatmullRomCurve3(pts);
	const n = o.smoothN ?? Math.max(8, pts.length * 6);
	const rings: Ring[] = [];
	for (let i = 0; i <= n; i++) { const s = i / n; rings.push({ p: curve.getPoint(s), rx: Math.max(1e-4, r(s)), rz: Math.max(1e-4, (o.rz ?? r)(s)) }); }
	return tube(rings, { radial: o.radial ?? 16, up: o.up, open: o.caps === false });
}
/** A closed outline (in XY) as a tube frame. */
export function frame(pts2: THREE.Vector2[], r: number, z = 0) {
	const c = new THREE.CatmullRomCurve3(pts2.map((p) => V(p.x, p.y, z)), true, 'centripetal');
	return new THREE.TubeGeometry(c, Math.max(48, pts2.length * 4), r, 10, true);
}
export const circlePts = (r: number, n = 40, sy = 1) => Array.from({ length: n }, (_, i) => new THREE.Vector2(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r * sy));
export function heartShape(s: number) {
	const h = new THREE.Shape();
	h.moveTo(0, -0.9 * s);
	h.bezierCurveTo(-0.35 * s, -0.55 * s, -1.0 * s, -0.25 * s, -0.95 * s, 0.25 * s);
	h.bezierCurveTo(-0.9 * s, 0.75 * s, -0.25 * s, 0.85 * s, 0, 0.4 * s);
	h.bezierCurveTo(0.25 * s, 0.85 * s, 0.9 * s, 0.75 * s, 0.95 * s, 0.25 * s);
	h.bezierCurveTo(1.0 * s, -0.25 * s, 0.35 * s, -0.55 * s, 0, -0.9 * s);
	return h;
}
export function starShape(ro: number, ri: number, n = 5, round = 0) {
	const s = new THREE.Shape();
	for (let i = 0; i <= n * 2; i++) {
		const a = Math.PI / 2 + (i / (n * 2)) * Math.PI * 2, r = i % 2 ? ri : ro;
		const x = Math.cos(a) * r, y = Math.sin(a) * r;
		if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
	}
	void round;
	return s;
}
export const shapePts = (s: THREE.Shape, n = 60) => s.getSpacedPoints(n).slice(0, -1);
/** Cute pet eye: glossy black bead with a catchlight. Returns the group (scale.y to blink). */
const _iris = new Map<string, THREE.Texture>();
const irisTex = (c: string) => { let t = _iris.get(c); if (!t) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!; const base = new THREE.Color(c); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, '#' + base.clone().multiplyScalar(1.3).getHexString()); gr.addColorStop(0.75, c); gr.addColorStop(1, '#' + base.clone().multiplyScalar(0.35).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; g.beginPath(); g.moveTo(32 + Math.cos(a) * 10, 32 + Math.sin(a) * 10); g.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); g.stroke(); } t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; _iris.set(c, t); } return t; };
/** Glossy pet eye: graded iris, deep pupil, clear cornea and two catchlights. */
export function bead(parent: THREE.Object3D, r: number, pos: [number, number, number], iris?: string) {
	const g = new THREE.Group(); g.position.set(...pos); parent.add(g);
	if (iris) {
		const ig = new THREE.SphereGeometry(r, 24, 16); // planar-map the front so the texture reads as a ring
		const uv = ig.attributes.uv as THREE.BufferAttribute, p = ig.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
		mesh(ig, new THREE.MeshPhysicalMaterial({ map: irisTex(iris), roughness: 0.1, clearcoat: 1 }), g, undefined, false);
		mesh(new THREE.SphereGeometry(r * 0.55, 20, 12), new THREE.MeshPhysicalMaterial({ color: '#050507', roughness: 0.05, clearcoat: 1 }), g, [0, 0, r * 0.5], false);
	} else mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#0b0b10', roughness: 0.05, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color('#4a3a6a') }), g, undefined, false);
	const cornea = mesh(new THREE.SphereGeometry(r * 1.04, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false }), g, undefined, false); cornea.renderOrder = 3;
	const hi = new THREE.MeshBasicMaterial({ color: '#fff' });
	mesh(new THREE.SphereGeometry(r * 0.28, 10, 8), hi, g, [r * 0.35, r * 0.4, r * 0.82], false);
	mesh(new THREE.SphereGeometry(r * 0.12, 8, 6), hi, g, [-r * 0.3, -r * 0.35, r * 0.9], false);
	return g;
}
/** Smooth blink value 0..1 (1 = shut) on a pseudo-random schedule. */
export const blinkAt = (t: number, seed: number) => { const p = (t + seed * 1.7) % (2.6 + (seed % 3) * 0.7); return p < 0.14 ? Math.sin((p / 0.14) * Math.PI) : 0; };
/** Point / direction in a bone's space → used for placing things relative to the bind pose. */
export const sub = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().sub(b);
