// Hats & headwear. Everything is built around the skull centre (HEAD_C, head-bone space);
// hair adds ~0.03 of volume, so hats are sized to ~0.2 radius.
import * as THREE from 'three';
import { V, mesh, ellipsoid, tube, canvasTex, noise, knit, clothMat, plastic, metal, glass, glow, Chain, type Ring } from './kit.ts';
import { HEAD_C } from './body.ts';
import type { Ctx } from './parts.ts';
import { colourOf } from './catalog.ts';
import { pipe, shapeGeo, starShape } from './extras-util.ts';
import { stitches, ringPts, gem, sparkles, rivets, furNormal, surface } from './extras-detail.ts';

/** points down a meridian of a SphereGeometry-style shell (phi as in THREE.SphereGeometry) */
const meridian = (r: number, phi: number, t0: number, t1: number, sy = 1, n = 16) =>
	Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return V(-Math.cos(phi) * Math.sin(t) * r, Math.cos(t) * r * sy, Math.sin(phi) * Math.sin(t) * r); });
/** a soft woven label patch with a stitched border, facing +z of its group */
function label(parent: THREE.Object3D, w: number, h: number, col: string, print?: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
	const tex = canvasTex(128, 80, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); print?.(g, W, H); noise(g, W, H, 0.08, 800, 1); });
	const m = mesh(new THREE.PlaneGeometry(w, h), clothMat({ map: tex, rough: 0.9 }), parent, undefined, false);
	const k = 0.82, z = 0.0008;
	stitches(parent, [V(-w / 2 * k, -h / 2 * k, z), V(w / 2 * k, -h / 2 * k, z), V(w / 2 * k, h / 2 * k, z), V(-w / 2 * k, h / 2 * k, z)], { closed: true, len: 0.0035, gap: 0.0025, r: 0.0005, color: '#fff6e0' });
	return m;
}

const HR = 0.205; // hat inner radius over hair

function capShell(r: number, theta: number, sy = 1) { const g = new THREE.SphereGeometry(r, 64, 32, 0, Math.PI * 2, 0, theta); g.scale(1, sy, 1); return g; }

export function buildHat(ctx: Ctx, id: string) {
	const head = ctx.rig.head;
	const hg = new THREE.Group(); hg.position.copy(HEAD_C); head.add(hg);
	const c = colourOf(ctx.look.topColour, '#3a7fd8');
	const accent = '#' + new THREE.Color(c).offsetHSL(0.5, 0, 0.05).getHexString();
	switch (id) {
		case 'hat-beanie': {
			const g = new THREE.Group(); g.rotation.x = -0.3; g.position.y = 0.03; hg.add(g);
			const mat = surface(clothMat({ color: c, rough: 0.95 }), 'knit', 1.4);
			mesh(capShell(HR, 1.55, 1.1), mat, g).material.side = THREE.DoubleSide;
			const y = Math.cos(1.55) * HR * 1.1, r = Math.sin(1.55) * HR;
			const cuff = mesh(new THREE.TorusGeometry(r + 0.004, 0.02, 16, 420), clothMat({ color: '#' + new THREE.Color(c).multiplyScalar(0.85).getHexString(), normalMap: knit() }), g, [0, y + 0.012, 0]);
			cuff.rotation.x = Math.PI / 2; cuff.scale.z = 1.5;
			{ // knitted ribs around the cuff
				const cp = cuff.geometry.attributes.position as THREE.BufferAttribute, R0 = r + 0.004;
				for (let i = 0; i < cp.count; i++) {
					const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(y, x), d = Math.hypot(x, y);
					const rib = 1 + 0.18 * Math.abs(Math.sin(a * 70)) - 0.09;
					const nd = R0 + (d - R0) * rib, nz = z * (1 + (rib - 1) * 0.6);
					cp.setXYZ(i, Math.cos(a) * nd, Math.sin(a) * nd, nz);
				}
				cuff.geometry.computeVertexNormals();
			}
			const lab = new THREE.Group(); const la = 0.55, lr = r + 0.033; lab.position.set(Math.sin(la) * lr, y + 0.012, Math.cos(la) * lr); lab.lookAt(lab.position.clone().multiplyScalar(2).setY(lab.position.y)); g.add(lab);
			label(lab, 0.036, 0.02, '#2b2b33', (x, W, H) => { x.fillStyle = '#ffd84a'; x.font = 'bold 44px Fredoka, sans-serif'; x.textAlign = 'center'; x.fillText('★', W / 2, H / 2 + 16); });
			const pomG = new THREE.Group(); pomG.position.y = HR * 1.1; g.add(pomG);
			const pg = new THREE.IcosahedronGeometry(0.055, 5);
			const pp = pg.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < pp.count; i++) { const v = V().fromBufferAttribute(pp, i); v.multiplyScalar(1 + (Math.sin(v.x * 90) * Math.sin(v.y * 85) * Math.sin(v.z * 80)) * 0.07); pp.setXYZ(i, v.x, v.y, v.z); }
			pg.computeVertexNormals();
			mesh(pg, surface(clothMat({ color: accent, sheen: 1, rough: 1 }), 'fur'), pomG, [0, 0.045, 0]);
			{ // yarn tufts poking out of the pompom
				const tuft = new THREE.CylinderGeometry(0.003, 0.0012, 0.009, 4); tuft.translate(0, 0.0035, 0);
				const im = new THREE.InstancedMesh(tuft, clothMat({ color: accent, rough: 1, sheen: 1 }), 220), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
				for (let i = 0; i < 220; i++) { const d = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); q.setFromUnitVectors(V(0, 1, 0), d); m4.compose(d.clone().multiplyScalar(0.052).add(V(0, 0.045, 0)), q, V(1, 1, 1)); im.setMatrixAt(i, m4); }
				pomG.add(im);
			}
			let vel = 0, ang = 0;
			ctx.tick((s) => { const f = s.anim === 'cheer' || s.anim === 'dance' ? Math.sin(s.t * 14) * 2 : Math.sin(s.t * 1.3) * 0.2; vel += (f - ang * 40 - vel * 4) * s.dt; ang += vel * s.dt; pomG.rotation.z = ang; pomG.rotation.x = ang * 0.5; });
			break;
		}
		case 'hat-bow': {
			const g = new THREE.Group(); g.position.set(0.085, 0.175, 0.045); g.rotation.set(-0.35, 0.25, 0.3); hg.add(g);
			const mat = new THREE.MeshPhysicalMaterial({ color: '#ff5fa2', roughness: 0.32, sheen: 1, sheenColor: new THREE.Color('#ffd0e6'), clearcoat: 0.6, side: THREE.DoubleSide });
			[1, -1].forEach((s) => {
				// a loop: flat ribbon pinched at the knot, fanning out to a rounded end
				const rings: Ring[] = [];
				for (let i = 0; i <= 16; i++) { const t = i / 16; rings.push({ p: V(s * t * 0.085, Math.sin(t * Math.PI) * 0.006, 0), rx: 0.01 + 0.042 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) * (t > 0.85 ? Math.cos((t - 0.85) / 0.15 * Math.PI / 2) * 0.6 + 0.4 : 1), rz: 0.006 + 0.012 * Math.sin(t * Math.PI) }); }
				mesh(tube(rings, { radial: 28, up: V(0, 0, 1) }), mat, g);
				const tail = pipe([V(s * 0.004, -0.01, 0.006), V(s * 0.022, -0.05, 0.012), V(s * 0.03, -0.085, 0.004)], (u) => 0.01 + u * 0.012, { rz: () => 0.003 });
				mesh(tail, mat, g);
			});
			mesh(ellipsoid(0.017, 0.02, 0.014), mat, g);
			break;
		}
		case 'hat-cap': {
			const g = new THREE.Group(); g.rotation.set(-0.12, Math.PI, 0); g.position.y = 0.01; hg.add(g);
			const tex = canvasTex(512, 256, (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo((i / 6) * W, 0); x.lineTo((i / 6) * W, H); x.stroke(); } noise(x, W, H, 0.05); });
			const mat = surface(clothMat({ color: '#fff', map: tex, rough: 0.8 }), 'canvas', 0.5);
			mesh(capShell(HR + 0.003, 1.42, 1.0), mat, g).material.side = THREE.DoubleSide;
			mesh(ellipsoid(0.014, 0.007, 0.014), mat, g, [0, HR + 0.002, 0]);
			const thread = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? '#5a5a66' : '#f4ecd8';
			for (let i = 0; i < 6; i++) {
				const phi = (i / 6) * Math.PI * 2;
				for (const o of [-0.035, 0.035]) stitches(g, meridian(HR + 0.0045, phi + o, 0.12, 1.38), { color: thread });
				const ey = meridian(HR + 0.0035, phi + Math.PI / 6, 0.62, 0.62, 1, 1)[0];
				const eyelet = mesh(new THREE.TorusGeometry(0.0045, 0.0013, 6, 16), metal('#3a3a44', 0.4), g, ey, false); eyelet.lookAt(ey.clone().multiplyScalar(2));
			}
			// brim (front of the cap = back of the head, since it's on backwards)
			const sh = new THREE.Shape(); sh.moveTo(-0.15, 0); sh.quadraticCurveTo(-0.13, 0.15, 0, 0.16); sh.quadraticCurveTo(0.13, 0.15, 0.15, 0); sh.quadraticCurveTo(0, 0.05, -0.15, 0);
			const bg = shapeGeo(sh, 0.008, 0.003); bg.rotateX(Math.PI / 2);
			const by = Math.cos(1.42) * HR, bz = Math.sin(1.42) * HR - 0.03;
			const brim = mesh(bg, surface(clothMat({ color: accent }), 'canvas', 0.5), g, [0, by + 0.004, bz]); brim.rotation.x = 0.18;
			for (let k = 0; k < 4; k++) { // rows of stitching following the brim curve
				const f = 0.9 - k * 0.12, pts: THREE.Vector3[] = [];
				for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); pts.push(V(-Math.cos(a) * 0.15 * f, 0.0095, 0.05 * (1 - f) + Math.sin(a) * 0.16 * f)); }
				stitches(brim, pts, { color: thread });
			}
			// adjuster strap peeking at the forehead
			mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24, Math.PI), clothMat({ color: '#222' }), g, [0, by + 0.02, -bz - 0.03]).rotation.y = 0;
			break;
		}
		case 'hat-bucket': {
			const g = new THREE.Group(); g.rotation.x = -0.18; g.position.y = 0.0; hg.add(g);
			const pts = [[0.31, 0.0], [0.27, 0.03], [0.215, 0.06], [0.208, 0.07], [0.205, 0.13], [0.2, 0.19], [0.17, 0.235], [0.1, 0.255], [0.001, 0.26]].map(([r, y]) => new THREE.Vector2(r, y));
			const tex = canvasTex(1024, 256, (x, W, H) => {
				x.fillStyle = '#f7f0dc'; x.fillRect(0, 0, W, H);
				for (let i = 0; i < 70; i++) { const px = Math.random() * W, py = Math.random() * H; x.fillStyle = ['#ff7ab0', '#ffd23f', '#7ec8ff', '#9be07a'][i % 4]; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; x.beginPath(); x.ellipse(px + Math.cos(a) * 7, py + Math.sin(a) * 7, 6, 4, a, 0, 7); x.fill(); } x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
				noise(x, W, H, 0.05);
			}, [2, 1]);
			mesh(new THREE.LatheGeometry(pts, 72), surface(clothMat({ map: tex, side: THREE.DoubleSide, rough: 0.9 }), 'canvas', 0.6), g);
			mesh(new THREE.CylinderGeometry(0.209, 0.211, 0.03, 72, 1, true), surface(clothMat({ color: c, side: THREE.DoubleSide }), 'canvas', 0.5), g, [0, 0.085, 0]);
			for (const [r0, y0] of [[0.296, 0.012], [0.278, 0.024], [0.26, 0.036], [0.242, 0.046]]) stitches(g, ringPts(r0, y0 + 0.003, 96), { color: '#c9b48a', closed: true });
			for (const yy of [0.072, 0.098]) stitches(g, ringPts(0.2125, yy, 96), { color: '#ffffff', closed: true });
			for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; const e = mesh(new THREE.TorusGeometry(0.006, 0.0018, 6, 16), metal('#c8ccd4', 0.3), g, [Math.sin(a) * 0.198, 0.16, Math.cos(a) * 0.198], false); e.lookAt(V(Math.sin(a), 0.4, Math.cos(a)).multiplyScalar(5)); }
			break;
		}
		case 'hat-cat': case 'hat-bunny': {
			const g = new THREE.Group(); g.rotation.x = -0.3; hg.add(g);
			const bandM = plastic(id === 'hat-cat' ? '#2a2a33' : '#ffffff', 0.4);
			const band = mesh(new THREE.TorusGeometry(HR + 0.006, 0.008, 10, 64, Math.PI), bandM, g); band.rotation.z = 0;
			band.rotation.y = Math.PI / 2; // arc over the top from ear to ear
			band.rotation.set(0, 0, 0); band.rotation.x = 0; band.rotation.y = 0;
			band.geometry.rotateY(0); // XY plane arc = ear-to-ear over the top
			const fur = surface(clothMat({ color: id === 'hat-cat' ? '#2a2a33' : '#fff8f4', sheen: 1, rough: 1 }), 'fur', 0.5);
			const pink = surface(clothMat({ color: '#ff9fc2', sheen: 1 }), 'felt');
			if (id === 'hat-cat') {
				[1, -1].forEach((s) => {
					const a = Math.PI / 2 - s * 0.62, base = V(Math.cos(a) * (HR + 0.004), Math.sin(a) * (HR + 0.004), 0);
					const e = new THREE.Group(); e.position.copy(base); e.rotation.z = a - Math.PI / 2; g.add(e);
					const rr = (k: number, w: number): Ring[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return { p: V(0, t * 0.085 * k, 0), rx: Math.max(0.002, w * (1 - t) ** 0.9), rz: 0.016 * (1 - t * 0.7) }; });
					mesh(tube(rr(1, 0.048), { radial: 20 }), fur, e);
					mesh(tube(rr(0.78, 0.03), { radial: 16 }), pink, e, [0, 0.004, 0.011]);
				});
			} else {
				[1, -1].forEach((s, i) => {
					const root = V(s * 0.06, HR - 0.005, 0).applyEuler(g.rotation).add(HEAD_C);
					const dir = V(s * 0.28, 1, -0.25).normalize();
					const L = 0.27;
					const ch = new Chain({ anchor: head, roots: [root], dirs: dir, length: L, segs: 5, stiffness: i ? 0.05 : 0.12, damping: 0.06, radius: 0.025 });
					const rings = (w: number, d: number, off: number): Ring[] => Array.from({ length: 21 }, (_, k) => { const t = k / 20; const wid = w * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95)); return { p: root.clone().addScaledVector(dir, t * L).add(V(0, 0, off)), rx: Math.max(0.003, wid * (t > 0.9 ? Math.cos((t - 0.9) / 0.1 * Math.PI / 2) : 1)), rz: d }; });
					const map = (v: THREE.Vector3): [number, number] => [0, v.clone().sub(root).dot(dir) / L];
					ch.skin(tube(rings(0.04, 0.013, 0), { radial: 22, up: V(0, 0, 1) }), fur, map);
					ch.skin(tube(rings(0.026, 0.006, 0.008), { radial: 18, up: V(0, 0, 1) }), pink, map);
					ctx.sim.add(ch);
				});
			}
			break;
		}
		case 'hat-helmet': {
			const g = new THREE.Group(); g.rotation.x = -0.22; g.position.y = 0.005; hg.add(g);
			const shell = surface(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.1 }), 'plastic');
			mesh(capShell(HR + 0.018, 1.62, 1.08), shell, g).material.side = THREE.DoubleSide;
			const edge = mesh(new THREE.TorusGeometry(Math.sin(1.62) * (HR + 0.016), 0.012, 12, 80), plastic('#22232a', 0.6), g, [0, Math.cos(1.62) * (HR + 0.018) * 1.08, 0]); edge.rotation.x = Math.PI / 2;
			for (let k = -1; k <= 1; k++) { const v = mesh(ellipsoid(0.012, 0.006, 0.05), plastic('#15151a', 0.5), g, [k * 0.06, HR * 1.04 + 0.012, 0.02]); v.rotation.x = -0.1; }
			const stripe = mesh(new THREE.TorusGeometry(HR + 0.02, 0.006, 8, 64, Math.PI), plastic('#ffffff', 0.3), g); stripe.rotation.y = Math.PI / 2;
			const strapM = clothMat({ color: '#25252c' });
			[1, -1].forEach((s) => mesh(pipe([V(s * 0.19, -0.03, -0.01), V(s * 0.15, -0.11, 0.03), V(s * 0.06, -0.16, 0.08), V(0, -0.165, 0.09)], () => 0.005, { rz: () => 0.002 }), strapM, hg));
			mesh(new THREE.BoxGeometry(0.02, 0.012, 0.008), plastic('#111'), hg, [0, -0.165, 0.09]);
			{ // screws holding the straps + a star sticker
				const scr = [1, -1].map((s) => V(s * Math.sin(1.45) * (HR + 0.019), Math.cos(1.45) * (HR + 0.019) * 1.08, 0));
				rivets(g, scr, scr.map((p) => p.clone().normalize()), metal('#c8ccd4', 0.3), 0.007, true);
				const st = new THREE.Group(); const sp = meridian(HR + 0.0195, Math.PI * 0.3, 0.95, 0.95, 1.08, 1)[0]; st.position.copy(sp); st.lookAt(sp.clone().multiplyScalar(2)); g.add(st);
				const tx = canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); for (const [col, ro, ri] of [['#fff', 60, 26], ['#ffcf3a', 50, 20]] as const) { x.fillStyle = col; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? ri : ro; x.lineTo(64 + Math.cos(a) * rr, 66 + Math.sin(a) * rr); } x.fill(); } });
				const stk = mesh(new THREE.PlaneGeometry(0.055, 0.055), new THREE.MeshPhysicalMaterial({ map: tx, transparent: true, roughness: 0.2, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2 }), st, undefined, false); stk.renderOrder = 2;
			}
			break;
		}
		case 'hat-flowers': {
			const g = new THREE.Group(); g.rotation.x = -0.35; g.position.y = 0.035; hg.add(g);
			const vine = mesh(new THREE.TorusGeometry(HR - 0.005, 0.008, 10, 80), clothMat({ color: '#4a7a35', rough: 0.7 }), g); vine.rotation.x = Math.PI / 2;
			const cols = ['#ff7ab0', '#ffffff', '#ffd23f', '#c9a0ff', '#ffb38a'];
			const leaf = clothMat({ color: '#5fae4a', sheen: 0.5, rough: 0.6 });
			for (let k = 0; k < 13; k++) {
				const a = (k / 13) * Math.PI * 2;
				const f = new THREE.Group(); f.position.set(Math.sin(a) * HR, 0, Math.cos(a) * HR); f.lookAt(f.position.clone().multiplyScalar(2)); g.add(f);
				const size = k % 2 ? 0.75 : 1;
				const pm = new THREE.MeshPhysicalMaterial({ color: cols[k % 5], roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#fff') });
				for (let p = 0; p < 5; p++) { const pa = (p / 5) * Math.PI * 2; const pet = mesh(ellipsoid(0.017 * size, 0.011 * size, 0.004), pm, f, [Math.cos(pa) * 0.014 * size, Math.sin(pa) * 0.014 * size, 0]); pet.rotation.z = pa; }
				mesh(new THREE.SphereGeometry(0.008 * size, 12, 8), plastic('#ffcf3a', 0.5), f, [0, 0, 0.004]);
				const l = mesh(ellipsoid(0.014, 0.006, 0.002), leaf, g, [Math.sin(a + 0.24) * HR, 0.004, Math.cos(a + 0.24) * HR]); l.rotation.y = a; l.rotation.z = 0.5;
			}
			break;
		}
		case 'hat-tiara': {
			const g = new THREE.Group(); g.rotation.x = -0.55; g.position.y = 0.03; hg.add(g);
			const gold = surface(metal('#f2c14e', 0.18), 'metal', 3);
			const band = mesh(new THREE.TorusGeometry(HR - 0.002, 0.006, 10, 64, Math.PI * 0.9), gold, g); band.rotation.set(Math.PI / 2, 0, Math.PI * 0.05);
			const glints: THREE.Vector3[] = [];
			const pearl = new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.18, sheen: 1, sheenColor: new THREE.Color('#ffd6f0'), iridescence: 0.5, clearcoat: 1 });
			{ const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 10, 8), pearl, 27), m4 = new THREE.Matrix4(); for (let k = 0; k <= 26; k++) { const a = -Math.PI * 0.45 + (k / 26) * Math.PI * 0.9; im.setMatrixAt(k, m4.makeTranslation(Math.sin(a) * (HR + 0.004), 0.008, Math.cos(a) * (HR + 0.004))); } g.add(im); }
			for (let k = -3; k <= 3; k++) {
				const a = k * 0.32, h = 0.07 - Math.abs(k) * 0.016;
				const base = V(Math.sin(a) * HR, 0, Math.cos(a) * HR);
				const arch = pipe([base.clone().add(V(-0.02 * Math.cos(a), 0, 0.02 * Math.sin(a))), base.clone().add(V(0, h, 0)), base.clone().add(V(0.02 * Math.cos(a), 0, -0.02 * Math.sin(a)))], () => 0.0045);
				mesh(arch, gold, g);
				const top = base.clone().add(V(0, h + (k === 0 ? 0.02 : 0.009), 0)), gr = k === 0 ? 0.019 : 0.01;
				const out = V(Math.sin(a), 0, Math.cos(a));
				const gm = gem(g, k === 0 ? '#ff4fa3' : k % 2 ? '#7ef9ff' : '#c9a0ff', gr, top, 1.3);
				gm.quaternion.setFromUnitVectors(V(0, 1, 0), out);
				mesh(new THREE.TorusGeometry(gr * 1.02, 0.0018, 6, 24), gold, g, top, false).lookAt(top.clone().add(out));
				const sm = base.clone().add(V(0, h * 0.45, 0)).addScaledVector(out, 0.003);
				gem(g, '#ffffff', 0.0058, sm, 1).quaternion.setFromUnitVectors(V(0, 1, 0), out);
				glints.push(top.clone().addScaledVector(out, 0.01).add(V(0, 0.006, 0)), sm.clone().addScaledVector(out, 0.005));
			}
			sparkles(ctx, g, glints, { size: 0.04 });
			break;
		}
		case 'hat-wizard': {
			const g = new THREE.Group(); g.rotation.set(-0.15, 0, 0.06); g.position.y = 0.06; hg.add(g);
			const tex = canvasTex(512, 512, (x, W, H) => {
				const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5b2a9a'); gr.addColorStop(1, '#2a1a6a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
				x.fillStyle = '#ffd84a';
				for (let i = 0; i < 26; i++) { const px = Math.random() * W, py = Math.random() * H, r = 6 + Math.random() * 10; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.fill(); }
				noise(x, W, H, 0.05);
			}, [2, 2]);
			const felt = surface(clothMat({ map: tex, rough: 0.9, side: THREE.DoubleSide }), 'felt', 1.5);
			// brim
			const bp: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; bp.push(new THREE.Vector2(0.16 + t * 0.15, -0.02 * Math.sin(t * Math.PI) - t * t * 0.03)); }
			mesh(new THREE.LatheGeometry(bp, 80), felt, g, [0, 0.05, 0]);
			// cone: lower part rigid, upper part floppy (chain)
			const L = 0.42, rootY = 0.25, CL = 0.24;
			const rings: Ring[] = [];
			for (let i = 0; i <= 40; i++) { const t = i / 40, y = 0.05 + t * L; rings.push({ p: V(0, y, -0.05 * t * t), rx: Math.max(0.006, 0.19 * (1 - t) ** 1.1 + 0.006), rz: Math.max(0.006, 0.185 * (1 - t) ** 1.1 + 0.006) }); }
			const ch = new Chain({ anchor: g, roots: [V(0, rootY, -0.01)], dirs: V(0, 1, -0.2), length: CL, segs: 8, stiffness: 0.3, damping: 0.08, gravity: 5, radius: 0.02 });
			ch.skin(tube(rings, { radial: 36, capStart: false }), felt, (v) => [0, (v.y - rootY) / (0.47 - rootY)]);
			ctx.sim.add(ch);
			const band = mesh(new THREE.CylinderGeometry(0.186, 0.193, 0.03, 72, 1, true), surface(metal('#f2c14e', 0.3), 'metal', 3), g, [0, 0.075, 0]); band.material.side = THREE.DoubleSide;
			for (const yy of [0.064, 0.086]) stitches(g, ringPts(0.1945 - (yy - 0.064) * 0.3, yy, 120), { color: '#fff3c0', closed: true, r: 0.0013 });
			gem(g, '#7ef9ff', 0.014, V(0, 0.075, 0.197), 1).rotation.x = Math.PI / 2;
			const star = mesh(shapeGeo(starShape(0.03, 0.013), 0.008, 0.003), glow('#ffd84a', 0.8), ch.cols[0].bones.at(-1)!);
			star.position.y = 0.01;
			sparkles(ctx, star, [V(0.02, 0.025, 0.01), V(-0.025, -0.01, 0.01), V(0, 0, 0.012)], { size: 0.05, color: '#fff2b0' });
			ctx.tick((s) => { star.rotation.y = s.t * 1.5; });
			break;
		}
		case 'hat-pirate': {
			const g = new THREE.Group(); g.rotation.x = -0.2; g.position.y = 0.04; hg.add(g);
			const felt = surface(clothMat({ color: '#1d1a22', rough: 0.9, side: THREE.DoubleSide }), 'felt', 1.5);
			mesh(new THREE.LatheGeometry([[0.205, 0], [0.205, 0.08], [0.18, 0.15], [0.1, 0.185], [0.001, 0.19]].map(([r, y]) => new THREE.Vector2(r, y)), 64), felt, g);
			// tricorn brim: upturned sides between three points
			const segU = 96, segR = 8, pos: number[] = [], idx: number[] = [], edge: THREE.Vector3[] = [];
			for (let i = 0; i <= segU; i++) {
				const a = (i / segU) * Math.PI * 2, c3 = Math.cos(3 * a);
				for (let j = 0; j <= segR; j++) {
					const t = j / segR, R = 0.2 + t * (0.11 + 0.05 * c3), up = t * t * 0.13 * (1.15 - 0.85 * c3);
					pos.push(Math.sin(a) * R, up, Math.cos(a) * R);
					if (j === segR) edge.push(V(Math.sin(a) * R, up, Math.cos(a) * R));
				}
			}
			for (let i = 0; i < segU; i++) for (let j = 0; j < segR; j++) { const a = i * (segR + 1) + j, b = a + segR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
			const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
			mesh(bg, felt, g);
			{ // twisted gold braid: two intertwined cords round the brim edge
				const ec = new THREE.CatmullRomCurve3(edge, true), braid = surface(metal('#e8b84a', 0.3), 'metal', 4);
				for (const ph of [0, Math.PI]) { const bp: THREE.Vector3[] = []; for (let i = 0; i < 400; i++) { const u = i / 400, p0 = ec.getPointAt(u), tg = ec.getTangentAt(u), nn = V(0, 1, 0).cross(tg).normalize(), b2 = tg.clone().cross(nn); const a = u * 260 + ph; bp.push(p0.addScaledVector(nn, Math.cos(a) * 0.004).addScaledVector(b2, Math.sin(a) * 0.004)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp, true), 800, 0.0038, 6, true), braid, g); }
			}
			stitches(g, ringPts(0.206, 0.012, 96), { color: '#5a4a6a', closed: true });
			const skull = canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#f4f0e6'; x.beginPath(); x.arc(64, 52, 26, 0, 7); x.fill(); x.fillRect(50, 66, 28, 16); x.lineWidth = 9; x.strokeStyle = '#f4f0e6'; x.beginPath(); x.moveTo(26, 90); x.lineTo(102, 118); x.moveTo(102, 90); x.lineTo(26, 118); x.stroke(); x.fillStyle = '#1d1a22'; x.beginPath(); x.arc(54, 52, 7, 0, 7); x.arc(74, 52, 7, 0, 7); x.fill(); });
			const em = mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshStandardMaterial({ map: skull, transparent: true, roughness: 0.6 }), g, [0, 0.09, 0.21]); em.rotation.x = -0.15;
			break;
		}
		case 'hat-space': {
			const bubble = mesh(new THREE.SphereGeometry(0.275, 64, 48), glass('#cfe8ff', 0.13), hg, [0, 0.0, 0.01], false);
			bubble.renderOrder = 5;
			const white = new THREE.MeshPhysicalMaterial({ color: '#f2f4f8', roughness: 0.3, clearcoat: 1 });
			const ring = mesh(new THREE.TorusGeometry(0.15, 0.03, 20, 64), surface(white, 'plastic'), hg, [0, -0.215, 0.0]); ring.rotation.x = Math.PI / 2;
			{ const rp = ringPts(0.168, -0.19, 16).slice(0, 16), rm = surface(metal('#d0d6de', 0.3), 'metal'); rivets(hg, rp, rp.map((p) => V(p.x, 0, p.z).normalize()), rm, 0.0055, true); }
			// a soft curved highlight on the glass
			const hl = mesh(new THREE.SphereGeometry(0.277, 32, 16, -0.9, 0.5, 0.45, 0.55), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }), hg, [0, 0, 0.01], false); hl.renderOrder = 6;
			const ring2 = mesh(new THREE.TorusGeometry(0.165, 0.012, 12, 64), metal('#b8c2d0', 0.3), hg, [0, -0.19, 0.0]); ring2.rotation.x = Math.PI / 2;
			mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.12, 8), metal('#c0c8d4'), hg, [0.12, 0.27, -0.05]).rotation.z = -0.35;
			const tipM = glow('#ff4f6a', 2);
			const tip = mesh(new THREE.SphereGeometry(0.014, 16, 12), tipM, hg, [0.142, 0.33, -0.05], false);
			ctx.tick((s) => { tipM.emissiveIntensity = 1 + Math.max(0, Math.sin(s.t * 4)) * 3; tip.scale.setScalar(1 + Math.max(0, Math.sin(s.t * 4)) * 0.2); });
			break;
		}
		case 'hat-crown': {
			const g = new THREE.Group(); g.rotation.set(-0.12, 0, 0.12); g.position.set(0.0, 0.145, -0.012); hg.add(g);
			const geo = new THREE.CylinderGeometry(0.135, 0.125, 0.07, 120, 6, true);
			const p = geo.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const a = Math.atan2(p.getX(i), p.getZ(i)); const tri = 1 - Math.abs(((a / (Math.PI * 2)) * 7 % 1 + 1) % 1 * 2 - 1); p.setY(i, y + ((y + 0.035) / 0.07) * tri * 0.075); } }
			geo.computeVertexNormals();
			const gold = surface(metal('#f6c64a', 0.15), 'metal', 3); gold.side = THREE.DoubleSide;
			mesh(geo, gold, g);
			mesh(new THREE.SphereGeometry(0.13, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), surface(clothMat({ color: '#b3122e', sheen: 1 }), 'felt'), g, [0, -0.02, 0]).scale.y = 0.6;
			{ // ermine band: white fur with little black tails
				const erm = mesh(new THREE.TorusGeometry(0.128, 0.016, 14, 90), surface(clothMat({ color: '#fbf8f2', sheen: 1, rough: 1 }), 'fur', 0.5), g, [0, -0.046, 0]); erm.rotation.x = Math.PI / 2; erm.scale.z = 1.1;
				for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; const sp = mesh(ellipsoid(0.0035, 0.008, 0.002), clothMat({ color: '#15151a' }), g, [Math.sin(a) * 0.144, -0.046, Math.cos(a) * 0.144], false); sp.lookAt(V(Math.sin(a), 0, Math.cos(a)).multiplyScalar(5).setY(-0.046)); }
			}
			const glints: THREE.Vector3[] = [];
			const rim = mesh(new THREE.TorusGeometry(0.127, 0.009, 10, 80), gold, g, [0, -0.034, 0]); rim.rotation.x = Math.PI / 2;
			const gems = ['#e0203a', '#1f6fe0', '#1fae5a'];
			for (let k = 0; k < 7; k++) {
				const a = (k / 7) * Math.PI * 2 + Math.PI / 7;
				mesh(new THREE.SphereGeometry(0.011, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.18, sheen: 1, iridescence: 0.5, clearcoat: 1 }), g, [Math.sin(a - Math.PI / 7) * 0.133, 0.115, Math.cos(a - Math.PI / 7) * 0.133]);
				const out = V(Math.sin(a), 0, Math.cos(a)), at = out.clone().multiplyScalar(0.136);
				const gm = gem(g, gems[k % 3], 0.013, at, 0.6); gm.quaternion.setFromUnitVectors(V(0, 1, 0), out);
				const bez = mesh(new THREE.TorusGeometry(0.014, 0.0025, 6, 24), gold, g, out.clone().multiplyScalar(0.134), false); bez.lookAt(out.clone().multiplyScalar(5));
				glints.push(out.clone().multiplyScalar(0.148).add(V(0, 0.004, 0)));
			}
			sparkles(ctx, g, glints, { size: 0.045 });
			break;
		}
	}
}
