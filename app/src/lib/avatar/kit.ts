// Shared building blocks for the avatar: materials, canvas textures, skinned tube geometry,
// and a little verlet physics solver for hair, cloth, tails and anything else that should swing.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rand = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const shade = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// ---------------------------------------------------------------- materials
/** Fine skin pores (tiling normal map) and matching roughness break-up. */
let _pores: THREE.Texture | null = null, _poresR: THREE.Texture | null = null;
const pores = () => _pores ??= canvasTex(256, 256, (g) => {
	g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 2600; i++) {
		const x = Math.random() * 256, y = Math.random() * 256, r = 0.6 + Math.random() * 1.3;
		const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.6);
		gr.addColorStop(0, 'rgba(128,128,255,0)'); gr.addColorStop(0.5, `rgba(${Math.random() < 0.5 ? 100 : 156},${Math.random() < 0.5 ? 100 : 156},250,.55)`); gr.addColorStop(1, 'rgba(128,128,255,0)');
		g.fillStyle = gr; g.fillRect(x - 3, y - 3, 6, 6);
	}
}, [14, 10], false);
const poresRough = () => _poresR ??= canvasTex(256, 256, (g) => {
	g.fillStyle = 'rgb(255,255,255)'; g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 900; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 0, 7); g.fill(); }
}, [6, 4], false);

/** Subtle skin colour variation: warm/cool mottling and tiny darker specks (multiplies the base colour). */
let _skinVar: THREE.Texture | null = null;
const skinVar = () => _skinVar ??= canvasTex(512, 512, (g) => {
	g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 260; i++) {
		const x = Math.random() * 512, y = Math.random() * 512, r = 12 + Math.random() * 46;
		const warm = Math.random() < 0.6;
		const gr = g.createRadialGradient(x, y, 0, x, y, r);
		gr.addColorStop(0, warm ? 'rgba(255,205,195,.22)' : 'rgba(235,235,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
	}
	for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(200,140,130,${Math.random() * 0.12})`; g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
}, [3, 2]);

/** Skin with a cheap subsurface look: wrapped diffuse + a warm red glow at the light's terminator. */
export const skinMat = (hex: string, vertexColors = false) => {
	const m = new THREE.MeshPhysicalMaterial({
		color: hex, vertexColors, roughness: 0.52, sheen: 0.5, sheenRoughness: 0.5,
		sheenColor: new THREE.Color('#ff8a6a').multiplyScalar(0.35), clearcoat: 0.08, clearcoatRoughness: 0.4,
		emissive: new THREE.Color(hex).lerp(new THREE.Color('#ff4a3a'), 0.4).multiplyScalar(0.035)
	});
	m.normalMap = pores(); m.normalScale.set(0.35, 0.35);
	m.map = skinVar();
	m.roughnessMap = poresRough();
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
			'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
			`reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
			float sssN = dot( geometryNormal, directLight.direction );
			float sssW = saturate( ( sssN + 0.5 ) / 1.5 ) - saturate( sssN );
			reflectedLight.directDiffuse += directLight.color * material.diffuseContribution * vec3( 1.0, 0.32, 0.22 ) * sssW * 0.55;`));
	};
	m.customProgramCacheKey = () => 'skin-sss';
	return m;
};
export const clothMat = (o: { color?: THREE.ColorRepresentation; map?: THREE.Texture | null; rough?: number; sheen?: number; normalMap?: THREE.Texture | null; side?: THREE.Side; emissive?: string; emissiveMap?: THREE.Texture | null; transparent?: boolean; opacity?: number }) =>
	new THREE.MeshPhysicalMaterial({
		color: o.color ?? '#fff', map: o.map ?? null, roughness: o.rough ?? 0.85, sheen: o.sheen ?? 1, sheenRoughness: 0.6,
		sheenColor: new THREE.Color(o.color ?? '#fff').lerp(new THREE.Color('#fff'), 0.6).multiplyScalar(0.4),
		normalMap: o.normalMap ?? null, side: o.side ?? THREE.FrontSide,
		emissive: o.emissive ?? '#000', emissiveMap: o.emissiveMap ?? null, emissiveIntensity: o.emissive ? 1 : 0,
		transparent: o.transparent ?? false, opacity: o.opacity ?? 1
	});
export const plastic = (c: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.8, clearcoatRoughness: 0.2 });
export const metal = (c: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: rough, clearcoat: 0.3 });
export const glass = (c: THREE.ColorRepresentation = '#ffffff', opacity = 0.25) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.02, metalness: 0, clearcoat: 1, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.5 });
export const glow = (c: THREE.ColorRepresentation, k = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4 });
/** Hair: vertex-coloured (root→tip ombré + per-clump variation) with an anisotropic sheen. */
export const hairMat = () => new THREE.MeshPhysicalMaterial({
	color: '#ffffff', vertexColors: true, roughness: 0.42, anisotropy: 0.85, anisotropyRotation: Math.PI / 2,
	sheen: 0.7, sheenRoughness: 0.3, sheenColor: new THREE.Color('#fff4e0').multiplyScalar(0.25), clearcoat: 0.25, clearcoatRoughness: 0.35, side: THREE.DoubleSide
});

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number] = [1, 1], srgb = true) {
	const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
	draw(cv.getContext('2d')!, w, h);
	const t = new THREE.CanvasTexture(cv);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
	return t;
}
export const noise = (g: CanvasRenderingContext2D, w: number, h: number, a = 0.05, n = 3000, s = 2) => {
	for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, s, s); }
};
/** A tiling fabric weave normal map (shared). */
let _weave: THREE.Texture | null = null;
export const weave = () => _weave ??= canvasTex(128, 128, (g) => {
	g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 128, 128);
	for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) {
		const o = ((x + y) / 4) % 2 ? 1 : -1;
		g.fillStyle = `rgb(${128 + o * 40},${128 - o * 40},235)`; g.fillRect(x, y, 2, 4); g.fillRect(x + 2, y, 2, 2);
	}
}, [24, 24], false);
/** Chunky knit normal map. */
let _knit: THREE.Texture | null = null;
export const knit = () => _knit ??= canvasTex(128, 128, (g) => {
	g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 128, 128);
	for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) {
		const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgb(70,128,230)'); gr.addColorStop(1, 'rgb(186,128,230)');
		g.fillStyle = gr; g.beginPath(); g.ellipse(x + 4, y + 8, 4, 8, 0.35, 0, 7); g.fill();
		const g2 = g.createLinearGradient(x + 8, 0, x + 16, 0); g2.addColorStop(0, 'rgb(70,128,230)'); g2.addColorStop(1, 'rgb(186,128,230)');
		g.fillStyle = g2; g.beginPath(); g.ellipse(x + 12, y + 8, 4, 8, -0.35, 0, 7); g.fill();
	}
}, [10, 10], false);

// ---------------------------------------------------------------- mesh helpers
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D, pos?: [number, number, number] | THREE.Vector3, shadow = true) {
	const x = new THREE.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = true;
	if (pos) Array.isArray(pos) ? x.position.set(...pos) : x.position.copy(pos);
	parent?.add(x); return x;
}
export const ellipsoid = (rx: number, ry: number, rz: number, seg = 32) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); g.scale(rx, ry, rz); return g; };

// ---------------------------------------------------------------- tubes (optionally skinned)
export type Ring = {
	p: THREE.Vector3; rx: number; rz?: number;
	/** bone influences for this ring (index into the skeleton, weight) */
	w?: [number, number][];
	/** superellipse exponent: 2 = ellipse, >2 = boxier */
	n?: number;
	/** offset the centre forward (+z of the frame) for shaped cross-sections */
};
/**
 * A smooth tube through a list of rings, with rounded caps, uv (u around, v along), normals,
 * tangents along the tube, and skin weights interpolated between rings.
 * `up` fixes the cross-section frame so "z" of each ring points that way (default +z = front).
 */
export function tube(rings: Ring[], o: { radial?: number; capStart?: boolean; capEnd?: boolean; up?: THREE.Vector3; open?: boolean; flare?: number } = {}) {
	const radial = o.radial ?? 24;
	const up = o.up ?? V(0, 0, 1);
	// rounded caps: add extra rings
	const R: Ring[] = [];
	const capRings = (a: Ring, b: Ring, rev: boolean) => {
		const out: Ring[] = [];
		const dir = a.p.clone().sub(b.p).normalize();
		const rr = Math.max(a.rx, a.rz ?? a.rx);
		for (let i = 5; i >= 1; i--) {
			const th = (i / 5) * (Math.PI / 2);
			out.push({ ...a, p: a.p.clone().addScaledVector(dir, Math.sin(th) * rr * 0.9), rx: Math.max(1e-4, a.rx * Math.cos(th)), rz: Math.max(1e-4, (a.rz ?? a.rx) * Math.cos(th)) });
		}
		return rev ? out.reverse() : out;
	};
	if (o.capStart !== false && !o.open) R.push(...capRings(rings[0], rings[1], false));
	R.push(...rings);
	if (o.capEnd !== false && !o.open) R.push(...capRings(rings.at(-1)!, rings.at(-2)!, true));

	const n = R.length, cols = radial + 1;
	const pos = new Float32Array(n * cols * 3), nor = new Float32Array(n * cols * 3), uv = new Float32Array(n * cols * 2), tan = new Float32Array(n * cols * 4);
	const skI = new Uint16Array(n * cols * 4), skW = new Float32Array(n * cols * 4);
	let len = 0; const acc = [0]; for (let i = 1; i < n; i++) { len += R[i].p.distanceTo(R[i - 1].p); acc.push(len); }
	const T = V(), N = V(), B = V(), P = V();
	for (let i = 0; i < n; i++) {
		const r = R[i];
		T.copy(R[Math.min(n - 1, i + 1)].p).sub(R[Math.max(0, i - 1)].p).normalize();
		// frame: N points as close to `up` as possible, B = T × N
		N.copy(up).addScaledVector(T, -up.dot(T));
		if (N.lengthSq() < 1e-6) N.set(1, 0, 0).addScaledVector(T, -T.x);
		N.normalize(); B.crossVectors(N, T).normalize();
		const ex = r.n ?? 2;
		for (let j = 0; j < cols; j++) {
			const a = (j / radial) * Math.PI * 2;
			const c = Math.cos(a), s = Math.sin(a);
			const se = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / ex);
			const x = se(s) * r.rx, z = se(c) * (r.rz ?? r.rx);
			P.copy(r.p).addScaledVector(B, x).addScaledVector(N, z);
			const k = (i * cols + j);
			pos.set([P.x, P.y, P.z], k * 3);
			uv.set([j / radial, acc[i] / (len || 1)], k * 2);
			tan.set([T.x, T.y, T.z, 1], k * 4);
			const w = r.w ?? [[0, 1]];
			for (let q = 0; q < 4; q++) { skI[k * 4 + q] = w[q]?.[0] ?? 0; skW[k * 4 + q] = w[q]?.[1] ?? 0; }
		}
	}
	const idx: number[] = [];
	for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
		const a = i * cols + j, b = a + cols;
		idx.push(a, b, a + 1, b, b + 1, a + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
	g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skI, 4));
	g.setAttribute('skinWeight', new THREE.BufferAttribute(skW, 4));
	g.setIndex(idx);
	g.computeVertexNormals();
	// seam: average normals of first/last column so there's no crease
	const nn = g.attributes.normal as THREE.BufferAttribute;
	for (let i = 0; i < n; i++) {
		const a = i * cols, b = a + radial;
		const x = (nn.getX(a) + nn.getX(b)) / 2, y = (nn.getY(a) + nn.getY(b)) / 2, z = (nn.getZ(a) + nn.getZ(b)) / 2;
		const l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l);
	}
	return g;
}

/**
 * Rings along a polyline of joints, sampled densely, with weights that blend smoothly across each joint.
 * joints[i] carries bones[i]; radius(s) gives [rx, rz] at s ∈ [0,1] along the whole length.
 */
export function limbRings(joints: THREE.Vector3[], bones: number[], radius: (s: number) => [number, number], per = 8, blend = 0.3): Ring[] {
	const segL = joints.slice(1).map((p, i) => p.distanceTo(joints[i]));
	const total = segL.reduce((a, b) => a + b, 0);
	const out: Ring[] = [];
	let run = 0;
	for (let k = 0; k < joints.length - 1; k++) {
		for (let i = 0; i <= per; i++) {
			if (k > 0 && i === 0) continue;
			const t = i / per;
			const p = joints[k].clone().lerp(joints[k + 1], t);
			const s = (run + segL[k] * t) / total;
			const w: [number, number][] = [];
			const me = bones[k];
			if (t < blend && k > 0) { const f = 0.5 + 0.5 * smooth(0, blend, t); w.push([me, f], [bones[k - 1], 1 - f]); }
			else if (t > 1 - blend && k + 1 < bones.length) { const f = 0.5 + 0.5 * (1 - smooth(1 - blend, 1, t)); w.push([me, f], [bones[k + 1], 1 - f]); }
			else w.push([me, 1]);
			const [rx, rz] = radius(s);
			out.push({ p, rx, rz, w });
		}
		run += segL[k];
	}
	return out;
}

/** Make a skinned mesh on an existing skeleton. Geometry is in skeleton (bind) space. */
export function skinned(geo: THREE.BufferGeometry, mat: THREE.Material, skeleton: THREE.Skeleton, parent: THREE.Object3D) {
	const m = new THREE.SkinnedMesh(geo, mat);
	m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
	m.bind(skeleton, new THREE.Matrix4());
	parent.add(m);
	return m;
}

// ---------------------------------------------------------------- verlet physics
export type Collider = { a: THREE.Object3D; b?: THREE.Object3D; oa?: THREE.Vector3; ob?: THREE.Vector3; r: number };

type Col = { bones: THREE.Bone[]; P: THREE.Vector3[]; Q: THREE.Vector3[]; rest: THREE.Vector3[] };
/**
 * A sheet of hanging bone chains (columns), simulated with verlet integration.
 * Build geometry in the anchor's space, then `skin()` it: each vertex maps to (column, s∈[0,1]).
 * s < 0 means "above the roots" and stays rigid with the anchor.
 */
export class Chain {
	readonly anchor: THREE.Object3D;
	readonly host: THREE.Object3D;
	readonly root = new THREE.Bone();
	readonly cols: Col[] = [];
	readonly segs: number;
	readonly segLen: number;
	readonly ring: boolean;
	readonly skeleton: THREE.Skeleton;
	stiffness: number; damping: number; gravity: number; pr: number; drag: number;
	private linkRest: number[][] = [];
	private started = false;

	constructor(o: {
		anchor: THREE.Object3D; roots: THREE.Vector3[]; dirs: THREE.Vector3[] | THREE.Vector3; length: number; segs?: number;
		stiffness?: number; damping?: number; gravity?: number; radius?: number; ring?: boolean; drag?: number;
	}) {
		this.anchor = o.anchor; this.segs = o.segs ?? 5; this.segLen = o.length / this.segs;
		this.stiffness = o.stiffness ?? 0.06; this.damping = o.damping ?? 0.08; this.gravity = o.gravity ?? 9.8; this.pr = o.radius ?? 0.01; this.ring = !!o.ring; this.drag = o.drag ?? 1;
		this.host = new THREE.Group(); // holds the bones; sits on the anchor at identity
		this.host.add(this.root);
		const bones: THREE.Bone[] = [this.root];
		o.roots.forEach((r, c) => {
			const d = (Array.isArray(o.dirs) ? o.dirs[c] : o.dirs).clone().normalize();
			const col: Col = { bones: [], P: [], Q: [], rest: [] };
			let parent: THREE.Object3D = this.root;
			for (let k = 0; k <= this.segs; k++) {
				const b = new THREE.Bone();
				if (k === 0) b.position.copy(r); else b.position.copy(d).multiplyScalar(this.segLen);
				parent.add(b); parent = b; col.bones.push(b); bones.push(b);
				col.rest.push(r.clone().addScaledVector(d, this.segLen * k));
				col.P.push(V()); col.Q.push(V());
			}
			this.cols.push(col);
		});
		for (let k = 0; k <= this.segs; k++) {
			const row: number[] = [];
			for (let c = 0; c < this.cols.length; c++) {
				const n = this.cols[(c + 1) % this.cols.length];
				row.push(this.cols[c].rest[k].distanceTo(n.rest[k]));
			}
			this.linkRest.push(row);
		}
		this.host.updateMatrixWorld(true);
		this.skeleton = new THREE.Skeleton(bones);
		this.anchor.add(this.host);
	}

	/** Assign skin weights from a mapper (vertex → [column (fractional), s]) and return the mesh. */
	skin(geo: THREE.BufferGeometry, mat: THREE.Material, map: (v: THREE.Vector3) => [number, number]) {
		const p = geo.attributes.position as THREE.BufferAttribute;
		const I = new Uint16Array(p.count * 4), W = new Float32Array(p.count * 4);
		const v = V(), nc = this.cols.length;
		const boneIdx = (c: number, k: number) => this.skeleton.bones.indexOf(this.cols[c].bones[k]);
		const cache = this.cols.map((_, c) => Array.from({ length: this.segs + 1 }, (_, k) => boneIdx(c, k)));
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i);
			let [c, s] = map(v);
			const ws: [number, number][] = [];
			const along = (col: number, f: number) => {
				if (s <= 0) { const k = clamp(-s / 0.08); ws.push([0, f * k], [cache[col][0], f * (1 - k)]); return; }
				const x = clamp(s) * this.segs, k = Math.min(this.segs - 1, Math.floor(x)), t = x - k;
				ws.push([cache[col][k], f * (1 - t)], [cache[col][k + 1], f * t]);
			};
			if (nc === 1) along(0, 1);
			else {
				if (this.ring) c = ((c % nc) + nc) % nc; else c = clamp(c, 0, nc - 1);
				const c0 = Math.floor(c) % nc, c1 = this.ring ? (c0 + 1) % nc : Math.min(nc - 1, c0 + 1), t = c - Math.floor(c);
				along(c0, 1 - t); if (t > 0) along(c1, t);
			}
			// keep the 4 strongest
			ws.sort((a, b) => b[1] - a[1]);
			const sum = ws.slice(0, 4).reduce((a, b) => a + b[1], 0) || 1;
			for (let q = 0; q < 4; q++) { I[i * 4 + q] = ws[q]?.[0] ?? 0; W[i * 4 + q] = (ws[q]?.[1] ?? 0) / sum; }
		}
		geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4));
		geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
		const m = new THREE.SkinnedMesh(geo, mat);
		m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
		this.host.add(m);
		m.bind(this.skeleton, new THREE.Matrix4());
		return m;
	}

	private tmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), qp: new THREE.Quaternion(), v: V(), w: V(), d: V() };
	step(dt: number, colliders: Collider[], wind: THREE.Vector3) {
		const { m, v, w } = this.tmp;
		this.anchor.updateWorldMatrix(true, false);
		m.copy(this.anchor.matrixWorld);
		const scale = v.setFromMatrixScale(m).x;
		const L = this.segLen * scale;
		const g = this.gravity * dt * dt, keep = 1 - this.damping;
		for (const col of this.cols) {
			for (let k = 0; k <= this.segs; k++) {
				const target = w.copy(col.rest[k]).applyMatrix4(m);
				if (!this.started || k === 0) { col.P[k].copy(target); col.Q[k].copy(target); continue; }
				const p = col.P[k], q = col.Q[k];
				const vx = (p.x - q.x) * keep, vy = (p.y - q.y) * keep, vz = (p.z - q.z) * keep;
				q.copy(p);
				const f = (k / this.segs) * this.drag;
				p.x += vx + wind.x * dt * dt * f; p.y += vy - g + wind.y * dt * dt * f; p.z += vz + wind.z * dt * dt * f;
				p.lerp(target, this.stiffness);
			}
		}
		this.started = true;
		for (let it = 0; it < 4; it++) {
			for (const col of this.cols) for (let k = 1; k <= this.segs; k++) {
				const a = col.P[k - 1], b = col.P[k];
				const d = this.tmp.d.copy(b).sub(a); const l = d.length() || 1e-6;
				const corr = (l - L) / l;
				if (k === 1) b.addScaledVector(d, -corr);
				else { a.addScaledVector(d, corr * 0.5); b.addScaledVector(d, -corr * 0.5); }
			}
			// keep neighbouring columns from spreading too far apart (cloth)
			if (this.cols.length > 1) for (let k = 1; k <= this.segs; k++) {
				const n = this.ring ? this.cols.length : this.cols.length - 1;
				for (let c = 0; c < n; c++) {
					const a = this.cols[c].P[k], b = this.cols[(c + 1) % this.cols.length].P[k];
					const rest = this.linkRest[k][c] * scale;
					const d = this.tmp.d.copy(b).sub(a); const l = d.length() || 1e-6;
					if (l > rest * 1.05 || l < rest * 0.5) { const corr = (l - (l > rest ? rest * 1.05 : rest * 0.5)) / l * 0.5; a.addScaledVector(d, corr); b.addScaledVector(d, -corr); }
				}
			}
			for (const cl of colliders) collide(this, cl, scale);
		}
		// write bone rotations: each bone points at the next particle
		const qp = this.tmp.qp, q = this.tmp.q, d = this.tmp.d;
		for (const col of this.cols) {
			for (let k = 0; k < this.segs; k++) {
				const b = col.bones[k];
				b.parent!.updateWorldMatrix(true, false);
				b.parent!.getWorldQuaternion(qp);
				const restDir = v.copy(col.bones[k + 1].position).normalize();
				d.copy(col.P[k + 1]).sub(col.P[k]);
				if (d.lengthSq() < 1e-12) continue;
				d.normalize().applyQuaternion(qp.invert());
				q.setFromUnitVectors(restDir, d);
				b.quaternion.copy(q);
				b.updateMatrixWorld(true);
				// re-seat the particle on the actual bone position to avoid drift
				col.bones[k + 1].getWorldPosition(col.P[k + 1]);
			}
		}
	}
}
const _a = V(), _b = V(), _c = V();
function collide(ch: Chain, cl: Collider, scale: number) {
	cl.a.updateWorldMatrix(true, false);
	_a.copy(cl.oa ?? V()).applyMatrix4(cl.a.matrixWorld);
	if (cl.b) { cl.b.updateWorldMatrix(true, false); _b.copy(cl.ob ?? V()).applyMatrix4(cl.b.matrixWorld); } else _b.copy(_a);
	const r = (cl.r + ch.pr) * scale;
	const ab = _c.copy(_b).sub(_a); const abl = ab.lengthSq();
	for (const col of ch.cols) for (let k = 1; k < col.P.length; k++) {
		const p = col.P[k];
		const t = abl > 0 ? clamp(V().copy(p).sub(_a).dot(ab) / abl) : 0;
		const closest = V().copy(_a).addScaledVector(ab, t);
		const d = V().copy(p).sub(closest); const l = d.length();
		if (l < r) { if (l < 1e-6) d.set(0, 0, 1); else d.divideScalar(l); p.copy(closest).addScaledVector(d, r); }
	}
}

/** Runs every chain with a fixed timestep. */
export class Sim {
	chains: Chain[] = [];
	colliders: Collider[] = [];
	wind = V();
	private acc = 0;
	add(c: Chain) { this.chains.push(c); return c; }
	step(dt: number) {
		this.acc = Math.min(this.acc + dt, 0.1);
		const h = 1 / 90;
		while (this.acc >= h) { this.acc -= h; for (const c of this.chains) c.step(h, this.colliders, this.wind); }
	}
}
