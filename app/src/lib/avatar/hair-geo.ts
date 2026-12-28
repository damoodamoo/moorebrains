// Hair geometry helpers: sculpted clumps (flattened tapered tubes) walked over the scalp,
// merged into one vertex-coloured geometry per hairstyle.
import * as THREE from 'three';
import { V, clamp, smooth, rand } from './kit.ts';
import { headSurface, HEAD_C, HEAD_R } from './body.ts';

export type Clump = {
	pts: THREE.Vector3[];
	/** half-width & half-thickness at the widest point */
	w: number; t: number;
	/** tip width as a fraction (0 = pointed) */
	tip?: number;
	/** root width as a fraction */
	root?: number;
	/** colour shade multiplier for this clump */
	shade?: number;
	/** where along the full strand (0..1) this clump's ombré starts (for long styles) */
	ombre?: [number, number];
	/** orientation hint: returns the "outward" normal for a point (default: away from the head centre) */
	out?: (p: THREE.Vector3) => THREE.Vector3;
	/** ring spacing in metres */
	res?: number;
	radial?: number;
};

const outward = (p: THREE.Vector3) => p.clone().sub(HEAD_C).normalize();

/** azimuth around the head: 0 = front (+z), ±π = back */
export const azOf = (d: THREE.Vector3) => Math.atan2(d.x, d.z);

/** head-space direction y of the hairline at a given azimuth: forehead → temple → sideburn →
 *  up and over the ear (ears stick out at az ≈ ±1.55) → down behind it to a low nape */
const HL: [number, number][] = [[0, 0.6], [0.45, 0.6], [1.0, 0.3], [1.25, 0.05], [1.33, 0.02], [1.41, 0.3], [1.68, 0.32], [1.77, -0.45], [2.1, -0.72], [Math.PI, -0.8]];
export function hairlineY(az: number) {
	const a = Math.abs(az);
	for (let i = 1; i < HL.length; i++) if (a <= HL[i][0]) {
		const [x0, y0] = HL[i - 1], [x1, y1] = HL[i];
		const t = (a - x0) / (x1 - x0);
		return y0 + (y1 - y0) * t * t * (3 - 2 * t);
	}
	return HL.at(-1)![1];
}
export const onScalp = (d: THREE.Vector3, margin = 0) => d.y > hairlineY(azOf(d)) + margin;

/** evenly spread points over the sphere (fibonacci) that are on the scalp */
export function scalpRoots(n: number, margin = 0, filter?: (d: THREE.Vector3) => boolean) {
	const out: THREE.Vector3[] = [];
	const N = n * 3;
	for (let i = 0; i < N; i++) {
		const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
		const d = V(Math.sin(a) * r, y, Math.cos(a) * r);
		if (onScalp(d, margin) && (!filter || filter(d))) out.push(d);
	}
	return out;
}

export type Walk = {
	/** desired direction at d (head space); it's projected onto the scalp */
	flow: (d: THREE.Vector3) => THREE.Vector3;
	/** lift off the scalp (volume) at d and arc length s (m) */
	lift: (d: THREE.Vector3, s: number) => number;
	/** stop walking on the scalp */
	stop?: (d: THREE.Vector3, p: THREE.Vector3, s: number) => boolean;
	/** after the scalp walk, hang down to head-space y `to` */
	hang?: { below: number; to: number; out?: number; curl?: number; wave?: number; seed?: number };
	maxLen: number;
	step?: number;
};

/** Walk a strand over the scalp from direction d0. Returns head-space points. */
export function walk(d0: THREE.Vector3, o: Walk): THREE.Vector3[] {
	const h = o.step ?? 0.012;
	const pts: THREE.Vector3[] = [];
	let d = d0.clone().normalize();
	let s = 0;
	// start a little under the scalp so roots are hidden
	pts.push(headSurface(d, o.lift(d, 0) - 0.006));
	let hanging = false;
	while (s < o.maxLen) {
		const n = d.clone();
		const m = o.flow(d);
		m.addScaledVector(n, -m.dot(n));
		if (m.lengthSq() < 1e-8) break;
		m.normalize();
		const nd = d.clone().addScaledVector(m, h / HEAD_R).normalize();
		s += h;
		d = nd;
		const p = headSurface(d, o.lift(d, s));
		pts.push(p);
		if (o.stop?.(d, p, s)) break;
		if (o.hang && d.y < o.hang.below) { hanging = true; break; }
	}
	if (hanging && o.hang) {
		const H = o.hang, rnd = rand(H.seed ?? 7);
		const p = pts.at(-1)!.clone();
		const horiz = V(p.x - HEAD_C.x, 0, p.z - HEAD_C.z).normalize();
		const total = Math.max(0.01, p.y - H.to);
		const ph = rnd() * 6.28;
		const start = p.clone();
		// carry on in the last scalp direction for a moment so the bend into the fall is smooth
		const prev = pts.length > 1 ? pts.at(-2)! : p;
		const lastT = p.clone().sub(prev); lastT.y = 0; const carry = lastT.lengthSq() > 1e-10 ? lastT.normalize() : V();
		for (let y = 0.015; y <= total + 1e-6; y += 0.015) {
			const u = y / total;
			const q = start.clone();
			q.y -= y;
			q.addScaledVector(carry, 0.025 * (1 - Math.exp(-y / 0.025)));
			const spread = (H.out ?? 0.05) * y * (1 - 0.4 * u);
			q.addScaledVector(horiz, spread - (H.curl ?? 0) * smooth(0.7, 1, u) * 0.05);
			if (H.wave) { q.x += Math.sin(u * 9 + ph) * H.wave * u; q.z += Math.cos(u * 7 + ph) * H.wave * u * 0.6; }
			pts.push(q);
		}
	}
	return pts;
}

/** Build one merged, vertex-coloured geometry from clumps. */
export function clumps(list: Clump[], colour: (s: number, shade: number) => THREE.Color) {
	const pos: number[] = [], nor: number[] = [], uv: number[] = [], tan: number[] = [], col: number[] = [], idx: number[] = [];
	const T = V(), N = V(), B = V(), tmpN = V();
	for (const c of list) {
		if (c.pts.length < 2) continue;
		const curve = new THREE.CatmullRomCurve3(c.pts, false, 'centripetal');
		const L = curve.getLength();
		const rings = Math.max(5, Math.ceil(L / (c.res ?? 0.009)));
		const radial = c.radial ?? 8;
		const pts = curve.getSpacedPoints(rings);
		const base = pos.length / 3;
		const outFn = c.out ?? outward;
		for (let i = 0; i <= rings; i++) {
			const s = i / rings;
			const p = pts[i];
			T.copy(pts[Math.min(rings, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
			N.copy(outFn(p)); N.addScaledVector(T, -N.dot(T));
			if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z);
			N.normalize(); B.crossVectors(T, N).normalize();
			const prof = ((c.root ?? 0.45) + (1 - (c.root ?? 0.45)) * smooth(0, 0.22, s)) * (1 - (1 - (c.tip ?? 0.08)) * Math.pow(smooth(0.3, 1, s), 1.15));
			const w = c.w * prof, th = c.t * (0.6 + 0.4 * prof / Math.max(1e-3, 1)) * prof;
			const cs = colour(c.ombre ? c.ombre[0] + (c.ombre[1] - c.ombre[0]) * s : s, c.shade ?? 1);
			for (let j = 0; j <= radial; j++) {
				const a = (j / radial) * Math.PI * 2;
				const ca = Math.cos(a), sa = Math.sin(a);
				// slightly lens-shaped cross-section (pointy edges) for a sculpted look
				const bulge = Math.pow(Math.abs(sa), 0.85) * Math.sign(sa);
				pos.push(p.x + B.x * ca * w + N.x * bulge * th, p.y + B.y * ca * w + N.y * bulge * th, p.z + B.z * ca * w + N.z * bulge * th);
				tmpN.copy(B).multiplyScalar(ca / Math.max(w, 1e-4)).addScaledVector(N, sa / Math.max(th, 1e-4)).normalize();
				nor.push(tmpN.x, tmpN.y, tmpN.z);
				uv.push(j / radial, s * L * 4);
				tan.push(T.x, T.y, T.z, 1);
				// underside (toward the head) darker: cheap ambient occlusion
				const ao = 0.55 + 0.45 * (0.5 + 0.5 * sa);
				col.push(cs.r * ao, cs.g * ao, cs.b * ao);
			}
		}
		for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) {
			const a = base + i * (radial + 1) + j, b = a + radial + 1;
			idx.push(a, b, a + 1, b, b + 1, a + 1);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setAttribute('tangent', new THREE.Float32BufferAttribute(tan, 4));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	g.setIndex(idx);
	return g;
}

/** A thin hair-coloured shell over the scalp (clean edge along the hairline) so gaps never show skin. */
export function scalpShell(colour: THREE.Color, margin = 0.06, lift = 0.003, frontMargin = margin) {
	const cols = 240, rows = 30;
	const pos: number[] = [], col: number[] = [], tan: number[] = [], uv: number[] = [], idx: number[] = [];
	for (let j = 0; j <= cols; j++) {
		const az = -Math.PI + (j / cols) * Math.PI * 2;
		const m = margin + (frontMargin - margin) * smooth(1.6, 0.6, Math.abs(az));
		const lat0 = Math.asin(clamp(hairlineY(az) + m, -0.99, 0.99));
		for (let i = 0; i <= rows; i++) {
			const lat = lat0 + (Math.PI / 2 - lat0) * (i / rows);
			const d = V(Math.sin(az) * Math.cos(lat), Math.sin(lat), Math.cos(az) * Math.cos(lat));
			const p = headSurface(d, lift);
			pos.push(p.x, p.y, p.z);
			const k = 0.5 + 0.1 * (i / rows);
			col.push(colour.r * k, colour.g * k, colour.b * k);
			// strands run from the crown down to the hairline: tangent points down the latitude
			tan.push(Math.sin(az) * Math.sin(lat), -Math.cos(lat), Math.cos(az) * Math.sin(lat), 1);
			uv.push(j / cols * 10, 1 - i / rows);
		}
	}
	for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) {
		const a = j * (rows + 1) + i, b = a + rows + 1;
		idx.push(a, a + 1, b, b, a + 1, b + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	g.setAttribute('tangent', new THREE.Float32BufferAttribute(tan, 4));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/**
 * The sculpted hair mass: one smooth surface over the scalp, carved into rounded locks (and finer
 * grooves inside each lock) that follow the flow field. Each vertex finds "which lock it belongs to"
 * by tracing its flow line to the hairline (or, for gathered styles, back from the tie) — so grooves
 * run exactly along the hair and converge at the part / crown / tie like real hair.
 */
export type MassOpts = {
	flow: (d: THREE.Vector3) => THREE.Vector3;
	/** gathered styles: trace against the flow (from the tie back to the hairline) */
	backward?: boolean;
	/** lift off the skull at d (volume) */
	lift: (d: THREE.Vector3) => number;
	/** extra lower edge (head-space dir y) per azimuth, e.g. a short cut */
	lower?: (az: number) => number;
	/** 0 at the source (part line, crown whorl, tie) → 1 away from it: grooves fade in */
	source: (d: THREE.Vector3) => number;
	locks?: number; depth?: number;
	colour: (s: number, shade: number) => THREE.Color;
	seed?: number;
	/** explicit lock coordinate (0..1 around) instead of tracing to the hairline, e.g. angle around a tie */
	phase?: (d: THREE.Vector3) => number;
	/** scale on the gradient position (root→tip) the mass uses; small for styles whose locks carry on below */
	tone?: number;
};
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export function hairMass(o: MassOpts) {
	const cols = 360, rows = 84;
	const locks = o.locks ?? 44, depth = o.depth ?? 0.0065;
	const n = (cols + 1) * (rows + 1);
	const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tan = new Float32Array(n * 4), uv = new Float32Array(n * 2);
	const d = V(), m = V(), e = V(), pe = V();
	const step = 0.04;
	// trace to the hairline; the crossing is interpolated so the lock coordinate is smooth
	// (stepping without it quantises the endpoint and the grooves come out as zigzags)
	const trace = (d0: THREE.Vector3) => {
		e.copy(d0); let len = 0, gPrev = e.y - hairlineY(azOf(e)) + 0.02;
		for (let k = 0; k < 64; k++) {
			m.copy(o.flow(e)); if (o.backward) m.negate();
			m.addScaledVector(e, -m.dot(e));
			if (m.lengthSq() < 1e-8) break;
			m.normalize();
			pe.copy(e);
			e.addScaledVector(m, step).normalize(); len += step * HEAD_R;
			const g = e.y - hairlineY(azOf(e)) + 0.02;
			if (g < 0) { const f = gPrev / Math.max(1e-6, gPrev - g); e.lerpVectors(pe, e, f).normalize(); len -= (1 - f) * step * HEAD_R; break; }
			gPrev = g;
		}
		return len;
	};
	// pass 1: lock coordinate + traced length for every vertex
	const dirs: THREE.Vector3[] = new Array(n), LP = new Float32Array(n), LEN = new Float32Array(n);
	for (let j = 0; j <= cols; j++) {
		const az = (j / cols) * Math.PI * 2;
		const azs = az > Math.PI ? az - Math.PI * 2 : az;
		const yl = Math.max(hairlineY(azs), o.lower?.(azs) ?? -1);
		const lat0 = Math.asin(clamp(yl, -0.99, 0.99));
		for (let i = 0; i <= rows; i++) {
			const lat = lat0 + (Math.PI / 2 - lat0) * Math.pow(i / rows, 0.85);
			const dd = V(Math.sin(az) * Math.cos(lat), Math.sin(lat), Math.cos(az) * Math.cos(lat));
			const k = j * (rows + 1) + i;
			dirs[k] = dd; LEN[k] = trace(dd);
			let ph = o.phase ? o.phase(dd) : (azOf(e) + Math.PI) / (Math.PI * 2);
			ph += 0.004 * Math.sin(ph * Math.PI * 10 + 1.7);
			LP[k] = ph * locks;
		}
	}
	// relax the lock coordinate (as a phase on the unit circle, so the wrap is harmless): the traced
	// endpoints are noisy where flow lines graze the hairline, and that noise reads as zigzag grooves
	if (!o.phase) {
		const R = rows + 1;
		let cx = new Float32Array(n), cy = new Float32Array(n);
		for (let k = 0; k < n; k++) { const a = (LP[k] / locks) * Math.PI * 2; cx[k] = Math.cos(a); cy[k] = Math.sin(a); }
		for (let it = 0; it < 14; it++) {
			const nx = new Float32Array(n), ny = new Float32Array(n);
			for (let j = 0; j <= cols; j++) for (let i = 0; i <= rows; i++) {
				const k = j * R + i;
				const jl = j > 0 ? k - R : (cols - 1) * R + i, jr = j < cols ? k + R : R + i;
				const il = i > 0 ? k - 1 : k, ir = i < rows ? k + 1 : k;
				nx[k] = cx[k] * 0.4 + (cx[jl] + cx[jr] + cx[il] + cx[ir]) * 0.15;
				ny[k] = cy[k] * 0.4 + (cy[jl] + cy[jr] + cy[il] + cy[ir]) * 0.15;
			}
			cx = nx; cy = ny;
		}
		for (let k = 0; k < n; k++) { let a = Math.atan2(cy[k], cx[k]) / (Math.PI * 2); if (a < 0) a += 1; LP[k] = a * locks; }
	}
	// where locks converge faster than the mesh can resolve them, fade the grooves out (no aliasing)
	const dens = (k: number, j: number, i: number) => {
		let dl = 0;
		if (j > 0) dl = Math.max(dl, Math.abs(LP[k] - LP[k - rows - 1]));
		if (j < cols) dl = Math.max(dl, Math.abs(LP[k] - LP[k + rows + 1]));
		if (i > 0) dl = Math.max(dl, Math.abs(LP[k] - LP[k - 1]));
		if (i < rows) dl = Math.max(dl, Math.abs(LP[k] - LP[k + 1]));
		if (dl > locks * 0.5) dl = 0; // wrap-around at the back seam of the lock coordinate
		return 1 - smooth(0.16, 0.3, dl);
	};
	for (let j = 0; j <= cols; j++) {
		const az = (j / cols) * Math.PI * 2; // seam at the front, under the fringe
		const azs = az > Math.PI ? az - Math.PI * 2 : az;
		const yl = Math.max(hairlineY(azs), o.lower?.(azs) ?? -1);
		const lat0 = Math.asin(clamp(yl, -0.99, 0.99));
		for (let i = 0; i <= rows; i++) {
			const k = j * (rows + 1) + i;
			d.copy(dirs[k]);
			const len = LEN[k];
			// lock coordinate: azimuth of where this hair ends (or starts) on the hairline
			const lp = LP[k], li = Math.floor(lp), f = lp - li;
			const res = dens(k, j, i);
			const hv = hash(li + (o.seed ?? 0));
			// rounded lock with a V groove between neighbours, plus 3 finer sub-locks inside
			const w = 0.82 + 0.3 * hv; // lock width variation
			const fc = clamp((f - 0.5) / (0.5 * Math.min(1, w)) * 0.5 + 0.5);
			const bump = Math.pow(Math.max(0, 1 - (2 * fc - 1) ** 2), 0.55);
			const f2 = (lp * 3) % 1, bump2 = Math.pow(Math.max(0, 1 - (2 * f2 - 1) ** 2), 0.7);
			const fade = smooth(0, 1, o.source(d)) * res;
			const edge = smooth(0, 0.07, d.y - yl); // meet the skin softly at the hairline
			const groove = (depth * (0.75 + 0.5 * hv) * (1 - bump) + depth * 0.22 * (1 - bump2) * res) * fade;
			const lift = o.lift(d) * (0.35 + 0.65 * edge) - groove * (0.4 + 0.6 * edge);
			const p = headSurface(d, Math.max(0.0015, lift));
			pos.set([p.x, p.y, p.z], k * 3);
			// tangent along the hair
			m.copy(o.flow(d)); m.addScaledVector(d, -m.dot(d)); if (m.lengthSq() < 1e-8) m.set(0, -1, 0); m.normalize();
			tan.set([m.x, m.y, m.z, 1], k * 4);
			uv.set([lp * 0.34, len * 4], k * 2);
			// colour: darker toward the roots/source, AO in the grooves, a little shade per lock
			const s = (o.backward ? clamp(len / 0.3) : clamp(1 - len / 0.32)) * (o.tone ?? 0.3) + 0.04; // root end of the gradient; tips live on the locks
			const c = o.colour(s, 0.92 + 0.14 * hv);
			const ao = (0.62 + 0.38 * (bump * 0.8 + bump2 * 0.2) * fade + 0.38 * (1 - fade)) * (0.7 + 0.3 * edge);
			col.set([c.r * ao, c.g * ao, c.b * ao], k * 3);
		}
	}
	const idx: number[] = [];
	for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) {
		const a = j * (rows + 1) + i, b = a + rows + 1;
		idx.push(a, a + 1, b, b, a + 1, b + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	// weld the seam's normals so there's no crease
	const nn = g.attributes.normal as THREE.BufferAttribute;
	for (let i = 0; i <= rows; i++) {
		const a = i, b = cols * (rows + 1) + i;
		const x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1;
		nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l);
	}
	return g;
}

/** merge several hair geometries (same attributes) into one */
export function merge(gs: THREE.BufferGeometry[]) {
	const keys = ['position', 'normal', 'uv', 'tangent', 'color'];
	const out: Record<string, number[]> = Object.fromEntries(keys.map((k) => [k, []]));
	const idx: number[] = [];
	let off = 0;
	for (const g of gs) {
		const n = g.attributes.position.count;
		for (const k of keys) {
			const a = g.attributes[k] as THREE.BufferAttribute | undefined;
			const size = { position: 3, normal: 3, uv: 2, tangent: 4, color: 3 }[k]!;
			const dst = out[k];
			if (a) { const arr = a.array as Float32Array; for (let i = 0; i < arr.length; i++) dst.push(arr[i]); }
			else for (let i = 0; i < n * size; i++) dst.push(0);
		}
		const I = g.index ? g.index.array : [...Array(n).keys()];
		for (let i = 0; i < I.length; i++) idx.push(I[i] + off);
		off += n;
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(out.normal, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
	g.setAttribute('tangent', new THREE.Float32BufferAttribute(out.tangent, 4));
	g.setAttribute('color', new THREE.Float32BufferAttribute(out.color, 3));
	g.setIndex(idx);
	return g;
}

export { clamp, smooth, rand, V };
