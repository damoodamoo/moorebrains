// The Avatar: builds a stylised cartoon kid from a Look and animates it every frame.
// body.ts makes the skinned body & face; hair/clothes/extras/rides dress it (see parts.ts).
import * as THREE from 'three';
import { colourOf, type Look } from './catalog.ts';
import { buildBody, updateFace, curl, J, HEAD_C, HEAD_R, type Rig } from './body.ts';
import { Sim, V, type Collider } from './kit.ts';
import type { Anim, Ctx, Pose, RideDef, State } from './parts.ts';
import { buildHair } from './hair.ts';
import { buildClothes } from './clothes.ts';
import { buildExtras } from './extras.ts';
import { buildRide } from './rides.ts';

export type { Anim } from './parts.ts';

const ONE_SHOTS: Partial<Record<Anim, number>> = { wave: 1.9, cheer: 1.7, dance: 3.6 };

export class Avatar {
	root = new THREE.Group();
	private rig!: Rig;
	private sim = new Sim();
	private ticks: ((s: State) => void)[] = [];
	private ride: RideDef | null = null;
	private anim: Anim = 'idle';
	private animT = 0;
	private next: Anim | null = null;
	private blinkAt = 1.5;
	private blinkT = -1;
	private dartAt = 1;
	private look: Look;
	private targets = new Map<THREE.Bone, THREE.Quaternion>();
	private ik: { kind: 'foot' | 'hand'; i: number; at: THREE.Vector3; pole: THREE.Vector3; footRot?: THREE.Euler }[] = [];
	private pose!: Pose;
	private grips = [0.2, 0.2];

	constructor(look: Look) { this.look = look; this.build(); }

	setLook(look: Look) {
		this.look = look;
		this.root.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { const s = x as THREE.MeshPhysicalMaterial; s.map?.dispose(); s.dispose(); }); }
		});
		this.root.clear();
		this.sim = new Sim(); this.ticks = []; this.targets.clear();
		this.build();
	}

	/** Play an animation; one-shots (wave, cheer, dance) return to `then` when done. */
	play(a: Anim, then?: Anim) {
		const back = then ?? (ONE_SHOTS[this.anim] ? this.next : this.anim) ?? 'idle';
		this.anim = a; this.animT = 0; this.next = ONE_SHOTS[a] ? back : null;
	}
	get current() { return this.anim; }

	private build() {
		const L = this.look;
		const hairC = colourOf(L.hairColour, '#6b4024');
		const rig = buildBody({ skin: colourOf(L.skin, '#f0c2a0'), eyes: colourOf(L.eyes, '#5b3520'), brow: '#' + new THREE.Color(hairC).multiplyScalar(0.8).getHexString(), lashes: true });
		this.rig = rig;
		this.root.add(rig.root);
		rig.skeleton.bones.forEach((b) => this.targets.set(b, new THREE.Quaternion()));

		const cap = (a: THREE.Object3D, b: THREE.Object3D | undefined, r: number, oa?: THREE.Vector3, ob?: THREE.Vector3): Collider => ({ a, b, r, oa, ob });
		const col: Ctx['col'] = {
			head: cap(rig.head, undefined, HEAD_R * 1.02, HEAD_C.clone()),
			chest: cap(rig.spine, rig.chest, 0.085, V(0, 0, 0), V(0, 0.07, 0)),
			hips: cap(rig.hips, undefined, 0.09, V(0, -0.01, 0)),
			thigh: [0, 1].map((i) => cap(rig.thigh[i], rig.shin[i], 0.055)),
			shin: [0, 1].map((i) => cap(rig.shin[i], rig.foot[i], 0.042)),
			arm: [0, 1].map((i) => cap(rig.arm[i], rig.fore[i], 0.035))
		};
		const ctx: Ctx = { look: L, rig, sim: this.sim, root: this.root, col, tick: (fn) => this.ticks.push(fn), flags: { hat: L.hat, outfit: L.outfit } };
		buildClothes(ctx);
		buildHair(ctx);
		buildExtras(ctx);
		this.ride = L.ride ? buildRide(ctx, L.ride) : null;
		this.sim.colliders = [col.head, col.chest, col.hips, ...col.thigh, ...col.shin, ...col.arm];

		const self = this;
		this.pose = {
			rot(b, x, y, z) { self.targets.get(b)?.setFromEuler(_e.set(x, y, z)); },
			hips: V(), body: V(), bodyRot: new THREE.Euler(),
			foot(i, at, pole = V(0, 0, 1), footRot) { self.ik.push({ kind: 'foot', i, at: at.clone(), pole: pole.clone(), footRot }); },
			hand(i, at, pole = V(0, 0, -1)) { self.ik.push({ kind: 'hand', i, at: at.clone(), pole: pole.clone() }); },
			grip(i, k) { self.grips[i] = k; },
			face: { expr: 'smirk', squint: 0, brow: 0, look: new THREE.Vector2() }
		};
	}

	// ------------------------------------------------------------------ per frame
	update(dt: number, t: number) {
		const r = this.rig; if (!r) return;
		this.animT += dt;
		const dur = ONE_SHOTS[this.anim];
		if (dur && this.animT > dur) { const n = this.next ?? 'idle'; this.anim = n; this.animT = 0; this.next = null; }
		const P = this.pose;
		this.targets.forEach((q) => q.identity());
		this.ik.length = 0;
		P.hips.set(0, 0, 0); P.body.set(0, 0, 0); P.bodyRot.set(0, 0, 0);
		P.face.expr = 'smirk'; P.face.squint = 0.12; P.face.brow = 0;
		this.grips[0] = this.grips[1] = 0.25;
		const s: State = { anim: this.anim, k: this.animT, t, dt, riding: this.anim === 'ride' && !!this.ride };

		if (s.riding) this.ride!.pose(P, s);
		else this.ground(P, s);
		if (this.ride) {
			this.ride.group.visible = s.riding || !!this.ride.park;
			if (!s.riding) this.ride.park?.(s);
		}
		this.faceLife(P, s);

		// apply: smooth everything toward the targets
		const f = 1 - Math.exp(-dt * (this.anim === 'idle' ? 5 : 14));
		r.root.position.lerp(P.body, f);
		_q.setFromEuler(P.bodyRot); r.root.quaternion.slerp(_q, f);
		r.hips.position.lerp(_v.copy(J.hips).add(P.hips), f);
		this.targets.forEach((q, b) => b.quaternion.slerp(q, f));
		this.root.updateMatrixWorld(true);
		for (const k of this.ik) this.solve(k, Math.min(1, f * 1.8));
		r.fingers.forEach((_, i) => curl(r.fingers, i, this.grips[i]));

		const F = r.face;
		F.setExpr(P.face.expr);
		F.squint += (P.face.squint - F.squint) * f; F.brow += (P.face.brow - F.brow) * f;
		F.look.lerp(P.face.look, 1 - Math.exp(-dt * 25));
		updateFace(F);

		// physics, with wind while riding
		if (s.riding && this.ride) {
			const fw = (this.ride.forward ?? V(1, 0, 0)).clone().transformDirection(this.root.matrixWorld);
			this.sim.wind.copy(fw).multiplyScalar(-this.ride.wind * 12);
		} else this.sim.wind.set(Math.sin(t * 0.7) * 0.6, 0, Math.cos(t * 0.5) * 0.4);
		this.sim.step(dt);
		for (const fn of this.ticks) fn(s);
	}

	private gaze = new THREE.Vector2();
	/** blinking, eye darts and gaze, layered on every animation */
	private faceLife(P: Pose, s: State) {
		const F = this.rig.face;
		this.blinkAt -= s.dt;
		if (this.blinkAt < 0) { this.blinkT = 0; this.blinkAt = Math.random() < 0.2 ? 0.3 : 2 + Math.random() * 3.5; }
		if (this.blinkT >= 0) { this.blinkT += s.dt; F.blink = Math.sin(Math.min(1, this.blinkT / 0.16) * Math.PI); if (this.blinkT > 0.16) { this.blinkT = -1; F.blink = 0; } }
		this.dartAt -= s.dt;
		if (this.dartAt < 0) { this.dartAt = 0.6 + Math.random() * 2.2; this.gaze.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.4); }
		if (s.anim === 'idle' && P.face.look.lengthSq() === 0) P.face.look.copy(this.gaze);
	}

	/** idle / wave / cheer / dance: standing, feet planted with IK */
	private ground(P: Pose, s: State) {
		const r = this.rig, t = s.t, k = s.k;
		const sway = Math.sin(t * 0.9);
		let bob = 0, jump = 0, side = sway * 0.012;
		P.face.look.set(0, 0);
		P.rot(r.spine, 0.02, sway * 0.03, -sway * 0.02);
		P.rot(r.chest, Math.sin(t * 2.1) * 0.015, sway * 0.03, -sway * 0.015);
		P.rot(r.neck, 0, Math.sin(t * 0.37) * 0.1, 0);
		P.rot(r.head, Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.37) * 0.2, Math.sin(t * 0.5) * 0.06);
		[0, 1].forEach((i) => {
			const sg = i ? -1 : 1;
			P.rot(r.arm[i], Math.sin(t * 0.9 + i) * 0.04, 0, sg * (0.1 + sway * 0.02 * sg));
			P.rot(r.fore[i], -0.18, 0, 0);
		});
		if (s.anim === 'wave') {
			const e = Math.min(1, k / 0.25) * Math.min(1, Math.max(0, 1.9 - k) / 0.3);
			// arm up and out in front of the face, forearm upright, hand waving side to side
			P.rot(r.arm[1], -0.75 * e, 0.3 * e, -1.55 * e);
			P.rot(r.fore[1], -1.25 * e, 0, (Math.sin(k * 11) * 0.35) * e);
			P.rot(r.hand[1], 0, -0.6 * e, Math.sin(k * 11) * 0.25 * e);
			P.rot(r.head, 0, 0.1, 0.12 * e);
			P.face.expr = 'happy'; P.face.brow = 0.6; P.face.squint = 0.3;
			this.grips[1] = 0;
		} else if (s.anim === 'cheer') {
			const hop = Math.max(0, Math.sin(k * 7.4));
			jump = hop * 0.16;
			bob = -0.035 * (1 - hop) * Math.min(1, k * 4);
			[0, 1].forEach((i) => { const sg = i ? -1 : 1; P.rot(r.arm[i], -0.2, 0, sg * (2.6 + Math.sin(k * 14 + i) * 0.15)); P.rot(r.fore[i], 0, 0, sg * 0.25); });
			P.rot(r.head, -0.15, 0, 0);
			P.face.expr = 'grin'; P.face.squint = 0.8; P.face.brow = 0.8;
			this.grips[0] = this.grips[1] = 0.85;
		} else if (s.anim === 'dance') {
			const b = k * 2 * Math.PI * 1.1;
			bob = -Math.abs(Math.sin(b)) * 0.03;
			side = Math.sin(b / 2) * 0.03;
			P.rot(r.spine, 0, Math.sin(b / 2) * 0.2, Math.sin(b / 2) * 0.12);
			P.rot(r.chest, 0, Math.sin(b / 2) * 0.15, -Math.sin(b / 2) * 0.1);
			P.rot(r.head, Math.sin(b) * 0.12, Math.sin(b / 2) * 0.2, -Math.sin(b / 2) * 0.12);
			[0, 1].forEach((i) => {
				const sg = i ? -1 : 1, ph = Math.sin(b / 2 + i * Math.PI);
				P.rot(r.arm[i], -0.6 - ph * 0.5, 0, sg * (0.5 + Math.max(0, ph) * 1.5));
				P.rot(r.fore[i], -1.4 + ph * 0.4, 0, 0);
			});
			P.face.expr = Math.floor(k * 1.1) % 2 ? 'grin' : 'tongue'; P.face.squint = 0.5;
			this.grips[0] = this.grips[1] = 0.7;
		}
		P.hips.set(side, -0.006 + bob, 0);
		P.body.set(0, jump, 0);
		const feet = [V(J.ankle.x, J.ankle.y + jump, J.ankle.z), V(-J.ankle.x, J.ankle.y + jump, J.ankle.z)];
		const footRot: (THREE.Euler | undefined)[] = [undefined, undefined];
		const knee = [V(0, 0, 1), V(0, 0, 1)];
		if (s.anim === 'idle') {
			// a few stances with personality, cycling every ~8 seconds
			const v = Math.floor((t + 3) / 8) % 3;
			if (v === 0) { // hands on hips, weight on the left leg, cheeky
				P.hips.set(0.02 + sway * 0.004, -0.012, 0);
				P.rot(r.hips, 0, 0.1, 0.07); P.rot(r.spine, 0, -0.06, -0.06); P.rot(r.chest, 0.02, -0.05, -0.04);
				P.rot(r.head, -0.04 + Math.sin(t * 0.6) * 0.04, -0.15 + Math.sin(t * 0.37) * 0.15, -0.12);
				feet[1].set(-J.ankle.x - 0.035, J.ankle.y, 0.05); footRot[1] = new THREE.Euler(0, -0.45, 0);
				knee[1].set(-0.3, 0, 1);
				P.hand(0, V(0.12, 0.535, 0.01), V(1, 0, -0.6)); P.hand(1, V(-0.12, 0.535, 0.01), V(-1, 0, -0.6));
				this.grips[0] = this.grips[1] = 0.75;
				P.face.squint = 0.25; P.face.brow = 0.15;
			} else if (v === 1) { // shy: pigeon-toed, hands behind back, swaying
				const sw = Math.sin(t * 1.4);
				P.hips.set(sw * 0.01, -0.016, 0);
				P.rot(r.hips, 0, sw * 0.12, sw * 0.03); P.rot(r.spine, 0.06, -sw * 0.08, 0); P.rot(r.chest, 0.06, -sw * 0.05, 0);
				P.rot(r.head, 0.12, sw * 0.1, 0.2);
				feet[0].set(J.ankle.x + 0.005, J.ankle.y, 0.01); feet[1].set(-J.ankle.x - 0.005, J.ankle.y, 0.01);
				footRot[0] = new THREE.Euler(0, -0.4, 0); footRot[1] = new THREE.Euler(0, 0.4, 0);
				knee[0].set(-0.35, 0, 1); knee[1].set(0.35, 0, 1);
				P.hand(0, V(0.04, 0.5, -0.1), V(1, 0, 0.3)); P.hand(1, V(-0.04, 0.5, -0.1), V(-1, 0, 0.3));
				P.face.look.set(0.15, 0.35); P.face.expr = 'smile'; P.face.brow = 0.5;
			} else { // relaxed, looking about
				P.rot(r.hips, 0, 0, sway * 0.03);
			}
		}
		[0, 1].forEach((i) => P.foot(i, feet[i], knee[i], footRot[i]));
	}

	// ------------------------------------------------------------------ two-bone IK
	private solve(k: Avatar['ik'][number], w: number) {
		const r = this.rig;
		const [A, B, C] = k.kind === 'foot' ? [r.thigh[k.i], r.shin[k.i], r.foot[k.i]] : [r.arm[k.i], r.fore[k.i], r.hand[k.i]];
		const a = A.getWorldPosition(V()), b = B.getWorldPosition(V()), c = C.getWorldPosition(V());
		const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
		const body = this.root; // IK targets are in avatar-root space (where rides live)
		const target = k.at.clone().applyMatrix4(body.matrixWorld);
		const pole = k.pole.clone().transformDirection(body.matrixWorld);
		const d = target.clone().sub(a);
		const dist = THREE.MathUtils.clamp(d.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
		const dir = d.normalize();
		const po = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
		const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
		const knee = a.clone().addScaledVector(dir, l1 * cosA).addScaledVector(po, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
		const end = a.clone().addScaledVector(dir, dist);
		const aim = (bone: THREE.Bone, child: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => {
			const pq = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
			const rest = child.position.clone().normalize();
			const want = to.clone().sub(from).normalize().applyQuaternion(pq.invert());
			bone.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(rest, want), w);
			bone.updateMatrixWorld(true);
		};
		aim(A, B, a, knee);
		aim(B, C, B.getWorldPosition(V()), end);
		if (k.kind === 'foot') {
			const want = r.root.getWorldQuaternion(new THREE.Quaternion());
			if (k.footRot) want.multiply(new THREE.Quaternion().setFromEuler(k.footRot));
			const pq = C.parent!.getWorldQuaternion(new THREE.Quaternion());
			C.quaternion.slerp(pq.invert().multiply(want), w);
			C.updateMatrixWorld(true);
		}
	}
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
