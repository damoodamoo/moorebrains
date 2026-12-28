// Rides: every ride is a RideDef (see parts.ts) — geometry in ctx.root plus a pose() that drives the body.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V, mesh, metal, plastic, canvasTex, noise, smooth, rand, clothMat, weave } from './kit.ts';
import type { Ctx, RideDef, Pose } from './parts.ts';
import { skateboard, hoverboard, wheelMesh } from './rides-boards.ts';
import { surface, gripTape, rivets, stitches, tex as T, lean } from './extras-detail.ts';

export function buildRide(ctx: Ctx, id: string): RideDef { return lean(ctx.root, () => pick(ctx, id)); }
function pick(ctx: Ctx, id: string): RideDef {
	if (id.startsWith('board-')) return skateboard(ctx, id);
	switch (id) {
		case 'ride-hover': return hoverboard(ctx);
		case 'ride-scooter': return scooter(ctx);
		case 'ride-skates': return skates(ctx);
		case 'ride-broom': return broom(ctx);
		case 'ride-carpet': return carpet(ctx);
		case 'ride-cloud': return cloud(ctx);
	}
	return skateboard(ctx, 'board-plain');
}

/** body-space point → avatar-root space, using the body's current transform (for seated rides) */
const fromBody = (ctx: Ctx, v: THREE.Vector3) => v.applyMatrix4(ctx.rig.root.matrix);
/** seated rides keep their geometry in body space and follow the body */
const follow = (ctx: Ctx, g: THREE.Object3D) => ctx.tick((s) => {
	if (!s.riding) return;
	g.position.copy(ctx.rig.root.position); g.quaternion.copy(ctx.rig.root.quaternion);
});

/** sitting: hips on a seat (body-space y), legs given by foot targets */
function sit(ctx: Ctx, P: Pose, lift: number) {
	const r = ctx.rig;
	P.body.y = lift;
	P.hips.set(0, -0.02, 0);
	P.rot(r.spine, -0.05, 0, 0); P.rot(r.chest, 0.04, 0, 0);
}

// ---------------------------------------------------------------- scooter (faces the camera, rides toward it)
function scooter(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group);
	const frame = surface(metal('#d8dde4', 0.25), 'metal', 2), paint = surface(plastic('#ff4f8b', 0.25), 'paint'), rubber = surface(new THREE.MeshStandardMaterial({ color: '#202024', roughness: 0.9 }), 'rubber');
	const gripM = surface(new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.8 }), 'grip');
	const tape = gripTape();
	const deck = new THREE.Shape(); deck.moveTo(-0.065, -0.2); deck.lineTo(0.065, -0.2); deck.lineTo(0.065, 0.17); deck.quadraticCurveTo(0.065, 0.2, 0, 0.21); deck.quadraticCurveTo(-0.065, 0.2, -0.065, 0.17); deck.closePath();
	const dg = new THREE.ExtrudeGeometry(deck, { depth: 0.022, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3 }); dg.rotateX(Math.PI / 2); dg.translate(0, 0.075, 0);
	mesh(dg, paint, group);
	mesh(new THREE.BoxGeometry(0.11, 0.004, 0.34), new THREE.MeshStandardMaterial({ map: tape.map, normalMap: tape.n, roughness: 1 }), group, [0, 0.0805, -0.01]);
	rivets(group, [V(-0.045, 0.0825, 0.15), V(0.045, 0.0825, 0.15), V(-0.045, 0.0825, -0.17), V(0.045, 0.0825, -0.17)], V(0, 1, 0), frame, 0.004, true);
	// rear brake fender over the back wheel
	{ const fg = new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20, 1, true, Math.PI * 0.05, Math.PI * 0.6); fg.rotateZ(Math.PI / 2); const fd = mesh(fg, frame, group, [0, 0.046, -0.25]); fd.material.side = THREE.DoubleSide; fd.rotation.x = Math.PI * 0.1; }
	const wheels: THREE.Mesh[] = [];
	for (const z of [-0.25, 0.25]) {
		const w = mesh(new THREE.TorusGeometry(0.032, 0.014, 12, 28), rubber, group, [0, 0.046, z]); w.rotation.y = Math.PI / 2; wheels.push(w);
		mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 20), plastic('#7ef9ff'), w).rotation.x = Math.PI / 2;
		for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.BoxGeometry(0.004, 0.036, 0.026), plastic('#5ad8e8', 0.3), w, undefined, false); sp.rotation.z = (k / 5) * Math.PI; }
		for (const sd of [-1, 1]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 6), frame, w, [0, 0, sd * 0.014], false).rotation.x = Math.PI / 2;
	}
	mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 10), frame, group, [0, 0.07, 0.23]).rotation.x = 0.9;
	const stem = new THREE.CatmullRomCurve3([V(0, 0.05, 0.25), V(0, 0.3, 0.27), V(0, 0.53, 0.235)]);
	mesh(new THREE.TubeGeometry(stem, 20, 0.014, 12), frame, group);
	mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 12), frame, group, [0, 0.53, 0.235]).rotation.z = Math.PI / 2;
	for (const x of [-0.13, 0.13]) {
		mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 12), gripM, group, [x, 0.53, 0.235]).rotation.z = Math.PI / 2;
		mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 16), paint, group, [x - Math.sign(x) * 0.04, 0.53, 0.235]).rotation.z = Math.PI / 2;
	}
	mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.05, 20), paint, group, [0, 0.12, 0.255]);
	// clamp collar with a quick-release lever, and a bell
	mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 16), frame, group, [0, 0.36, 0.268]).rotation.x = 0.08;
	mesh(new THREE.BoxGeometry(0.008, 0.04, 0.006), paint, group, [0.022, 0.355, 0.268]);
	mesh(new THREE.SphereGeometry(0.014, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), surface(metal('#f2c14e', 0.2), 'metal'), group, [0.075, 0.54, 0.235]);
	mesh(new THREE.BoxGeometry(0.004, 0.004, 0.06), surface(metal('#30343a', 0.4), 'metal'), group, [0, 0.495, 0.25]).rotation.x = -0.6;
	ctx.tick((s) => { if (s.riding) wheels.forEach((w) => (w.rotation.x += s.dt * 16)); });
	return {
		group, wind: 0.45, forward: V(0, 0, 1),
		park() { group.position.set(0.42, 0, -0.08); group.rotation.set(0, -0.5, -0.06); },
		pose(P, s) {
			group.position.set(0, 0, 0); group.rotation.set(0, 0, Math.sin(s.t * 1.2) * 0.03);
			const r = ctx.rig, c = s.k % 1.9;
			// right foot: lift off deck → push along the ground → back on the deck
			let kick: THREE.Vector3;
			if (c < 0.25) kick = V(-0.08, 0.14 + Math.sin((c / 0.25) * Math.PI) * 0.05, -0.05 + (c / 0.25) * 0.1);
			else if (c < 0.85) { const u = (c - 0.25) / 0.6; kick = V(-0.1, 0.062 + Math.sin(u * Math.PI) * 0.01, 0.05 - u * 0.33); }
			else if (c < 1.15) { const u = (c - 0.85) / 0.3; kick = V(-0.1 + u * 0.06, 0.062 + Math.sin(u * Math.PI) * 0.08 + u * 0.08, -0.28 + u * 0.15); }
			else kick = V(-0.035, 0.142, -0.13);
			const pushing = c >= 0.2 && c < 0.9;
			P.hips.set(0.02, pushing ? -0.07 : -0.02, 0.02);
			P.bodyRot.set(0.1, 0, 0);
			P.rot(r.spine, 0.12, 0, 0); P.rot(r.chest, 0.08, 0, 0); P.rot(r.head, -0.12, 0, 0);
			P.foot(0, V(0.03, 0.142, 0.03), V(0, 0, 1), new THREE.Euler(0, -0.1, 0));
			P.foot(1, kick, V(0, 0, 1));
			[0, 1].forEach((i) => { P.hand(i, V(i ? -0.14 : 0.14, 0.53, 0.235), V(i ? -1 : 1, -0.6, -0.5)); P.grip(i, 0.9); });
			P.face.expr = pushing ? 'smile' : 'happy'; P.face.squint = 0.2; P.face.look.set(0, 0.1);
		}
	};
}

// ---------------------------------------------------------------- roller skates (worn on the feet)
function skates(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group);
	const plate = surface(plastic('#ffffff', 0.25), 'plastic'), stopper = surface(plastic('#ffb020', 0.5), 'rubber'), strap = surface(clothMat({ color: '#7ef9ff', rough: 0.6 }), 'canvas', 0.3);
	const steel = surface(metal('#c4cad0'), 'metal');
	const sets: THREE.Group[] = []; const wheels: THREE.Mesh[] = [];
	ctx.rig.foot.forEach((f) => {
		const g = new THREE.Group(); f.add(g); sets.push(g);
		const sole = new THREE.Shape(); sole.moveTo(-0.035, -0.06); sole.lineTo(0.035, -0.06); sole.lineTo(0.04, 0.1); sole.quadraticCurveTo(0, 0.135, -0.04, 0.1); sole.closePath();
		const sg = new THREE.ExtrudeGeometry(sole, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); sg.rotateX(Math.PI / 2);
		mesh(sg, plate, g, [0, -0.064, 0.01]);
		mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 24, Math.PI), strap, g, [0, -0.064, 0.04]).rotation.set(0, Math.PI / 2, 0);
		for (const z of [-0.035, 0.085]) {
			mesh(new THREE.BoxGeometry(0.03, 0.02, 0.025), steel, g, [0, -0.09, z]);
			mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.096, 8), steel, g, [0, -0.1, z]).rotation.z = Math.PI / 2;
			for (const x of [-0.036, 0.036]) { const w = wheelMesh(g, '#ff6fb5', 0.022, 0.022, [x, -0.1, z]); w.rotation.z = Math.PI / 2; wheels.push(w); }
		}
		mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.024, 14), stopper, g, [0, -0.09, 0.135]).rotation.x = 0.5;
		mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 6), steel, g, [0, -0.078, 0.128]).rotation.x = 0.5;
		mesh(new THREE.BoxGeometry(0.02, 0.008, 0.004), steel, g, [0.04, -0.058, 0.04]);
	});
	ctx.tick((s) => { sets.forEach((g) => (g.visible = s.riding)); if (s.riding) wheels.forEach((w) => (w.rotation.x += s.dt * 14)); });
	const LIFT = 0.06;
	return {
		group, wind: 0.5, forward: V(0, 0, 1),
		pose(P, s) {
			const r = ctx.rig, ph = s.k * Math.PI * 2 / 1.7;
			P.body.y = LIFT;
			P.bodyRot.set(0.14, Math.sin(ph) * 0.12, Math.sin(ph) * 0.06);
			P.hips.set(Math.sin(ph) * 0.03, -0.06 + Math.abs(Math.cos(ph)) * -0.02, 0);
			P.rot(r.spine, 0.12, -Math.sin(ph) * 0.15, 0); P.rot(r.chest, 0.05, -Math.sin(ph) * 0.1, 0);
			P.rot(r.head, -0.15, Math.sin(ph) * 0.15, 0);
			[0, 1].forEach((i) => {
				const sg = i ? -1 : 1, my = Math.sin(ph + i * Math.PI); // 1 = this leg pushing out
				const push = Math.max(0, my), back = Math.max(0, -my);
				P.foot(i, V(sg * (0.07 + push * 0.12), 0.062 + LIFT + back * 0.05, -push * 0.12 + back * 0.04), V(sg * 0.3, 0, 1), new THREE.Euler(0, sg * push * 0.5, 0));
				P.rot(r.arm[i], 0.5 * my, 0, sg * 0.35);
				P.rot(r.fore[i], -0.5 - Math.max(0, -my) * 0.4, 0, 0);
				P.grip(i, 0.4);
			});
			P.face.expr = 'happy'; P.face.squint = 0.25; P.face.look.set(0, 0.05);
		}
	};
}

// ---------------------------------------------------------------- broomstick (side-saddle, flying along +x)
function sparkles(ctx: Ctx, colour: string, from: () => THREE.Vector3, rate = 40) {
	const N = 90, pos = new Float32Array(N * 3), life = new Float32Array(N), vel: THREE.Vector3[] = [];
	for (let i = 0; i < N; i++) { life[i] = 0; vel.push(V()); }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const tex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
	const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: colour, map: tex, size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
	pts.frustumCulled = false; ctx.root.add(pts);
	let acc = 0, next = 0;
	ctx.tick((s) => {
		pts.visible = s.riding;
		if (!s.riding) return;
		acc += s.dt * rate;
		while (acc > 1) { acc--; const i = next++ % N; const p = from(); pos.set([p.x, p.y, p.z], i * 3); life[i] = 1; vel[i].set(-0.6 - Math.random() * 0.4, (Math.random() - 0.3) * 0.2, (Math.random() - 0.5) * 0.2); }
		for (let i = 0; i < N; i++) {
			if (life[i] <= 0) { pos[i * 3 + 1] = -99; continue; }
			life[i] -= s.dt * 1.1;
			pos[i * 3] += vel[i].x * s.dt; pos[i * 3 + 1] += vel[i].y * s.dt; pos[i * 3 + 2] += vel[i].z * s.dt;
		}
		g.attributes.position.needsUpdate = true;
	});
}

function broom(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group); follow(ctx, group);
	const wood = surface(new THREE.MeshPhysicalMaterial({ color: '#8a5a32', roughness: 0.55, clearcoat: 0.4 }), 'wood');
	wood.map = T.wood().clone(); wood.map.repeat.set(1, 3); wood.map.needsUpdate = true;
	wood.normalMap = T.woodN().clone(); wood.normalMap.repeat.set(1, 3); wood.normalMap.needsUpdate = true;
	wood.color.set('#9a6638');
	const SEAT = 0.44;
	const stick = new THREE.CatmullRomCurve3([V(-0.34, SEAT - 0.01, -0.012), V(0, SEAT - 0.018, -0.012), V(0.4, SEAT + 0.005, -0.012), V(0.55, SEAT + 0.04, -0.012)]);
	mesh(new THREE.TubeGeometry(stick, 40, 0.015, 12), wood, group);
	mesh(new THREE.SphereGeometry(0.02, 16, 12), wood, group, [0.55, SEAT + 0.04, -0.012]);
	// bristles: lots of thin straw tubes fanning out behind
	const R = rand(7), straws: THREE.BufferGeometry[] = [];
	const straw = [new THREE.Color('#e8c470'), new THREE.Color('#c99a48'), new THREE.Color('#f2d890'), new THREE.Color('#b8863a')];
	for (let i = 0; i < 190; i++) {
		const a = R() * Math.PI * 2, rr = Math.sqrt(R()), wob = (R() - 0.5) * 0.02;
		const end = V(-0.66 - R() * 0.09, SEAT - 0.01 + Math.sin(a) * rr * 0.095 + wob, -0.012 + Math.cos(a) * rr * 0.095);
		const c = new THREE.CubicBezierCurve3(V(-0.33, SEAT - 0.01 + Math.sin(a) * 0.012, -0.012 + Math.cos(a) * 0.012), V(-0.42, SEAT - 0.01 + Math.sin(a) * 0.016, -0.012 + Math.cos(a) * 0.016), V(-0.54, SEAT - 0.01 + Math.sin(a) * rr * 0.055 + wob * 0.5, -0.012 + Math.cos(a) * rr * 0.055), end);
		const tg = new THREE.TubeGeometry(c, 8, 0.0022 + R() * 0.0018, 4);
		const col = straw[i % 4].clone().multiplyScalar(0.85 + R() * 0.25), n = tg.attributes.position.count, ca = new Float32Array(n * 3);
		for (let k = 0; k < n; k++) { const tip = k / n > 0.85 ? 0.8 : 1; ca.set([col.r * tip, col.g * tip, col.b * tip], k * 3); }
		tg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
		straws.push(tg);
	}
	mesh(mergeGeometries(straws), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.65, sheen: 1, sheenColor: new THREE.Color('#fff0b0') }), group);
	// twine binding: a helix wrapped round the bristle neck
	{ const hp: THREE.Vector3[] = []; for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 9, x = -0.335 - u * 0.05, rr = 0.019 + u * 0.006; hp.push(V(x, SEAT - 0.01 + Math.sin(a) * rr, -0.012 + Math.cos(a) * rr)); }
	  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 480, 0.0018, 5), surface(clothMat({ color: '#a8743a', rough: 0.9 }), 'canvas', 0.1), group); }
	stitches(group, [V(0.05, SEAT - 0.003, -0.012 + 0.0151), V(0.3, SEAT + 0.0015, -0.012 + 0.0151)], { color: '#f2c14e', len: 0.006, gap: 0.01, r: 0.0012 });
	for (const x of [-0.33, -0.39]) mesh(new THREE.TorusGeometry(0.022 + (x + 0.33) * -0.25, 0.006, 8, 20), clothMat({ color: '#7a2fb5', rough: 0.6 }), group, [x, SEAT - 0.01, -0.012]).rotation.y = Math.PI / 2;
	sparkles(ctx, '#ffe9a0', () => V(-0.7, SEAT, 0).applyMatrix4(ctx.rig.root.matrix).add(V((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08)));
	return {
		group, wind: 0.7, forward: V(1, 0, 0),
		park() { group.position.set(0.76, 0.75, -0.1); group.rotation.set(0, -0.25, Math.PI / 2 + 0.05); },
		pose(P, s) {
			const r = ctx.rig, t = s.t, swoop = Math.sin(t * 1.3);
			sit(ctx, P, 0.16 + swoop * 0.05);
			P.bodyRot.set(0.04, 0.15, -Math.cos(t * 1.3) * 0.1);
			P.rot(r.head, -0.05, 0.2, Math.cos(t * 1.3) * 0.08);
			[0, 1].forEach((i) => {
				const sg = i ? -1 : 1, kick = Math.sin(t * 3 + i * Math.PI) * 0.035;
				P.foot(i, fromBody(ctx, V(sg * 0.08, 0.25 + kick * 0.5, 0.15 + kick)), V(0, 0.5, 1), new THREE.Euler(0.5, 0, 0));
				P.hand(i, fromBody(ctx, V(sg * 0.15, SEAT + 0.005, -0.012)), V(sg * 0.6, 0, -1));
				P.grip(i, 0.95);
			});
			P.face.expr = swoop < -0.6 ? 'grin' : 'happy'; P.face.squint = 0.4; P.face.look.set(0.4, 0);
		}
	};
}

// ---------------------------------------------------------------- magic carpet (cross-legged, rippling)
function carpetTex() {
	return canvasTex(512, 320, (g, w, h) => {
		g.fillStyle = '#8e1b2e'; g.fillRect(0, 0, w, h);
		const band = (inset: number, c: string, lw: number) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
		band(10, '#e9b949', 10); band(30, '#1f3f8a', 16); band(48, '#e9b949', 4);
		for (let x = 40; x < w - 30; x += 22) { g.fillStyle = '#f2d27a'; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 8, 22); g.lineTo(x + 16, 30); g.lineTo(x + 8, 38); g.fill(); g.beginPath(); g.moveTo(x, h - 30); g.lineTo(x + 8, h - 22); g.lineTo(x + 16, h - 30); g.lineTo(x + 8, h - 38); g.fill(); }
		g.save(); g.translate(w / 2, h / 2);
		for (let k = 4; k >= 1; k--) { g.fillStyle = ['#e9b949', '#1f3f8a', '#e9b949', '#c43a4f'][k - 1]; g.beginPath(); for (let a = 0; a < 16; a++) { const rr = (a % 2 ? 0.7 : 1) * k * 26; g.lineTo(Math.cos((a / 16) * Math.PI * 2) * rr * 1.4, Math.sin((a / 16) * Math.PI * 2) * rr); } g.fill(); }
		g.restore();
		for (const [x, y] of [[90, 90], [w - 90, 90], [90, h - 90], [w - 90, h - 90]]) { g.fillStyle = '#1f3f8a'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = '#e9b949'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
		// little woven motifs in the field + knotted-pile texture (rows of tiny knots)
		g.fillStyle = 'rgba(242,210,122,.55)';
		for (let y = 80; y < h - 70; y += 40) for (let x = 80 + ((y / 40) % 2) * 20; x < w - 70; x += 40) { if (Math.hypot((x - w / 2) / 1.4, y - h / 2) < 120) continue; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.fill(); }
		for (let y = 0; y < h; y += 3) for (let x = (y / 3) % 2 ? 1.5 : 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.06})`; g.fillRect(x, y, 1, 1); }
		noise(g, w, h, 0.08, 9000, 2);
	});
}
function carpet(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group); follow(ctx, group);
	const SEAT = 0.44, LX = 0.5, LZ = 0.32;
	const geo = new THREE.PlaneGeometry(LX * 2, LZ * 2, 40, 16); geo.rotateX(-Math.PI / 2);
	const base = Float32Array.from(geo.attributes.position.array as Float32Array);
	const mat = surface(clothMat({ map: carpetTex(), rough: 0.85, sheen: 0.45, side: THREE.DoubleSide }), 'canvas', 1.4);
	const sheet = mesh(geo, mat, group, [0, SEAT - 0.01, 0.06]);
	const fringeMat = clothMat({ color: '#f2d27a', rough: 0.8 });
	const tassels: THREE.Mesh[] = [];
	// fringe: bundles of threads, each with a knot where it meets the rug
	const fringeG = (() => { const parts: THREE.BufferGeometry[] = []; for (let k = 0; k < 5; k++) { const t = new THREE.CylinderGeometry(0.0013, 0.001, 0.055 + (k % 3) * 0.006, 4); t.translate((k - 2) * 0.0022, -0.03, (k % 2) * 0.0018); parts.push(t.toNonIndexed()); } const kn = new THREE.SphereGeometry(0.0045, 8, 6).toNonIndexed(); kn.deleteAttribute('uv'); parts.forEach((q) => q.deleteAttribute('uv')); parts.push(kn); const g = mergeGeometries(parts); g.rotateZ(Math.PI / 2); return g; })();
	for (const sx of [-1, 1]) for (let k = 0; k < 16; k++) {
		const tg = fringeG.clone(); if (sx < 0) tg.rotateZ(Math.PI);
		const tm = mesh(tg, fringeMat, sheet, [sx * LX, 0, -LZ + 0.02 + (k / 15) * (LZ * 2 - 0.04)]);
		tm.userData.sx = sx; tassels.push(tm);
	}
	const wave = (x: number, z: number, t: number) => (Math.sin(x * 9 - t * 6) * 0.028 + Math.sin(z * 7 + t * 3) * 0.008) * smooth(0.16, 0.5, Math.abs(x)) + (Math.abs(x) > 0.42 ? 0 : 0);
	ctx.tick((s) => {
		if (!s.riding) return;
		const p = geo.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.setY(i, wave(x, z, s.t) + (Math.abs(z) > LZ - 0.04 ? 0.006 : 0)); }
		p.needsUpdate = true; geo.computeVertexNormals();
		tassels.forEach((tm, i) => { tm.position.y = wave(tm.userData.sx * LX, tm.position.z, s.t); tm.rotation.x = Math.sin(s.t * 7 + i) * 0.3; tm.rotation.z = tm.userData.sx * (0.2 + Math.sin(s.t * 6 + i) * 0.3); });
	});
	sparkles(ctx, '#bfe6ff', () => V(-LX, SEAT, 0.06 + (Math.random() - 0.5) * LZ * 2).applyMatrix4(ctx.rig.root.matrix), 25);
	return {
		group, wind: 0.55, forward: V(1, 0, 0),
		pose(P, s) {
			const r = ctx.rig, t = s.t;
			sit(ctx, P, 0.1 + Math.sin(t * 1.7) * 0.03);
			P.hips.set(0, 0.025, 0.02);
			P.bodyRot.set(0, 0, Math.sin(t * 0.9) * 0.05);
			P.rot(r.spine, 0.04, Math.sin(t * 0.6) * 0.08, 0); P.rot(r.head, -0.05, Math.sin(t * 0.5) * 0.25, 0);
			// cross-legged: each foot tucked under the opposite knee
			P.foot(0, fromBody(ctx, V(-0.05, SEAT + 0.035, 0.16)), V(1, 0.7, 0.4), new THREE.Euler(0, -1.0, 0.9));
			P.foot(1, fromBody(ctx, V(0.06, SEAT + 0.035, 0.12)), V(-1, 0.7, 0.4), new THREE.Euler(0, 1.0, -0.9));
			const wave = (s.k % 7) > 4.5; // every so often, a big wave
			[0, 1].forEach((i) => {
				const sg = i ? -1 : 1;
				if (i === 1 && wave) { P.rot(r.arm[1], 0, 0, -2.4); P.rot(r.fore[1], 0, 0, -0.4 + Math.sin(s.k * 12) * 0.4); P.grip(1, 0); return; }
				P.hand(i, fromBody(ctx, V(sg * 0.15, SEAT + 0.07, 0.15)), V(sg, 0, -0.6)); P.grip(i, 0.5);
			});
			P.face.expr = wave ? 'grin' : 'smile'; P.face.squint = wave ? 0.5 : 0.15; P.face.look.set(0.2, 0);
		}
	};
}

// ---------------------------------------------------------------- cloud (sitting on top, legs dangling)
function cloud(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group); follow(ctx, group);
	const R = rand(3), parts: THREE.BufferGeometry[] = [];
	const puff = (x: number, y: number, z: number, r: number) => { const g = new THREE.SphereGeometry(r, 28, 20); g.translate(x, y, z); parts.push(g); };
	puff(0, 0, 0, 0.17); puff(0.17, -0.02, 0.02, 0.13); puff(-0.17, -0.02, 0.01, 0.14); puff(0.3, -0.05, 0, 0.09); puff(-0.31, -0.05, 0.02, 0.1);
	for (let i = 0; i < 12; i++) { const a = R() * Math.PI * 2; puff(Math.cos(a) * (0.16 + R() * 0.14), -0.06 + R() * 0.06, Math.sin(a) * 0.14, 0.07 + R() * 0.05); }
	// second layer: little puffs sprinkled over the surface for a cauliflower edge
	for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, u = R(); puff(Math.cos(a) * (0.08 + u * 0.27), 0.02 + (1 - u) * 0.09 - R() * 0.05, Math.sin(a) * (0.06 + u * 0.12), 0.035 + R() * 0.035); }
	// soft ambient occlusion: darker and bluer underneath and in the creases
	parts.forEach((g) => { const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) { const lo = THREE.MathUtils.clamp((p.getY(k) + 0.12) / 0.25, 0, 1), up = (n.getY(k) + 1) / 2; const v = 0.72 + 0.28 * Math.min(1, lo * 0.6 + up * 0.6); c.set([v * 0.97, v * 0.98, Math.min(1, v * 1.04)], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); });
	const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.95, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color('#bcd8ff'), emissive: '#dfe9ff', emissiveIntensity: 0.12 });
	const SEAT = 0.44;
	const body = new THREE.Group(); body.position.set(0, SEAT - 0.135, -0.01); group.add(body);
	const puffy = mesh(mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; })), mat, body);
	puffy.scale.set(1, 0.72, 0.85);
	// wispy translucent halo puffs that drift slowly
	const wispM = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.22, depthWrite: false });
	const wisps: THREE.Mesh[] = [];
	for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const w = mesh(new THREE.SphereGeometry(0.06 + R() * 0.03, 16, 12), wispM, body, [Math.cos(a) * 0.3, -0.06 + R() * 0.04, Math.sin(a) * 0.15], false); w.userData.a = a; wisps.push(w); }
	ctx.tick((s) => wisps.forEach((w, i) => { const a = w.userData.a + s.t * 0.15; w.position.set(Math.cos(a) * 0.31, -0.06 + Math.sin(s.t * 0.7 + i) * 0.015, Math.sin(a) * 0.15); }));
	// sparkly little rainbow trail
	sparkles(ctx, '#ffd6f5', () => V(-0.36, SEAT - 0.16 + Math.random() * 0.06, (Math.random() - 0.5) * 0.2).applyMatrix4(ctx.rig.root.matrix), 30);
	let t0 = 0;
	ctx.tick((s) => { t0 = s.t; const k = Math.sin(s.t * 3.1); body.scale.set(1 + k * 0.03, 1 - k * 0.045, 1 + k * 0.03); });
	return {
		group, wind: 0.35, forward: V(1, 0, 0),
		park() { group.position.set(0.42, 1.05 + Math.sin(t0 * 1.4) * 0.03 - SEAT * 0.4, -0.15); group.quaternion.identity(); group.scale.setScalar(0.4); },
		pose(P, s) {
			group.scale.setScalar(1);
			const r = ctx.rig, t = s.t, bounce = Math.abs(Math.sin(t * 1.55)) * 0.03;
			sit(ctx, P, 0.2 + bounce);
			P.bodyRot.set(0, 0, Math.sin(t * 0.8) * 0.04);
			P.rot(r.head, -0.08, Math.sin(t * 0.7) * 0.3, Math.sin(t * 1.1) * 0.08);
			[0, 1].forEach((i) => {
				const sg = i ? -1 : 1, kick = Math.sin(t * 4 + i * Math.PI);
				P.foot(i, fromBody(ctx, V(sg * 0.075, 0.22 + Math.max(0, kick) * 0.05, 0.17 + kick * 0.05)), V(0, 0.3, 1), new THREE.Euler(0.3 - kick * 0.3, 0, 0));
				P.hand(i, fromBody(ctx, V(sg * 0.17, SEAT + 0.005, 0.0)), V(sg, 0, -0.5)); P.grip(i, 0.1);
			});
			P.face.expr = 'happy'; P.face.squint = 0.35; P.face.brow = 0.3; P.face.look.set(0.1, 0.15);
		}
	};
}

