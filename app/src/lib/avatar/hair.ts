// Hairstyles: sculpted, clumped stylised-CG hair. Static parts ride on the head bone;
// anything that hangs (long hair, ponytails, braids, pigtails) is skinned to verlet chains.
import * as THREE from 'three';
import { colourOf, tipOf } from './catalog.ts';
import { Chain, mesh, ellipsoid, plastic } from './kit.ts';
import { hairMaterial, fabricMaterial, bobbleMaterial, scrunchieGeometry } from './hair-tex.ts';
import { headSurface, HEAD_C, HEAD_R } from './body.ts';
import type { Ctx } from './parts.ts';
import { azOf, clumps, merge, scalpRoots, scalpShell, walk, hairMass, hairlineY, V, clamp, smooth, rand, type Clump, type Walk } from './hair-geo.ts';

type Style = {
	part?: number | 'crown' | null; // centre part x, crown whorl, or none (gathered)
	gather?: THREE.Vector3[]; // tie points (head space) the cap flows toward
	fringe?: 'blunt' | 'curtain' | 'side' | 'swoop' | 'pixie' | 'spiky' | null;
	hang?: { to: number; curl?: number; wave?: number; stiff?: number; segs?: number; out?: number };
	cut?: number; // cap strands stop below this head-space y (short styles)
	lift?: number; // volume
	tails?: { at: THREE.Vector3; dir: THREE.Vector3; len: number; kind: 'pony' | 'braid'; thick?: number }[];
	buns?: { at: THREE.Vector3; r: number; messy?: boolean }[];
	puffs?: { at: THREE.Vector3; r: number }[];
	crest?: boolean; spikes?: boolean; buzz?: boolean;
	wisps?: boolean;
};

const S = (x: number, y: number, z: number, lift = 0) => headSurface(V(x, y, z), lift);

function style(id: string, hat: boolean): Style {
	switch (id) {
		case 'hair-bob': return { part: 0.12, fringe: 'blunt', hang: { to: HEAD_C.y - 0.17, curl: 1, stiff: 0.06, segs: 4, out: 0.12 }, lift: 0.016 };
		case 'hair-short': return { part: 'crown', fringe: 'pixie', cut: HEAD_C.y - 0.02, lift: 0.012 };
		case 'hair-ponytail': {
			const at = S(0, -0.05, -1, 0.012);
			return { part: null, gather: [at], fringe: 'side', lift: 0.01, tails: [{ at, dir: V(0, -0.55, -0.83), len: 0.3, kind: 'pony', thick: 1.15 }] };
		}
		case 'hair-highpony': {
			const at = hat ? S(0, -0.05, -1, 0.012) : S(0, 0.62, -0.78, 0.012);
			return { part: null, gather: [at], fringe: 'curtain', lift: 0.01, tails: [{ at, dir: hat ? V(0, -0.55, -0.83) : V(0, -0.45, -1), len: 0.36, kind: 'pony', thick: 1.3 }] };
		}
		case 'hair-pigtails': {
			const a = S(0.86, 0.08, -0.45, 0.01), b = S(-0.86, 0.08, -0.45, 0.01);
			return { part: 0, gather: [a, b], fringe: 'blunt', lift: 0.01, tails: [{ at: a, dir: V(0.55, -0.8, -0.2), len: 0.3, kind: 'pony', thick: 0.95 }, { at: b, dir: V(-0.55, -0.8, -0.2), len: 0.3, kind: 'pony', thick: 0.95 }] };
		}
		case 'hair-braids': {
			const a = S(0.8, -0.12, -0.5, 0.01), b = S(-0.8, -0.12, -0.5, 0.01);
			return { part: 0, gather: [a, b], fringe: 'curtain', lift: 0.008, tails: [{ at: a, dir: V(0.2, -1, 0.3), len: 0.34, kind: 'braid' }, { at: b, dir: V(-0.2, -1, 0.3), len: 0.34, kind: 'braid' }] };
		}
		case 'hair-buns': {
			const a = hat ? S(0.6, -0.15, -0.75, 0.03) : S(0.55, 0.72, -0.3, 0.035), b = hat ? S(-0.6, -0.15, -0.75, 0.03) : S(-0.55, 0.72, -0.3, 0.035);
			return { part: 0, gather: [a, b], fringe: 'blunt', lift: 0.008, buns: [{ at: a, r: 0.065 }, { at: b, r: 0.065 }] };
		}
		case 'hair-messybun': {
			const a = hat ? S(0, -0.1, -1, 0.04) : S(0, 0.78, -0.6, 0.05);
			return { part: null, gather: [a], fringe: 'curtain', lift: 0.01, buns: [{ at: a, r: 0.078, messy: true }], wisps: true };
		}
		case 'hair-puffs': {
			const a = hat ? S(0.65, -0.1, -0.7, 0.05) : S(0.6, 0.66, -0.3, 0.05), b = hat ? S(-0.65, -0.1, -0.7, 0.05) : S(-0.6, 0.66, -0.3, 0.05);
			return { part: 0, gather: [a, b], fringe: null, lift: 0.006, puffs: [{ at: a, r: 0.075 }, { at: b, r: 0.075 }] };
		}
		case 'hair-side': return { part: 0.5, fringe: 'swoop', hang: { to: HEAD_C.y - 0.33, wave: 0.012, stiff: 0.008, segs: 5 }, lift: 0.018 };
		case 'hair-mohawk': return { part: null, buzz: true, crest: !hat, fringe: null };
		case 'hair-rapunzel': return { part: 0, fringe: 'curtain', hang: { to: HEAD_C.y - 0.92, wave: 0.016, stiff: 0.003, segs: 8 }, lift: 0.018 };
		case 'hair-wild': return { part: 'crown', fringe: 'spiky', cut: HEAD_C.y + 0.02, lift: 0.014, spikes: true };
		case 'hair-long':
		default: return { part: 0.04, fringe: 'curtain', hang: { to: HEAD_C.y - 0.5, wave: 0.01, stiff: 0.005, segs: 6 }, lift: 0.016 };
	}
}

const DOWN = V(0, -1, 0);

export function buildHair(ctx: Ctx) {
	const L = ctx.look;
	const id = L.hair ?? 'hair-long';
	const hat = !!ctx.flags.hat;
	const st = style(id, hat);
	const base = new THREE.Color(colourOf(L.hairColour, '#6b4024'));
	const tipHex = tipOf(L.hairColour);
	const tip = tipHex ? new THREE.Color(tipHex) : base.clone().lerp(new THREE.Color('#fff2d8'), 0.18);
	const ombre = !!tipHex;
	const colour = (s: number, shade: number) => {
		const c = base.clone().multiplyScalar(0.5 + 0.42 * smooth(0, 0.35, s));
		c.lerp(tip, ombre ? smooth(0.35, 0.95, s) : 0.18 * smooth(0.5, 1, s));
		return c.multiplyScalar(shade);
	};
	const mat = hairMaterial();
	const rnd = rand(id.length * 977 + 13);
	const a0Hang = id === 'hair-bob' ? 1.3 : 1.72;
	const head = ctx.rig.head;
	const liftAt = (d: THREE.Vector3, s: number) => {
		const top = hat ? 0.25 + 0.75 * smooth(0.55, 0.2, d.y) : 1;
		return ((st.lift ?? 0.012) * (0.55 + 0.45 * clamp(d.y + 0.6)) + Math.min(s, 0.05) * 0.06) * top;
	};
	const faceStop = (y: number) => (d: THREE.Vector3) => d.z > 0.3 && Math.abs(d.x) < 0.82 && d.y < y;

	const statics: Clump[] = [];
	const hanging: Clump[] = [];
	const shade = () => 0.94 + rnd() * 0.12;

	// ---------------------------------------------------------- scalp cover
	if (st.buzz) {
		const g = scalpShell(base.clone().multiplyScalar(1.5), 0.0, 0.0045, 0.04);
		mesh(g, mat, head);
	} else {
		const flow0 = flowFor(st);
		// route strands around the big ears: sweep behind them (and over the top when gathered)
		const flow = (d: THREE.Vector3) => {
			const f = flow0(d).normalize(), k = earZone(d, 0.1);
			if (k > 0) f.add(V(0, st.gather ? 0.5 * k : -0.4 * k, -1.2 * k));
			// sweep around the face instead of stopping dead at it
			const fk = smooth(0.15, 0.4, d.z) * smooth(0.72, 0.5, d.y) * smooth(0.85, 0.6, Math.abs(d.x));
			if (fk > 0 && !st.gather) f.add(V(Math.sign(d.x || 1) * 2.2 * fk, 0.1 * fk, -0.6 * fk));
			return f;
		};
		const topK = (d: THREE.Vector3) => (hat ? 0.3 + 0.7 * smooth(0.55, 0.2, d.y) : 1);
		const cutY = st.cut !== undefined ? (st.cut - HEAD_C.y) / HEAD_R : -1;
		const extra = st.gather ? 0.004 : st.cut !== undefined ? 0.008 : 0.011;
		const massLift = (d: THREE.Vector3) => {
			let l = (liftAt(d, 0.05) + extra) * topK(d);
			// under hanging locks the mass thins so the locks lie over it
			if (st.hang && Math.abs(Math.atan2(d.x, d.z)) > a0Hang - 0.2) l *= 0.2 + 0.8 * smooth(0.15, 0.8, d.y);
			// short cuts: full volume above the cut, a close-cropped nape below it
			if (st.cut !== undefined) l *= 0.3 + 0.7 * smooth(cutY - 0.22, cutY + 0.2, d.y);
			return l;
		};
		const crownC = V(0.05, 0.75, -0.65).normalize();
		const source = st.gather?.length
			? (d: THREE.Vector3) => { const p = headSurface(d); return clamp(Math.min(...st.gather!.map((g) => p.distanceTo(g))) / 0.09); }
			: st.part === 'crown' ? (d: THREE.Vector3) => clamp(d.angleTo(crownC) / 0.55)
			: typeof st.part === 'number' ? (d: THREE.Vector3) => clamp(Math.abs(d.x - (st.part as number) * Math.max(0, d.z + 0.3)) / 0.16) * smooth(0.98, 0.9, d.y) + smooth(0.9, 0.98, d.y) * 0.4
			: () => 1;
		// gathered: the lock coordinate is the angle around the nearest tie (constant along each strand)
		const phase = st.gather?.length
			? (d: THREE.Vector3) => {
				const p = headSurface(d);
				const gi = st.gather!.length > 1 ? (Math.sign(p.x) === Math.sign(st.gather![1].x) ? 1 : 0) : 0;
				const g = st.gather![gi].clone().sub(HEAD_C).normalize();
				const ref = Math.abs(g.z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1);
				const u = ref.addScaledVector(g, -ref.dot(g)).normalize(), w = g.clone().cross(u);
				const q = d.clone().addScaledVector(g, -d.dot(g));
				return (Math.atan2(q.dot(w), q.dot(u)) / (Math.PI * 2) + 0.5 + gi * 0.37) % 1;
			}
			: undefined;
		mesh(hairMass({ flow, backward: !!st.gather?.length, lift: massLift, source, colour, phase, tone: st.hang ? 0.12 : 0.3, seed: id.length * 7, locks: st.gather ? 52 : st.cut !== undefined ? 38 : 44, depth: st.gather ? 0.0045 : 0.0068 }), mat, head);

		// jagged hem: tapered locks that run past the edge of a short cut
		if (st.cut !== undefined) {
			// two staggered rows of thin, varied locks so the hem reads as soft and choppy, not teeth
			for (const [row, N] of [[0, 56]] as const) for (let i = 0; i < N; i++) {
				const az = -Math.PI + ((i + rnd() * 0.9 + row * 0.5) / N) * Math.PI * 2;
				if (Math.abs(az) < 0.9) continue; // the fringe handles the front
				const d0 = V(Math.sin(az), 0, Math.cos(az)); d0.y = Math.max(hairlineY(az), cutY) + 0.02 + row * 0.06 + rnd() * 0.05; d0.normalize();
				if (earZone(d0, 0.05) > 0.4) continue;
				const endY = st.cut - (row ? 0.0 : 0.012) - rnd() * (row ? 0.015 : 0.03);
				const twist = (rnd() - 0.5) * 0.25;
				const pts = walk(d0, { flow: (d) => flow(d).add(V(Math.cos(az) * twist, 0, -Math.sin(az) * twist)), lift: (d) => massLift(d) + 0.0003 + row * 0.0012, maxLen: 0.1, step: 0.008, stop: (d, p) => p.y < endY || earZone(d, 0) > 0.5 });
				if (pts.length < 3) continue;
				const cw = 0.003 + rnd() * 0.004;
				statics.push({ pts, w: cw, t: cw * 0.45, tip: 0.05, ombre: [0.2, 0.5], root: 0.15, shade: shade() * (row ? 1.04 : 0.95), res: 0.006, radial: 6 });
			}
		}
		// baby hairs: fine fuzz softening the hairline at the temples (and the nape when gathered)
		for (let i = 0; i < 54; i++) {
			const az = (rnd() - 0.5) * Math.PI * 2;
			const front = Math.abs(az) < 1.35;
			if (!front && !st.gather) continue;
			if (front && Math.abs(az) < 0.55 && st.fringe) continue;
			const y0 = Math.max(hairlineY(az), cutY) + 0.02 + rnd() * 0.05;
			const d0 = V(Math.sin(az) * Math.sqrt(1 - y0 * y0), y0, Math.cos(az) * Math.sqrt(1 - y0 * y0));
			if (earZone(d0, 0.05) > 0.2) continue;
			const L = 0.012 + rnd() * 0.02;
			const p0 = headSurface(d0, massLift(d0) * 0.5);
			const m0 = flow(d0); m0.addScaledVector(d0, -m0.dot(d0)).normalize();
			const side = V().crossVectors(d0, m0).multiplyScalar((rnd() - 0.5) * 0.8);
			const p1 = p0.clone().addScaledVector(m0, L * 0.5).addScaledVector(side, L * 0.3).addScaledVector(d0, 0.003);
			const p2 = p0.clone().addScaledVector(m0, L).addScaledVector(side, L * 0.6).addScaledVector(d0, 0.002);
			statics.push({ pts: [p0, p1, p2], w: 0.0018, t: 0.0012, tip: 0.2, root: 1, radial: 4, res: 0.004, shade: shade() * 1.12 });
		}
	}

	// ---------------------------------------------------------- fringe
	fringe(st, statics, liftAt, rnd, shade);

	// ---------------------------------------------------------- crest / spikes
	if (st.crest) for (let i = 0; i < 18; i++) {
		const u = i / 17;
		const a = -0.15 + u * 2.25; // along the midline from the front hairline over to the nape
		const d = V(0, Math.cos(a), Math.sin(a) * -1 + (a < 0 ? 0 : 0)).normalize();
		d.set(0, Math.cos(a - 0.6), Math.sin(-(a - 0.6))).normalize();
		const root = headSurface(d, 0.002), out = root.clone().sub(HEAD_C).normalize();
		const len = 0.045 + 0.035 * Math.sin(u * Math.PI);
		const back = V(0, 0, -1).addScaledVector(out, -out.z).normalize();
		const pts = [root.clone().addScaledVector(out, -0.004), root.clone().addScaledVector(out, len * 0.45).addScaledVector(back, len * 0.08), root.clone().addScaledVector(out, len).addScaledVector(back, len * 0.35)];
		statics.push({ pts, w: 0.034, t: 0.016, tip: 0.12, root: 1, shade: shade() });
	}
	if (st.spikes) {
		const roots = scalpRoots(40, 0.1, (d) => (!hat || d.y < 0.45) && !(d.z > 0.5 && d.y < 0.75));
		for (const d of roots) {
			const root = headSurface(d, 0.006), out = root.clone().sub(HEAD_C).normalize().add(V(0, 0.35, -0.1)).normalize();
			const len = 0.07 + rnd() * 0.045;
			const sweep = V((rnd() - 0.5) * 0.6 + Math.sign(d.x) * 0.3, 0.2, -0.5).normalize();
			const pts = [root.clone().addScaledVector(out, -0.004), root.clone().addScaledVector(out, len * 0.5).addScaledVector(sweep, len * 0.1), root.clone().addScaledVector(out, len * 0.85).addScaledVector(sweep, len * 0.4)];
			statics.push({ pts, w: 0.03 + rnd() * 0.008, t: 0.016, tip: 0.04, root: 1, shade: shade() });
		}
	}

	// ---------------------------------------------------------- buns & puffs
	const tieCol = new THREE.Color(colourOf(L.topColour, '#ff5fa2'));
	const tieMat = fabricMaterial(tieCol);
	const bobMat = bobbleMaterial(tieCol.clone().offsetHSL(0.04, 0.05, 0.06));
	const elastic = plastic(tieCol.clone().multiplyScalar(0.6), 0.5);
	for (const b of st.buns ?? []) bun(b.at, b.r, !!b.messy, statics, rnd, shade);
	for (const p of st.puffs ?? []) mesh(puff(p.r, base, colour, rnd), mat, head, p.at);
	if (st.wisps) for (const s of [1, -1]) for (let k = 0; k < 2; k++) {
		const d0 = V(s * (0.86 + k * 0.06), 0.42, 0.38).normalize();
		const pts = walk(d0, { flow: () => V(s * 0.3, -1, 0.1), lift: () => 0.016, maxLen: 0.12, hang: { below: 0.1, to: HEAD_C.y - 0.14 - k * 0.03, wave: 0.01, out: 0.05, seed: k * 31 + (s > 0 ? 1 : 2) } });
		statics.push({ pts, w: 0.011, t: 0.005, tip: 0.05, shade: shade() });
	}

	loose(id, st, hat, statics, rnd, shade);
	mesh(clumps(statics, colour), mat, head);

	// ---------------------------------------------------------- hanging locks (physics)
	// two layers of locks rooted in a ring under the cap, falling with a smooth bend, lazy waves
	// and curled tips; skinned to a sheet of verlet chains
	if (st.hang) {
		const H = st.hang;
		const a0 = a0Hang, span = Math.PI * 2 - 2 * a0;
		for (const [layer, n, liftK, wK, shadeK] of [[1, 15, 1, 1, 1], [0, 10, 0.55, 1.15, 0.72]] as const) {
			for (let i = 0; i < n; i++) {
				const az = a0 + ((i + (layer ? 0 : 0.5)) / (n - (layer ? 1 : 0))) * span + (rnd() - 0.5) * 0.08;
				const d0 = V(Math.sin(az), RING_Y + 0.75 + rnd() * 0.15, Math.cos(az)).normalize();
				const seed = Math.floor(rnd() * 1e6);
				const pts = walk(d0, {
					flow: () => V(0, -1, -0.15), maxLen: 0.24, step: 0.01,
					// emerge from under the cap: tucked at the root, easing out past the ring
					lift: (d, s) => (st.lift ?? 0.014) * (0.35 + 0.65 * smooth(0.0, 0.14, s)) * liftK,
					hang: { below: -0.1, to: H.to + (rnd() - 0.3) * 0.025 * (layer ? 1 : -1), curl: (H.curl ?? 0) + (i % 3 === 0 ? 0.5 : 0), wave: (H.wave ?? 0) + 0.004, out: H.out ?? 0.05, seed }
				});
				if (pts.length < 3) continue;
				const w = (0.03 + rnd() * 0.01) * wK;
				hanging.push({ pts, w, t: w * 0.6, tip: 0.18, root: 0.3, shade: shade() * shadeK, res: 0.008, radial: 10, ombre: [0.06, 1] });
			}
		}
		const y0 = HEAD_C.y + RING_Y * HEAD_R;
		const len = y0 - H.to + 0.03;
		const nc = 9;
		const roots: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
		for (let c = 0; c < nc; c++) {
			const az = a0 + (c / (nc - 1)) * span;
			roots.push(V(Math.sin(az) * HEAD_R * 1.15, y0, HEAD_C.z + Math.cos(az) * HEAD_R * 1.15));
			dirs.push(V(Math.sin(az) * 0.06, -1, Math.cos(az) * 0.06).normalize());
		}
		const chain = ctx.sim.add(new Chain({ anchor: head, roots, dirs, length: len, segs: st.hang.segs ?? 6, stiffness: st.hang.stiff ?? 0.05, damping: 0.1, radius: 0.014 }));
		const geo = clumps(hanging, colour);
		chain.skin(geo, mat, (v) => {
			let az = Math.atan2(v.x, v.z - HEAD_C.z); if (az < 0) az += Math.PI * 2;
			return [((az - a0) / span) * (nc - 1), (y0 - v.y) / len];
		});
	}

	// ---------------------------------------------------------- ponytails & braids (physics)
	for (const t of st.tails ?? []) {
		const dir = t.dir.clone().normalize();
		const chain = ctx.sim.add(new Chain({ anchor: head, roots: [t.at.clone().addScaledVector(dir, 0.01)], dirs: dir, length: t.len, segs: 6, stiffness: t.kind === 'braid' ? 0.003 : 0.004, damping: 0.07, radius: 0.03 }));
		const geo = clumps(t.kind === 'braid' ? braid(t.at, dir, t.len, rnd, shade) : pony(t.at, dir, t.len, t.thick ?? 1, rnd, shade), colour);
		chain.skin(geo, mat, (v) => [0, v.clone().sub(t.at).dot(dir) / t.len]);
		// fabric scrunchie
		const tie = mesh(scrunchieGeometry(0.023 * (t.thick ?? 1), 0.011), tieMat, head, t.at.clone().addScaledVector(dir, 0.012));
		tie.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
		if (t.kind === 'braid') {
			// a thin elastic near the end with two glossy bobbles, skinned along with the braid
			const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
			const at = t.at.clone().addScaledVector(dir, t.len * 0.86);
			const end = new THREE.TorusGeometry(0.0115, 0.0035, 8, 24);
			end.applyQuaternion(q); end.translate(...at.toArray()); addTangents(end);
			chain.skin(end, elastic, (v) => [0, v.clone().sub(t.at).dot(dir) / t.len]);
			const side = V(0, 1, 0).cross(dir).normalize(); if (side.lengthSq() < 0.5) side.set(1, 0, 0);
			for (const s of [1, -1]) {
				const bob = new THREE.SphereGeometry(0.0085, 20, 14);
				bob.translate(...at.clone().addScaledVector(side, s * 0.016).addScaledVector(dir, s * 0.002).toArray()); addTangents(bob);
				chain.skin(bob, bobMat, (v) => [0, v.clone().sub(t.at).dot(dir) / t.len]);
			}
		}
	}
}

/** 0..1: how close a head-space direction is to an ear (ears stick out at az ≈ ±1.55, y ≈ −0.1) */
function earZone(d: THREE.Vector3, pad: number) {
	const az = Math.abs(Math.atan2(d.x, d.z));
	const a = smooth(1.2 - pad, 1.38, az) * smooth(1.92 + pad, 1.74, az);
	const y = smooth(-0.5, -0.35, d.y) * smooth(0.3 + pad, 0.18, d.y);
	return a * y;
}

// ------------------------------------------------------------------ flyaways & face-framing locks
const FRAMED = new Set(['hair-long', 'hair-ponytail', 'hair-highpony', 'hair-pigtails', 'hair-braids', 'hair-buns', 'hair-side', 'hair-rapunzel', 'hair-puffs', 'hair-bob']);
function loose(id: string, st: Style, hat: boolean, out: Clump[], rnd: () => number, shade: () => number) {
	if (st.buzz) return;
	// loose locks falling in front of the ears, framing the face
	if (FRAMED.has(id)) for (const s of [1, -1]) {
		if (id === 'hair-side' && s < 0) continue;
		for (let k = 0; k < 2; k++) {
			const d0 = V(s * (0.66 + k * 0.08), 0.46 - k * 0.04, 0.6).normalize();
			const to = HEAD_C.y - (id === 'hair-bob' ? 0.1 : 0.15) - k * 0.03 - rnd() * 0.02;
			const pts = walk(d0, {
				flow: () => V(s * 0.3, -1, 0.12), lift: () => 0.016 + (st.lift ?? 0.012) * 0.6, maxLen: 0.12, step: 0.01,
				hang: { below: 0.12, to, wave: 0.006, out: 0.035, curl: k ? 0 : 0.6, seed: k * 17 + (s > 0 ? 3 : 5) }
			});
			// keep the lock in front of the ear but clear of the eye
			for (const p of pts) { const ax = Math.abs(p.x); if (ax < 0.1) p.x = s * 0.1; }
			out.push({ pts, w: k ? 0.0065 : 0.0105, t: k ? 0.0035 : 0.005, tip: 0.06, root: 0.6, shade: shade() * 1.05, res: 0.006, radial: 6 });
		}
	}
	// flyaways: very thin stray hairs leaving the silhouette
	const n = st.cut !== undefined ? 16 : 24;
	for (let i = 0; i < n; i++) {
		let d = V(rnd() - 0.5, 0.2 + rnd() * 0.8, rnd() - 0.6).normalize();
		if (hat && d.y > 0.35) d = V(d.x, 0.2, d.z).normalize();
		if (d.z > 0.5 && d.y < 0.8) continue; // not over the face
		const p0 = headSurface(d, (st.lift ?? 0.012) + 0.012);
		const o = p0.clone().sub(HEAD_C).normalize();
		const t = V(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5); t.addScaledVector(o, -t.dot(o)).normalize();
		const L = 0.03 + rnd() * 0.04;
		out.push({ pts: [p0, p0.clone().addScaledVector(o, L * 0.3).addScaledVector(t, L * 0.45), p0.clone().addScaledVector(o, L * 0.45).addScaledVector(t, L).add(V(0, -L * 0.25, 0))], w: 0.0011, t: 0.0009, tip: 0.35, root: 1, radial: 4, res: 0.005, shade: shade() * 1.3, ombre: [0.55, 1] });
	}
}

/** head-space direction y of the ring where hanging locks start (under the cap) */
const RING_Y = 0.12;

function addTangents(g: THREE.BufferGeometry) {
	const n = g.attributes.position.count;
	g.setAttribute('tangent', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 === 0 || i % 4 === 3 ? 1 : 0)), 4));
}

// ------------------------------------------------------------------ flows
function flowFor(st: Style): (d: THREE.Vector3) => THREE.Vector3 {
	if (st.gather?.length) {
		const ties = st.gather;
		return (d) => {
			const p = headSurface(d);
			let best = ties[0];
			if (ties.length > 1) best = ties.reduce((a, b) => (Math.sign(b.x) === Math.sign(d.x || 1) ? b : a), ties[0]);
			return best.clone().sub(p).normalize();
		};
	}
	if (st.part === 'crown') {
		const c = V(0.05, 0.75, -0.65).normalize();
		return (d) => d.clone().sub(c).normalize().add(V(0, -0.35, 0.15));
	}
	if (typeof st.part === 'number') {
		const px = st.part;
		return (d) => {
			const side = Math.sign(d.x - px * Math.max(0, d.z + 0.3)) || 1;
			return V(side * 1.6 * clamp(d.y + 0.1), -1, d.z < 0 ? -0.35 : 0.05);
		};
	}
	return () => DOWN.clone().add(V(0, 0, -0.3));
}

// ------------------------------------------------------------------ fringes
function fringe(st: Style, out: Clump[], lift: (d: THREE.Vector3, s: number) => number, rnd: () => number, shade: () => number) {
	const f = st.fringe;
	if (!f) return;
	const n = f === 'pixie' || f === 'spiky' ? 8 : 10;
	for (let i = 0; i < n; i++) {
		const u = i / (n - 1), x = -0.62 + u * 1.24;
		const root = V(x * 0.8, 0.92, 0.32 + 0.1 * (1 - Math.abs(x))).normalize();
		let flow: (d: THREE.Vector3) => THREE.Vector3, endY = 0.48, w = 0.042, maxLen = 0.26;
		switch (f) {
			case 'blunt': flow = () => V(x * 0.25, -1, 0.9); endY = 0.45 + 0.08 * Math.abs(x) ** 2; break;
			case 'curtain': flow = () => V((x >= 0 ? 1 : -1) * (0.7 + 0.5 * Math.abs(x)), -1, 0.8); endY = 0.46 - 0.3 * Math.abs(x); maxLen = 0.24; break;
			case 'side': flow = () => V(-1.1, -0.8, 0.6); endY = 0.44 + 0.08 * x; maxLen = 0.24; break;
			case 'swoop': flow = () => V(-1.3, -0.7, 0.4); endY = 0.46 + 0.14 * (x + 0.6) / 1.2; maxLen = 0.26; w = 0.032; break;
			case 'pixie': flow = () => V(-0.8, -0.9, 0.6); endY = 0.52; maxLen = 0.1; break;
			case 'spiky': default: flow = () => V(x * 0.6, -0.6, 1); endY = 0.5; maxLen = 0.09; break;
		}
		const pts = walk(root, {
			flow, maxLen,
			lift: (d, s) => lift(d, s) + 0.01 * smooth(0.6, 0.45, d.y) + 0.006,
			stop: (d) => (d.y < endY && d.z > 0.2) || Math.abs(d.x) > 0.9
		});
		if (f === 'spiky' && pts.length > 1) { const last = pts.at(-1)!, o = last.clone().sub(HEAD_C).normalize(); pts.push(last.clone().addScaledVector(o, 0.012).add(V(0, -0.012, 0))); }
		const fw = w + rnd() * 0.008;
		out.push({ pts, w: fw, t: fw * 0.38, tip: f === 'blunt' ? 0.5 : 0.18, root: 0.8, shade: shade() * 1.04 });
	}
}

// ------------------------------------------------------------------ tails
function basis(dir: THREE.Vector3) {
	const a = Math.abs(dir.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
	const p1 = a.clone().cross(dir).normalize(), p2 = dir.clone().cross(p1).normalize();
	return [p1, p2];
}
function pony(at: THREE.Vector3, dir: THREE.Vector3, len: number, k: number, rnd: () => number, shade: () => number): Clump[] {
	const [p1, p2] = basis(dir);
	const out: Clump[] = [];
	// the tail swells into a thick body and its end curls away from the head and flicks up
	const away = at.clone().sub(HEAD_C); away.addScaledVector(dir, -away.dot(dir)); away.normalize();
	const centre = (u: number) => at.clone().addScaledVector(dir, u * len - len * 0.07 * smooth(0.78, 1, u))
		.addScaledVector(away, len * 0.2 * Math.pow(smooth(0.45, 1, u), 2) + len * 0.04 * Math.sin(u * Math.PI));
	const n = 20;
	for (let i = 0; i < n; i++) {
		const inner = i >= 14; // a few inner locks fill the core
		const phi = (i / (inner ? 6 : 14)) * Math.PI * 2 + rnd() * 0.35;
		const lenK = inner ? 0.75 + rnd() * 0.1 : 0.88 + rnd() * 0.14;
		const pts: THREE.Vector3[] = [];
		for (let u = 0; u <= 1.0001; u += 0.07) {
			const uu = u * lenK;
			const r = k * (inner ? 0.5 : 1) * (0.018 + 0.05 * Math.sin(Math.min(1, uu * 1.6) * Math.PI * 0.75) * (1 - 0.55 * uu));
			const a = phi + uu * 1.6;
			pts.push(centre(uu).addScaledVector(p1, Math.cos(a) * r).addScaledVector(p2, Math.sin(a) * r));
		}
		out.push({ pts, w: (inner ? 0.03 : 0.036) * k, t: 0.017 * k, tip: 0.08, root: 0.5, ombre: [0.25, 1], shade: shade() * (inner ? 0.8 : 1), out: (p) => { const q = p.clone().sub(at); q.addScaledVector(dir, -q.dot(dir)); return q.lengthSq() < 1e-9 ? away.clone() : q.normalize(); } });
	}
	// a couple of stray strands peeling off the tail
	for (let i = 0; i < 3; i++) {
		const phi = rnd() * 6.28, u0 = 0.25 + rnd() * 0.4;
		const a = centre(u0).addScaledVector(p1, Math.cos(phi) * 0.035 * k).addScaledVector(p2, Math.sin(phi) * 0.035 * k);
		const o = p1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(p2, Math.sin(phi));
		out.push({ pts: [a, a.clone().addScaledVector(dir, 0.04).addScaledVector(o, 0.012), a.clone().addScaledVector(dir, 0.08).addScaledVector(o, 0.03)], w: 0.0022, t: 0.0018, tip: 0.3, root: 1, radial: 4, res: 0.006, shade: shade() });
	}
	return out;
}
function braid(at: THREE.Vector3, dir: THREE.Vector3, len: number, rnd: () => number, shade: () => number): Clump[] {
	const [p1, p2] = basis(dir);
	const out: Clump[] = [];
	const n = 11, seg = (len * 0.85) / n;
	const axisOut = (p: THREE.Vector3) => { const q = p.clone().sub(at); q.addScaledVector(dir, -q.dot(dir)); return q.lengthSq() < 1e-8 ? p2.clone() : q.normalize(); };
	for (let i = 0; i < n; i++) {
		const side = i % 2 ? 1 : -1, w = 0.021 * (1 - 0.35 * (i / n));
		const c = at.clone().addScaledVector(dir, seg * (i + 0.6));
		const a = c.clone().addScaledVector(dir, -seg * 0.75).addScaledVector(p1, side * w * 0.7).addScaledVector(p2, 0.004);
		const m = c.clone().addScaledVector(p2, w * 0.45);
		const b = c.clone().addScaledVector(dir, seg * 0.75).addScaledVector(p1, -side * w * 0.6).addScaledVector(p2, 0.004);
		out.push({ pts: [a, m, b], w, t: w * 0.75, tip: 0.55, root: 0.55, shade: shade(), out: axisOut, res: 0.005, radial: 10 });
		// weave detail: each lobe splits into two finer strands on its surface, and its mirror wraps the back
		for (const o of [-0.45, 0.45]) {
			const q = (v: THREE.Vector3, k: number) => v.clone().addScaledVector(dir, o * seg * 0.12).addScaledVector(p2, w * k);
			out.push({ pts: [q(a, 0.32 + o * 0.1), q(m, 0.5), q(b, 0.32 - o * 0.1)], w: w * 0.36, t: w * 0.22, tip: 0.4, root: 0.4, shade: shade() * (o > 0 ? 1.06 : 0.97), out: axisOut, res: 0.005, radial: 6 });
		}
		const back = (v: THREE.Vector3) => v.clone().addScaledVector(p2, -2 * v.clone().sub(at).dot(p2));
		out.push({ pts: [back(a), back(m), back(b)], w, t: w * 0.7, tip: 0.55, root: 0.55, shade: shade() * 0.9, out: axisOut, res: 0.006, radial: 8 });
		// a loose fibre escaping the plait now and then
		if (rnd() < 0.45) {
			const f0 = m.clone().addScaledVector(p2, w * 0.5);
			out.push({ pts: [f0, f0.clone().addScaledVector(p1, side * 0.012).addScaledVector(p2, 0.006).addScaledVector(dir, 0.01), f0.clone().addScaledVector(p1, side * 0.022).addScaledVector(p2, 0.004).addScaledVector(dir, 0.026)], w: 0.0011, t: 0.0009, tip: 0.3, root: 1, radial: 4, res: 0.004, shade: shade() * 1.25 });
		}
	}
	// tuft below the tie: wispy, varied ends
	for (let k = 0; k < 9; k++) {
		const phi = (k / 9) * Math.PI * 2 + rnd() * 0.4;
		const s = at.clone().addScaledVector(dir, len * 0.86);
		const pts = [s, s.clone().addScaledVector(dir, 0.03).addScaledVector(p1, Math.cos(phi) * 0.012).addScaledVector(p2, Math.sin(phi) * 0.012), s.clone().addScaledVector(dir, 0.055 + rnd() * 0.01).addScaledVector(p1, Math.cos(phi) * 0.016).addScaledVector(p2, Math.sin(phi) * 0.016)];
		out.push({ pts, w: 0.005 + rnd() * 0.004, t: 0.003, tip: 0.02, shade: shade(), out: axisOut });
	}
	return out;
}

// ------------------------------------------------------------------ buns & puffs
function bun(c: THREE.Vector3, r: number, messy: boolean, out: Clump[], rnd: () => number, shade: () => number) {
	const n = messy ? 12 : 9;
	for (let i = 0; i < n; i++) {
		const axis = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
		const [p1, p2] = basis(axis);
		const pts: THREE.Vector3[] = [];
		const arc = 4.5 + rnd() * 1.2, a0 = rnd() * 6.28;
		const rr = r * (0.82 + rnd() * 0.15);
		for (let k = 0; k <= 12; k++) { const a = a0 + (k / 12) * arc; pts.push(c.clone().addScaledVector(p1, Math.cos(a) * rr).addScaledVector(p2, Math.sin(a) * rr)); }
		out.push({ pts, w: r * 0.42, t: r * 0.2, tip: 0.3, root: 0.4, shade: shade(), out: (p) => p.clone().sub(c).normalize() });
	}
	if (messy) for (let i = 0; i < 7; i++) {
		const d = V(rnd() - 0.5, rnd() * 0.8, rnd() - 0.5).normalize();
		const s = c.clone().addScaledVector(d, r * 0.8);
		out.push({ pts: [s, s.clone().addScaledVector(d, r * 0.5).add(V(0, 0.01, 0)), s.clone().addScaledVector(d, r * 0.75).add(V(0, -0.005, 0))], w: 0.01, t: 0.004, tip: 0.05, shade: shade() });
	}
	// filler core
	out.push({ pts: [c.clone().add(V(0, -r * 0.55, 0)), c.clone(), c.clone().add(V(0, r * 0.55, 0))], w: r * 0.75, t: r * 0.75, tip: 0.4, root: 0.4, shade: 0.75 });
}
function puff(r: number, base: THREE.Color, colour: (s: number, k: number) => THREE.Color, rnd: () => number) {
	// a cloud of round curls around a core
	const parts: THREE.BufferGeometry[] = [];
	const add = (c: THREE.Vector3, rr: number, k: number) => {
		const g = new THREE.SphereGeometry(rr, 14, 10);
		g.translate(c.x, c.y, c.z);
		const n = g.attributes.position.count;
		const cc = colour(0.3 + 0.6 * k, 0.75 + 0.3 * k);
		const col = new Float32Array(n * 3), tan = new Float32Array(n * 4);
		const p = g.attributes.position as THREE.BufferAttribute, v = V();
		for (let i = 0; i < n; i++) {
			v.fromBufferAttribute(p, i).sub(c).normalize();
			const ao = 0.7 + 0.3 * (0.5 + 0.5 * v.dot(c.clone().normalize()));
			col.set([cc.r * ao, cc.g * ao, cc.b * ao], i * 3);
			const t = V(0, 1, 0).cross(v); if (t.lengthSq() < 1e-6) t.set(1, 0, 0); t.normalize();
			tan.set([t.x, t.y, t.z, 1], i * 4);
		}
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
		parts.push(g);
	};
	add(V(), r * 0.8, 0.1);
	const N = 70;
	for (let i = 0; i < N; i++) {
		const y = 1 - (2 * (i + 0.5)) / N, rr = Math.sqrt(1 - y * y), a = i * 2.399963;
		const d = V(Math.sin(a) * rr, y, Math.cos(a) * rr);
		if (d.y < -0.6) continue;
		add(d.multiplyScalar(r * (0.82 + rnd() * 0.1)), r * (0.24 + rnd() * 0.08), rnd());
	}
	void base;
	return merge(parts.map((g) => { if (!g.attributes.uv) return g; return g; }));
}
void ellipsoid; void azOf;
