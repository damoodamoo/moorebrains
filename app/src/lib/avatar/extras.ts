// Accessories: hats, glasses, face paint, neckwear, back items, pads and sidekick pets.
import * as THREE from 'three';
import { V, mesh, ellipsoid, canvasTex, noise, knit, clothMat, plastic, metal, glass, glow, Chain, type Ring, tube } from './kit.ts';
import { HEAD_C } from './body.ts';
import type { Ctx } from './parts.ts';
import { colourOf } from './catalog.ts';
import { buildHat } from './extras-hats.ts';
import { buildBack } from './extras-back.ts';
import { buildPet } from './extras-pets.ts';
import { pipe, frame, circlePts, heartShape, starShape, shapePts, shapeGeo } from './extras-util.ts';
import { surface, rivets, stitches, sparkles, lean } from './extras-detail.ts';

/** soft diagonal glare streaks for lenses (shared) */
let _glare: THREE.Texture | undefined;
const glare = () => _glare ??= canvasTex(128, 128, (x, W, H) => {
	x.clearRect(0, 0, W, H);
	for (const [o, w, a] of [[30, 22, 0.55], [62, 8, 0.4]] as const) { const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(W / 2, H / 2); x.rotate(-0.7); x.fillStyle = gr; x.fillRect(-W, o - H / 2 - w / 2, W * 2, w); x.restore(); }
});
/** speaker-grille dots */
let _grille: THREE.Texture | undefined;
const grille = () => _grille ??= canvasTex(128, 128, (x, W, H) => { x.fillStyle = '#cfd4dc'; x.fillRect(0, 0, W, H); x.fillStyle = '#2a2d34'; for (let y = 4; y < H; y += 8) for (let i = (y / 8) % 2 ? 4 : 0; i < W; i += 8) { x.beginPath(); x.arc(i, y, 2.2, 0, 7); x.fill(); } });

export function buildExtras(ctx: Ctx) { lean(ctx.root, () => build(ctx)); }
function build(ctx: Ctx) {
	const L = ctx.look;
	if (L.face) facePaint(ctx, L.face);
	if (L.hat) buildHat(ctx, L.hat);
	if (L.glasses) glasses(ctx, L.glasses);
	if (L.neck) neckwear(ctx, L.neck);
	if (L.back) buildBack(ctx, L.back);
	if (L.pads) pads(ctx, L.pads === 'pads-full');
	if (L.pet) buildPet(ctx, L.pet);
}

// ------------------------------------------------------------------ face paint
// The decal canvas is 512×256 over ~0.26×0.13 m centred just under the nose:
// cheeks ≈ (70|442, 150), nose ≈ (256, 118), eyes ≈ (134|378, 55), mouth ≈ (256, 215).
function facePaint(ctx: Ctx, id: string) {
	const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = rot - Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
	const heart = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.2, y, x - s * 0.6, y - s * 0.9, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.2, y, x, y + s * 0.9); g.fill(); };
	const blush = (g: CanvasRenderingContext2D, a = 0.35) => [80, 432].forEach((x) => { const gr = g.createRadialGradient(x, 152, 4, x, 152, 58); gr.addColorStop(0, `rgba(255,95,120,${a})`); gr.addColorStop(1, 'rgba(255,95,120,0)'); g.fillStyle = gr; g.fillRect(x - 60, 92, 120, 120); });
	ctx.rig.face.paint((g, W, H) => {
		void W; void H;
		switch (id) {
			case 'face-freckles': {
				const R = mulberry(7);
				for (let i = 0; i < 46; i++) {
					const side = i % 2 ? 1 : -1, x = 256 + side * (40 + R() * 130), y = 112 + R() * 46 - Math.abs(x - 256) * 0.05;
					g.fillStyle = `rgba(150,80,50,${0.35 + R() * 0.3})`; g.beginPath(); g.ellipse(x, y, 2.5 + R() * 2.5, 2 + R() * 2, R() * 3, 0, 7); g.fill();
				}
				for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(150,80,50,.4)'; g.beginPath(); g.arc(236 + i * 6, 104 + (i % 2) * 6, 2.4, 0, 7); g.fill(); }
				break;
			}
			case 'face-rosy': blush(g, 0.45); break;
			case 'face-hearts': blush(g, 0.2); g.fillStyle = '#ff4f8b'; heart(g, 84, 158, 30); heart(g, 428, 158, 30); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(78, 143, 4, 0, 7); g.arc(422, 143, 4, 0, 7); g.fill(); break;
			case 'face-stars': g.fillStyle = '#ffd23f'; star(g, 82, 150, 22, 0.2); star(g, 118, 176, 11, -0.3); g.fillStyle = '#7ef9ff'; star(g, 430, 150, 22, -0.2); star(g, 396, 178, 11, 0.3); g.fillStyle = '#ff7ab0'; star(g, 60, 120, 8); star(g, 452, 120, 8); break;
			case 'face-whiskers': {
				g.strokeStyle = 'rgba(40,30,30,.85)'; g.lineWidth = 5; g.lineCap = 'round';
				[-1, 1].forEach((s) => [-1, 0, 1].forEach((k) => { g.beginPath(); g.moveTo(256 + s * 60, 160 + k * 12); g.quadraticCurveTo(256 + s * 120, 156 + k * 18, 256 + s * 180, 150 + k * 26); g.stroke(); }));
				g.fillStyle = '#ff7aa0'; g.beginPath(); g.moveTo(240, 106); g.lineTo(272, 106); g.lineTo(256, 126); g.closePath(); g.fill();
				break;
			}
			case 'face-rainbow': {
				const cols = ['#ff4b4b', '#ff9a2b', '#ffe14d', '#4dd96b', '#3b8cff', '#a14dff'];
				[-1, 1].forEach((s) => cols.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(256 + s * 172, 192, 62 - i * 8, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }));
				g.fillStyle = '#fff'; [-1, 1].forEach((s) => { g.beginPath(); g.arc(256 + s * 120, 194, 12, 0, 7); g.arc(256 + s * 224, 194, 12, 0, 7); g.fill(); });
				break;
			}
			case 'face-glitter': {
				blush(g, 0.15);
				const R = mulberry(3);
				for (let i = 0; i < 260; i++) {
					const side = i % 2 ? 1 : -1, a = R() * Math.PI * 2, r = Math.sqrt(R()) * 62;
					const x = 256 + side * 175 + Math.cos(a) * r, y = 140 + Math.sin(a) * r * 0.75;
					g.fillStyle = ['#fff6b0', '#ffd0f0', '#b8f4ff', '#ffffff'][i % 4]; g.globalAlpha = 0.5 + R() * 0.5;
					if (i % 9 === 0) star(g, x, y, 6, R()); else g.fillRect(x, y, 2 + R() * 3, 2 + R() * 3);
				}
				g.globalAlpha = 1;
				break;
			}
		}
	});
}
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ glasses
function glasses(ctx: Ctx, id: string) {
	const g = new THREE.Group(); g.position.set(0, HEAD_C.y - 0.004, 0.19); ctx.rig.head.add(g);
	const EX = 0.06, LR = 0.058;
	let pts: THREE.Vector2[], frameM: THREE.Material, lensM: THREE.Material, fr = 0.0055;
	switch (id) {
		case 'glasses-shades': {
			const sh = new THREE.Shape(); const w = 0.062, h = 0.046, r = 0.02;
			sh.moveTo(-w + r, h); sh.lineTo(w - r, h); sh.quadraticCurveTo(w, h, w, h - r); sh.lineTo(w * 0.9, -h + r); sh.quadraticCurveTo(w * 0.85, -h, w * 0.55, -h); sh.lineTo(-w * 0.55, -h); sh.quadraticCurveTo(-w * 0.9, -h, -w * 0.95, -h + r); sh.lineTo(-w, h - r); sh.quadraticCurveTo(-w, h, -w + r, h);
			pts = shapePts(sh); frameM = surface(plastic('#18181d', 0.25), 'plastic'); lensM = new THREE.MeshPhysicalMaterial({ color: '#141822', roughness: 0.02, metalness: 0.4, clearcoat: 1, transparent: true, opacity: 0.88, iridescence: 0.5 }); fr = 0.008; break;
		}
		case 'glasses-heart': pts = shapePts(heartShape(0.064)).map((p) => p.clone().add(new THREE.Vector2(0, 0.012))); frameM = surface(plastic('#ff3d7f', 0.25), 'plastic'); lensM = glass('#ff8ab8', 0.45); fr = 0.007; break;
		case 'glasses-star': pts = shapePts(starShape(0.075, 0.042), 80); frameM = surface(plastic('#ffc83a', 0.25), 'plastic'); lensM = glass('#9fe8ff', 0.4); fr = 0.007; break;
		case 'glasses-goggles': pts = circlePts(LR + 0.004, 48); frameM = surface(metal('#c08a3a', 0.3), 'metal', 2); lensM = new THREE.MeshPhysicalMaterial({ color: '#7ad0ff', roughness: 0.02, metalness: 0.3, clearcoat: 1, transparent: true, opacity: 0.55, iridescence: 1 }); fr = 0.012; break;
		case 'glasses-visor': {
			const vg = new THREE.CylinderGeometry(0.205, 0.205, 0.075, 64, 1, true, -1.15, 2.3);
			const scan = canvasTex(256, 64, (x, W, H) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 4) { x.fillStyle = `rgba(120,250,255,${0.25 + (y % 8 ? 0.1 : 0.35)})`; x.fillRect(0, y, W, 2); } });
			const vm = new THREE.MeshPhysicalMaterial({ color: '#4ff2ff', emissive: '#2fd8ff', emissiveMap: scan, emissiveIntensity: 1.2, transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
			const v = mesh(vg, vm, ctx.rig.head, [0, HEAD_C.y - 0.002, HEAD_C.z], false); void v;
			[1, -1].forEach((s) => { const pod = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 24), metal('#cfd6e0', 0.25), ctx.rig.head, [s * 0.19, HEAD_C.y, HEAD_C.z + 0.08]); pod.rotation.z = Math.PI / 2; pod.rotation.y = s * 0.45; mesh(new THREE.SphereGeometry(0.008, 12, 8), glow('#4ff2ff', 2), pod, [0, s * 0.017, 0], false); });
			ctx.tick((s) => { vm.emissiveIntensity = 1 + Math.sin(s.t * 3) * 0.3; scan.offset.y = -s.t * 0.4; });
			return;
		}
		default: pts = circlePts(LR, 48); frameM = surface(metal('#c89a4a', 0.25), 'metal', 2); lensM = glass('#ffffff', 0.12);
	}
	[1, -1].forEach((s) => {
		const lens = new THREE.Group(); lens.position.set(s * EX, 0, -Math.abs(0) ); lens.rotation.y = s * 0.12; g.add(lens);
		mesh(frame(pts.map((p) => new THREE.Vector2(p.x * (id === 'glasses-heart' || id === 'glasses-star' ? 1 : 1), p.y)), fr), frameM, lens);
		const sh = new THREE.Shape(pts); const lg = shapeGeo(sh);
		const lm = mesh(lg, lensM, lens, [0, 0, 0.002], false); lm.renderOrder = 4;
		// glare streak on the lens
		const gm = mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ map: glare(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: id === 'glasses-shades' ? 0.9 : 0.6 }), lens, [0, 0, 0.0045], false); gm.renderOrder = 5;
		{ const uv = gm.geometry.attributes.uv as THREE.BufferAttribute, pp = gm.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 0.14 + 0.5, pp.getY(i) / 0.14 + 0.5); }
		if (id === 'glasses-goggles') {
			const cup = mesh(new THREE.CylinderGeometry(LR + 0.008, LR + 0.012, 0.03, 40, 1, true), surface(clothMat({ color: '#4a3020', side: THREE.DoubleSide, rough: 0.7 }), 'canvas', 0.3), lens, [0, 0, -0.016]); cup.rotation.x = Math.PI / 2;
			const rp = circlePts(LR + 0.004, 8).map((p) => V(p.x, p.y, fr + 0.001));
			rivets(lens, rp, V(0, 0, 1), metal('#e8d0a0', 0.25), 0.0035);
		}
		// hinge block where the arm meets the front, with a tiny screw
		const outerX = Math.max(...pts.map((p) => p.x)) * 0.98;
		const hinge = mesh(new THREE.BoxGeometry(0.012, 0.012, 0.014), frameM, lens, [s * outerX, 0.012, -0.004]); void hinge;
		rivets(lens, [V(s * outerX, 0.0185, -0.004)], V(0, 1, 0), metal('#d8dde6', 0.2), 0.0026, true);
		// temple arm back to the ear
		const outer = V(s * (EX + 0.062), 0.012, -0.004);
		mesh(pipe([outer, V(s * 0.155, 0.014, -0.06), V(s * 0.17, 0.01, -0.16), V(s * 0.165, -0.02, -0.2)], () => fr * 0.7), frameM, g);
	});
	if (id === 'glasses-goggles') {
		const sm = clothMat({ color: '#3a2a20' });
		const strap = mesh(new THREE.TorusGeometry(0.212, 0.013, 10, 80, Math.PI), sm, ctx.rig.head, [0, HEAD_C.y + 0.004, HEAD_C.z]); strap.rotation.x = -Math.PI / 2; strap.scale.y = 1.6;
		[1, -1].forEach((s) => mesh(pipe([V(s * 0.212, HEAD_C.y + 0.004, HEAD_C.z), V(s * 0.19, HEAD_C.y + 0.002, HEAD_C.z + 0.11), V(s * 0.13, HEAD_C.y - 0.002, 0.19)], () => 0.012, { rz: () => 0.005, up: V(0, 1, 0) }), sm, ctx.rig.head));
	}
	// bridge
	mesh(pipe([V(-0.016, 0.012, 0.004), V(0, 0.02, 0.01), V(0.016, 0.012, 0.004)], () => fr * 0.8), frameM, g);
	if (id === 'glasses-round') {
		// wire nose-pad arms with clear silicone pads
		const pm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.55, clearcoat: 1 });
		[1, -1].forEach((s) => {
			mesh(pipe([V(s * 0.018, 0.008, 0.003), V(s * 0.019, -0.004, -0.006), V(s * 0.016, -0.014, -0.01)], () => 0.0012), metal('#d8dde6', 0.2), g);
			const pd = mesh(ellipsoid(0.004, 0.008, 0.0018), pm, g, [s * 0.015, -0.016, -0.011], false); pd.rotation.set(0, s * 0.6, s * 0.2);
		});
	}
}

// ------------------------------------------------------------------ neckwear (chest-bone space; chest bone is at body y 0.665)
function neckwear(ctx: Ctx, id: string) {
	const ch = ctx.rig.chest, b = ctx.flags.bulkyTop ?? 0.012;
	const c = colourOf(ctx.look.topColour, '#3a7fd8');
	const acc = '#' + new THREE.Color(c).offsetHSL(0.5, 0.05, 0.05).getHexString();
	// a loop around the base of the neck, lower at the front
	const loop = (drop: number, r = 0.054, n = 48) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const fz = Math.cos(a); return V(Math.sin(a) * r * 1.15, 0.108 - Math.max(0, fz) ** 2 * drop, fz * r * 0.95 + 0.008 + Math.max(0, fz) * b); });
	switch (id) {
		case 'neck-bandana': {
			const tex = canvasTex(256, 256, (x, W, H) => { x.fillStyle = '#d0283a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 3; for (let i = 0; i < 18; i++) { const px = Math.random() * W, py = Math.random() * H; x.beginPath(); x.arc(px, py, 8, 0, 4.5); x.stroke(); x.beginPath(); x.arc(px + 4, py + 2, 2, 0, 7); x.fillStyle = '#fff'; x.fill(); } noise(x, W, H); }, [2, 2]);
			const m = surface(clothMat({ map: tex, side: THREE.DoubleSide }), 'canvas', 0.5);
			mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop(0.02), true), 64, 0.013, 10, true), m, ch);
			mesh(ellipsoid(0.014, 0.011, 0.01), m, ch, [0.0, 0.092, 0.06 + b]);
			mesh(pipe([V(0, 0.09, 0.055 + b), V(0, 0.06, 0.068 + b), V(0, 0.03, 0.07 + b)], (s) => 0.05 * (1 - s) + 0.004, { rz: () => 0.006, up: V(0, 0, 1) }), m, ch);
			break;
		}
		case 'neck-bowtie': {
			const g = new THREE.Group(); g.position.set(0, 0.094, 0.052 + b); ch.add(g);
			const m = surface(new THREE.MeshPhysicalMaterial({ color: '#d0283a', roughness: 0.35, sheen: 1, clearcoat: 0.4 }), 'canvas', 0.3);
			const satin = canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = `rgba(0,0,0,${i % 8 ? 0.08 : 0.18})`; x.fillRect(i, 0, 2, 64); } }, [6, 1]);
			m.map = satin;
			stitches(g, [V(-0.04, 0.0, 0.0105), V(-0.02, 0.0, 0.0105)], { color: '#8a1020', len: 0.003, gap: 0.003, r: 0.0006 });
			[1, -1].forEach((s) => { const rings: Ring[] = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return { p: V(s * t * 0.045, 0, 0), rx: 0.008 + Math.sin(t * Math.PI * 0.85) * 0.022, rz: 0.008 }; }); mesh(tube(rings, { radial: 20, up: V(0, 0, 1) }), m, g); });
			mesh(ellipsoid(0.011, 0.013, 0.01), m, g);
			break;
		}
		case 'neck-scarf': {
			const tex = canvasTex(128, 256, (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); x.fillStyle = '#f4f0e6'; for (let y = 0; y < H; y += 48) x.fillRect(0, y, W, 20); }, [1, 3]);
			const m = surface(clothMat({ map: tex, rough: 1, side: THREE.DoubleSide }), 'knit', 0.6);
			const wrap = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop(0.015, 0.058), true), 64, 0.024, 14, true), m, ch); void wrap;
			const ends: [THREE.Vector3, THREE.Vector3, number][] = [[V(0.03, 0.085, 0.07 + b), V(0.05, -1, 0.22), 0.26], [V(-0.01, 0.08, 0.075 + b), V(-0.08, -1, 0.3), 0.2]];
			for (const [root, dir0, len] of ends) {
				const dir = dir0.clone().normalize();
				const chn = new Chain({ anchor: ch, roots: [root], dirs: dir, length: len, segs: 5, stiffness: 0.03, damping: 0.08, radius: 0.012 });
				const rings: Ring[] = Array.from({ length: 16 }, (_, i) => ({ p: root.clone().addScaledVector(dir, (i / 15) * len), rx: 0.03, rz: 0.008 }));
				chn.skin(tube(rings, { radial: 16, up: V(0, 0, 1) }), m, (v) => [0, v.clone().sub(root).dot(dir) / len]);
				const tip = chn.cols[0].bones.at(-1)!;
				const yarn = surface(clothMat({ color: c, rough: 1 }), 'knit', 0.2);
				for (let k = -4; k <= 4; k++) { const fr = mesh(new THREE.CylinderGeometry(0.0022, 0.0016, 0.03 + (k % 2) * 0.006, 5), yarn, tip, [k * 0.0065, -0.014, (k % 2) * 0.002]); fr.rotation.z = k * 0.03; }
				ctx.sim.add(chn);
			}
			break;
		}
		case 'neck-headphones': {
			const shell = surface(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1 }), 'plastic');
			const pad = surface(new THREE.MeshPhysicalMaterial({ color: '#1e1e24', roughness: 0.6, sheen: 0.4 }), 'rubber', 0.5);
			mesh(pipe([V(0.08, 0.1, 0.01), V(0.06, 0.13, -0.05), V(0, 0.14, -0.07), V(-0.06, 0.13, -0.05), V(-0.08, 0.1, 0.01)], () => 0.009, { rz: () => 0.005 }), shell, ch);
			[1, -1].forEach((s) => {
				const cup = new THREE.Group(); cup.position.set(s * 0.07, 0.1, 0.035 + b * 0.5); cup.rotation.set(0.9, s * 0.9, 0); ch.add(cup);
				const cg = mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.024, 32), shell, cup); cg.rotation.x = Math.PI / 2;
				const cu = mesh(new THREE.TorusGeometry(0.028, 0.01, 12, 32), pad, cup, [0, 0, -0.012]); void cu;
				mesh(new THREE.CircleGeometry(0.022, 32), new THREE.MeshPhysicalMaterial({ map: grille(), metalness: 0.8, roughness: 0.35 }), cup, [0, 0, 0.0125]);
				const ring = mesh(new THREE.TorusGeometry(0.023, 0.0025, 8, 40), surface(metal('#d8dde6', 0.2), 'metal'), cup, [0, 0, 0.0125]); void ring;
				if (s > 0) mesh(pipe([V(0.06, 0.085, 0.03 + b * 0.5), V(0.05, 0.04, 0.06 + b), V(0.02, -0.02, 0.07 + b)], () => 0.0022), surface(new THREE.MeshPhysicalMaterial({ color: '#1e1e24', roughness: 0.5 }), 'rubber'), ch);
			});
			break;
		}
		case 'neck-chain': case 'neck-pearls': {
			const curve = new THREE.CatmullRomCurve3(loop(0.085, 0.058), true);
			const n = id === 'neck-chain' ? 70 : 40;
			const isPearl = id === 'neck-pearls';
			const geo = isPearl ? new THREE.SphereGeometry(0.009, 16, 12) : new THREE.TorusGeometry(0.006, 0.002, 6, 14);
			const mat = isPearl ? new THREE.MeshPhysicalMaterial({ color: '#fbf6ee', roughness: 0.15, sheen: 1, sheenColor: new THREE.Color('#ffe8f0'), iridescence: 1, iridescenceIOR: 1.5, clearcoat: 1 }) : metal('#f2c14e', 0.15);
			const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true;
			const m = new THREE.Object3D();
			for (let i = 0; i < n; i++) { const t = i / n; m.position.copy(curve.getPoint(t)); m.lookAt(curve.getPoint((t + 0.01) % 1)); if (!isPearl) m.rotateZ(i % 2 ? Math.PI / 2 : 0); m.rotateY(Math.PI / 2); m.updateMatrix(); im.setMatrixAt(i, m.matrix); }
			ch.add(im);
			const bottom = curve.getPoint(0);
			if (isPearl) mesh(new THREE.SphereGeometry(0.012, 20, 14), mat, ch, bottom.clone().add(V(0, -0.012, 0.004)));
			else mesh(shapeGeo(heartShape(0.016), 0.005, 0.002), metal('#f6c64a', 0.12), ch, bottom.clone().add(V(0, -0.016, 0.003)));
			break;
		}
		case 'neck-medal': {
			const ribbon = canvasTex(64, 256, (x, W, H) => { x.fillStyle = '#2050c8'; x.fillRect(0, 0, W, H); x.fillStyle = '#e0283a'; x.fillRect(W * 0.35, 0, W * 0.3, H); }, [1, 2]);
			const rm = clothMat({ map: ribbon, side: THREE.DoubleSide });
			[1, -1].forEach((s) => mesh(pipe([V(s * 0.05, 0.11, -0.01), V(s * 0.06, 0.09, 0.05 + b), V(s * 0.012, 0.025, 0.077 + b)], () => 0.011, { rz: () => 0.002, up: V(0, 0, 1) }), rm, ch));
			const med = new THREE.Group(); med.position.set(0, 0.01, 0.08 + b); ch.add(med);
			const gold = metal('#f2c14e', 0.18);
			surface(gold, 'metal', 2); rm.normalMap = knit();
			const disc = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.007, 40), gold, med); disc.rotation.x = Math.PI / 2;
			{ // engraved laurel ring
				const eng = canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#7a5a20'; x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; x.save(); x.translate(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); x.rotate(a + 0.6); x.beginPath(); x.ellipse(0, 0, 2.2, 5, 0, 0, 7); x.stroke(); x.restore(); } });
				mesh(new THREE.CircleGeometry(0.034, 40), new THREE.MeshPhysicalMaterial({ color: '#f2c14e', map: eng, metalness: 1, roughness: 0.25 }), med, [0, 0, 0.0036], false);
			}
			sparkles(ctx, med, [V(0.018, 0.018, 0.008), V(-0.02, -0.012, 0.008)], { size: 0.03 });
			mesh(new THREE.TorusGeometry(0.034, 0.004, 8, 40), gold, med);
			mesh(shapeGeo(starShape(0.022, 0.01), 0.004, 0.0015), metal('#ffe07a', 0.1), med, [0, 0, 0.003]);
			ctx.tick((s) => { med.rotation.z = Math.sin(s.t * 2.1) * 0.06; med.rotation.y = Math.sin(s.t * 1.3) * 0.15; });
			break;
		}
	}
	void acc; void glow;
}

// ------------------------------------------------------------------ pads
function pads(ctx: Ctx, full: boolean) {
	const c = colourOf(ctx.look.topColour, '#3a7fd8');
	const shell = surface(new THREE.MeshPhysicalMaterial({ color: '#202228', roughness: 0.3, clearcoat: 1 }), 'plastic');
	const trim = surface(plastic(c, 0.35), 'plastic');
	const strap = surface(clothMat({ color: '#2a2a30' }), 'canvas', 0.3);
	[0, 1].forEach((i) => {
		const sh = ctx.rig.shin[i];
		const p = new THREE.Group(); p.position.set(0, -0.012, 0.03); sh.add(p);
		mesh(ellipsoid(0.04, 0.05, 0.026), shell, p);
		mesh(ellipsoid(0.028, 0.034, 0.02), trim, p, [0, 0.0, 0.01]);
		// moulded ridges + rivets on the knee cap
		for (const y of [-0.016, 0, 0.016]) { const rg = mesh(new THREE.TorusGeometry(0.02, 0.0018, 6, 24, Math.PI), shell, p, [0, y, 0.029], false); rg.scale.set(1, 0.4, 1); }
		rivets(p, [V(0.03, 0.03, 0.012), V(-0.03, 0.03, 0.012), V(0.03, -0.035, 0.012), V(-0.03, -0.035, 0.012)], [V(0.6, 0.5, 1).normalize(), V(-0.6, 0.5, 1).normalize(), V(0.6, -0.5, 1).normalize(), V(-0.6, -0.5, 1).normalize()], metal('#d8dde6', 0.25), 0.0035);
		[0.035, -0.045].forEach((y) => { const t = mesh(new THREE.TorusGeometry(0.046, 0.007, 8, 32), strap, sh, [0, y, 0.004]); t.rotation.x = Math.PI / 2; t.scale.y = 0.9; });
		if (full) {
			const f = ctx.rig.fore[i];
			const e = new THREE.Group(); e.position.set(0, -0.004, -0.026); f.add(e);
			mesh(ellipsoid(0.028, 0.034, 0.02), shell, e); mesh(ellipsoid(0.019, 0.023, 0.014), trim, e, [0, 0, -0.008]);
			const t = mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 28), strap, f, [0, -0.02, 0]); t.rotation.x = Math.PI / 2;
			const w = mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.05, 24, 1, true), clothMat({ color: '#25252c', side: THREE.DoubleSide }), f, [0, -0.115, 0]); void w;
			const wt = mesh(new THREE.TorusGeometry(0.027, 0.005, 6, 24), trim, f, [0, -0.11, 0]); wt.rotation.x = Math.PI / 2;
		}
	});
}
