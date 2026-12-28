// Sidekicks. Shoulder pets sit on the left clavicle; flyers orbit the head in avatar-root space.
import * as THREE from 'three';
import { V, mesh, ellipsoid, canvasTex, noise, clothMat, plastic, metal, glow, Chain, tube, type Ring } from './kit.ts';
import type { Ctx } from './parts.ts';
import { pipe, bead, blinkAt, shapeGeo } from './extras-util.ts';
import { surface, rivets, tex as T } from './extras-detail.ts';

const _fur = new Map<string, THREE.MeshPhysicalMaterial>();
/** fluffy fur: short-stroke normal + colour variation, soft sheen; cached per colour */
const fur = (c: string, map?: THREE.Texture) => {
	const k = map ? map.uuid : c;
	let m = _fur.get(k);
	if (!m) { m = surface(clothMat({ color: map ? '#fff' : c, map: map ?? null, sheen: 1, rough: 0.95 }), 'fur', 0.5); m.sheenColor = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.6); _fur.set(k, m); }
	return m;
};
/** scalloped feather pattern (for parrot / owl / unicorn wings) */
const plumage = (base: string, edge: string) => canvasTex(256, 256, (x, W, H) => {
	x.fillStyle = base; x.fillRect(0, 0, W, H);
	for (let y = 0; y < H + 16; y += 14) for (let xx = (y / 14) % 2 ? 9 : 0; xx < W + 18; xx += 18) {
		const gr = x.createRadialGradient(xx, y - 4, 2, xx, y, 11); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.beginPath(); x.arc(xx, y, 10, 0, Math.PI); x.fill();
		x.strokeStyle = edge; x.lineWidth = 1.6; x.beginPath(); x.arc(xx, y, 9, 0.15, Math.PI - 0.15); x.stroke();
		x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(xx, y - 8); x.lineTo(xx, y + 8); x.stroke();
	}
	noise(x, W, H, 0.05, 2000, 1);
}, [2, 2]);
/** tiny pink toe beans on a paw (local +z = front, -y = underside) */
function beans(parent: THREE.Object3D, at: THREE.Vector3, r: number) {
	const pink = plastic('#ff9fb2', 0.5);
	for (let k = -1; k <= 1; k++) mesh(new THREE.SphereGeometry(r, 8, 6), pink, parent, at.clone().add(V(k * r * 1.9, -r * 0.4, r * 0.3 - Math.abs(k) * r * 0.6)), false);
	const crease = new THREE.MeshBasicMaterial({ color: '#5a3a30' });
	for (const k of [-0.5, 0.5]) { const c = mesh(new THREE.BoxGeometry(r * 0.25, r * 1.6, r * 0.25), crease, parent, at.clone().add(V(k * r * 1.9, r * 0.6, r * 1.2)), false); c.rotation.x = 0.6; }
}
const whiskers = (head: THREE.Object3D, x: number, y: number, z: number, len: number) => {
	const wm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
	[1, -1].forEach((s) => { for (let k = -1; k <= 1; k++) { const w = mesh(pipe([V(0, 0, 0), V(s * len * 0.5, k * len * 0.05, len * 0.08), V(s * len, k * len * 0.16 - len * 0.06, len * 0.04)], (u) => 0.0006 * (1 - u * 0.7), { radial: 4 }), wm, head, [s * x, y + k * 0.003, z], false); void w; } });
};

export function buildPet(ctx: Ctx, id: string) {
	if (id === 'pet-hamster' || id === 'pet-kitten' || id === 'pet-parrot') shoulderPet(ctx, id);
	else flyer(ctx, id);
}

function shoulderPet(ctx: Ctx, id: string) {
	const b = ctx.flags.bulkyTop ?? 0.012;
	const seat = new THREE.Group(); seat.position.set(0.118, 0.046 + b, -0.008); seat.rotation.y = 0.4; seat.scale.setScalar(1.35); ctx.rig.clav[0].add(seat);
	const body = new THREE.Group(); seat.add(body);
	const eyes: THREE.Group[] = [];
	let head: THREE.Group;
	if (id === 'pet-hamster') {
		const c = fur('#e8a258'), w = fur('#fff4e6');
		mesh(ellipsoid(0.04, 0.034, 0.045), c, body, [0, 0.032, 0]);
		mesh(ellipsoid(0.028, 0.024, 0.03), w, body, [0, 0.026, 0.02]);
		head = new THREE.Group(); head.position.set(0, 0.05, 0.03); body.add(head);
		mesh(ellipsoid(0.032, 0.028, 0.03), c, head);
		[1, -1].forEach((s) => {
			mesh(ellipsoid(0.017, 0.014, 0.014), w, head, [s * 0.02, -0.01, 0.014]);
			const ear = mesh(ellipsoid(0.011, 0.012, 0.004), fur('#f0b6a0'), head, [s * 0.02, 0.024, -0.004]); ear.rotation.z = s * 0.4;
			eyes.push(bead(head, 0.0062, [s * 0.014, 0.006, 0.026]));
			mesh(ellipsoid(0.006, 0.004, 0.006), fur('#f0c8b0'), body, [s * 0.012, 0.008, 0.042]);
			for (let k = -1; k <= 1; k++) mesh(new THREE.SphereGeometry(0.0016, 6, 4), plastic('#ffb0b8', 0.5), body, [s * 0.012 + k * 0.0028, 0.006, 0.048], false);
		});
		mesh(new THREE.SphereGeometry(0.004, 10, 8), plastic('#ff8aa0'), head, [0, -0.002, 0.031]);
		mesh(new THREE.BoxGeometry(0.0006, 0.006, 0.0006), new THREE.MeshBasicMaterial({ color: '#7a4a3a' }), head, [0, -0.008, 0.031], false);
		for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(0.0035, 0.0045, 0.001), plastic('#fffaf0', 0.3), head, [(k - 0.5) * 0.0038, -0.0135, 0.029], false);
		whiskers(head, 0.008, -0.004, 0.028, 0.03);
		{ const stripe = fur('#b8742e'); const st = mesh(ellipsoid(0.008, 0.004, 0.02), stripe, head, [0, 0.026, -0.002]); st.rotation.x = 0.3; }
	} else if (id === 'pet-kitten') {
		const tabby = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#f0a04a'; x.fillRect(0, 0, W, H); x.fillStyle = '#c86a20'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(W / 2, i * 30, W, 6, 0, 0, 7); x.fill(); } noise(x, W, H, 0.06); });
		const c = fur('#fff', tabby), w = fur('#fff6ec');
		mesh(ellipsoid(0.036, 0.045, 0.04), c, body, [0, 0.04, -0.005]);
		mesh(ellipsoid(0.022, 0.03, 0.02), w, body, [0, 0.035, 0.022]);
		[1, -1].forEach((s) => { mesh(ellipsoid(0.01, 0.008, 0.016), w, body, [s * 0.016, 0.006, 0.028]); beans(body, V(s * 0.016, 0.006, 0.04), 0.0022); });
		head = new THREE.Group(); head.position.set(0, 0.09, 0.012); body.add(head);
		mesh(ellipsoid(0.04, 0.034, 0.034), c, head);
		mesh(ellipsoid(0.02, 0.013, 0.012), w, head, [0, -0.012, 0.026]);
		[1, -1].forEach((s) => {
			const ear = new THREE.Group(); ear.position.set(s * 0.024, 0.026, -0.002); ear.rotation.z = -s * 0.35; head.add(ear);
			const rings = (w0: number, k: number): Ring[] => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return { p: V(0, t * 0.03 * k, 0), rx: Math.max(0.0015, w0 * (1 - t)), rz: 0.006 * (1 - t * 0.6) }; });
			mesh(tube(rings(0.016, 1), { radial: 14 }), c, ear);
			mesh(tube(rings(0.009, 0.75), { radial: 12 }), fur('#ffb0c0'), ear, [0, 0.002, 0.004]);
			eyes.push(bead(head, 0.009, [s * 0.016, 0.004, 0.026], '#5fbf4a'));
			// inner-ear tufts
			for (let k = -1; k <= 1; k++) { const tf = mesh(new THREE.ConeGeometry(0.0018, 0.012, 4), fur('#fff6ec'), ear, [k * 0.003, 0.008, 0.007], false); tf.rotation.z = k * 0.3; }
		});
		whiskers(head, 0.012, -0.012, 0.03, 0.04);
		mesh(ellipsoid(0.004, 0.003, 0.003), plastic('#ff8aa0'), head, [0, -0.006, 0.037]);
		mesh(new THREE.BoxGeometry(0.0007, 0.005, 0.0007), new THREE.MeshBasicMaterial({ color: '#7a4a3a' }), head, [0, -0.011, 0.036], false);
		// forehead "M" stripes
		for (let k = -1; k <= 1; k++) { const st = mesh(ellipsoid(0.002, 0.008, 0.002), fur('#c86a20'), head, [k * 0.008, 0.018, 0.028], false); st.rotation.z = k * 0.3; }
		// tail with physics
		const root = V(0, 0.02, -0.04), dir = V(0, -0.3, -1).normalize();
		const tail = new Chain({ anchor: body, roots: [root], dirs: dir, length: 0.1, segs: 4, stiffness: 0.07, damping: 0.08, radius: 0.008 });
		const rings: Ring[] = Array.from({ length: 12 }, (_, i) => ({ p: root.clone().addScaledVector(dir, (i / 11) * 0.1), rx: 0.009 * (1 - i / 16), rz: 0.009 * (1 - i / 16) }));
		tail.skin(tube(rings, { radial: 12 }), c, (v) => [0, v.clone().sub(root).dot(dir) / 0.1]);
		ctx.sim.add(tail);
	} else {
		const red = surface(clothMat({ map: plumage('#e0283a', 'rgba(120,0,20,.35)'), sheen: 1, rough: 0.7 }), 'felt', 0.3), blue = surface(clothMat({ map: plumage('#2a6ae0', 'rgba(0,20,80,.45)'), sheen: 1 }), 'felt', 0.3), yel = clothMat({ map: plumage('#ffd23f', 'rgba(140,90,0,.4)'), sheen: 1 });
		mesh(ellipsoid(0.03, 0.05, 0.032), red, body, [0, 0.045, 0]).rotation.x = -0.25;
		[1, -1].forEach((s) => { const w = mesh(ellipsoid(0.01, 0.042, 0.026), blue, body, [s * 0.026, 0.04, -0.008]); w.rotation.x = -0.35; mesh(ellipsoid(0.008, 0.016, 0.018), yel, w, [0, 0.022, 0.004]); });
		for (let k = -1; k <= 1; k++) mesh(pipe([V(k * 0.006, 0.01, -0.02), V(k * 0.01, -0.04, -0.035), V(k * 0.014, -0.09, -0.03)], (u) => 0.008 * (1 - u * 0.6), { rz: () => 0.0025 }), k ? blue : red, body);
		head = new THREE.Group(); head.position.set(0, 0.1, 0.008); body.add(head);
		mesh(new THREE.SphereGeometry(0.026, 24, 18), red, head);
		[1, -1].forEach((s) => { mesh(ellipsoid(0.008, 0.012, 0.01), clothMat({ color: '#fff' }), head, [s * 0.015, 0.002, 0.016]); eyes.push(bead(head, 0.0048, [s * 0.017, 0.004, 0.02])); });
		mesh(pipe([V(0, 0.004, 0.022), V(0, 0.002, 0.038), V(0, -0.014, 0.042), V(0, -0.02, 0.034)], (u) => 0.011 * (1 - u * 0.85), { rz: (u) => 0.008 * (1 - u * 0.8) }), surface(plastic('#3a3a40', 0.3), 'plastic'), head);
		mesh(pipe([V(0, -0.006, 0.022), V(0, -0.012, 0.03), V(0, -0.014, 0.026)], (u) => 0.007 * (1 - u * 0.6), { rz: () => 0.005 }), plastic('#2a2a30', 0.4), head);
		[1, -1].forEach((s) => { mesh(new THREE.SphereGeometry(0.0012, 6, 4), new THREE.MeshBasicMaterial({ color: '#111' }), head, [s * 0.004, 0.009, 0.03], false); for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.0012, 6, 4), plastic('#2a2a30'), head, [s * 0.017, -0.004 - k * 0.003, 0.019], false); });
		// gripping feet
		[1, -1].forEach((s) => { for (let k = -1; k <= 1; k++) { const toe = mesh(new THREE.CapsuleGeometry(0.0022, 0.008, 3, 6), plastic('#8a8a90', 0.6), body, [s * 0.012 + k * 0.003, 0.003, 0.012], false); toe.rotation.x = Math.PI / 2 - 0.3; } });
	}
	ctx.tick((s) => {
		const k = blinkAt(s.t, 2);
		eyes.forEach((e) => (e.scale.y = 1 - k * 0.9));
		head.rotation.y = Math.sin(s.t * 0.8) * 0.5 + (Math.sin(s.t * 0.21) > 0.85 ? 0.6 : 0);
		head.rotation.x = Math.sin(s.t * (id === 'pet-parrot' ? 5 : 1.4)) * (id === 'pet-parrot' ? 0.12 : 0.06);
		body.position.y = s.anim === 'cheer' ? Math.abs(Math.sin(s.k * 7.4)) * 0.02 : Math.sin(s.t * 3) * 0.002;
	});
}

function flyer(ctx: Ctx, id: string) {
	const g = new THREE.Group(); g.scale.setScalar(1.25); ctx.root.add(g);
	const body = new THREE.Group(); g.add(body);
	const eyes: THREE.Group[] = [];
	const flaps: { o: THREE.Object3D; s: number; rate: number; amp: number; base: number }[] = [];
	const spin: THREE.Object3D[] = [];
	let bob = 0.03, speed = 0.65;
	if (id === 'pet-owl') {
		const feathers = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#8a5a34'; x.fillRect(0, 0, W, H); x.strokeStyle = '#5a361c'; x.lineWidth = 4; for (let y = 10; y < H; y += 20) for (let xx = (y / 20) % 2 ? 10 : 0; xx < W; xx += 20) { x.beginPath(); x.arc(xx, y, 9, 0.2, Math.PI - 0.2); x.stroke(); } }, [2, 2]);
		const c = fur('#fff', feathers), light = surface(clothMat({ map: plumage('#f2dcb8', 'rgba(120,80,40,.4)'), sheen: 1, rough: 0.9 }), 'fur', 0.3);
		mesh(ellipsoid(0.05, 0.058, 0.046), c, body);
		mesh(ellipsoid(0.034, 0.04, 0.02), light, body, [0, -0.012, 0.034]);
		[1, -1].forEach((s) => {
			const disc = canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 8, 32, 32, 32); gr.addColorStop(0, '#fff8ec'); gr.addColorStop(1, '#d8b890'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(120,80,40,.4)'; x.lineWidth = 1; for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; x.beginPath(); x.moveTo(32 + Math.cos(a) * 12, 32 + Math.sin(a) * 12); x.lineTo(32 + Math.cos(a) * 31, 32 + Math.sin(a) * 31); x.stroke(); } });
			mesh(new THREE.CircleGeometry(0.022, 28), clothMat({ map: disc, sheen: 1 }), body, [s * 0.021, 0.02, 0.045]);
			eyes.push(bead(body, 0.014, [s * 0.021, 0.02, 0.046], '#ffb020'));
			const tuft = mesh(new THREE.ConeGeometry(0.012, 0.03, 12), c, body, [s * 0.034, 0.058, 0.0]); tuft.rotation.z = -s * 0.5;
			const w = new THREE.Group(); w.position.set(s * 0.046, 0.01, -0.004); body.add(w);
			const wg = ellipsoid(0.012, 0.042, 0.03); wg.translate(0, -0.03, 0); mesh(wg, c, w);
			flaps.push({ o: w, s, rate: 9, amp: 0.7, base: 0.4 });
			mesh(new THREE.SphereGeometry(0.007, 10, 8), plastic('#e8a020'), body, [s * 0.012, -0.056, 0.016]);
		});
		const beak = mesh(new THREE.ConeGeometry(0.007, 0.018, 10), plastic('#e8a020', 0.4), body, [0, 0.004, 0.05]); beak.rotation.x = Math.PI / 2 + 0.6;
	} else if (id === 'pet-robot') {
		const shell = surface(new THREE.MeshPhysicalMaterial({ color: '#f4f6fa', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.15 }), 'paint');
		mesh(new THREE.SphereGeometry(0.05, 40, 28), shell, body);
		{ // panel seams, bolts, a vent and a serial plate
			const seam = new THREE.MeshStandardMaterial({ color: '#5a6070', roughness: 0.6 });
			const eq = mesh(new THREE.TorusGeometry(0.0502, 0.0008, 4, 64), seam, body, undefined, false); eq.rotation.x = Math.PI / 2;
			const mer = mesh(new THREE.TorusGeometry(0.0502, 0.0008, 4, 64, Math.PI), seam, body, undefined, false); mer.rotation.y = Math.PI / 2; mer.rotation.z = Math.PI;
			const bp: THREE.Vector3[] = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; bp.push(V(Math.sin(a) * 0.0498, 0.004, Math.cos(a) * 0.0498)); }
			const steel = surface(metal('#a8b0bc', 0.3), 'metal');
			rivets(body, bp, bp.map((p) => p.clone().normalize()), steel, 0.0022, true);
			const vent = new THREE.Group(); vent.position.set(0, -0.018, -0.046); vent.lookAt(V(0, -0.4, -1).multiplyScalar(5)); body.add(vent);
			for (let k = -2; k <= 2; k++) mesh(new THREE.CapsuleGeometry(0.0014, 0.016, 3, 6), new THREE.MeshStandardMaterial({ color: '#30343c', roughness: 0.7 }), vent, [k * 0.0045, 0, 0], false).rotation.z = 0;
			const plate = canvasTex(64, 32, (x) => { x.fillStyle = '#c8ccd4'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#30343c'; x.font = 'bold 14px monospace'; x.fillText('PIP-01', 6, 21); });
			const pl = new THREE.Group(); pl.position.set(0.034, -0.03, 0.022); pl.lookAt(V(0.034, -0.03, 0.022).multiplyScalar(3)); body.add(pl);
			mesh(new THREE.PlaneGeometry(0.016, 0.008), new THREE.MeshPhysicalMaterial({ map: plate, metalness: 0.8, roughness: 0.35 }), pl, undefined, false);
		}
		const scan = canvasTex(64, 64, (x) => { x.fillStyle = '#0a0e16'; x.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 3) { x.fillStyle = 'rgba(80,220,255,.08)'; x.fillRect(0, y, 64, 1); } }, [1, 1]);
		const screen = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: scan, emissive: '#1a4a60', emissiveMap: scan, emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1 });
		ctx.tick((st) => { scan.offset.y = -st.t * 0.3; });
		const sc = mesh(new THREE.SphereGeometry(0.046, 32, 20, -0.9, 1.8, 1.0, 1.1), screen, body, [0, 0, 0.007]); sc.rotation.y = Math.PI / 2 * 0; void sc;
		[1, -1].forEach((s) => {
			const e = new THREE.Group(); e.position.set(s * 0.016, 0.006, 0.05); body.add(e);
			const eg = new THREE.CapsuleGeometry(0.0055, 0.01, 4, 10); mesh(eg, glow('#5ff2ff', 3), e, undefined, false);
			eyes.push(e);
			const arm = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 8), surface(metal('#c0c8d4'), 'metal'), body, [s * 0.06, 0.02, 0]); arm.rotation.z = Math.PI / 2;
			const hub = new THREE.Group(); hub.position.set(s * 0.085, 0.03, 0); body.add(hub);
			mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10), metal('#8a94a4'), hub);
			const rotor = new THREE.Group(); rotor.position.y = 0.008; hub.add(rotor);
			for (let k = 0; k < 2; k++) { const bl = mesh(new THREE.BoxGeometry(0.07, 0.0015, 0.01), plastic('#2a8aff', 0.3), rotor, undefined, false); bl.rotation.y = k * Math.PI / 2; }
			spin.push(rotor);
		});
		mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 6), metal('#c0c8d4'), body, [0, 0.062, 0]);
		const tipM = glow('#ff3a5a', 2); const tip = mesh(new THREE.SphereGeometry(0.006, 10, 8), tipM, body, [0, 0.078, 0], false);
		const ring = mesh(new THREE.TorusGeometry(0.025, 0.004, 8, 24), glow('#5ff2ff', 1.5), body, [0, -0.045, 0], false); ring.rotation.x = Math.PI / 2;
		ctx.tick((s) => { tipM.emissiveIntensity = Math.sin(s.t * 6) > 0 ? 3 : 0.3; void tip; });
		bob = 0.02; speed = 0.55;
	} else if (id === 'pet-dragon') {
		const scales = canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#4ab85a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2f8a40'; x.lineWidth = 3; for (let y = 0; y < H; y += 12) for (let xx = (y / 12) % 2 ? 6 : 0; xx < W; xx += 12) { x.beginPath(); x.arc(xx, y, 6, 0, Math.PI); x.stroke(); } }, [3, 3]);
		const c = surface(new THREE.MeshPhysicalMaterial({ map: scales, roughness: 0.45, clearcoat: 0.6, sheen: 0.5, iridescence: 0.3 }), 'scales', 0.5);
		const bellyTex = canvasTex(64, 128, (x, W, H) => { x.fillStyle = '#ffe08a'; x.fillRect(0, 0, W, H); for (let y = 6; y < H; y += 12) { x.fillStyle = 'rgba(180,120,30,.45)'; x.fillRect(0, y, W, 2); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, y + 2, W, 2); } }, [1, 1]);
		const belly = clothMat({ map: bellyTex, sheen: 0.6, rough: 0.6 });
		mesh(ellipsoid(0.036, 0.034, 0.05), c, body);
		mesh(ellipsoid(0.024, 0.022, 0.035), belly, body, [0, -0.014, 0.012]);
		const head = new THREE.Group(); head.position.set(0, 0.035, 0.05); body.add(head);
		mesh(ellipsoid(0.034, 0.03, 0.032), c, head);
		mesh(ellipsoid(0.022, 0.016, 0.022), c, head, [0, -0.01, 0.026]);
		[1, -1].forEach((s) => {
			eyes.push(bead(head, 0.011, [s * 0.017, 0.008, 0.024], '#ffcf3a'));
			const horn = mesh(new THREE.ConeGeometry(0.006, 0.026, 10), plastic('#fff3d6', 0.4), head, [s * 0.016, 0.03, -0.012]); horn.rotation.x = -0.6;
			mesh(new THREE.SphereGeometry(0.002, 6, 6), plastic('#1a3a20'), head, [s * 0.007, -0.006, 0.048]);
			const w = new THREE.Group(); w.position.set(s * 0.03, 0.02, -0.005); w.scale.x = s; body.add(w);
			const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.04, 0.07, 0.09, 0.05); sh.quadraticCurveTo(0.075, 0.03, 0.08, 0.01); sh.quadraticCurveTo(0.06, 0.0, 0.06, -0.02); sh.quadraticCurveTo(0.03, -0.01, 0, -0.01);
			mesh(shapeGeo(sh), new THREE.MeshPhysicalMaterial({ color: '#9a5ad8', roughness: 0.4, side: THREE.DoubleSide, sheen: 1, transparent: true, opacity: 0.95 }), w).rotation.x = -Math.PI / 2;
			flaps.push({ o: w, s, rate: 7, amp: 0.6, base: 0.1 });
		});
		for (let k = 0; k < 4; k++) mesh(new THREE.ConeGeometry(0.006, 0.014, 8), plastic('#ff8a3a', 0.4), body, [0, 0.034 - k * 0.004, 0.02 - k * 0.018]);
		const root = V(0, 0, -0.045), dir = V(0, -0.15, -1).normalize();
		const tail = new Chain({ anchor: body, roots: [root], dirs: dir, length: 0.1, segs: 4, stiffness: 0.06, damping: 0.06, radius: 0.008 });
		const rings: Ring[] = Array.from({ length: 12 }, (_, i) => ({ p: root.clone().addScaledVector(dir, (i / 11) * 0.1), rx: 0.016 * (1 - i / 12.5), rz: 0.014 * (1 - i / 12.5) }));
		tail.skin(tube(rings, { radial: 14 }), c, (v) => [0, v.clone().sub(root).dot(dir) / 0.1]);
		const spade = mesh(new THREE.OctahedronGeometry(0.012, 0), plastic('#ff8a3a', 0.4), tail.cols[0].bones.at(-1)!); spade.scale.set(1, 0.4, 1.4);
		ctx.sim.add(tail);
	} else {
		// tiny unicorn with a rainbow trail
		const white = fur('#fdfbff');
		mesh(ellipsoid(0.03, 0.028, 0.045), white, body);
		const head = new THREE.Group(); head.position.set(0, 0.035, 0.04); body.add(head);
		mesh(ellipsoid(0.024, 0.026, 0.026), white, head);
		mesh(ellipsoid(0.016, 0.014, 0.02), white, head, [0, -0.01, 0.02]);
		const hornG = new THREE.ConeGeometry(0.006, 0.035, 24, 16);
		{ const hp = hornG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i), a = Math.atan2(hp.getX(i), hp.getZ(i)), k = 1 + 0.18 * Math.sin(a + y * 520); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k); } hornG.computeVertexNormals(); }
		const horn = mesh(hornG, new THREE.MeshPhysicalMaterial({ color: '#fff0c0', metalness: 0.6, roughness: 0.2, iridescence: 1, clearcoat: 1 }), head, [0, 0.03, 0.01]); horn.rotation.x = 0.3;
		[1, -1].forEach((s) => { const er = mesh(new THREE.ConeGeometry(0.005, 0.014, 8), white, head, [s * 0.012, 0.024, -0.006]); er.rotation.z = -s * 0.3; });
		const rainbow = ['#ff4b4b', '#ff9a2b', '#ffe14d', '#4dd96b', '#3b8cff', '#a14dff'];
		rainbow.forEach((cc, i) => mesh(pipe([V(0, 0.02 - i * 0.004, -0.004 - i * 0.004), V(0.006, 0.01 - i * 0.008, -0.02 - i * 0.004), V(0.004, -0.01 - i * 0.008, -0.03)], () => 0.005), clothMat({ color: cc, sheen: 1 }), head));
		rainbow.forEach((cc, i) => mesh(pipe([V(0, 0.01, -0.044), V((i - 2.5) * 0.004, -0.01, -0.06), V((i - 2.5) * 0.006, -0.03, -0.07)], () => 0.004), clothMat({ color: cc, sheen: 1 }), body));
		[1, -1].forEach((s) => {
			eyes.push(bead(head, 0.007, [s * 0.014, 0.006, 0.018], '#a14dff'));
			for (const z of [0.025, -0.025]) mesh(new THREE.CapsuleGeometry(0.006, 0.022, 4, 8), white, body, [s * 0.016, -0.03, z]);
			for (const z of [0.025, -0.025]) mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 10), surface(metal('#f6c64a', 0.2), 'metal'), body, [s * 0.016, -0.048, z]);
			const w = new THREE.Group(); w.position.set(s * 0.026, 0.02, 0); w.scale.x = s; body.add(w);
			for (let k = 0; k < 3; k++) { const f = ellipsoid(0.008, 0.024 - k * 0.005, 0.003); f.translate(0, 0.02, 0); const m = mesh(f, white, w, [0.006 + k * 0.006, 0, -k * 0.006]); m.rotation.z = -0.6 - k * 0.3; }
			flaps.push({ o: w, s, rate: 8, amp: 0.5, base: 0.2 });
		});
		// trail
		const N = 36, B = rainbow.length + 1;
		const pos = new Float32Array(N * B * 3), col = new Float32Array(N * B * 4), idx: number[] = [];
		const cs = rainbow.map((c) => new THREE.Color(c));
		for (let i = 0; i < N; i++) for (let j = 0; j < B; j++) { const c = cs[Math.min(j, cs.length - 1)]; const a = (1 - i / N) * 0.75; col.set([c.r, c.g, c.b, a], (i * B + j) * 4); }
		for (let i = 0; i < N - 1; i++) for (let j = 0; j < B - 1; j++) { const a = i * B + j, b = a + B; idx.push(a, b, a + 1, b, b + 1, a + 1); }
		const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 4)); tg.setIndex(idx);
		const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
		trail.frustumCulled = false; ctx.root.add(trail);
		const hist: THREE.Vector3[] = [];
		ctx.tick(() => {
			hist.unshift(g.position.clone().add(V(0, -0.005, 0)).addScaledVector(V(0, 0, -1).applyQuaternion(g.quaternion), 0.07));
			if (hist.length > N) hist.pop();
			for (let i = 0; i < N; i++) { const p = hist[Math.min(i, hist.length - 1)]; for (let j = 0; j < B; j++) pos.set([p.x, p.y + (j - B / 2) * 0.005, p.z], (i * B + j) * 3); }
			tg.attributes.position.needsUpdate = true;
		});
		speed = 0.75;
	}
	void T;
	const prev = V();
	let first = true;
	ctx.tick((s) => {
		const t = s.t * speed;
		const p = V(Math.cos(t) * 0.52, 1.18 + Math.sin(t * 2.3) * 0.07, Math.sin(t) * 0.4 + 0.08);
		g.position.copy(p);
		if (!first) { const d = p.clone().sub(prev); if (d.lengthSq() > 1e-10) g.lookAt(p.clone().add(d)); }
		prev.copy(p); first = false;
		body.position.y = Math.sin(s.t * 5) * bob * 0.3;
		body.rotation.z = Math.sin(s.t * 1.1) * 0.15;
		const k = blinkAt(s.t, id.length);
		eyes.forEach((e) => (e.scale.y = 1 - k * 0.9));
		flaps.forEach((f) => (f.o.rotation.z = f.s * (f.base + Math.sin(s.t * f.rate) * f.amp)));
		spin.forEach((r, i) => (r.rotation.y += s.dt * 40 * (i ? -1 : 1)));
	});
}
