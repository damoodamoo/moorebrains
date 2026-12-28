// Back items: backpack, cape (cloth physics), guitar, wings (flapping) and a jetpack.
// Chest-bone space: the chest bone sits at body y 0.665; the upper back is at z ≈ −(0.06 + bulk).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V, mesh, ellipsoid, canvasTex, noise, weave, clothMat, plastic, metal, glow, Chain } from './kit.ts';
import type { Ctx } from './parts.ts';
import { colourOf } from './catalog.ts';
import { pipe, shapeGeo } from './extras-util.ts';
import { surface, stitches, rivets, featherTex, tex as T, gem, sparkles } from './extras-detail.ts';

/** rectangle outline (x,y) at depth z, for stitching around panels */
const rect = (w: number, h: number, z: number, r = 0.01) => { const pts: THREE.Vector3[] = []; const c = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]] as const; for (const [cx, cy, q] of c) for (let i = 0; i <= 4; i++) { const a = (q + i / 4) * Math.PI / 2; pts.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); } return pts; };

export function buildBack(ctx: Ctx, id: string) {
	const ch = ctx.rig.chest, b = ctx.flags.bulkyTop ?? 0.012;
	const top = colourOf(ctx.look.topColour, '#3a7fd8');
	const pal = '#' + new THREE.Color(top).offsetHSL(0.45, 0.1, 0.05).getHexString();
	const backZ = -(0.058 + b);
	switch (id) {
		case 'back-backpack': {
			const m = surface(clothMat({ color: pal, rough: 0.85 }), 'canvas', 0.5);
			const dark = surface(clothMat({ color: '#' + new THREE.Color(pal).multiplyScalar(0.6).getHexString() }), 'canvas', 0.4);
			const g = new THREE.Group(); g.position.set(0, 0.015, backZ - 0.04); ch.add(g);
			mesh(new RoundedBoxGeometry(0.16, 0.19, 0.075, 5, 0.032), m, g);
			mesh(new RoundedBoxGeometry(0.12, 0.08, 0.035, 4, 0.016), dark, g, [0, -0.04, -0.045]);
			mesh(pipe([V(-0.055, -0.003, -0.063), V(0, 0.004, -0.064), V(0.055, -0.003, -0.063)], () => 0.0025), metal('#d8dde6', 0.3), g);
			mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 20, Math.PI), dark, g, [0, 0.095, 0]);
			{ // stitching, zip teeth, pull tab, badge
				const thread = '#f4ecd8';
				stitches(g, rect(0.11, 0.072, -0.0632, 0.012), { color: thread, closed: true });
				stitches(g, rect(0.145, 0.175, -0.0378, 0.026), { color: thread, closed: true });
				const zt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0022, 0.0035, 0.002), metal('#c8ccd4', 0.35), 40), m4 = new THREE.Matrix4();
				for (let i = 0; i < 40; i++) { const u = i / 39, x = -0.055 + u * 0.11; m4.makeTranslation(x, 0.004 * (1 - (2 * u - 1) ** 2) - 0.003 + (i % 2) * 0.0018, -0.0645); zt.setMatrixAt(i, m4); }
				g.add(zt);
				const pull = new THREE.Group(); pull.position.set(0.045, -0.002, -0.066); g.add(pull);
				mesh(new THREE.BoxGeometry(0.006, 0.004, 0.003), metal('#c8ccd4', 0.3), pull);
				mesh(new RoundedBoxGeometry(0.009, 0.022, 0.003, 2, 0.0014), surface(plastic('#22232a', 0.5), 'rubber'), pull, [0, -0.013, -0.001]);
				ctx.tick((st) => { pull.rotation.x = Math.sin(st.t * 3.1) * 0.15; });
				const badge = canvasTex(128, 128, (x) => { x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#ff4f8b'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 20 : 44; x.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.fill(); x.strokeStyle = '#fff'; x.setLineDash([6, 5]); x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); });
				const bd = mesh(new THREE.CircleGeometry(0.022, 32), surface(clothMat({ map: badge }), 'canvas', 0.2), g, [-0.04, 0.05, -0.0385], false); bd.rotation.y = Math.PI;
			}
			// straps over the shoulders
			[1, -1].forEach((s) => mesh(pipe([V(s * 0.05, 0.1, backZ - 0.015), V(s * 0.065, 0.125, -0.02), V(s * 0.07, 0.1, 0.045 + b), V(s * 0.07, 0.03, 0.065 + b), V(s * 0.075, -0.04, 0.05 + b), V(s * 0.06, -0.07, backZ - 0.01)], () => 0.012, { rz: () => 0.004, up: V(0, 1, 0) }), dark, ch));
			[1, -1].forEach((s) => { const bk = mesh(new RoundedBoxGeometry(0.03, 0.014, 0.006, 2, 0.002), surface(plastic('#1d1d22', 0.5), 'plastic'), ch, [s * 0.071, 0.02, 0.068 + b]); bk.rotation.x = -0.15; });
			break;
		}
		case 'back-cape': {
			const tex = canvasTex(256, 512, (x, W, H) => {
				const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c4122e'); gr.addColorStop(1, '#8a0b20'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
				for (let i = 0; i < W; i += 3) { x.fillStyle = `rgba(0,0,0,${i % 6 ? 0.04 : 0.09})`; x.fillRect(i, 0, 1.5, H); } // satin twill
				x.fillStyle = '#f2c14e'; x.fillRect(0, H - 22, W, 22); x.fillRect(0, 0, 10, H); x.fillRect(W - 10, 0, 10, H);
				x.strokeStyle = '#fff3c0'; x.lineWidth = 2; x.setLineDash([7, 5]);
				x.beginPath(); x.moveTo(0, H - 28); x.lineTo(W, H - 28); x.moveTo(16, 0); x.lineTo(16, H - 28); x.moveTo(W - 16, 0); x.lineTo(W - 16, H - 28); x.stroke(); x.setLineDash([]);
				// embroidered star emblem
				x.save(); x.translate(W / 2, H * 0.38); x.fillStyle = '#f2c14e'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 22 : 52; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill();
				x.strokeStyle = 'rgba(120,70,0,.5)'; x.lineWidth = 1; for (let k = -50; k < 50; k += 3) { x.beginPath(); x.moveTo(k, -55); x.lineTo(k + 20, 55); x.stroke(); }
				x.strokeStyle = '#fff3c0'; x.lineWidth = 2; x.setLineDash([4, 3]); x.beginPath(); x.arc(0, 0, 64, 0, 7); x.stroke(); x.restore();
				noise(x, W, H, 0.04);
			});
			const m = surface(clothMat({ map: tex, rough: 0.6, sheen: 1, side: THREE.DoubleSide }), 'canvas', 0.35);
			const NC = 7, L = 0.6, SEG = 6;
			const roots: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
			for (let c = 0; c < NC; c++) { const u = c / (NC - 1) - 0.5; roots.push(V(u * 0.22, 0.1, backZ - 0.004 + Math.abs(u) * 0.025)); dirs.push(V(u * 0.95, -1, -0.3).normalize()); }
			const chn = new Chain({ anchor: ch, roots, dirs, length: L, segs: SEG, stiffness: 0.02, damping: 0.05, radius: 0.016 });
			const NU = (NC - 1) * 4, NV = SEG * 4;
			const pos: number[] = [], uv: number[] = [], idx: number[] = [], cs: [number, number][] = [];
			for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
				const cu = (i / NU) * (NC - 1), s = j / NV;
				const c0 = Math.floor(Math.min(cu, NC - 1.0001)), t = cu - c0;
				const p0 = roots[c0].clone().addScaledVector(dirs[c0], s * L), p1 = roots[c0 + 1].clone().addScaledVector(dirs[c0 + 1], s * L);
				const p = p0.lerp(p1, t);
				p.z -= Math.sin((i / NU) * Math.PI) * 0.015 * (1 - s); // slight rounding over the back
				pos.push(p.x, p.y, p.z); uv.push(i / NU, 1 - s); cs.push([cu, s]);
			}
			for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, c = a + NU + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); }
			const geo = new THREE.BufferGeometry();
			geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
			let k = 0;
			chn.skin(geo, m, () => cs[k++]);
			ctx.sim.add(chn);
			// collar & clasps
			mesh(pipe([V(-0.1, 0.105, backZ + 0.03), V(-0.06, 0.12, backZ - 0.005), V(0.06, 0.12, backZ - 0.005), V(0.1, 0.105, backZ + 0.03)], () => 0.01, { rz: () => 0.005 }), m, ch);
			[1, -1].forEach((s) => { const cl = mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 24), surface(metal('#f2c14e', 0.2), 'metal', 2), ch, [s * 0.075, 0.095, 0.045 + b]); void cl; gem(ch, '#e0203a', 0.009, V(s * 0.075, 0.095, 0.047 + b), 0.6).rotation.x = Math.PI / 2; });
			sparkles(ctx, ch, [V(0.08, 0.1, 0.06 + b), V(-0.07, 0.09, 0.06 + b)], { size: 0.03 });
			break;
		}
		case 'back-guitar': {
			const g = new THREE.Group(); g.position.set(0.0, -0.02, backZ - 0.03); g.rotation.set(0, Math.PI, -0.55); ch.add(g);
			const sh = new THREE.Shape();
			sh.moveTo(0, -0.16); sh.bezierCurveTo(0.12, -0.16, 0.13, -0.04, 0.07, 0.0); sh.bezierCurveTo(0.1, 0.05, 0.1, 0.12, 0, 0.12); sh.bezierCurveTo(-0.1, 0.12, -0.1, 0.05, -0.07, 0.0); sh.bezierCurveTo(-0.13, -0.04, -0.12, -0.16, 0, -0.16);
			const wood = canvasTex(256, 256, (x, W, H) => {
				const gr = x.createRadialGradient(W / 2, H * 0.6, 10, W / 2, H * 0.6, W * 0.7); gr.addColorStop(0, '#ffcf6a'); gr.addColorStop(0.7, '#e07a2a'); gr.addColorStop(1, '#5a2a10'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
				for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(110,50,10,${0.08 + Math.random() * 0.12})`; x.lineWidth = 0.8 + Math.random(); const x0 = Math.random() * W; x.beginPath(); x.moveTo(x0, 0); x.bezierCurveTo(x0 + 6, H * 0.3, x0 - 6, H * 0.7, x0 + 3, H); x.stroke(); }
				// rosette rings + sound hole
				for (const [r, c] of [[34, '#3a1a08'], [31, '#f4e0b0'], [28, '#3a1a08'], [25, '#c88a40']] as const) { x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H * 0.47, r, 0, 7); x.stroke(); }
				x.fillStyle = '#2a1408'; x.beginPath(); x.arc(W / 2, H * 0.47, 22, 0, 7); x.fill();
				// bridge
				x.fillStyle = '#3a1a08'; x.fillRect(W / 2 - 30, H * 0.72, 60, 12); x.fillStyle = '#f4ead8'; x.fillRect(W / 2 - 24, H * 0.72 + 2, 48, 2);
			});
			mesh(shapeGeo(sh, 0.04, 0.008), surface(new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.25, clearcoat: 1 }), 'wood', 0.6), g, [0, 0, -0.02]);
			mesh(new RoundedBoxGeometry(0.03, 0.26, 0.018, 3, 0.006), surface(new THREE.MeshPhysicalMaterial({ color: '#5a3418', roughness: 0.4 }), 'wood'), g, [0, 0.24, 0.02]);
			{ // frets, fret dots, tuning pegs
				const fm = surface(metal('#e0e4ea', 0.25), 'metal');
				for (let k = 0; k < 12; k++) mesh(new THREE.BoxGeometry(0.031, 0.0015, 0.002), fm, g, [0, 0.36 - k * 0.019 * (1 - k * 0.02), 0.0295], false);
				for (const y of [0.31, 0.27, 0.23]) mesh(new THREE.CircleGeometry(0.0025, 12), plastic('#f4ead8'), g, [0, y, 0.0292], false);
				for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const pg = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 8), fm, g, [sx * 0.03, 0.375 + k * 0.016, 0.02]); pg.rotation.z = Math.PI / 2; mesh(ellipsoid(0.004, 0.006, 0.002), plastic('#f4ead8'), g, [sx * 0.041, 0.375 + k * 0.016, 0.02]); }
			}
			mesh(new RoundedBoxGeometry(0.045, 0.06, 0.016, 3, 0.006), plastic('#1d1d22'), g, [0, 0.39, 0.02]);
			for (let k = -2; k <= 3; k++) mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.44, 4), metal('#e0e4ea', 0.2), g, [k * 0.004 - 0.002, 0.15, 0.03]);
			{ const strapTex = canvasTex(64, 256, (x, W, H) => { x.fillStyle = '#2a2a30'; x.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 24) { x.fillStyle = '#ff4f8b'; x.fillRect(0, y, W, 8); x.fillStyle = '#ffd84a'; x.fillRect(0, y + 8, W, 4); } }, [1, 4]);
			mesh(pipe([V(0.1, 0.11, backZ - 0.01), V(0.08, 0.13, 0.04 + b), V(0, 0.02, 0.075 + b), V(-0.09, -0.11, 0.06 + b), V(-0.11, -0.14, backZ - 0.02)], () => 0.009, { rz: () => 0.003 }), surface(clothMat({ map: strapTex }), 'canvas', 0.2), ch); }
			break;
		}
		case 'back-fairy': case 'back-butterfly': case 'back-angel': case 'back-dragon': wings(ctx, id, backZ); break;
		case 'back-jetpack': {
			const g = new THREE.Group(); g.position.set(0, 0.0, backZ - 0.045); ch.add(g);
			const red = surface(new THREE.MeshPhysicalMaterial({ color: '#e0383a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.2, metalness: 0.2 }), 'paint');
			const steel = surface(metal('#c8cfd8', 0.25), 'metal');
			mesh(new RoundedBoxGeometry(0.1, 0.14, 0.04, 4, 0.012), steel, g, [0, 0.0, 0.02]);
			{ // panel seams, rivets, a gauge and a hazard stripe on the back plate
				const seam = new THREE.MeshStandardMaterial({ color: '#30343a', roughness: 0.6 });
				for (const y of [-0.035, 0.035]) mesh(new THREE.BoxGeometry(0.084, 0.0012, 0.001), seam, g, [0, y, -0.0002], false);
				const rp: THREE.Vector3[] = []; for (const x of [-0.04, 0.04]) for (const y of [-0.06, -0.02, 0.02, 0.06]) rp.push(V(x, y, -0.0005));
				rivets(g, rp, V(0, 0, -1), steel, 0.0032);
				const gauge = canvasTex(64, 64, (x) => { x.fillStyle = '#f4f0e6'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 2; for (let k = 0; k <= 8; k++) { const a = Math.PI * 0.8 + (k / 8) * Math.PI * 1.4; x.beginPath(); x.moveTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); x.lineTo(32 + Math.cos(a) * 27, 32 + Math.sin(a) * 27); x.stroke(); } x.fillStyle = '#e0383a'; x.fillRect(48, 40, 10, 6); });
				const gd = mesh(new THREE.CircleGeometry(0.012, 24), new THREE.MeshPhysicalMaterial({ map: gauge, roughness: 0.3, clearcoat: 1 }), g, [0, 0.0, -0.0012], false); gd.rotation.y = Math.PI;
				mesh(new THREE.TorusGeometry(0.012, 0.0018, 6, 24), steel, g, [0, 0, -0.0012], false);
				const needle = mesh(new THREE.BoxGeometry(0.0012, 0.009, 0.0008), new THREE.MeshBasicMaterial({ color: '#d02020' }), g, [0, 0, -0.0022], false);
				needle.geometry.translate(0, 0.0045, 0);
				ctx.tick((st) => { needle.rotation.z = -0.5 + Math.sin(st.t * 2.3) * 0.25 + Math.random() * 0.05; });
				const hz = canvasTex(128, 32, (x, W, H) => { x.fillStyle = '#ffcf2a'; x.fillRect(0, 0, W, H); x.fillStyle = '#1d1d22'; for (let i = -H; i < W; i += 20) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + 10, H); x.lineTo(i + 10 + H, 0); x.lineTo(i + H, 0); x.fill(); } noise(x, W, H, 0.2, 300); });
				const hzm = mesh(new THREE.PlaneGeometry(0.07, 0.012), new THREE.MeshPhysicalMaterial({ map: hz, roughness: 0.5 }), g, [0, -0.05, -0.0008], false); hzm.rotation.y = Math.PI;
			}
			const flames: THREE.Mesh[] = [];
			const fm = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
			const fi = new THREE.MeshBasicMaterial({ color: '#fff0a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
			[1, -1].forEach((s) => {
				mesh(new THREE.CapsuleGeometry(0.036, 0.13, 8, 24), red, g, [s * 0.05, 0.01, -0.01]);
				for (const y of [0.04, -0.03]) mesh(new THREE.TorusGeometry(0.037, 0.005, 8, 32), steel, g, [s * 0.05, y, -0.01]).rotation.x = Math.PI / 2;
				{ const rp: THREE.Vector3[] = [], rn: THREE.Vector3[] = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; rn.push(V(Math.sin(a), 0, Math.cos(a))); rp.push(V(s * 0.05 + Math.sin(a) * 0.0415, 0.04, -0.01 + Math.cos(a) * 0.0415)); } rivets(g, rp, rn, steel, 0.0024); }
				mesh(new THREE.SphereGeometry(0.0368, 24, 12, 0, Math.PI * 2, 0, 0.5), steel, g, [s * 0.05, 0.075, -0.01]);
				const nz = surface(metal('#4a4f58', 0.4), 'metal'); nz.side = THREE.DoubleSide;
				const nzg = new THREE.CylinderGeometry(0.022, 0.032, 0.035, 32, 4, true);
				{ const np = nzg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < np.count; i++) { const a = Math.atan2(np.getX(i), np.getZ(i)), k = 1 + 0.04 * Math.cos(a * 16); np.setX(i, np.getX(i) * k); np.setZ(i, np.getZ(i) * k); } nzg.computeVertexNormals(); }
				mesh(nzg, nz, g, [s * 0.05, -0.095, -0.01]);
				const heat = new THREE.MeshStandardMaterial({ color: '#3a3030', emissive: '#ff5a1a', emissiveIntensity: 0.6, roughness: 0.6, side: THREE.DoubleSide });
				mesh(new THREE.CylinderGeometry(0.031, 0.032, 0.006, 32, 1, true), heat, g, [s * 0.05, -0.11, -0.01], false);
				const f = new THREE.Group(); f.position.set(s * 0.05, -0.115, -0.01); g.add(f);
				const o = mesh(new THREE.ConeGeometry(0.022, 0.12, 20, 1, true), fm, f, [0, -0.06, 0], false); o.rotation.x = Math.PI;
				const n = mesh(new THREE.ConeGeometry(0.012, 0.07, 16, 1, true), fi, f, [0, -0.035, 0], false); n.rotation.x = Math.PI;
				flames.push(f as unknown as THREE.Mesh);
			});
			[1, -1].forEach((s) => mesh(pipe([V(s * 0.05, 0.11, backZ - 0.01), V(s * 0.065, 0.125, -0.02), V(s * 0.07, 0.1, 0.045 + b), V(s * 0.07, 0.03, 0.065 + b), V(s * 0.075, -0.04, 0.05 + b), V(s * 0.06, -0.07, backZ - 0.01)], () => 0.011, { rz: () => 0.004, up: V(0, 1, 0) }), surface(clothMat({ color: '#2a2a30' }), 'canvas', 0.3), ch));
			const light = new THREE.PointLight('#ff9a3a', 0.6, 0.8); light.position.set(0, -0.18, -0.01); g.add(light);
			// sparks
			const N = 60, pp = new Float32Array(N * 3), life = new Float32Array(N), vel: THREE.Vector3[] = [];
			for (let i = 0; i < N; i++) { life[i] = Math.random(); vel.push(V()); }
			const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
			const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffc060', size: 0.012, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
			pts.frustumCulled = false; g.add(pts);
			ctx.tick((s) => {
				const boost = s.anim === 'cheer' || s.riding ? 1.6 : 1;
				flames.forEach((f, i) => f.scale.set(1, (0.7 + Math.random() * 0.5) * boost, 1 + (i ? 0 : 0)));
				light.intensity = (0.4 + Math.random() * 0.4) * boost;
				for (let i = 0; i < N; i++) {
					life[i] += s.dt * 1.8;
					if (life[i] > 1) { life[i] = 0; const sd = i % 2 ? 1 : -1; pp[i * 3] = sd * 0.05 + (Math.random() - 0.5) * 0.01; pp[i * 3 + 1] = -0.14; pp[i * 3 + 2] = -0.01; vel[i].set((Math.random() - 0.5) * 0.15, -0.5 - Math.random() * 0.4 * boost, (Math.random() - 0.5) * 0.15); }
					pp[i * 3] += vel[i].x * s.dt; pp[i * 3 + 1] += vel[i].y * s.dt; pp[i * 3 + 2] += vel[i].z * s.dt;
				}
				pg.attributes.position.needsUpdate = true;
			});
			break;
		}
	}
	void glow; void ellipsoid; void weave; void T;
}

function wingTexture(id: string) {
	return canvasTex(512, 512, (x, W, H) => {
		x.clearRect(0, 0, W, H);
		if (id === 'back-fairy') {
			const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(180,240,255,.55)'); gr.addColorStop(0.5, 'rgba(255,200,250,.45)'); gr.addColorStop(1, 'rgba(200,255,220,.55)');
			x.fillStyle = gr; x.fillRect(0, 0, W, H);
			x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3;
			for (let k = 0; k < 7; k++) {
				x.lineWidth = 3; x.beginPath(); x.moveTo(0, H * 0.5); x.bezierCurveTo(W * 0.3, H * (0.5 - 0.06 * (k - 3)), W * 0.6, H * (0.5 - 0.11 * (k - 3)), W, H * (0.5 - 0.14 * (k - 3))); x.stroke();
				// branching fine veins between main veins
				x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,255,255,.5)';
				for (let j = 1; j < 6; j++) { const u = j / 6, px = W * u, py = H * (0.5 - (0.06 + 0.08 * u) * (k - 3)); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 18, py - 14, px + 30, py - 30 * (k < 3 ? 1 : -1)); x.stroke(); }
				x.strokeStyle = 'rgba(255,255,255,.75)';
			}
			// glossy edge vein
			x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.6)'; x.strokeRect(2, 2, W - 4, H - 4);
			for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2.5, 0, 7); x.fill(); }
		} else if (id === 'back-butterfly') {
			const gr = x.createRadialGradient(0, H * 0.5, 20, 0, H * 0.5, W); gr.addColorStop(0, '#ffe14d'); gr.addColorStop(0.4, '#ff7a2a'); gr.addColorStop(0.75, '#d8285a'); gr.addColorStop(1, '#2a0a2a');
			x.fillStyle = gr; x.fillRect(0, 0, W, H);
			x.strokeStyle = '#1a0a1a'; x.lineWidth = 10;
			for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(0, H * 0.5); x.quadraticCurveTo(W * 0.5, H * (0.5 - 0.1 * (k - 2.5)), W, H * (0.5 - 0.2 * (k - 2.5))); x.stroke(); }
			// cross veins making cells
			x.lineWidth = 4; for (let k = 1; k < 4; k++) { x.beginPath(); x.arc(0, H * 0.5, W * (0.25 * k), -Math.PI / 2, Math.PI / 2); x.stroke(); }
			// soft scale-row shimmer
			for (let y = 0; y < H; y += 4) for (let i = (y / 4) % 2 ? 3 : 0; i < W; i += 6) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.07})`; x.fillRect(i, y, 3, 2); }
			x.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI - Math.PI / 2; x.beginPath(); x.arc(W * 0.5 + Math.cos(a) * W * 0.42, H * 0.5 + Math.sin(a) * H * 0.42, 9, 0, 7); x.fill(); }
			// eye spots
			for (const [cx, cy] of [[W * 0.62, H * 0.3], [W * 0.62, H * 0.7]]) for (const [r, c] of [[34, '#1a0a1a'], [26, '#3ad0ff'], [14, '#1a0a1a'], [5, '#ffffff']] as const) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
		} else {
			const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#5a2a9a'); gr.addColorStop(1, '#1fae8a');
			x.fillStyle = gr; x.fillRect(0, 0, W, H);
			// membrane veins radiating from the arm bones, with capillaries
			for (let k = 0; k < 9; k++) { const a = -0.9 + k * 0.22; x.strokeStyle = 'rgba(20,0,40,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, H * 0.5); let px = 0, py = H * 0.5; for (let j = 0; j < 8; j++) { px += W / 8; py += Math.sin(a) * H / 9 + (Math.random() - 0.5) * 18; x.lineTo(px, py); if (j > 1) { x.save(); x.lineWidth = 1; x.strokeStyle = 'rgba(20,0,40,.2)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14, py + (Math.random() - 0.5) * 30); x.stroke(); x.restore(); } } x.stroke(); }
			// thin translucent glow at the edges
			const eg = x.createRadialGradient(0, H / 2, W * 0.3, 0, H / 2, W); eg.addColorStop(0, 'rgba(255,255,255,0)'); eg.addColorStop(1, 'rgba(255,220,255,.25)'); x.fillStyle = eg; x.fillRect(0, 0, W, H);
		}
	});
}

function wings(ctx: Ctx, id: string, backZ: number) {
	const ch = ctx.rig.chest;
	const root = new THREE.Group(); root.position.set(0, 0.05, backZ - 0.03); root.scale.setScalar(id === 'back-fairy' || id === 'back-butterfly' ? 1.35 : 1.15); ch.add(root);
	const pivots: THREE.Group[] = [];
	const rate = id === 'back-fairy' ? 9 : id === 'back-butterfly' ? 3.2 : 1.8;
	const amp = id === 'back-fairy' ? 0.25 : id === 'back-butterfly' ? 0.45 : 0.35;
	[1, -1].forEach((s) => {
		const pv = new THREE.Group(); pv.position.x = s * 0.02; pv.scale.x = s; root.add(pv); pivots.push(pv);
		if (id === 'back-angel') {
			const fm = clothMat({ color: '#fffaf2', sheen: 1, rough: 0.8 });
			const card = new THREE.MeshPhysicalMaterial({ color: '#fffaf4', map: featherTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#fff4e0') });
			const fg = new THREE.Group(); pv.add(fg);
			for (let row = 0; row < 4; row++) for (let k = 0; k < 11 - row * 2; k++) {
				const t = k / (10 - row * 2), len = (0.21 - row * 0.045) * (0.6 + 0.4 * Math.sin(t * Math.PI * 0.9 + 0.3)), w = 0.05 - row * 0.006;
				const geo = new THREE.PlaneGeometry(w, len, 2, 6); geo.translate(0, -len / 2, 0);
				const gp = geo.attributes.position as THREE.BufferAttribute; // curl the feather a little
				for (let i = 0; i < gp.count; i++) { const yy = gp.getY(i) / -len, xx = gp.getX(i) / w; gp.setZ(i, -yy * yy * 0.02 + Math.abs(xx) * 0.008); }
				geo.computeVertexNormals();
				const f = mesh(geo, card, fg, [0.03 + t * (0.32 - row * 0.06), 0.13 * Math.sin(t * Math.PI * 0.8) - row * 0.014 + 0.02, -row * 0.005 + 0.002 * (k % 2)]);
				f.rotation.z = -0.15 - t * 0.7 + (k % 2 ? 0.03 : -0.03); f.rotation.x = 0.1;
				f.renderOrder = 3;
			}
			mesh(pipe([0, 0.33, 0.66, 1].map((t) => V(0.03 + t * 0.32, 0.13 * Math.sin(t * Math.PI * 0.8) + 0.02, 0.002)), (u) => 0.02 * (1 - u * 0.5)), fm, fg);
			return;
		}
		const mat = new THREE.MeshPhysicalMaterial({
			map: wingTexture(id), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.25,
			iridescence: id === 'back-fairy' ? 1 : 0.3, iridescenceIOR: 1.35, opacity: id === 'back-dragon' ? 0.97 : id === 'back-butterfly' ? 0.97 : 0.85,
			emissive: id === 'back-fairy' ? '#b8e8ff' : '#000000', emissiveIntensity: 0.25, sheen: id === 'back-dragon' ? 0 : 1
		});
		if (id === 'back-butterfly' || id === 'back-dragon') surface(mat, 'scales', id === 'back-dragon' ? 0.6 : 1);
		const add = (shape: THREE.Shape, rot = 0) => { const m = mesh(shapeGeo(shape), mat, pv, undefined, true); m.rotation.y = rot; m.renderOrder = 3; return m; };
		if (id === 'back-dragon') {
			const sh = new THREE.Shape();
			const tips = [V(0.36, 0.2), V(0.33, 0.04), V(0.27, -0.07), V(0.16, -0.12)];
			sh.moveTo(0, 0.02); sh.quadraticCurveTo(0.15, 0.22, tips[0].x, tips[0].y);
			for (let i = 1; i < tips.length; i++) sh.quadraticCurveTo((tips[i - 1].x + tips[i].x) / 2 - 0.04, (tips[i - 1].y + tips[i].y) / 2 - 0.0, tips[i].x, tips[i].y);
			sh.quadraticCurveTo(0.06, -0.06, 0, -0.03); sh.lineTo(0, 0.02);
			add(sh);
			const bone = surface(clothMat({ color: '#3a1a5a', rough: 0.6 }), 'scales', 0.3);
			tips.forEach((tp) => mesh(pipe([V(0.01, 0.0, 0.002), V(tp.x * 0.5, tp.y * 0.5 + 0.06, 0.004), V(tp.x, tp.y, 0.002)], (u) => 0.008 * (1 - u * 0.7)), bone, pv));
			const claw = mesh(new THREE.ConeGeometry(0.008, 0.03, 10), plastic('#f4ead8', 0.4), pv, [tips[0].x, tips[0].y + 0.015, 0]); claw.rotation.z = -0.4;
		} else {
			// upper + lower panels
			const up = new THREE.Shape(); up.moveTo(0, 0.0); up.bezierCurveTo(0.05, 0.22, 0.3, 0.3, 0.32, 0.18); up.bezierCurveTo(0.33, 0.08, 0.15, 0.02, 0, 0.0);
			const lo = new THREE.Shape(); lo.moveTo(0, -0.01); lo.bezierCurveTo(0.12, -0.02, 0.24, -0.1, 0.2, -0.17); lo.bezierCurveTo(0.15, -0.22, 0.04, -0.12, 0, -0.01);
			const k = id === 'back-butterfly' ? 1.05 : 0.95;
			add(up).scale.setScalar(k); add(lo).scale.setScalar(k);
		}
	});
	ctx.tick((s) => {
		const fast = s.anim === 'cheer' || s.anim === 'dance' || s.riding ? 1.6 : 1;
		const a = 0.45 + Math.sin(s.t * rate * fast) * amp;
		pivots.forEach((p, i) => { const sd = i ? -1 : 1; p.rotation.y = sd * a; p.rotation.z = sd * 0.08; });
	});
}
