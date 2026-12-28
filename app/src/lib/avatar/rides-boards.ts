// Skateboards and the hoverboard: boards travel along +x with the rider side-on, facing the camera (+z).
import * as THREE from 'three';
import { V, canvasTex, noise, mesh, metal, plastic, glow, clamp } from './kit.ts';
import type { Ctx, RideDef, Pose, State } from './parts.ts';
import { surface, gripTape, rivets, tex as T } from './extras-detail.ts';

/** urethane wheel with a bearing + shield on each face and a little printed logo ring */
export function wheelMesh(parent: THREE.Object3D, col: string, r: number, w: number, pos: [number, number, number]) {
	const m = surface(new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, clearcoat: 0.2, sheen: 0.3 }), 'rubber', 0.3);
	const prof = [[0.0001, -w / 2], [r * 0.78, -w / 2], [r * 0.96, -w * 0.42], [r, -w * 0.2], [r, w * 0.2], [r * 0.96, w * 0.42], [r * 0.78, w / 2], [0.0001, w / 2]].map(([x, y]) => new THREE.Vector2(x, y));
	const wh = mesh(new THREE.LatheGeometry(prof, 28), m, parent, pos);
	const steel = surface(metal('#d0d6de', 0.3), 'metal');
	for (const sd of [-1, 1]) {
		const ring = mesh(new THREE.TorusGeometry(r * 0.42, r * 0.07, 6, 20), steel, wh, [0, sd * w * 0.5, 0], false); ring.rotation.x = Math.PI / 2;
		const sh = mesh(new THREE.CircleGeometry(r * 0.38, 20), plastic(sd > 0 ? '#1a1a1e' : '#1a1a1e', 0.4), wh, [0, sd * w * 0.505, 0], false); sh.rotation.x = -sd * Math.PI / 2;
		mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.002, 6), steel, wh, [0, sd * w * 0.52, 0], false);
	}
	return wh;
}

const W = 0.105, LH = 0.4;
function outline() {
	const s = new THREE.Shape();
	s.moveTo(-LH + W, -W); s.lineTo(LH - W, -W); s.absarc(LH - W, 0, W, -Math.PI / 2, Math.PI / 2, false);
	s.lineTo(-LH + W, W); s.absarc(-LH + W, 0, W, Math.PI / 2, (3 * Math.PI) / 2, false);
	return s;
}
const bend = (g: THREE.BufferGeometry, k = 1) => {
	const p = g.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) { const a = Math.abs(p.getX(i)) - 0.27; if (a > 0) p.setZ(i, p.getZ(i) + (a * a * 3.2 + a * 0.15) * k); }
	return g;
};
const uvFix = (g: THREE.BufferGeometry) => {
	const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
	for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) + W) / (2 * W), (p.getX(i) + LH) / (2 * LH));
	return g;
};
/** shape (length x, width y) → board space (length x, thickness y up, width z) */
const toBoard = (g: THREE.BufferGeometry) => { g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; };

export function deckArt(id: string) {
	return canvasTex(128, 512, (g, Wd, H) => {
		const fill = (c: string) => { g.fillStyle = c; g.fillRect(0, 0, Wd, H); };
		switch (id) {
			case 'board-flames': {
				fill('#1b1b1b');
				for (let k = 0; k < 3; k++) {
					const grd = g.createLinearGradient(0, H, 0, 80); grd.addColorStop(0, '#ff3d00'); grd.addColorStop(0.6, '#ffa000'); grd.addColorStop(1, '#ffe14d');
					g.fillStyle = grd; g.globalAlpha = 0.9 - k * 0.2; g.beginPath(); g.moveTo(0, H);
					for (let x = 0; x <= Wd; x += 16) g.quadraticCurveTo(x + 8, 120 + k * 60 + Math.random() * 80, x + 16, 300 + k * 40);
					g.lineTo(Wd, H); g.fill();
				}
				g.globalAlpha = 1; break;
			}
			case 'board-checker': for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 32, y * 32, 32, 32); } break;
			case 'board-galaxy': {
				const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1b0b3a'); grd.addColorStop(0.5, '#5b1d8a'); grd.addColorStop(1, '#0b2a5a'); g.fillStyle = grd; g.fillRect(0, 0, Wd, H);
				for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * Wd, Math.random() * H, 1.5, 1.5); }
				g.fillStyle = '#ffcc4d'; g.beginPath(); g.arc(64, 256, 30, 0, 7); g.fill(); g.strokeStyle = '#ffe9a6'; g.lineWidth = 4; g.beginPath(); g.ellipse(64, 256, 50, 12, -0.3, 0, 7); g.stroke();
				break;
			}
			case 'board-rainbow': ['#ff3b3b', '#ff9a2b', '#ffe14d', '#4dd96b', '#3b8cff', '#8a4dff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * H) / 6, Wd, H / 6 + 1); }); break;
			case 'board-gold': fill('#e0b44a'); g.fillStyle = '#fff3c4'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.save(); g.translate(64, 256); g.rotate(-Math.PI / 2); g.fillText('GOLD', 0, 14); g.restore(); break;
			case 'hover': {
				const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#24e0ff'); grd.addColorStop(0.5, '#7a3cff'); grd.addColorStop(1, '#ff4fd8'); g.fillStyle = grd; g.fillRect(0, 0, Wd, H);
				g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let y = 40; y < H; y += 60) { g.beginPath(); g.moveTo(20, y); g.lineTo(108, y + 30); g.stroke(); }
				break;
			}
			default: {
				fill('#c99a62'); g.fillStyle = '#1d6b52'; g.fillRect(0, 200, Wd, 112);
				g.fillStyle = '#ffe9b0'; g.font = 'bold 34px Fredoka, sans-serif'; g.textAlign = 'center'; g.save(); g.translate(64, 256); g.rotate(-Math.PI / 2); g.fillText('SPELL', 0, 12); g.restore();
			}
		}
		noise(g, Wd, H, 0.05, 2000);
	});
}

const grip = () => { const g = gripTape(); return new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.n, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1 }); };
/** 7-ply maple: grain + visible ply lines on the edge */
let _ply: THREE.Texture | undefined;
const plyTex = () => _ply ??= canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9b07a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(140,90,40,${0.1 + Math.random() * 0.2})`; g.lineWidth = 1 + Math.random() * 2; const y0 = Math.random() * h; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 3); g.stroke(); } }, [3, 3]);

function deck(id: string, parent: THREE.Object3D, o: { depth?: number; kick?: number; mat?: THREE.Material; art: THREE.Texture }) {
	const depth = o.depth ?? 0.014, kick = o.kick ?? 1;
	const body = toBoard(bend(new THREE.ExtrudeGeometry(outline(), { depth, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3, curveSegments: 20 }), kick));
	const top = toBoard(bend(uvFix(new THREE.ShapeGeometry(outline(), 20)).translate(0, 0, depth + 0.0045), kick));
	const under = toBoard(bend(uvFix(new THREE.ShapeGeometry(outline(), 20)).translate(0, 0, -0.0062), kick));
	mesh(body, o.mat ?? surface(new THREE.MeshPhysicalMaterial({ map: plyTex(), roughness: 0.55, clearcoat: 0.3 }), 'wood', 2), parent);
	mesh(top, grip(), parent);
	// art is clearcoated but scuffed from slides
	mesh(under, new THREE.MeshPhysicalMaterial({ map: o.art, roughness: 0.3, roughnessMap: T.plasticR(), clearcoat: 0.9, clearcoatRoughness: 0.25, metalness: id === 'board-gold' ? 1 : 0, side: THREE.BackSide }), parent);
	return depth + 0.0045; // height of the grip above the board origin
}

// ---------------------------------------------------------------- shared rider pose (side stance)
function stance(ctx: Ctx, P: Pose, s: State, board: THREE.Object3D, top: number, o: { crouch: number; lift: number; carve: number; air: boolean }) {
	const r = ctx.rig, t = s.t;
	board.updateMatrix();
	const foot = (i: number) => V(i ? -0.14 : 0.13, top + 0.062 + o.lift, 0.0).applyMatrix4(board.matrix);
	P.hips.set(0, -0.07 - o.crouch * 0.1, 0);
	P.bodyRot.set(o.carve * 0.6, 0, o.carve * 0.25);
	P.rot(r.spine, 0.08 + o.crouch * 0.25, 0.05, 0);
	P.rot(r.chest, 0.06, 0.1, 0);
	P.rot(r.neck, 0, 0.15, 0); P.rot(r.head, -0.05 + o.crouch * -0.15, 0.25, -o.carve * 0.3);
	[0, 1].forEach((i) => {
		const sg = i ? -1 : 1, arms = o.air ? 1.4 : 0.95;
		P.rot(r.arm[i], 0.15 + Math.sin(t * 1.3 + i) * 0.1, 0, sg * (arms + Math.sin(t * 2 + i * 2) * 0.12));
		P.rot(r.fore[i], -0.35, 0, sg * 0.3);
		P.foot(i, foot(i), V(i ? -0.4 : 0.4, 0, 1), new THREE.Euler(0, sg * 0.15 - o.carve * 0.3, 0));
		P.grip(i, 0.15);
	});
	P.face.look.set(0.35, 0.05);
}

// ---------------------------------------------------------------- skateboard
export function skateboard(ctx: Ctx, id: string): RideDef {
	const group = new THREE.Group(); ctx.root.add(group);
	const root = new THREE.Group(); group.add(root); // carve & ollie
	const flip = new THREE.Group(); root.add(flip); // kickflip
	const top = deck(id, flip, { art: deckArt(id), mat: id === 'board-gold' ? metal('#f0c040', 0.2) : undefined });
	const truck = surface(metal('#c4cad0', 0.3), 'metal', 2);
	const wcol = id === 'board-rainbow' ? '#ff4fa3' : id === 'board-galaxy' ? '#7ef9ff' : id === 'board-flames' ? '#ffb020' : '#f2efe6';
	const bush = plastic(id === 'board-gold' ? '#ffd84a' : '#ff5a3a', 0.6);
	const bolt = surface(metal('#3a3d44', 0.35), 'metal');
	const wheels: THREE.Mesh[] = [];
	for (const x of [-0.24, 0.24]) {
		mesh(new THREE.BoxGeometry(0.06, 0.012, 0.075), truck, flip, [x, -0.009, 0]);
		// 4 hardware bolts through the deck, heads on the grip side
		const bp = [[-0.018, -0.02], [0.018, -0.02], [-0.018, 0.02], [0.018, 0.02]].map(([dx, dz]) => V(x + dx, top + 0.0005, dz));
		rivets(flip, bp, V(0, 1, 0), bolt, 0.0042);
		const hanger = mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.03, 12), truck, flip, [x, -0.028, 0]);
		hanger.rotation.z = 0.25 * Math.sign(x);
		// kingpin bushings + nut
		for (const dy of [-0.016, -0.03]) mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.007, 14), bush, flip, [x - Math.sign(x) * 0.012, dy, 0]);
		mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 6), bolt, flip, [x - Math.sign(x) * 0.012, -0.037, 0]);
		const axle = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.19, 10), truck, flip, [x, -0.045, 0]); axle.rotation.x = Math.PI / 2;
		for (const z of [-0.095, 0.095]) {
			const w = wheelMesh(flip, wcol, 0.027, 0.03, [x, -0.045, z]); w.rotation.x = Math.PI / 2;
			mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 6), bolt, flip, [x, -0.045, z + Math.sign(z) * 0.018]).rotation.x = Math.PI / 2;
			wheels.push(w);
		}
	}
	root.position.y = 0.072;
	ctx.tick((s) => { if (s.riding) wheels.forEach((w) => (w.rotation.y += s.dt * 18)); });

	const lean = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)));
	const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.35, 0.16));
	return {
		group, wind: 0.5, forward: V(1, 0, 0),
		park() {
			root.position.set(0.36, 0.41, -0.06);
			root.quaternion.copy(tilt).multiply(lean);
			flip.rotation.set(0, 0, 0);
		},
		pose(P, s) {
			const k = s.k, cycle = k % 4.2, n = Math.floor(k / 4.2);
			const air = cycle > 3.2 && cycle < 4.0 ? (cycle - 3.2) / 0.8 : -1;
			const land = cycle >= 4.0 ? (cycle - 4.0) / 0.2 : 0;
			const crouch = air >= 0 ? Math.sin(air * Math.PI) * 0.9 : cycle > 2.9 && cycle <= 3.2 ? ((cycle - 2.9) / 0.3) * 0.7 : land > 0 ? (1 - land) * 0.6 : 0;
			const carve = air >= 0 ? 0 : Math.sin(s.t * 1.6) * 0.09;
			const h = air >= 0 ? Math.sin(air * Math.PI) * 0.26 : 0;
			const pop = air >= 0 && air < 0.45 ? Math.sin((air / 0.45) * Math.PI) * 0.32 : 0;
			root.position.set(0, 0.072 + h * 0.95, 0);
			root.rotation.set(carve, Math.sin(s.t * 0.8) * 0.05, pop);
			flip.rotation.x = air >= 0 && n % 2 ? clamp((air - 0.1) / 0.75) * Math.PI * 2 : 0;
			P.body.set(0, h, 0);
			stance(ctx, P, s, root, top, { crouch, lift: air >= 0 && n % 2 ? Math.sin(air * Math.PI) * 0.07 : 0, carve, air: air >= 0 });
			if (air >= 0) { P.face.expr = 'o'; P.face.brow = 1; }
			else if (cycle < 0.7 && k > 1) { P.face.expr = 'grin'; P.face.squint = 0.6; }
			else P.face.expr = 'smile';
		}
	};
}

// ---------------------------------------------------------------- hoverboard
export function hoverboard(ctx: Ctx): RideDef {
	const group = new THREE.Group(); ctx.root.add(group);
	const root = new THREE.Group(); group.add(root);
	const shell = surface(new THREE.MeshPhysicalMaterial({ color: '#f4f6ff', roughness: 0.18, clearcoat: 1, metalness: 0.1 }), 'plastic');
	const top = deck('hover', root, { depth: 0.03, kick: 0.45, mat: shell, art: deckArt('hover') });
	// glowing rim
	const rimPts = outline().getPoints(40).map((p) => V(p.x * 1.03, 0.017, -p.y * 1.03));
	const rim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 120, 0.006, 8, true), glow('#4ff0ff', 3), root, undefined, false);
	const glowMat = new THREE.MeshBasicMaterial({ color: '#4ff0ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
	const cones: THREE.Mesh[] = [];
	const pod = surface(metal('#8a90a0', 0.3), 'metal');
	for (const x of [-0.22, 0.22]) {
		mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 28), pod, root, [x, -0.012, 0]);
		{ const pts: THREE.Vector3[] = [], ns: THREE.Vector3[] = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; pts.push(V(x + Math.cos(a) * 0.055, -0.012, Math.sin(a) * 0.055)); ns.push(V(Math.cos(a), 0, Math.sin(a))); } rivets(root, pts, ns, metal('#d0d6de', 0.25), 0.0035, true); }
		for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; const fin = mesh(new THREE.BoxGeometry(0.003, 0.012, 0.018), pod, root, [x + Math.cos(a) * 0.04, -0.033, Math.sin(a) * 0.04], false); fin.rotation.y = -a; }
		mesh(new THREE.CircleGeometry(0.045, 28), glow('#7ff6ff', 4), root, [x, -0.028, 0], false).rotation.x = Math.PI / 2;
		const c = mesh(new THREE.ConeGeometry(0.075, 0.16, 28, 1, true), glowMat, root, [x, -0.11, 0], false);
		cones.push(c);
	}
	let t0 = 0;
	ctx.tick((s) => { t0 = s.t; cones.forEach((c, i) => { const k = 0.8 + Math.sin(s.t * 9 + i * 2) * 0.12 + Math.random() * 0.06; c.scale.set(k, 1 + (k - 0.8) * 2, k); }); (rim.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 + Math.sin(s.t * 4) * 0.8; });
	const lean = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)));
	const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.35, 0.1));
	return {
		group, wind: 0.6, forward: V(1, 0, 0),
		park() { cones.forEach((c) => (c.visible = false)); root.position.set(0.38, 0.47 + Math.sin(t0 * 1.6) * 0.015, -0.06); root.quaternion.copy(tilt).multiply(lean); },
		pose(P, s) {
			cones.forEach((c) => (c.visible = true));
			const bob = Math.sin(s.t * 2.2) * 0.022, carve = Math.sin(s.t * 1.1) * 0.12;
			const spin = s.k % 6 > 5 ? ((s.k % 6) - 5) : -1; // a 360 every 6s
			root.position.set(0, 0.16 + bob, 0);
			root.rotation.set(carve, spin >= 0 ? spin * Math.PI * 2 : 0, Math.sin(s.t * 0.9) * 0.05);
			P.body.set(0, 0.09 + bob, 0);
			P.bodyRot.y = root.rotation.y;
			stance(ctx, P, s, root, top, { crouch: 0.2 + Math.sin(s.t * 2.2) * 0.1, lift: 0, carve, air: spin >= 0 });
			if (spin >= 0) { P.bodyRot.set(0, root.rotation.y, 0); P.face.expr = 'grin'; P.face.squint = 0.7; }
			else P.face.expr = 'happy';
		}
	};
}
