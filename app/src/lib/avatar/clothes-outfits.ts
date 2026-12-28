// Costumes: replace top + bottom (and usually shoes). Main colour follows topColour so kids can recolour them.
import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { V, tube, mesh, metal, plastic, glow, shade, mix, knit, clothMat, ellipsoid, canvasTex, Chain } from './kit.ts';
import { headSurface } from './body.ts';
import { shape, openTube, band, patch, path, smoothPath, skirt, dangle, PRINT, UP, starPath, type G } from './clothes-kit.ts';
import { fabric, shirt, trousers, tutu, heroAccent } from './clothes.ts';
import { detailed as D, grained, button, rivet, stitchLine, placeOn } from './clothes-detail.ts';
import { onTorso, torsoBone } from './clothes-kit.ts';

/** returns a forced shoe style id, or null to keep the chosen shoes */
export function buildOutfit(g: G, id: string, c: string, b: string): string | null {
	const ctx = g.ctx;
	const rig = ctx.rig;
	const gold = grained(metal('#f2c14e', 0.25), 'brushed', 0.5);
	switch (id) {
		case 'outfit-ballerina': {
			const main = c === '#3a7fd8' ? '#f7a8c8' : c;
			trousers(g, fabric('#f7d3df', null, { rough: 0.5, sheen: 0.9, grain: false }), { grow: 0.003, grain: 'jersey', strength: 0.4 }); // tights
			// leotard: fitted with thin straps
			const t = g.torso(0.006, 0.43, 0.725);
			const lmat = new THREE.MeshPhysicalMaterial({ color: main, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.2 });
			g.add(openTube(t, g.torso(0, 0.43, 0.725).at(-1)!.rx + 0.002), D(lmat, 'torso', 'satin', 0.6));
			g.add(tube(g.torso(0.006, 0.425, 0.44), { radial: 30, capEnd: false, up: UP }), D(lmat, 'pelvis', 'satin', 0.5));
			[1, -1].forEach((s) => g.add(tube(path(smoothPath([V(s * 0.045, 0.72, 0.06), V(s * 0.058, 0.775, 0.02), V(s * 0.058, 0.77, -0.03), V(s * 0.045, 0.72, -0.058)], 14), 0.0035, [[g.ix.chest, 1]]), { radial: 8, up: V(0, 1, 0) }), lmat));
			tutu(g, main, { y: 0.54, layers: 4 });
			// ribbons crossing up the shins
			const rib = grained(new THREE.MeshPhysicalMaterial({ color: '#f7b8cf', roughness: 0.3, sheen: 1 }), 'satin', 0.6);
			[0, 1].forEach((i) => {
				const s = i ? -1 : 1, pts: THREE.Vector3[] = [];
				for (let k = 0; k <= 20; k++) { const u = k / 20, a = u * Math.PI * 4; pts.push(V(s * 0.064 + Math.sin(a) * 0.034, 0.07 + u * 0.09, -0.005 + Math.cos(a) * 0.034)); }
				g.add(tube(path(pts, 0.003, [[g.ix['foot' + (i ? 'R' : 'L')], 1]]), { radial: 6, up: V(0, 1, 0) }), rib);
			});
			ctx.flags.bulkyTop = 0.006;
			return 'force-ballet';
		}
		case 'outfit-princess': {
			const main = c === '#3a7fd8' ? '#f07ab5' : c;
			const silk = new THREE.MeshPhysicalMaterial({ color: main, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color(mix(main, '#ffffff', 0.7)), clearcoat: 0.25, side: THREE.DoubleSide });
			const t = g.torso(0.01, 0.5, 0.745);
			g.add(openTube(t, g.torso(0, 0.5, 0.745).at(-1)!.rx + 0.002), D(silk, 'torso', 'satin', 0.7));
			g.add(band(g.torso(0.012, 0.735, 0.75), 0.002, 0.08), gold); // neckline trim
			// puff sleeves
			[0, 1].forEach((i) => {
				const skin = g.arm(i, 0, 0.3);
				g.add(openTube(shape(g.arm(i, 0.01, 0.3), (u) => 0.03 * Math.sin(Math.min(1, u * 1.1) * Math.PI)), skin.at(-1)!.rx + 0.002), D(silk, 'drape', 'satin', 1.2));
			});
			// bodice lacing
			g.add(patch(g.torso(0.012, 0.53, 0.72), -0.3, 0.3, 0.001, { cols: 6 }), fabric(mix(main, '#ffffff', 0.5), null, { grain: 'satin' }));
			// criss-cross gold lacing and pearl buttons up the bodice
			{
				const lp = (y: number, a: number) => onTorso(g, 0.0135, y, a, 0.0006).p;
				const pts: THREE.Vector3[] = [];
				for (let k = 0; k <= 6; k++) pts.push(lp(0.54 + k * 0.028, k % 2 ? 0.24 : -0.24));
				stitchLine(rig.chest, pts.slice(3), '#f2c14e', 0.0014, 0);
				stitchLine(rig.spine, pts.slice(0, 4), '#f2c14e', 0.0014, 0);
				const pearl = new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.2, clearcoat: 1, iridescence: 0.6 });
				for (let k = 0; k < 5; k++) { const y = 0.55 + k * 0.04, q = onTorso(g, 0.013, y, 0, 0.002); placeOn(torsoBone(g, y), mesh(new THREE.SphereGeometry(0.0032, 12, 8), pearl), q.p, q.n); }
			}
			// full gown + sheer sparkly overskirt (cloth)
			trousers(g, fabric(shade(main, 0.7), null, { grain: false }), { to: 0.1, grow: 0.006, grain: 'satin' });
			skirt(g, { y: 0.555, rx: 0.095, rz: 0.08, len: 0.5, flare: 0.62, folds: 9, foldAmp: 0.02, mat: D(silk, 'drape', 'satin'), cols: 18, segs: 6, stiffness: 0.05 });
			const sheer = D(new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: PRINT.sparkle(mix(main, '#ffffff', 0.6)), transparent: true, opacity: 0.45, roughness: 0.3, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false }), 'drape', 'tulle', 0.8);
			skirt(g, { y: 0.56, rx: 0.1, rz: 0.085, len: 0.36, flare: 0.75, folds: 6, foldAmp: 0.03, mat: sheer, cols: 14, segs: 5, stiffness: 0.05 }).mesh.renderOrder = 3;
			g.add(band(g.torso(0.016, 0.54, 0.566), 0.002, 0.07), gold);
			ctx.flags.longSkirt = true; ctx.flags.bulkyTop = 0.01;
			return 'force-slipper';
		}
		case 'outfit-pirate': {
			const k = { grow: 0.014, sleeve: 0.92, map: PRINT.stripes('#f4f1ea', c === '#3a7fd8' ? '#c93a3a' : c, 8), colour: '#fff', puff: 0.02, grain: 'canvas' as const };
			shirt(g, k);
			// open black vest: two front panels + a back
			const vest = fabric('#2e2824', null, { rough: 0.6, grain: 'leather', strength: 1 });
			const vt = g.torso(0.026, 0.49, 0.76);
			g.add(patch(vt, 0.32, 2.0, 0, { cols: 12 }), vest);
			g.add(patch(vt, -2.0, -0.32, 0, { cols: 12 }), vest);
			g.add(patch(vt, 1.9, Math.PI * 2 - 1.9, 0, { cols: 12 }), vest);
			// red sash with a dangling tail
			const sash = fabric('#c9302c', null, { rough: 0.7, grain: 'satin' });
			g.add(band(g.torso(0.03, 0.52, 0.565), 0.004, 0.07), sash);
			dangle(g, rig.hips, V(0.07, 0.535, 0.06), { len: 0.14, r: 0.014, mat: sash, segs: 4, flat: 0.25, stiffness: 0.03 });
			// breeches to below the knee
			trousers(g, fabric('#3a3330', null, { rough: 0.9, grain: false }), { to: 0.7, grow: 0.014, flare: 0.012, grain: 'cord' });
			// a big gold buckle belt
			g.add(band(g.torso(0.034, 0.495, 0.515), 0.003, 0.07), fabric('#1d1a18', null, { rough: 0.5, grain: 'leather', strength: 1 }));
			const buckle = g.on(rig.hips, mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 4), gold), V(0, 0.505, 0.108)) as THREE.Mesh;
			buckle.rotation.z = Math.PI / 4; buckle.scale.set(1.2, 1, 0.6);
			mesh(new THREE.BoxGeometry(0.003, 0.02, 0.003), gold, buckle).rotation.z = -Math.PI / 4;
			// brass buttons down each vest edge
			[1, -1].forEach((s) => { for (const y of [0.55, 0.6, 0.65, 0.7]) { const q = onTorso(g, 0.026, y, s * 0.38, 0.002); placeOn(torsoBone(g, y), button(0.0045, grained(metal('#c9a040', 0.3), 'brushed', 0.5), '#8a6a2a'), q.p, q.n); } });
			ctx.flags.bulkyTop = 0.03;
			return 'force-pirate';
		}
		case 'outfit-wizard': {
			const main = c === '#3a7fd8' ? '#4b3a9a' : c;
			const robeBase = clothMat({ color: '#fff', map: PRINT.stars(main), rough: 0.8, side: THREE.DoubleSide, sheen: 1 });
			const robe = D(robeBase, 'drape', 'suede', 0.9), sleeveM = D(robeBase, 'sleeveLong', 'suede', 0.9);
			const t = shirt(g, { grow: 0.02, sleeve: 0, map: PRINT.stars(main), colour: main, hem: 0.5, grain: 'suede' });
			void t;
			// bell sleeves
			[0, 1].forEach((i) => {
				const r = shape(g.arm(i, 0.02, 0.98), (u) => 0.05 * u * u * u + 0.01 * u);
				g.add(tube(r, { radial: 28, open: true, up: UP }), sleeveM);
				g.add(band(shape(g.arm(i, 0.02, 0.98, 0.9), (u) => 0.044 + 0.008 * u), 0.003, 0.04), gold);
			});
			trousers(g, fabric(shade(main, 0.5), null, { grain: false }), { to: 0.2, grow: 0.006, grain: 'suede' });
			skirt(g, { y: 0.56, rx: 0.1, rz: 0.084, len: 0.47, flare: 0.36, folds: 7, foldAmp: 0.018, mat: robe, cols: 16, segs: 6, stiffness: 0.05 });
			// rope belt with tassels
			const rope = fabric('#e0b040', null, { knit: true, grain: 'cord', strength: 1.2 });
			g.add(band(g.torso(0.03, 0.545, 0.565), 0.003, 0.07), rope);
			[1, -1].forEach((s) => dangle(g, rig.hips, V(s * 0.03, 0.548, 0.098), { len: 0.12, r: (u) => (u > 0.8 ? 0.01 * (1 - (u - 0.8) * 2) + 0.003 : 0.004), mat: rope, segs: 4 }));
			// collar
			g.add(band(shape(g.torso(0.02, 0.76, 0.785), (u) => 0.012 + u * 0.01), 0.003, 0.03), fabric(shade(main, 0.6), null, { grain: 'suede' }));
			ctx.flags.longSkirt = true; ctx.flags.bulkyTop = 0.02;
			return null;
		}
		case 'outfit-astronaut': {
			const suitBase = clothMat({ color: '#f2f2f4', rough: 0.75, normalMap: knit() });
			const suit = D(suitBase, 'torso', 'canvas'), suitArm = D(suitBase, 'sleeveLong', 'canvas'), suitLeg = D(suitBase, 'leg', 'canvas'), suitPel = D(suitBase, 'pelvis', 'canvas');
			const t = g.torso(0.03, 0.43, 0.775);
			g.add(tube([...t, { ...t.at(-1)!, p: t.at(-1)!.p.clone().add(V(0, 0.01, 0)), rx: 0.04, rz: 0.04 }], { radial: 36, capEnd: false, up: UP }), suit);
			const rib = (u: number, at: number) => 0.007 * Math.exp(-((u - at) ** 2) / 0.0012);
			[0, 1].forEach((i) => {
				const skin = g.arm(i, 0, 0.98);
				g.add(openTube(shape(g.arm(i, 0.024, 0.98), (u) => rib(u, 0.5) + rib(u, 0.45) + rib(u, 0.55)), skin.at(-1)!.rx + 0.002), suitArm);
				g.add(band(g.arm(i, 0.03, 1, 0.88), 0.004, skin.at(-1)!.rx + 0.003), plastic('#e86a2a', 0.4));
				const sk = g.leg(i, 0, 1);
				g.add(openTube(shape(g.leg(i, 0.028, 1), (u) => rib(u, 0.5) + rib(u, 0.45) + rib(u, 0.55)), sk.at(-1)!.rx + 0.002), suitLeg);
			});
			g.add(tube(g.torso(0.03, 0.42, 0.45), { radial: 30, capEnd: false, up: UP }), suitPel);
			g.add(band(g.torso(0.034, 0.52, 0.55), 0.004, 0.08), plastic('#3a7fd8', 0.4));
			// neck ring for a helmet
			const ring = mesh(new THREE.TorusGeometry(0.05, 0.009, 10, 32), grained(metal('#c8ccd2', 0.3), 'brushed', 0.6)); ring.rotation.x = Math.PI / 2;
			g.on(rig.chest, ring, V(0, 0.79, -0.002));
			// chest control box + mission patch
			const box = mesh(new THREE.BoxGeometry(0.075, 0.05, 0.022), plastic('#d7dae0', 0.4));
			g.on(rig.chest, box, V(0, 0.665, 0.1));
			['#ff4a4a', '#ffd23a', '#3ad8ff'].forEach((col, k) => {
				const btn = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 14), glow(col, 1.4), box, [-0.022 + k * 0.022, 0.006, 0.012]); btn.rotation.x = Math.PI / 2;
				ctx.tick((s) => { (btn.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + (Math.sin(s.t * 3 + k * 2) > 0 ? 1.4 : 0); });
			});
			mesh(new THREE.BoxGeometry(0.05, 0.008, 0.004), glow('#7dff4f', 1), box, [0, -0.013, 0.012]);
			const pt = PRINT.emblem((x, w, h) => {
				x.fillStyle = '#25305e'; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 6, 0, 7); x.fill();
				x.strokeStyle = '#e86a2a'; x.lineWidth = 10; x.beginPath(); x.ellipse(w / 2, h / 2, 90, 30, -0.4, 0, 7); x.stroke();
				x.fillStyle = '#fff'; starPath(x, w / 2, h / 2, 40); x.fill();
				for (let k = 0; k < 20; k++) x.fillRect(Math.random() * w, Math.random() * h, 3, 3);
			});
			const pm = new THREE.MeshPhysicalMaterial({ map: pt, transparent: true, alphaTest: 0.5, roughness: 0.6 });
			g.add(patch(g.torso(0.032, 0.7, 0.745), 0.55, 1.1, 0.002, { cols: 8 }), pm);
			ctx.flags.bulkyTop = 0.03;
			return 'force-moon';
		}
		case 'outfit-knight': {
			const steel = grained(metal('#c8ccd2', 0.28), 'brushed', 1), dark = grained(metal('#8d9299', 0.4), 'brushed', 1);
			const mail = new THREE.MeshPhysicalMaterial({ color: '#8f949b', metalness: 0.8, roughness: 0.5 });
			// chainmail sleeves & legs
			shirt(g, { grow: 0.012, sleeve: 0.92, map: null, colour: '#8f949b', hem: 0.45, grain: 'mesh' });
			trousers(g, mail, { grow: 0.01, grain: 'mesh', strength: 1.4 });
			// breastplate
			const bp = shape(g.torso(0.032, 0.5, 0.765), (u) => 0.006 * Math.sin(u * Math.PI));
			g.add(tube([{ ...bp[0], rx: bp[0].rx - 0.01, rz: (bp[0].rz ?? 0) - 0.01 }, ...bp, { ...bp.at(-1)!, p: bp.at(-1)!.p.clone().add(V(0, 0.006, 0)), rx: 0.04, rz: 0.04 }], { radial: 40, open: true, up: UP }), steel);
			g.add(band(g.torso(0.036, 0.5, 0.515), 0.002, 0.08), gold);
			// rivets round the breastplate's lower rim and up the centre ridge
			for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, q = onTorso(g, 0.039, 0.522, a, 0.001); placeOn(rig.hips, rivet(0.0028, '#d9dde2'), q.p, q.n); }
			// tabard with an emblem
			const em = canvasTex(256, 512, (x, w, h) => {
				x.fillStyle = c; x.fillRect(0, 0, w, h);
				x.strokeStyle = '#f2c14e'; x.lineWidth = 14; x.strokeRect(8, 8, w - 16, h - 16);
				x.fillStyle = '#f2c14e'; x.beginPath(); x.moveTo(w / 2, h * 0.28); x.lineTo(w * 0.78, h * 0.36); x.lineTo(w * 0.72, h * 0.62); x.lineTo(w / 2, h * 0.74); x.lineTo(w * 0.28, h * 0.62); x.lineTo(w * 0.22, h * 0.36); x.closePath(); x.fill();
				x.fillStyle = c; starPath(x, w / 2, h * 0.5, 50); x.fill();
			});
			g.add(patch(g.torso(0.04, 0.53, 0.74), -0.55, 0.55, 0.001, { cols: 10 }), grained(clothMat({ map: em, rough: 0.8 }), 'canvas', 1));
			skirt(g, { y: 0.53, rx: 0.12, rz: 0.1, len: 0.11, flare: 0.28, folds: 5, foldAmp: 0.004, mat: D(clothMat({ color: c, rough: 0.8, side: THREE.DoubleSide }), 'drape', 'canvas'), cols: 12, segs: 3, stiffness: 0.08 });
			// pauldrons, vambraces, greaves
			[0, 1].forEach((i) => {
				const s = i ? -1 : 1;
				for (let k = 0; k < 2; k++) {
					const pd = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), steel);
					pd.scale.set(0.05 - k * 0.006, 0.035, 0.048 - k * 0.006);
					g.on(rig.arm[i], pd, V(s * (0.112 + k * 0.012), 0.762 - k * 0.022, -0.004)).rotation.z = -s * (0.5 + k * 0.2);
					if (k === 1) for (const a of [-0.9, 0, 0.9]) { const r = rivet(0.13, '#d9dde2'); r.position.set(Math.sin(a) * 0.98, 0.12, Math.cos(a) * 0.98); r.lookAt(r.position.clone().multiplyScalar(2)); r.scale.set(0.5, 0.7, 0.5); pd.add(r); }
				}
				const sk = g.arm(i, 0, 0.95, 0.58);
				g.add(openTube(shape(g.arm(i, 0.016, 0.95, 0.58), (u) => 0.006 * u), sk.at(-1)!.rx + 0.002, sk[0].rx + 0.004), steel);
				const lg = g.leg(i, 0, 0.97, 0.56);
				g.add(openTube(shape(g.leg(i, 0.016, 0.97, 0.56), (u) => 0.004 * Math.sin(u * Math.PI)), lg.at(-1)!.rx + 0.002, lg[0].rx + 0.006), steel);
				const knee = mesh(new THREE.SphereGeometry(1, 20, 12), dark); knee.scale.set(0.034, 0.03, 0.02);
				g.on(rig.shin[i], knee, V(s * 0.062, 0.26, 0.045));
			});
			ctx.flags.bulkyTop = 0.036;
			return 'force-knight';
		}
		case 'outfit-hero': {
			const main = c, accent = heroAccent(b);
			const suitBase = new THREE.MeshPhysicalMaterial({ color: main, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color(mix(main, '#ffffff', 0.5)), clearcoat: 0.3 });
			const suit = D(suitBase, 'torso', 'jersey', 0.5), suitArm = D(suitBase, 'sleeveLong', 'jersey', 0.5);
			const t = g.torso(0.006, 0.44, 0.775);
			g.add(tube([...t, { ...t.at(-1)!, p: t.at(-1)!.p.clone().add(V(0, 0.012, 0)), rx: 0.03, rz: 0.03 }], { radial: 36, capEnd: false, up: UP }), suit);
			[0, 1].forEach((i) => { const sk = g.arm(i, 0, 0.98); g.add(openTube(g.arm(i, 0.004, 0.98), sk.at(-1)!.rx + 0.001), suitArm); });
			trousers(g, suitBase, { grow: 0.004, grain: 'jersey', strength: 0.5 });
			// contrast trunks + gold belt
			const tr = grained(new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.3, clearcoat: 0.5 }), 'leather', 0.7);
			g.add(tube(g.torso(0.012, 0.425, 0.53), { radial: 32, capEnd: false, up: UP }), tr);
			[0, 1].forEach((i) => g.add(openTube(g.leg(i, 0.014, 0.12), g.leg(i, 0, 0.12).at(-1)!.rx + 0.002), tr));
			g.add(band(g.torso(0.016, 0.515, 0.54), 0.003, 0.07), gold);
			g.on(rig.hips, mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), gold), V(0, 0.528, 0.088)).rotation.x = Math.PI / 2;
			// gloves
			[0, 1].forEach((i) => { const sk = g.arm(i, 0, 1, 0.74); g.add(openTube(shape(g.arm(i, 0.006, 1, 0.74), (u) => 0.01 * (1 - u)), sk.at(-1)!.rx + 0.002, sk[0].rx + 0.003), tr); });
			// chest emblem
			const em = PRINT.emblem((x, w, h) => {
				x.fillStyle = accent; x.beginPath(); x.moveTo(w / 2, h - 8); x.lineTo(8, h * 0.35); x.lineTo(w * 0.25, 10); x.lineTo(w * 0.75, 10); x.lineTo(w - 8, h * 0.35); x.closePath(); x.fill();
				x.fillStyle = '#f2c14e'; x.beginPath(); x.moveTo(w * 0.58, 28); x.lineTo(w * 0.34, h * 0.52); x.lineTo(w * 0.5, h * 0.52); x.lineTo(w * 0.4, h - 40); x.lineTo(w * 0.68, h * 0.42); x.lineTo(w * 0.52, h * 0.42); x.closePath(); x.fill();
			});
			g.add(patch(g.torso(0.008, 0.64, 0.75), -0.85, 0.85, 0.001, { cols: 12 }), new THREE.MeshPhysicalMaterial({ map: em, transparent: true, alphaTest: 0.5, roughness: 0.3, clearcoat: 0.5 }));
			if (!ctx.look.back) heroCape(g, accent);
			if (!ctx.look.glasses) heroMask(g, accent);
			ctx.flags.bulkyTop = 0.006;
			return 'force-hero';
		}
	}
	return null;
}

/** a cape on the shoulders: a sheet of chains hanging from the chest bone */
function heroCape(g: G, c: string) {
	const rig = g.ctx.rig;
	const chest = rig.chest;
	chest.updateMatrixWorld(true);
	const cols = 7, len = 0.5, segs = 6;
	const roots: THREE.Vector3[] = [], dirs: THREE.Vector3[] = [];
	const rootW = (u: number) => V((u - 0.5) * 0.17, 0.775 - Math.abs(u - 0.5) * 0.05, -0.05 - Math.cos((u - 0.5) * Math.PI) * 0.02);
	const dirW = (u: number) => V((u - 0.5) * 0.7, -1, -0.2).normalize();
	for (let k = 0; k < cols; k++) { const u = k / (cols - 1); roots.push(chest.worldToLocal(rootW(u))); dirs.push(dirW(u)); }
	const chain = new Chain({ anchor: chest, roots, dirs, length: len, segs, stiffness: 0.03, damping: 0.06, radius: 0.02 });
	g.ctx.sim.add(chain);
	const R = 28, S = 24, pos: number[] = [], uv: number[] = [], idx: number[] = [];
	for (let s = 0; s <= S; s++) for (let j = 0; j <= R; j++) {
		const u = j / R, v = s / S;
		const p = chest.worldToLocal(rootW(u)).addScaledVector(dirW(u), len * v);
		p.z += Math.sin(u * Math.PI * 5) * 0.008 * v;
		pos.push(p.x, p.y, p.z); uv.push(u, 1 - v);
	}
	for (let s = 0; s < S; s++) for (let j = 0; j < R; j++) { const a = s * (R + 1) + j, b2 = a + R + 1; idx.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx); geo.computeVertexNormals();
	const top = chest.worldToLocal(rootW(0.5)).y;
	const mat = D(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(mix(c, '#ffffff', 0.4)), side: THREE.DoubleSide }), 'drape', 'satin', 1.2);
	chain.skin(geo, mat, (p) => {
		// recover u from x across the (widening) sheet, v from height
		const v = Math.max(0, (top - p.y) / (len * 0.95));
		const halfW = 0.085 + v * len * 0.35 * 0.95;
		return [THREE.MathUtils.clamp((p.x / halfW + 1) / 2, 0, 1) * (cols - 1), v];
	});
	// clasps
	[1, -1].forEach((s) => g.on(chest, mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 20), metal('#f2c14e', 0.25)), V(s * 0.07, 0.765, 0.05)).rotation.x = Math.PI / 2);
}

function heroMask(g: G, c: string) {
	const rig = g.ctx.rig;
	const skull = rig.skull;
	skull.updateMatrixWorld(true);
	const cv = canvasTex(512, 256, (x, w, h) => {
		x.clearRect(0, 0, w, h);
		x.fillStyle = shade(c, 0.85);
		x.beginPath(); x.moveTo(20, h * 0.45); x.quadraticCurveTo(w * 0.25, h * 0.05, w * 0.5, h * 0.3); x.quadraticCurveTo(w * 0.75, h * 0.05, w - 20, h * 0.45);
		x.quadraticCurveTo(w * 0.8, h * 0.95, w * 0.5, h * 0.62); x.quadraticCurveTo(w * 0.2, h * 0.95, 20, h * 0.45); x.fill();
	});
	const pos = headSurface(V(0, -0.02, 1)).applyMatrix4(skull.matrixWorld);
	const geo = new DecalGeometry(skull, pos, new THREE.Euler(0, 0, 0), V(0.25, 0.125, 0.16));
	geo.applyMatrix4(new THREE.Matrix4().copy(rig.head.matrixWorld).invert());
	mesh(geo, new THREE.MeshPhysicalMaterial({ map: cv, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, roughness: 0.35, clearcoat: 0.6 }), rig.head, undefined, false);
	void ellipsoid;
}
