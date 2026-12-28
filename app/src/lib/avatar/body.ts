// The character's skeleton, skinned body, sculpted head and expressive face.
// Proportions: big head, big eyes, small body, skinny limbs, chunky shoes (stylised CG cartoon).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { V, clamp, smooth, canvasTex, ellipsoid, mesh, tube, limbRings, skinned, skinMat, type Ring } from './kit.ts';

// ---- bind pose (metres, y up, facing +z; "L" is the character's left = +x) ----
export const HEAD_R = 0.165;
export const J = {
	hips: V(0, 0.5, 0), spine: V(0, 0.585, 0), chest: V(0, 0.665, 0), neck: V(0, 0.775, 0), head: V(0, 0.815, 0),
	shoulder: V(0.105, 0.748, -0.005), elbow: V(0.142, 0.592, -0.012), wrist: V(0.164, 0.455, 0.0),
	thigh: V(0.052, 0.47, 0), knee: V(0.062, 0.255, 0.008), ankle: V(0.064, 0.062, -0.005)
};
/** centre of the skull, in head-bone space */
export const HEAD_C = V(0, HEAD_R * 1.02, 0.008);
const mirror = (v: THREE.Vector3, s: number) => V(v.x * s, v.y, v.z);

export type Side = 0 | 1; // 0 = left (+x), 1 = right (−x)
export type Rig = {
	root: THREE.Group; skeleton: THREE.Skeleton; bones: Record<string, THREE.Bone>;
	hips: THREE.Bone; spine: THREE.Bone; chest: THREE.Bone; neck: THREE.Bone; head: THREE.Bone;
	clav: THREE.Bone[]; arm: THREE.Bone[]; fore: THREE.Bone[]; hand: THREE.Bone[];
	thigh: THREE.Bone[]; shin: THREE.Bone[]; foot: THREE.Bone[];
	index: Record<string, number>;
	face: Face; skull: THREE.Mesh; fingers: THREE.Group[][];
};

export function skeleton(): Omit<Rig, 'face' | 'skull' | 'fingers'> {
	const bones: Record<string, THREE.Bone> = {};
	const mk = (name: string, parent: THREE.Bone | null, worldPos: THREE.Vector3, parentWorld: THREE.Vector3) => {
		const b = new THREE.Bone(); b.name = name; b.position.copy(worldPos).sub(parentWorld);
		parent?.add(b); bones[name] = b; return b;
	};
	const root = new THREE.Group();
	const hips = mk('hips', null, J.hips, V());
	root.add(hips);
	const spine = mk('spine', hips, J.spine, J.hips);
	const chest = mk('chest', spine, J.chest, J.spine);
	const neck = mk('neck', chest, J.neck, J.chest);
	const head = mk('head', neck, J.head, J.neck);
	const clav: THREE.Bone[] = [], arm: THREE.Bone[] = [], fore: THREE.Bone[] = [], hand: THREE.Bone[] = [];
	const thigh: THREE.Bone[] = [], shin: THREE.Bone[] = [], foot: THREE.Bone[] = [];
	[1, -1].forEach((s, i) => {
		const n = i ? 'R' : 'L';
		const c0 = V(0.03 * s, 0.745, 0);
		clav.push(mk('clav' + n, chest, c0, J.chest));
		arm.push(mk('arm' + n, clav[i], mirror(J.shoulder, s), c0));
		fore.push(mk('fore' + n, arm[i], mirror(J.elbow, s), mirror(J.shoulder, s)));
		hand.push(mk('hand' + n, fore[i], mirror(J.wrist, s), mirror(J.elbow, s)));
		thigh.push(mk('thigh' + n, hips, mirror(J.thigh, s), J.hips));
		shin.push(mk('shin' + n, thigh[i], mirror(J.knee, s), mirror(J.thigh, s)));
		foot.push(mk('foot' + n, shin[i], mirror(J.ankle, s), mirror(J.knee, s)));
	});
	const list = Object.values(bones);
	root.updateMatrixWorld(true);
	const sk = new THREE.Skeleton(list);
	const index = Object.fromEntries(list.map((b, i) => [b.name, i]));
	return { root, skeleton: sk, bones, hips, spine, chest, neck, head, clav, arm, fore, hand, thigh, shin, foot, index };
}

// ------------------------------------------------------------------ skinned body shapes
/** Rings for the torso, shared with clothes (which just grow them). */
export function torsoRings(ix: Record<string, number>, grow = 0, from = 0.44, to = 0.8, flat = 1): Ring[] {
	const prof: [number, number, number][] = [ // y, half-width, half-depth
		[0.43, 0.06, 0.05], [0.455, 0.083, 0.062], [0.49, 0.088, 0.066], [0.53, 0.082, 0.062], [0.58, 0.074, 0.056],
		[0.63, 0.078, 0.058], [0.68, 0.086, 0.062], [0.72, 0.092, 0.06], [0.75, 0.088, 0.054], [0.775, 0.06, 0.042], [0.8, 0.034, 0.033]
	];
	const w = (y: number): [number, number][] => {
		if (y < 0.53) return [[ix.hips, 1]];
		if (y < 0.6) { const t = smooth(0.53, 0.6, y); return [[ix.hips, 1 - t], [ix.spine, t]]; }
		if (y < 0.68) { const t = smooth(0.6, 0.68, y); return [[ix.spine, 1 - t], [ix.chest, t]]; }
		if (y < 0.78) return [[ix.chest, 1]];
		const t = smooth(0.78, 0.8, y); return [[ix.chest, 1 - t], [ix.neck, t]];
	};
	const out: Ring[] = [];
	for (let y = from; y <= to + 1e-6; y += 0.0125) {
		let i = prof.findIndex((p) => p[0] > y); if (i <= 0) i = i === 0 ? 1 : prof.length - 1;
		const [y0, a0, b0] = prof[i - 1], [y1, a1, b1] = prof[i];
		const t = clamp((y - y0) / (y1 - y0));
		const tt = t * t * (3 - 2 * t);
		out.push({ p: V(0, y, -0.004 + (y > 0.66 ? 0.006 * smooth(0.66, 0.74, y) : 0)), rx: a0 + (a1 - a0) * tt + grow, rz: (b0 + (b1 - b0) * tt) * flat + grow, w: w(y), n: 2.2 });
	}
	return out;
}
export function armRings(ix: Record<string, number>, i: number, grow = 0, to = 1, from = 0) {
	const s = i ? -1 : 1, n = i ? 'R' : 'L';
	const joints = [mirror(J.shoulder, s).add(V(-0.012 * s, 0.006, 0)), mirror(J.elbow, s), mirror(J.wrist, s)];
	const r = (u: number): [number, number] => {
		const k = u < 0.5 ? 0.031 - 0.007 * smooth(0, 0.5, u) + 0.004 * Math.sin(u * Math.PI * 2) : 0.025 - 0.006 * smooth(0.5, 1, u) + 0.002 * Math.sin((u - 0.5) * Math.PI * 2);
		return [k * 1.15 + grow, k * 1.08 + grow];
	};
	const rings = limbRings(joints, [ix['arm' + n], ix['fore' + n], ix['hand' + n]], r, 10);
	return rings.filter((_, k) => { const u = k / (rings.length - 1); return u >= from - 1e-6 && u <= to + 1e-6; });
}
export function legRings(ix: Record<string, number>, i: number, grow = 0, to = 1, from = 0) {
	const s = i ? -1 : 1, n = i ? 'R' : 'L';
	const joints = [mirror(J.thigh, s).add(V(0, 0.03, 0)), mirror(J.knee, s), mirror(J.ankle, s)];
	const r = (u: number): [number, number] => {
		const k = u < 0.5 ? 0.052 - 0.016 * smooth(0, 0.5, u) : 0.036 + 0.006 * Math.sin(smooth(0.5, 0.85, u) * Math.PI) - 0.01 * smooth(0.7, 1, u);
		return [k * 1.1 + grow, k * 1.05 + grow];
	};
	const rings = limbRings(joints, [ix['thigh' + n], ix['shin' + n], ix['foot' + n]], r, 10);
	return rings.filter((_, k) => { const u = k / (rings.length - 1); return u >= from - 1e-6 && u <= to + 1e-6; });
}

// ------------------------------------------------------------------ head sculpt
const gauss = (d: THREE.Vector3, c: THREE.Vector3, sig: number) => Math.exp(-d.distanceToSquared(c) / (2 * sig * sig));
const EYE_DIR = [V(0.39, -0.02, 0.92).normalize(), V(-0.39, -0.02, 0.92).normalize()];
/** radius multiplier of the skull in direction d (unit, head space) */
export function headShape(d: THREE.Vector3) {
	let r = 1;
	r += 0.12 * gauss(d, V(0.6, -0.45, 0.66).normalize(), 0.27) + 0.12 * gauss(d, V(-0.6, -0.45, 0.66).normalize(), 0.27); // chubby cheeks
	r += 0.17 * gauss(d, V(0, -0.24, 0.97).normalize(), 0.085); // big round button nose
	r -= 0.025 * gauss(d, V(0, -0.36, 0.93).normalize(), 0.05); // dip under the nose
	r -= 0.008 * gauss(d, V(0, -0.43, 0.9).normalize(), 0.022); // philtrum groove
	r += 0.012 * gauss(d, V(0, -0.5, 0.86).normalize(), 0.06); // upper lip
	r += 0.01 * gauss(d, V(0, -0.66, 0.75).normalize(), 0.05); // lower lip / chin pad
	r += 0.025 * gauss(d, V(0, -0.3, 0.95).normalize(), 0.06);
	r -= 0.045 * gauss(d, EYE_DIR[0], 0.15) + 0.045 * gauss(d, EYE_DIR[1], 0.15); // sockets
	r += 0.03 * gauss(d, V(0, 0.55, 0.83).normalize(), 0.35); // forehead
	r -= 0.06 * smooth(-0.2, -0.95, d.y) * (1 - Math.abs(d.z) * 0.3); // jaw narrows
	r += 0.03 * gauss(d, V(0, -0.78, 0.62).normalize(), 0.16); // little chin
	r -= 0.05 * smooth(0.5, 1, Math.abs(d.x)) * smooth(-0.2, 0.3, -d.y); // flatter temples
	return r;
}
const SCALE = V(1.1, 1.0, 0.98);
/** point on the skull surface in head-bone space */
export function headSurface(d: THREE.Vector3, lift = 0) {
	const u = d.clone().normalize();
	return u.clone().multiplyScalar(HEAD_R * headShape(u) + lift).multiply(SCALE).add(HEAD_C);
}

function skullGeometry(skinHex: string) {
	let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 112, 84);
	g.deleteAttribute('uv'); g.deleteAttribute('normal');
	g = mergeVertices(g);
	const p = g.attributes.position as THREE.BufferAttribute;
	const col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
	const base = new THREE.Color(skinHex), blush = base.clone().lerp(new THREE.Color('#ff5468'), 0.5), d = V();
	const c = new THREE.Color();
	for (let i = 0; i < p.count; i++) {
		d.fromBufferAttribute(p, i).normalize();
		const s = headSurface(d);
		p.setXYZ(i, s.x, s.y, s.z);
		const k = clamp(1.0 * (gauss(d, V(0.6, -0.38, 0.7).normalize(), 0.16) + gauss(d, V(-0.6, -0.38, 0.7).normalize(), 0.16)) + 0.42 * gauss(d, V(0, -0.24, 0.97).normalize(), 0.06) + 0.6 * smooth(0.75, 0.98, Math.abs(d.x)) * gauss(d, V(Math.sign(d.x), -0.05, 0), 0.25));
		c.copy(base).lerp(blush, k);
		// baked ambient occlusion: eye sockets, nose sides, under the nose and jaw, inside the ear line
		const ao = 1 - 0.22 * (gauss(d, EYE_DIR[0], 0.2) + gauss(d, EYE_DIR[1], 0.2))
			- 0.12 * (gauss(d, V(0.12, -0.3, 0.95).normalize(), 0.06) + gauss(d, V(-0.12, -0.3, 0.95).normalize(), 0.06))
			- 0.1 * gauss(d, V(0, -0.38, 0.92).normalize(), 0.05)
			- 0.28 * smooth(-0.55, -0.95, d.y) * smooth(-0.2, 0.6, d.z);
		c.multiplyScalar(ao).lerp(new THREE.Color(skinHex).lerp(new THREE.Color('#a03040'), 0.5), (1 - ao) * 0.35);
		col.set([c.r / base.r, c.g / base.g, c.b / base.b], i * 3); // vertex colour multiplies the base colour
		uv[i * 2] = Math.atan2(d.x, -d.z) / (Math.PI * 2) + 0.5; uv[i * 2 + 1] = Math.acos(d.y) / Math.PI;
	}
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.computeVertexNormals();
	return g;
}

// ------------------------------------------------------------------ face
export type Expr = 'smile' | 'smirk' | 'grin' | 'o' | 'happy' | 'tongue';
export type Face = {
	eyes: THREE.Group[]; lids: THREE.Group[]; lower: THREE.Group[]; brows: THREE.Group[]; mouth: THREE.Mesh;
	setExpr(e: Expr): void; look: THREE.Vector2; blink: number; squint: number; brow: number; expr: Expr;
	paint(draw: ((g: CanvasRenderingContext2D, w: number, h: number) => void) | null): void;
};

function irisTexture(hex: string) {
	return canvasTex(1024, 512, (g, W, H) => {
		g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, W, H);
		// faint veins + soft shading toward the edges of the white
		const sh = g.createRadialGradient(W * 0.25, H * 0.5, 40, W * 0.25, H * 0.5, 300); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(120,80,90,.22)');
		g.fillStyle = sh; g.fillRect(0, 0, W, H);
		const cx = W * 0.25, cy = H * 0.5, R = 132; // ≈ 46° iris
		const c = new THREE.Color(hex);
		const css = (k: number, l = 0) => { const x = c.clone().multiplyScalar(k).lerp(new THREE.Color('#fff'), l); return `rgb(${x.r * 255 | 0},${x.g * 255 | 0},${x.b * 255 | 0})`; };
		const gr = g.createRadialGradient(cx, cy, 10, cx, cy, R);
		gr.addColorStop(0, css(1.1, 0.25)); gr.addColorStop(0.4, css(0.95, 0.08)); gr.addColorStop(0.72, css(0.62)); gr.addColorStop(0.9, css(0.32)); gr.addColorStop(1, css(0.1));
		g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
		// radial fibres
		for (let i = 0; i < 160; i++) {
			const a = (i / 160) * Math.PI * 2 + Math.random() * 0.03, r0 = 34 + Math.random() * 10, r1 = R * (0.75 + Math.random() * 0.2);
			g.strokeStyle = Math.random() < 0.5 ? css(1.4, 0.3).replace('rgb', 'rgba').replace(')', ',.35)') : css(0.5).replace('rgb', 'rgba').replace(')', ',.3)');
			g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
		}
		// golden ring around pupil
		const ring = g.createRadialGradient(cx, cy, 30, cx, cy, 64); ring.addColorStop(0, 'rgba(255,200,90,.45)'); ring.addColorStop(1, 'rgba(255,200,90,0)');
		g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, 64, 0, 7); g.fill();
		g.fillStyle = '#050505'; g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill();
	});
}

function drawMouth(g: CanvasRenderingContext2D, W: number, H: number, e: Expr) {
	g.clearRect(0, 0, W, H);
	const lip = '#9b3440', dark = '#3a0d14', teeth = '#fffdf8', tongue = '#ef6f86';
	g.lineCap = 'round'; g.lineJoin = 'round';
	const cx = W / 2, cy = H * 0.42;
	if (e === 'smirk') {
		// cheeky lopsided smile with the top teeth showing
		const L = [cx - 100, cy - 6], R = [cx + 112, cy - 22];
		g.save();
		g.beginPath(); g.moveTo(L[0], L[1]); g.bezierCurveTo(cx - 40, cy + 8, cx + 40, cy + 4, R[0], R[1]); g.bezierCurveTo(cx + 70, cy + 70, cx - 50, cy + 66, L[0], L[1]); g.closePath();
		g.fillStyle = dark; g.fill(); g.clip();
		g.fillStyle = teeth; g.beginPath(); g.moveTo(cx - 90, cy - 4); g.bezierCurveTo(cx - 30, cy + 10, cx + 40, cy + 6, cx + 100, cy - 18); g.lineTo(cx + 90, cy + 22); g.bezierCurveTo(cx + 30, cy + 40, cx - 40, cy + 38, cx - 90, cy + 14); g.fill();
		g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = -2; x <= 2; x++) g.fillRect(cx + x * 30 + 6, cy, 2, 26);
		g.fillStyle = tongue; g.beginPath(); g.ellipse(cx + 8, cy + 66, 60, 26, -0.08, 0, 7); g.fill();
		g.restore();
		g.strokeStyle = lip; g.lineWidth = 8;
		g.beginPath(); g.moveTo(L[0], L[1]); g.bezierCurveTo(cx - 40, cy + 8, cx + 40, cy + 4, R[0], R[1]); g.stroke();
		g.lineWidth = 6; g.beginPath(); g.moveTo(R[0], R[1]); g.bezierCurveTo(cx + 70, cy + 70, cx - 50, cy + 66, L[0], L[1]); g.stroke();
		// cheek creases at the corners
		g.strokeStyle = 'rgba(150,60,70,.45)'; g.lineWidth = 6;
		g.beginPath(); g.arc(R[0] + 4, R[1] + 8, 16, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
		g.beginPath(); g.arc(L[0] - 4, L[1] + 4, 12, -Math.PI * 0.6, -Math.PI * 0.05); g.stroke();
		// lower lip sheen
		g.fillStyle = 'rgba(255,170,180,.35)'; g.beginPath(); g.ellipse(cx + 10, cy + 70, 34, 6, -0.05, 0, 7); g.fill();
		return;
	}
	if (e === 'smile' || e === 'happy') {
		const w = e === 'happy' ? 112 : 96, d = e === 'happy' ? 46 : 36;
		g.strokeStyle = lip; g.lineWidth = 11;
		g.beginPath(); g.moveTo(cx - w, cy - 6); g.quadraticCurveTo(cx, cy + d * 2, cx + w, cy - 6); g.stroke();
		// dimples
		g.lineWidth = 7; g.strokeStyle = 'rgba(155,52,64,.6)';
		g.beginPath(); g.arc(cx - w - 6, cy - 2, 12, -0.6, 1.0); g.stroke();
		g.beginPath(); g.arc(cx + w + 6, cy - 2, 12, Math.PI - 1.0, Math.PI + 0.6); g.stroke();
		return;
	}
	if (e === 'o') {
		g.fillStyle = dark; g.beginPath(); g.ellipse(cx, cy + 22, 34, 44, 0, 0, 7); g.fill();
		g.fillStyle = tongue; g.beginPath(); g.ellipse(cx, cy + 50, 22, 14, 0, 0, 7); g.fill();
		g.strokeStyle = lip; g.lineWidth = 8; g.beginPath(); g.ellipse(cx, cy + 22, 34, 44, 0, 0, 7); g.stroke();
		return;
	}
	// grin / tongue: open D-shaped mouth with teeth
	const w = 118, d = 104;
	g.save();
	g.beginPath(); g.moveTo(cx - w, cy - 10); g.quadraticCurveTo(cx, cy - 2, cx + w, cy - 10); g.quadraticCurveTo(cx + w * 0.72, cy + d, cx, cy + d); g.quadraticCurveTo(cx - w * 0.72, cy + d, cx - w, cy - 10); g.closePath();
	g.fillStyle = dark; g.fill(); g.clip();
	g.fillStyle = teeth; g.fillRect(cx - w, cy - 20, w * 2, 40);
	g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = -3; x <= 3; x++) g.fillRect(cx + x * 30, cy - 10, 2, 28);
	g.fillStyle = tongue; g.beginPath(); g.ellipse(cx, cy + d + (e === 'tongue' ? 10 : 18), 70, 52, 0, 0, 7); g.fill();
	g.restore();
	g.strokeStyle = lip; g.lineWidth = 9;
	g.beginPath(); g.moveTo(cx - w, cy - 10); g.quadraticCurveTo(cx, cy - 2, cx + w, cy - 10); g.quadraticCurveTo(cx + w * 0.72, cy + d, cx, cy + d); g.quadraticCurveTo(cx - w * 0.72, cy + d, cx - w, cy - 10); g.stroke();
	if (e === 'tongue') { g.fillStyle = tongue; g.beginPath(); g.ellipse(cx + 20, cy + d + 6, 34, 30, 0.2, 0, 7); g.fill(); g.strokeStyle = '#c84a64'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 20, cy + d - 8); g.lineTo(cx + 22, cy + d + 22); g.stroke(); }
}

function face(head: THREE.Bone, skull: THREE.Mesh, skin: THREE.Material, browMat: THREE.Material, eyeHex: string, lashes: boolean, skinHex: string): Face {
	const earMat = skinMat(new THREE.Color(skinHex).lerp(new THREE.Color('#ff7a7a'), 0.22).getStyle());
	const earInner = skinMat(new THREE.Color(skinHex).lerp(new THREE.Color('#d0505a'), 0.4).getStyle());
	const eyes: THREE.Group[] = [], lids: THREE.Group[] = [], lower: THREE.Group[] = [], brows: THREE.Group[] = [];
	const RE = 0.055;
	const eyeMat = new THREE.MeshPhysicalMaterial({ map: irisTexture(eyeHex), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.05, envMapIntensity: 0.5 });
	const lidMat = (skin as THREE.MeshPhysicalMaterial).clone(); lidMat.side = THREE.DoubleSide; lidMat.vertexColors = false;
	const lashMat = new THREE.MeshStandardMaterial({ color: '#1a1010', roughness: 0.6 });
	const glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
	const lowLash = new THREE.MeshStandardMaterial({ color: '#4a2a26', roughness: 0.7 });
	const ductMat = new THREE.MeshPhysicalMaterial({ color: '#e88a92', roughness: 0.2, clearcoat: 1 });
	const lensMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.035, clearcoat: 1, depthWrite: false, envMapIntensity: 0.4 });
	EYE_DIR.forEach((dir, i) => {
		const s = i ? -1 : 1;
		const surf = headSurface(dir);
		const socket = new THREE.Group(); // fixed frame: lids & lashes live here
		socket.position.copy(surf).addScaledVector(dir, -RE * 0.66);
		socket.rotation.y = s * 0.2; socket.scale.set(1, 1.12, 1);
		head.add(socket);
		const eye = new THREE.Group(); socket.add(eye);
		const ball = mesh(new THREE.SphereGeometry(RE, 48, 32), eyeMat, eye); ball.castShadow = false;
		const lens = mesh(new THREE.SphereGeometry(RE * 0.62, 32, 16, 0, Math.PI * 2, 0, 0.9), lensMat, eye, [0, 0, RE * 0.46]); lens.rotation.x = Math.PI / 2; lens.castShadow = false;
		// catchlights: flat discs lying on the cornea (inside the lids)
		for (const [x, y, r] of [[0.28, 0.3, 0.15], [-0.24, -0.27, 0.07]]) {
			const n = V(x, y, Math.sqrt(1 - x * x - y * y));
			const g = mesh(ellipsoid(RE * r, RE * r, RE * r * 0.15, 16), glint, eye, n.clone().multiplyScalar(RE * 1.03), false);
			g.quaternion.setFromUnitVectors(V(0, 0, 1), n);
		}
		eyes.push(eye);
		// upper lid: a hemispherical shell that rotates down over the eye
		const lid = new THREE.Group(); socket.add(lid);
		const shellR = RE * 1.07;
		mesh(new THREE.SphereGeometry(shellR, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, lid).castShadow = false;
		// lash line along the lid's rim (front half), flicked out at the outer corner
		const lashPts: THREE.Vector3[] = [];
		for (let k = 0; k <= 16; k++) { const a = Math.PI * (0.08 + 0.84 * k / 16); lashPts.push(V(Math.cos(a) * shellR * 1.01, 0, Math.sin(a) * shellR * 1.01)); }
		const lashCurve = new THREE.CatmullRomCurve3(lashPts);
		{ // heavy tapered lash line: thick in the middle/outer corner, thin at the inner corner
			const rings: Ring[] = lashCurve.getPoints(28).map((p, k) => { const u = k / 28, t = s > 0 ? 1 - u : u; return { p, rx: 0.0012 + 0.0052 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62), rz: 0.0022 + 0.0022 * t }; });
			const lg = tube(rings, { radial: 8, up: V(0, 1, 0) }); lg.deleteAttribute('skinIndex'); lg.deleteAttribute('skinWeight');
			mesh(lg, lashMat, lid, undefined, false);
		}
		if (lashes) for (let k = 0; k < 4; k++) {
			const a = Math.PI * (s > 0 ? 0.08 + k * 0.07 : 0.92 - k * 0.07);
			const base = V(Math.cos(a) * shellR * 0.98, 0, Math.sin(a) * shellR * 0.98);
			const out = base.clone().normalize();
			const c = new THREE.QuadraticBezierCurve3(base, base.clone().addScaledVector(out, 0.009).add(V(0, 0.004, 0)), base.clone().addScaledVector(out, 0.016).add(V(0, 0.013 - k * 0.002, 0)));
			mesh(new THREE.TubeGeometry(c, 8, 0.0024 - k * 0.0003, 5), lashMat, lid, undefined, false);
		}
		lids.push(lid);
		const low = new THREE.Group(); socket.add(low);
		mesh(new THREE.SphereGeometry(shellR * 0.985, 40, 10, 0, Math.PI * 2, Math.PI * 0.7, Math.PI * 0.3), lidMat, low).castShadow = false;
		lower.push(low);
		// eyelid crease, lower lash line, tear duct
		const arc = (R: number, el: number, from: number, to: number) => {
			const pts: THREE.Vector3[] = [];
			for (let k = 0; k <= 16; k++) { const az = Math.PI * (from + (to - from) * k / 16); pts.push(V(Math.cos(az) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(az) * Math.cos(el) * R)); }
			return new THREE.CatmullRomCurve3(pts);
		};
		mesh(new THREE.TubeGeometry(arc(shellR * 0.99, -0.62, 0.2, 0.8), 24, 0.0009, 5), lowLash, low, undefined, false);
		mesh(new THREE.SphereGeometry(0.0055, 12, 8), ductMat, socket, [-s * shellR * 0.9, -0.006, shellR * 0.3], false);
		// brow: tapered arc hugging the forehead
		const bg = new THREE.Group(); head.add(bg);
		const pts: THREE.Vector3[] = [];
		// thick, bushy brows: a tapered core plus little hair strands flicking up and out
		const browAt = (t: number, lift = 0.004) => headSurface(V(s * (0.14 + 0.36 * t), 0.43 + 0.07 * Math.sin(t * Math.PI * 0.9) - 0.07 * t * t, 0.9 - 0.22 * t), lift);
		for (let k = 0; k <= 10; k++) pts.push(browAt(k / 10));
		const rings: Ring[] = pts.map((p, k) => { const t = k / 10; return { p, rx: 0.0125 * (1 - 0.75 * t * t) + 0.0015, rz: 0.0045 }; });
		const bgeo = tube(rings, { radial: 12, up: V(0, 0, 1) }); bgeo.deleteAttribute('skinIndex'); bgeo.deleteAttribute('skinWeight');
		mesh(bgeo, browMat, bg, undefined, false);
		for (let k = 0; k < 9; k++) {
			const t = 0.03 + k * 0.1, a = browAt(t, 0.005), b = browAt(Math.min(1, t + 0.14), 0.007).add(V(0, 0.007 - t * 0.004, 0));
			const sg = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(V(0, 0.004, 0.002)), b), 6, 0.0026 * (1 - t * 0.6), 5);
			mesh(sg, browMat, bg, undefined, false);
		}
		brows.push(bg);
	});
	// ears
	[1, -1].forEach((s) => {
		// big cupped ears that stick out (pinker, thin enough to glow)
		const p = headSurface(V(s, -0.1, 0.02), -0.012);
		const ear = new THREE.Group(); ear.position.copy(p); ear.rotation.set(0, s * 0.62, s * 0.12); head.add(ear);
		mesh(ellipsoid(0.014, 0.05, 0.036), earMat, ear, [s * 0.012, 0, 0]);
		const bowl = mesh(ellipsoid(0.008, 0.036, 0.024), earInner, ear, [s * 0.021, 0.002, 0.004]); bowl.castShadow = false;
		const rim = new THREE.EllipseCurve(0, 0, 0.034, 0.048, -Math.PI * 0.6, Math.PI * 0.75, false, 0);
		const rp = rim.getPoints(24).map((q) => V(s * 0.022, q.y, q.x * 0.72));
		mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 32, 0.0062, 8), earMat, ear);
	});

	// mouth & face paint: decals projected onto the skull
	skull.updateMatrixWorld(true);
	head.updateMatrixWorld(true);
	const toWorld = (p: THREE.Vector3) => p.clone().applyMatrix4(skull.matrixWorld);
	const mcv = document.createElement('canvas'); mcv.width = 256; mcv.height = 128;
	const mtex = new THREE.CanvasTexture(mcv); mtex.colorSpace = THREE.SRGBColorSpace; mtex.anisotropy = 8;
	const mMat = new THREE.MeshPhysicalMaterial({ map: mtex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.4, clearcoat: 0.3 });
	const mPos = toWorld(headSurface(V(0, -0.57, 0.82)));
	const mGeo = new DecalGeometry(skull, mPos, new THREE.Euler(0.6, 0, 0), V(0.1, 0.05, 0.08));
	const inv = new THREE.Matrix4().copy(head.matrixWorld).invert();
	mGeo.applyMatrix4(inv);
	const mouth = mesh(mGeo, mMat, head, undefined, false);
	const ncv = canvasTex(128, 64, (g) => {
		g.clearRect(0, 0, 128, 64);
		for (const x of [40, 88]) { const gr = g.createRadialGradient(x, 34, 1, x, 34, 16); gr.addColorStop(0, 'rgba(90,25,30,.85)'); gr.addColorStop(0.6, 'rgba(140,50,55,.35)'); gr.addColorStop(1, 'rgba(140,50,55,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, 34, 14, 9, x < 64 ? 0.4 : -0.4, 0, 7); g.fill(); }
	});
	ncv.wrapS = ncv.wrapT = THREE.ClampToEdgeWrapping;
	const nGeo = new DecalGeometry(skull, toWorld(headSurface(V(0, -0.34, 0.94))), new THREE.Euler(1.05, 0, 0), V(0.05, 0.025, 0.05));
	nGeo.applyMatrix4(inv);
	mesh(nGeo, new THREE.MeshStandardMaterial({ map: ncv, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.6 }), head, undefined, false);
		const pcv = document.createElement('canvas'); pcv.width = 512; pcv.height = 256;
	const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
	const pGeo = new DecalGeometry(skull, toWorld(headSurface(V(0, -0.25, 0.97))), new THREE.Euler(0.2, 0, 0), V(0.26, 0.13, 0.2));
	pGeo.applyMatrix4(inv);
	const paintMesh = mesh(pGeo, new THREE.MeshPhysicalMaterial({ map: ptex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: 0.45 }), head, undefined, false);
	paintMesh.visible = false;

	const f: Face = {
		eyes, lids, lower, brows, mouth, look: new THREE.Vector2(), blink: 0, squint: 0, brow: 0, expr: 'smile',
		setExpr(e) { if (e === f.expr && mtex.version > 0) return; f.expr = e; drawMouth(mcv.getContext('2d')!, 256, 128, e); mtex.needsUpdate = true; },
		paint(draw) { const g = pcv.getContext('2d')!; g.clearRect(0, 0, 512, 256); if (draw) draw(g, 512, 256); ptex.needsUpdate = true; paintMesh.visible = !!draw; }
	};
	f.expr = 'o'; f.setExpr('smirk');
	return f;
}

/** per-frame face update: blinks, eye darts, lids follow gaze */
export function updateFace(f: Face) {
	const open = 1 - f.blink;
	f.eyes.forEach((e, i) => {
		e.rotation.set(-f.look.y * 0.35, f.look.x * 0.45, 0);
		// lid rests just above the iris and tracks vertical gaze; blink rotates it down past the equator
		const rest = -0.62 - f.look.y * 0.25 + f.squint * 0.35;
		f.lids[i].rotation.x = rest * open + 0.3 * (1 - open);
		f.lower[i].rotation.x = -0.05 - f.squint * 0.25 - (1 - open) * 0.1;
		f.brows[i].position.y = f.brow * 0.012;
		f.brows[i].rotation.z = (i ? -1 : 1) * f.brow * 0.08;
	});
}

// ------------------------------------------------------------------ hands
function hands(rig: ReturnType<typeof skeleton>, skin: THREE.Material) {
	const fingers: THREE.Group[][] = [];
	const nailMat = new THREE.MeshPhysicalMaterial({ color: '#f6c8c4', roughness: 0.25, clearcoat: 1 });
	rig.hand.forEach((h, i) => {
		const s = i ? -1 : 1;
		const g = new THREE.Group(); h.add(g); g.rotation.set(0, -s * Math.PI / 2 * 0.85, 0);
		const palm = mesh(ellipsoid(0.024, 0.03, 0.013), skin, g, [0, -0.026, 0.002]);
		palm.rotation.z = s * 0.05;
		const list: THREE.Group[] = [];
		for (let k = 0; k < 4; k++) {
			const f = new THREE.Group(); f.position.set(s * (0.016 - k * 0.0105), -0.05, 0.004); g.add(f);
			const len = [0.026, 0.03, 0.029, 0.023][k], r = 0.0064 - k * 0.0003;
			const a = new THREE.CapsuleGeometry(r, len * 0.5, 4, 10); a.translate(0, -len * 0.25, 0);
			mesh(a, skin, f);
			const tip = new THREE.Group(); tip.position.y = -len * 0.5; f.add(tip);
			const b = new THREE.CapsuleGeometry(r * 0.93, len * 0.42, 4, 10); b.translate(0, -len * 0.21, 0);
			mesh(b, skin, tip);
			const nail = mesh(ellipsoid(r * 0.72, r * 0.95, r * 0.28, 12), nailMat, tip, [0, -len * 0.42 - r * 0.25, -r * 0.72], false); nail.rotation.x = 0.25;
			f.rotation.x = -0.25; tip.rotation.x = -0.35; f.rotation.z = s * (k - 1.5) * 0.08;
			list.push(f);
		}
		const th = new THREE.Group(); th.position.set(s * 0.02, -0.022, 0.012); g.add(th);
		const tg = new THREE.CapsuleGeometry(0.0072, 0.022, 4, 10); tg.translate(0, -0.012, 0);
		mesh(tg, skin, th); th.rotation.set(-0.5, 0, s * 0.7);
		list.push(th);
		fingers.push(list);
	});
	return fingers;
}
/** 0 = relaxed, 1 = fist/grip */
export function curl(fingers: THREE.Group[][], i: number, k: number) {
	fingers[i].forEach((f, n) => {
		if (n === 4) { f.rotation.x = -(0.5 + k * 0.6); return; }
		f.rotation.x = -(0.25 + k * 1.2); (f.children[1] as THREE.Group).rotation.x = -(0.35 + k * 1.3);
	});
}

// ------------------------------------------------------------------ build
export function buildBody(o: { skin: string; eyes: string; brow: string; lashes: boolean; hideTorso?: boolean; hideLegs?: [number, number]; hideArms?: [number, number] }): Rig {
	const r = skeleton();
	const skin = skinMat(o.skin, true);
	const bodySkin = skinMat(o.skin);
	const ix = r.index;
	// torso (hidden under most tops, but needed for vests / swimsuits)
	if (!o.hideTorso) skinned(tube(torsoRings(ix), { radial: 32 }), bodySkin, r.skeleton, r.root);
	// neck
	skinned(tube([{ p: V(0, 0.76, -0.004), rx: 0.03, rz: 0.03, w: [[ix.chest, 1]] }, { p: V(0, 0.8, -0.002), rx: 0.027, rz: 0.028, w: [[ix.neck, 1]] }, { p: V(0, 0.86, 0.0), rx: 0.03, rz: 0.03, w: [[ix.head, 1]] }], { radial: 20 }), bodySkin, r.skeleton, r.root);
	[0, 1].forEach((i) => {
		skinned(tube(armRings(ix, i, 0, o.hideArms?.[i] ?? 1), { radial: 18, capStart: true }), bodySkin, r.skeleton, r.root);
		skinned(tube(legRings(ix, i, 0, 1, o.hideLegs?.[i] ?? 0), { radial: 20 }), bodySkin, r.skeleton, r.root);
	});
	const fingers = hands(r, bodySkin);
	// head
	const skull = mesh(skullGeometry(o.skin), skin, r.head);
	// brows: fine hair strands running along the brow
	const browTex = canvasTex(64, 256, (g) => {
		g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 256);
		for (let i = 0; i < 140; i++) { const x = Math.random() * 64, v = 150 + Math.random() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.6 + Math.random(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 6, 256); g.stroke(); }
	}, [3, 1]);
	const browMat = new THREE.MeshStandardMaterial({ color: o.brow, roughness: 0.6, map: browTex, bumpMap: browTex, bumpScale: 0.6 });
	const f = face(r.head, skull, bodySkin, browMat, o.eyes, o.lashes, o.skin);
	r.head.scale.setScalar(1.17); // big head, small body
	r.foot.forEach((f) => f.scale.setScalar(1.15)); // chunky cartoon shoes
	return { ...r, face: f, skull, fingers };
}
