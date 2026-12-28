// Chunky cartoon shoes. The leg tube stops at the ankle, so the shoe *is* the foot.
// Built in foot-bone space: origin at the ankle, toe toward +z, floor at y = −ANKLE.
import * as THREE from 'three';
import { V, tube, mesh, clothMat, plastic, metal, glow, weave, mix, type Ring } from './kit.ts';
import { J } from './body.ts';
import { PRINT, garments, shape, rollStart, band, UP } from './clothes-kit.ts';
import { colourOf } from './catalog.ts';
import { grained, eyelet, laceBow, tread, label, stitchMat, type Grain } from './clothes-detail.ts';
import { skinMat } from './kit.ts';
import type { Ctx } from './parts.ts';

const A = J.ankle.y; // ankle height above the floor
const LEG_LEN = J.thigh.distanceTo(J.knee) + J.knee.distanceTo(J.ankle) + 0.03;
const skinOf = (ctx: Ctx) => { const m = skinMat(colourOf(ctx.look.skin, '#f0c2a0')); m.vertexColors = false; return m; };
// heel → toe profile: [z, half-width, bottom, top]
const PROFILE: [number, number, number, number][] = [
	[-0.052, 0.026, -A + 0.024, -0.012], [-0.04, 0.034, -A + 0.022, 0.012], [-0.02, 0.039, -A + 0.022, 0.024], [0.0, 0.041, -A + 0.022, 0.024],
	[0.025, 0.043, -A + 0.022, 0.012], [0.055, 0.046, -A + 0.022, -0.002], [0.085, 0.047, -A + 0.022, -0.012], [0.108, 0.043, -A + 0.022, -0.018], [0.124, 0.03, -A + 0.023, -0.024]
];
const ringsOf = (prof: [number, number, number, number][], grow = 0, n = 2.6): Ring[] =>
	prof.map(([z, w, b, t]) => ({ p: V(0, (b + t) / 2, z), rx: w + grow, rz: (t - b) / 2 + grow, n }));
const fabric0 = (c: string) => grained(clothMat({ color: c, rough: 0.75 }), 'rib', 0.8);
const SOLE = (h = 0.024, grow = 0.005): [number, number, number, number][] => PROFILE.map(([z, w]) => [z, w + grow, -A, -A + h]);

export type ShoeStyle = {
	upper: THREE.Material; sole: THREE.Material; trim?: THREE.Material; lace?: THREE.Material;
	laces?: boolean; collar?: number; // collar height above ankle (hightops / boots)
	soleH?: number; toeCap?: boolean; bow?: THREE.Material; flat?: boolean; tongue?: boolean; stripe?: THREE.Material;
	glowSole?: boolean; cuff?: THREE.Material;
	/** trainer extras: suede heel counter + toe overlay, foxing stripe colour, stitch colour, logo colour */
	panel?: THREE.Material; foxing?: string; thread?: string; logo?: string;
};
/** the upper's cross-section at z (foot space), interpolated from the profile */
const profAt = (z: number) => {
	let i = PROFILE.findIndex((p) => p[0] > z); if (i <= 0) i = i === 0 ? 1 : PROFILE.length - 1;
	const a = PROFILE[i - 1], b = PROFILE[i], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0])));
	return { w: a[1] + (b[1] - a[1]) * t, b: a[2] + (b[2] - a[2]) * t, y: a[3] + (b[3] - a[3]) * t };
};
const topAt = profAt;
/** a point on the upper's side surface at (z, y), side s = ±1, pushed out by `out` */
const onUpper = (s: number, z: number, y: number, out = 0.0009) => {
	const p = profAt(z), c = (p.b + p.y) / 2, r = (p.y - p.b) / 2;
	const k = Math.min(0.999, Math.abs((y - c) / r));
	return V(s * (p.w * Math.pow(1 - Math.pow(k, 2.6), 1 / 2.6) + out), y, z);
};
const noTan = (geo: THREE.BufferGeometry) => { geo.deleteAttribute('tangent'); return geo; };
const stitch = (parent: THREE.Object3D, pts: THREE.Vector3[], colour: string, closed = false) => {
	const c = new THREE.CatmullRomCurve3(pts, closed);
	const m = new THREE.Mesh(new THREE.TubeGeometry(c, pts.length * 8, 0.0007, 4, closed), stitchMat(colour, Math.round(c.getLength() * 260)));
	parent.add(m); return m;
};

function shoe(foot: THREE.Bone, st: ShoeStyle, side: number, ctx: Ctx) {
	const g = new THREE.Group(); foot.add(g);
	const prof = st.flat ? PROFILE.map(([z, w, b, t]) => [z, w * 0.86, b - 0.012, z > 0.045 ? t - 0.006 : Math.min(t, -0.03)] as [number, number, number, number]) : PROFILE;
	mesh(noTan(tube(ringsOf(prof), { radial: 32, up: V(0, 1, 0) })), st.upper, g);
	// sole with a little rocker
	const soleH = st.soleH ?? (st.flat ? 0.012 : 0.026);
	const sole = tube(ringsOf(SOLE(soleH, st.flat ? 0.001 : 0.005), 0, 4.5), { radial: 32, up: V(0, 1, 0) });
	const sm = mesh(noTan(sole), st.sole, g);
	if (st.glowSole) {
		const strip = mesh(tube(ringsOf(SOLE(0.006, 0.0065).map(([z, w, b]) => [z, w, b + soleH * 0.45, b + soleH * 0.45 + 0.006] as [number, number, number, number]), 0, 4.5), { radial: 32, up: V(0, 1, 0) }), glow('#ff3df0', 2.5), g, undefined, false);
		const cols = ['#ff3df0', '#3dd8ff', '#7dff4f', '#ffd23d'];
		ctx.tick((s) => { const m = strip.material as THREE.MeshStandardMaterial; const c = cols[Math.floor(s.t * 4 + side) % 4]; m.color.set(c); m.emissive.set(c); });
	}
	void sm;
	if (!st.flat) {
		// tread on the underside: a zigzag-moulded plate in the sole's outline
		const shp = new THREE.Shape();
		const P = SOLE(0.01, st.flat ? 0.001 : 0.005);
		P.forEach(([z, w], k) => (k ? shp.lineTo(w * 0.94, z) : shp.moveTo(w * 0.94, z)));
		[...P].reverse().forEach(([z, w]) => shp.lineTo(-w * 0.94, z));
		const tg = new THREE.ShapeGeometry(shp, 6); tg.rotateX(Math.PI / 2); tg.translate(0, -A - 0.0004, 0);
		// planar uvs heel → toe
		const pa = tg.attributes.position, uvs = new Float32Array(pa.count * 2);
		for (let i = 0; i < pa.count; i++) { uvs[i * 2] = pa.getX(i) / 0.1 + 0.5; uvs[i * 2 + 1] = (pa.getZ(i) + 0.06) / 0.19; }
		tg.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
		const tr = tread(), sc = (st.sole as THREE.MeshPhysicalMaterial).color;
		mesh(tg, new THREE.MeshPhysicalMaterial({ color: sc ? sc.clone().multiplyScalar(0.8) : '#555', map: tr.map, normalMap: tr.normal, roughness: 0.85, side: THREE.DoubleSide }), g, undefined, false);
	}
	if (st.foxing) { // a coloured stripe moulded round the top of the sole
		const fy = -A + soleH - 0.006;
		mesh(noTan(tube(ringsOf(SOLE(0.003, 0.0058).map(([z, w]) => [z, w, fy, fy + 0.0032] as [number, number, number, number]), 0, 4.5), { radial: 32, up: V(0, 1, 0) })), new THREE.MeshPhysicalMaterial({ color: st.foxing, roughness: 0.5 }), g);
	}
	if (st.panel) {
		// suede heel counter wrapping the back, and an overlay over the toe box, each edged with stitching
		const heel = PROFILE.slice(0, 4).map(([z, w, b, t]) => [z, w, b, Math.min(t, z < -0.03 ? t : -0.004)] as [number, number, number, number]);
		mesh(noTan(tube(ringsOf(heel, 0.0018), { radial: 32, up: V(0, 1, 0), capEnd: false })), st.panel, g);
		mesh(noTan(tube(ringsOf(prof.slice(4, 7).map(([z, w, b, t]) => [z, w, b, Math.min(t, -0.012)] as [number, number, number, number]), 0.0016), { radial: 32, up: V(0, 1, 0), capStart: false, capEnd: false })), st.panel, g);
	}
	if (st.thread) [1, -1].forEach((s) => {
		// stitched panel lines along each side: heel counter edge and the toe overlay edge
		const o = st.panel ? 0.0026 : 0.001;
		stitch(g, [onUpper(s, -0.046, -0.004, o), onUpper(s, -0.032, -0.006, o), onUpper(s, -0.012, -0.012, o), onUpper(s, 0.008, -0.03, o)], st.thread!);
		stitch(g, [onUpper(s, 0.03, -0.032, o), onUpper(s, 0.045, -0.02, o), onUpper(s, 0.062, -0.016, o), onUpper(s, 0.08, -0.016, o)], st.thread!);
	});
	if (st.toeCap) {
		// rubber toe shell over the front of the upper
		mesh(noTan(tube(ringsOf(prof.slice(4).map(([z, w, b, t]) => [z, w, b, Math.min(t, b + 0.026)] as [number, number, number, number]), 0.0022), { radial: 32, up: V(0, 1, 0), capStart: false })), st.trim ?? st.sole, g);
	}
	if (st.stripe) { // a swoosh-ish side stripe
		[1, -1].forEach((s) => {
			const pts = [V(s * 0.04, -0.026, -0.03), V(s * 0.046, -0.022, 0.02), V(s * 0.047, -0.03, 0.07)];
			const c = new THREE.CatmullRomCurve3(pts);
			mesh(new THREE.TubeGeometry(c, 16, 0.0045, 6), st.stripe!, g).scale.set(1, 1, 1);
		});
	}
	if (st.tongue !== false && !st.flat) {
		const t = mesh(new THREE.SphereGeometry(1, 20, 12), st.upper, g, [0, 0.022, 0.018]);
		t.scale.set(0.026, 0.018, 0.012); t.rotation.x = -0.5;
		if (st.logo) { const l = label('★', st.logo, '#ffffff', 0.014, 0.01, 0.0012); l.position.set(0, 0.032, 0.004); l.rotation.x = -0.75; g.add(l); }
	}
	if (st.logo) { // heel tab with a pull loop
		const tab = mesh(new THREE.BoxGeometry(0.012, 0.022, 0.004), new THREE.MeshPhysicalMaterial({ color: st.logo, roughness: 0.5, clearcoat: 0.3 }), g, [0, 0.004, -0.056]);
		tab.rotation.x = 0.25;
		{ const loop = mesh(new THREE.TorusGeometry(0.0045, 0.0012, 6, 14, Math.PI), new THREE.MeshPhysicalMaterial({ color: st.logo, roughness: 0.6 }), tab, [0, 0.011, -0.001]); loop.rotation.y = Math.PI / 2; }
	}
	if (st.laces) {
		const lm = st.lace ?? fabric0('#ffffff');
		const met = st.upper instanceof THREE.MeshPhysicalMaterial && st.upper.metalness > 0.5 ? '#f2c14e' : '#c8ccd2';
		// eyelet rows each side of the throat, laces criss-crossing between them, a bow on top
		const rows = 5, eye: THREE.Vector3[][] = [[], []];
		for (let k = 0; k < rows; k++) {
			const z = 0.002 + k * 0.0135, top = topAt(z), half = 0.012 + k * 0.001;
			[1, -1].forEach((s, si) => {
				const p = V(s * half, top.y + 0.0035 - Math.abs(half) * 0.12, z);
				eye[si].push(p);
				const e = eyelet(0.0028, met); e.position.copy(p); e.rotation.x = Math.PI / 2 - 0.45; e.rotation.z = s * 0.25; g.add(e);
			});
		}
		const lift = (p: THREE.Vector3, k = 0.0022) => p.clone().add(V(0, k, 0));
		for (let k = 0; k < rows; k++) {
			const a = eye[0][k], b = eye[1][k];
			// straight bar across at each row (under), and diagonals to the next row (over)
			mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, lift(a.clone().lerp(b, 0.5), 0.003), b]), 10, 0.0021, 6), lm, g);
			if (k < rows - 1) {
				mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, lift(a.clone().lerp(eye[1][k + 1], 0.5), 0.0045), eye[1][k + 1]]), 10, 0.0021, 6), lm, g);
				mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([b, lift(b.clone().lerp(eye[0][k + 1], 0.5), 0.0055), eye[0][k + 1]]), 10, 0.0021, 6), lm, g);
			}
		}
		const bow = laceBow(lm, 1.1); bow.position.copy(lift(eye[0][0].clone().lerp(eye[1][0], 0.5), 0.004)); bow.rotation.x = 0.45; g.add(bow);
	}
	if (st.bow) {
		[1, -1].forEach((s) => { const b = mesh(new THREE.SphereGeometry(1, 16, 10), st.bow!, g, [s * 0.011, -0.02, 0.085]); b.scale.set(0.012, 0.008, 0.005); b.rotation.z = s * 0.4; });
		mesh(new THREE.SphereGeometry(0.004, 10, 8), st.bow, g, [0, -0.02, 0.087]);
	}
	// ankle collar (opening) or tall shaft
	const col = st.collar ?? 0;
	if (col > 0) {
		// the shaft is a skinned tube up the shin, so it bends with the ankle and knee
		const G = garments(ctx);
		const from = Math.max(0.5, 1 - col / LEG_LEN);
		const skin = G.leg(side, 0, 1, from);
		const shaft = shape(G.leg(side, 0.011, 1, from), (u) => 0.004 * u + (st.flat ? 0 : 0.006 * (1 - u)));
		G.add(tube(rollStart(shaft, skin[0].rx + 0.002), { radial: 28, open: true, up: UP }), st.upper);
		G.add(band(shape(G.leg(side, 0.013, from + 0.1, from), () => 0.004), 0.002, skin[0].rx + 0.002), st.cuff ?? st.trim ?? st.upper);
	} else if (!st.flat) {
		const rim = mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 28), st.trim ?? st.upper, g, [0, 0.02, -0.016]);
		rim.rotation.x = Math.PI / 2 - 0.25; rim.scale.set(1, 1.15, 1);
	} else {
		// bare foot top inside the flat
		mesh(tube(ringsOf(PROFILE.slice(1, 6).map(([z, w, b, t]) => [z, w * 0.78, b, Math.min(t, 0.0) - 0.004] as [number, number, number, number]), 0, 2.2), { radial: 24, up: V(0, 1, 0) }), skinOf(ctx), g);
		const rim = mesh(new THREE.TorusGeometry(0.033, 0.003, 8, 28), st.trim ?? st.upper, g, [0, -0.022, 0.0]);
		rim.rotation.x = Math.PI / 2; rim.scale.set(1.1, 1.5, 1);
	}
	g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
	return g;
}

export function sparkleMat(c: string) {
	return new THREE.MeshPhysicalMaterial({ color: c, map: PRINT.sparkle(c), metalness: 0.55, roughness: 0.3, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
}

/** Build both shoes. `id` may be a shoes-* catalogue item or an outfit-forced style. */
export function buildShoes(ctx: Ctx, id: string, accent: string) {
	const cloth = (c: string, gr: Grain = 'mesh') => grained(clothMat({ color: c, normalMap: weave(), rough: 0.8 }), gr, 1);
	const suede = (c: string) => grained(clothMat({ color: c, rough: 0.95 }), 'suede', 1);
	const leather = (c: string) => grained(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.4 }), 'leather', 1);
	const rubber = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.7 });
	let st: ShoeStyle;
	switch (id) {
		case 'shoes-hightops': st = { upper: cloth(accent, 'canvas'), thread: '#f4f1ea', logo: '#e0483a', sole: rubber('#f4f1ea'), trim: rubber('#f4f1ea'), laces: true, collar: 0.075, toeCap: true, soleH: 0.03, cuff: rubber('#f4f1ea') }; break;
		case 'shoes-flats': st = { upper: leather('#f29bc0'), sole: rubber('#d86a96'), flat: true, bow: leather('#e05a92') }; break;
		case 'shoes-wellies': st = { upper: grained(plastic('#ffd23a', 0.25), 'leather', 0.35), sole: rubber('#3a3a3a'), collar: 0.13, soleH: 0.03, cuff: plastic('#ffb02a', 0.25), tongue: false }; break;
		case 'shoes-boots': st = { upper: leather('#7a4a2a'), sole: rubber('#2d2420'), laces: true, lace: fabric0('#c89a5a'), thread: '#e8c890', toeCap: true, trim: leather('#5e3820'), collar: 0.095, soleH: 0.032, cuff: grained(clothMat({ color: '#e8dcc0', rough: 1 }), 'heather', 1) }; break;
		case 'shoes-lightup': st = { upper: cloth('#f4f4f6'), sole: rubber('#f4f4f6'), laces: true, stripe: suede(accent), panel: suede('#dfe3ea'), thread: '#9aa3b0', logo: accent, glowSole: true, toeCap: true }; break;
		case 'shoes-glitter': st = { upper: grained(sparkleMat('#e86ab4'), 'sequin', 1), sole: rubber('#f4f1ea'), laces: true, foxing: '#e86ab4', logo: '#b23a84', toeCap: true }; break;
		case 'shoes-gold': st = { upper: grained(metal('#f2c14e', 0.22), 'leather', 0.6), sole: rubber('#f4f1ea'), laces: true, foxing: '#f2c14e', logo: '#c8962a', stripe: rubber('#ffffff'), toeCap: true }; break;
		// outfit-forced styles
		case 'force-ballet': st = { upper: grained(new THREE.MeshPhysicalMaterial({ color: '#f7b8cf', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), 'satin', 0.6), sole: rubber('#e29ab6'), flat: true, bow: leather('#f7b8cf') }; break;
		case 'force-slipper': st = { upper: grained(sparkleMat('#bfe6ff'), 'sequin', 1), sole: rubber('#9fd0f0'), flat: true, bow: sparkleMat('#ffffff') }; break;
		case 'force-pirate': st = { upper: leather('#3a2a22'), thread: '#8a6a4a', sole: rubber('#1a1614'), collar: 0.15, soleH: 0.03, cuff: leather('#3a302a'), tongue: false }; break;
		case 'force-moon': st = { upper: grained(clothMat({ color: '#f2f2f4', rough: 0.7 }), 'canvas', 1), thread: '#9aa0ab', sole: rubber('#9aa0ab'), collar: 0.1, soleH: 0.045, cuff: rubber('#3a7fd8'), toeCap: true, trim: rubber('#d7dae0'), tongue: false }; break;
		case 'force-knight': st = { upper: grained(metal('#c8ccd2', 0.28), 'brushed', 0.8), sole: grained(metal('#8d9299', 0.4), 'brushed', 0.8), collar: 0.08, soleH: 0.024, cuff: metal('#d9b44a', 0.3), toeCap: true, trim: grained(metal('#d9e0e8', 0.2), 'brushed', 0.8), tongue: false }; break;
		case 'force-hero': st = { upper: leather(accent), sole: rubber(accent), collar: 0.16, soleH: 0.022, cuff: metal('#f2c14e', 0.3), tongue: false }; break;
		default: st = { upper: cloth('#f6f6f8'), sole: rubber('#f6f3ec'), trim: rubber('#e6e2da'), laces: true, stripe: suede(accent), toeCap: true, panel: suede(mix('#e4e6ea', accent, 0.3)), foxing: accent, thread: '#a8adb6', logo: accent };
	}
	ctx.rig.foot.forEach((f, i) => shoe(f, st, i, ctx));
}
