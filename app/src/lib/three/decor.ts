// Zone-specific set dressing for the rooms. Each zone fills the gaps between the hiding slots.
import { THREE, withAO, flame, gearGeometry, plume, waveCloth, motes, softDot } from './kit.ts';
import type { ZoneId } from '#lib/game/rooms.ts';
import type { Ctx } from './room.ts';
import { H, R, WW, dirOf, faceIn, onWall, rightOf } from './room.ts';

type ZoneDecor = {
	models: string[];
	build: (ctx: Ctx) => Promise<void>;
	customWall?: (ctx: Ctx, w: number, mat: THREE.Material) => boolean;
};

const tick = (ctx: Ctx, f: (dt: number, t: number) => void) => ctx.updaters.push(f);
const gold = () => new THREE.MeshStandardMaterial({ color: '#d4a645', metalness: 1, roughness: 0.28 });

// ---------- shared pieces ----------

function vines(ctx: Ctx, spots: [number, number, number][]) {
	const bark = new THREE.MeshStandardMaterial({ color: '#3d4a22', roughness: 0.9 });
	const leafTex = (() => {
		const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!;
		const gr = g.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#5f8f2a'); gr.addColorStop(1, '#2b5418');
		g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(62, 30, 32, 62); g.quadraticCurveTo(2, 30, 32, 2); g.fill();
		g.strokeStyle = '#a9c96a88'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 58); g.stroke();
		const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
	})();
	const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
	const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.2), leafMat, spots.length * 18);
	leaves.castShadow = true;
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
	let n = 0;
	for (const [w, off, len] of spots) {
		const top = onWall(w, off, H - 0.34, 0.2);
		const pts = Array.from({ length: 6 }, (_, i) => {
			const f = i / 5;
			return top.clone().add(rightOf(w).multiplyScalar(Math.sin(f * 5 + off) * 0.12)).add(dirOf(w).multiplyScalar(-0.04 + Math.sin(f * 3) * 0.06)).setY(top.y - f * len);
		});
		const curve = new THREE.CatmullRomCurve3(pts);
		const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.014, 5), bark); tube.castShadow = true; ctx.root.add(tube);
		for (let k = 0; k < 18; k++) {
			const p = curve.getPoint(0.05 + (k / 18) * 0.95);
			e.set((Math.random() - 0.5) * 1.2, (w * Math.PI) / 4 + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.5);
			const s = 0.7 + Math.random() * 0.6;
			m.compose(p, q.setFromEuler(e), new THREE.Vector3(s, s, s));
			leaves.setMatrixAt(n++, m);
		}
	}
	leaves.count = n; ctx.root.add(leaves);
}

function spinner(ctx: Ctx, obj: THREE.Object3D, axis: 'x' | 'y' | 'z', speed: number) {
	let boost = 0;
	tick(ctx, (dt) => { obj.rotation[axis] += dt * speed * (1 + boost); boost *= 1 - Math.min(1, dt * 1.2); });
	ctx.reactors.push({ obj, react: () => (boost = 14) });
}

function banner(ctx: Ctx, at: THREE.Vector3, w: number, colour: string, crest: string, size: [number, number] = [1.0, 1.6]) {
	const cv = document.createElement('canvas'); cv.width = 256; cv.height = 410; const g = cv.getContext('2d')!;
	g.fillStyle = colour; g.fillRect(0, 0, 256, 410);
	g.fillStyle = '#e9c46a'; g.fillRect(0, 0, 256, 14); g.fillRect(14, 0, 8, 410); g.fillRect(234, 0, 8, 410);
	g.beginPath(); g.moveTo(0, 360); g.lineTo(128, 410); g.lineTo(256, 360); g.lineTo(256, 410); g.lineTo(0, 410); g.fillStyle = '#000'; g.fill();
	g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over';
	g.font = '120px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(crest, 128, 190);
	// woven texture
	g.globalAlpha = 0.08; for (let y = 0; y < 410; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, 256, 1); }
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
	const m = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1], 12, 18),
		new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 }));
	m.position.copy(at); faceIn(m, w); m.castShadow = true; ctx.root.add(m);
	const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, size[0] + 0.2, 8), gold()); rod.rotation.z = Math.PI / 2; rod.position.set(0, size[1] / 2, 0.01);
	m.add(rod);
	let flap = 0;
	tick(ctx, (_, t) => { waveCloth(m, t, 0.035 + flap * 0.25); flap *= 0.97; });
	ctx.reactors.push({ obj: m, react: () => (flap = 1) });
}

function screenTexture(draw: (g: CanvasRenderingContext2D, t: number) => void, w = 512, h = 288) {
	const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!;
	const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
	let acc = 0;
	return { tex, update: (dt: number, t: number) => { acc += dt; if (acc > 1 / 20) { acc = 0; draw(g, t); tex.needsUpdate = true; } } };
}

// ---------- zones ----------

export const ZONE_DECOR: Record<ZoneId, ZoneDecor> = {
	temple: {
		models: ['fern_02', 'anthurium_botany_01', 'boulder_01', 'stone_fire_pit', 'root_cluster_01', 'wooden_crate_01'],
		async build(ctx) {
			// golden sun disc above the centre pedestal
			const disc = new THREE.Group(); disc.position.copy(onWall(0, 0, 2.75, 0.08)); faceIn(disc, 0); ctx.root.add(disc);
			const g = gold();
			const face = new THREE.Mesh(withAO(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 48)), g); face.rotation.x = Math.PI / 2; face.castShadow = true; disc.add(face);
			for (let i = 0; i < 16; i++) {
				const ray = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), g);
				const a = (i / 16) * Math.PI * 2; ray.position.set(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0); ray.rotation.z = a - Math.PI / 2; disc.add(ray);
			}
			for (const r of [0.3, 0.18]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 8, 48), g); ring.position.z = 0.05; disc.add(ring); }
			spinner(ctx, disc, 'z', 0.08);
			await Promise.all([
				ctx.decor('fern_02', 0.75, onWall(1, 0.9, 0, 0.35), 0.4, { byHeight: true }),
				ctx.decor('anthurium_botany_01', 0.7, onWall(2, 1.35, 0, 0.35), 1, { byHeight: true }),
				ctx.decor('boulder_01', 0.6, onWall(3, -0.7, 0, 0.4), 2),
				ctx.decor('root_cluster_01', 1.0, onWall(6, 0.9, 0, 0.45), 0.5),
				ctx.decor('fern_02', 0.7, onWall(7, 1.4, 0, 0.35), 2.4, { byHeight: true }),
				ctx.decor('fern_02', 0.6, onWall(4, -1.75, 0, 0.4), 1.2, { byHeight: true })
			]);
			// a fire pit that flares when you poke it
			const pitAt = onWall(5, -1.25, 0, 0.75);
			await ctx.decor('stone_fire_pit', 0.8, pitAt, 0, { wobble: false });
			const fires = [0, 1, 2].map((i) => { const f = flame(0.55 - i * 0.1, '#ff6a10'); f.position.copy(pitAt).add(new THREE.Vector3((i - 1) * 0.12, 0.12, (i % 2) * 0.08)); ctx.root.add(f); return f; });
			const pl = new THREE.PointLight('#ff7a2a', 4, 6, 1.8); pl.position.copy(pitAt).setY(0.6); ctx.root.add(pl);
			ctx.lights.push({ light: pl, base: 4, flicker: 0.3 });
			const smoke = plume(pitAt.clone().setY(0.7), { color: '#5a4a3a', opacity: 0.18, rise: 0.5, size: 0.9 }); ctx.root.add(smoke.group);
			let flare = 0;
			tick(ctx, (dt) => {
				smoke.update(dt);
				fires.forEach((f, i) => { (f.material as THREE.ShaderMaterial).uniforms.t.value += dt * (1 + flare); f.scale.setScalar((0.55 - i * 0.1) * (1 + flare * 0.8)); });
				flare *= 1 - Math.min(1, dt * 1.5);
			});
			const proxy = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshBasicMaterial()); proxy.visible = false; proxy.position.copy(pitAt).setY(0.3); ctx.root.add(proxy);
			ctx.reactors.push({ obj: proxy, react: () => { flare = 1.5; smoke.puff(3); } });
			vines(ctx, [[0, -0.9, 1.6], [0, 1.0, 1.2], [1, 0.2, 2.0], [2, -1.0, 1.4], [3, 0.5, 2.2], [5, 0.6, 1.5], [6, -1.4, 1.8], [7, 0.8, 1.3], [4, 1.7, 1.6]]);
			// stone ceiling beams
			const beamMat = ctx.mat('large_sandstone_blocks_01', [3, 0.3]);
			for (const z of [-2.2, 0, 2.2]) ctx.box(R * 2.2, 0.35, 0.45, beamMat, new THREE.Vector3(0, H - 0.18, z));
		}
	},

	foundry: {
		models: ['metal_tool_chest', 'propane_tank', 'Barrel_01', 'drill_press_01', 'tool_cart', 'hanging_industrial_lamp'],
		async build(ctx) {
			const rust = ctx.mat('rusty_metal_02', [1, 1], { color: '#8a7466' });
			const brass = new THREE.MeshStandardMaterial({ color: '#b5853a', metalness: 1, roughness: 0.35 });
			// meshing gears above the centre pedestal
			const g1 = new THREE.Mesh(gearGeometry(0.55, 16, 0.08), rust); g1.position.copy(onWall(0, -0.42, 2.8, 0.12)); faceIn(g1, 0); g1.castShadow = true; ctx.root.add(g1);
			const g2 = new THREE.Mesh(gearGeometry(0.36, 10, 0.08), brass); g2.position.copy(onWall(0, 0.52, 2.55, 0.14)); faceIn(g2, 0); g2.castShadow = true; ctx.root.add(g2);
			const g3 = new THREE.Mesh(gearGeometry(0.7, 20, 0.1), rust); g3.position.copy(onWall(3, 1.0, 2.9, 0.12)); faceIn(g3, 3); ctx.root.add(g3);
			const g4 = new THREE.Mesh(gearGeometry(0.4, 12, 0.08), brass); g4.position.copy(onWall(6, -1.15, 2.6, 0.12)); faceIn(g4, 6); ctx.root.add(g4);
			// gears are on the wall: spin about their own facing axis
			const gearSpin = (m: THREE.Mesh, s: number) => { const pivot = m; let boost = 0; tick(ctx, (dt) => { pivot.rotateZ(dt * s * (1 + boost)); boost *= 1 - Math.min(1, dt); }); ctx.reactors.push({ obj: m, react: () => (boost = 10) }); };
			gearSpin(g1, 0.35); gearSpin(g2, -0.35 * 16 / 10); gearSpin(g3, 0.2); gearSpin(g4, -0.5);
			// pipes running along the walls, with steam vents
			const pipeMat = ctx.mat('rusty_metal_02', [6, 0.6], { color: '#6e625a' });
			for (const w of [1, 2, 3, 5, 6, 7]) {
				for (const [y, r] of [[3.65, 0.09], [3.35, 0.05]] as const) {
					const p = new THREE.Mesh(withAO(new THREE.CylinderGeometry(r, r, WW + 0.4, 14)), pipeMat);
					p.position.copy(onWall(w, 0, y, 0.3)); faceIn(p, w); p.rotateZ(Math.PI / 2); p.castShadow = true; ctx.root.add(p);
				}
				const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 16), brass);
				flange.position.copy(onWall(w, 0.6, 3.65, 0.3)); faceIn(flange, w); flange.rotateZ(Math.PI / 2); ctx.root.add(flange);
			}
			for (const [w, off] of [[3, 0.2], [6, -0.2], [1, -1.3]] as const) {
				const at = onWall(w, off, 3.55, 0.32);
				const valve = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20), new THREE.MeshStandardMaterial({ color: '#a02a1a', metalness: 0.6, roughness: 0.5 }));
				valve.position.copy(at).setY(3.85); valve.rotation.x = Math.PI / 2; ctx.root.add(valve);
				const steam = plume(at, { color: '#e8e8e8', opacity: 0.22, rise: -0.25, spread: 0.6, size: 0.7, life: 3 });
				ctx.root.add(steam.group);
				let next = 2 + Math.random() * 4;
				tick(ctx, (dt) => { steam.update(dt); next -= dt; if (next < 0) { steam.puff(2.5); next = 4 + Math.random() * 6; } valve.rotation.z += dt * 0.2; });
				const proxy = new THREE.Mesh(new THREE.SphereGeometry(0.3), new THREE.MeshBasicMaterial()); proxy.visible = false; proxy.position.copy(at).setY(3.75); ctx.root.add(proxy);
				ctx.reactors.push({ obj: proxy, react: () => { steam.puff(5); valve.rotation.z += 3; } });
			}
			// pressure gauge with a jittery needle
			const gaugeAt = onWall(2, 1.25, 1.85, 0.12);
			const gauge = new THREE.Group(); gauge.position.copy(gaugeAt); faceIn(gauge, 2); ctx.root.add(gauge);
			const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d')!;
			gx.fillStyle = '#f2ead6'; gx.beginPath(); gx.arc(128, 128, 124, 0, 7); gx.fill();
			gx.strokeStyle = '#222'; gx.lineWidth = 4;
			for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5; gx.beginPath(); gx.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); gx.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); gx.stroke(); }
			gx.strokeStyle = '#c0262a'; gx.lineWidth = 10; gx.beginPath(); gx.arc(128, 128, 108, Math.PI * 1.9, Math.PI * 2.25); gx.stroke();
			gx.fillStyle = '#222'; gx.font = 'bold 28px serif'; gx.textAlign = 'center'; gx.fillText('PSI', 128, 190);
			const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
			const dial = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.4 })); dial.position.z = 0.04; gauge.add(dial);
			const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.025, 10, 40), brass); bezel.position.z = 0.04; gauge.add(bezel);
			const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.15, 0.005), new THREE.MeshStandardMaterial({ color: '#111' })); needle.geometry.translate(0, 0.06, 0); needle.position.z = 0.05; gauge.add(needle);
			let kick = 0;
			tick(ctx, (dt, t) => { needle.rotation.z = -0.4 + Math.sin(t * 1.3) * 0.3 + Math.sin(t * 17) * 0.03 - kick; kick *= 1 - Math.min(1, dt * 2); });
			ctx.reactors.push({ obj: gauge, react: () => (kick = 2.2) });
			await Promise.all([
				ctx.decor('metal_tool_chest', 1.0, onWall(1, 0.9, 0, 0.5), 0, { byHeight: true }),
				ctx.decor('propane_tank', 1.05, onWall(2, 1.25, 0, 0.4), 0, { byHeight: true }),
				ctx.decor('Barrel_01', 0.85, onWall(3, -0.75, 0, 0.45), 1, { byHeight: true }),
				ctx.decor('drill_press_01', 1.75, onWall(5, -1.25, 0, 0.6), (5 * Math.PI) / 4, { byHeight: true }),
				ctx.decor('Barrel_01', 0.85, onWall(6, 0.95, 0, 0.5), 0.4, { byHeight: true }),
				ctx.decor('tool_cart', 0.95, onWall(7, 1.3, 0, 0.6), (7 * Math.PI) / 4, { byHeight: true })
			]);
			// hanging lamps
			for (const [w, d] of [[6.5, 2.0], [1.5, 1.6]] as const) {
				const at = dirOf(w).multiplyScalar(d).setY(H - 1.1);
				const lamp = await ctx.decor('hanging_industrial_lamp', 1.1, at, 0, { byHeight: true });
				const l = new THREE.PointLight('#ffb070', 3, 7, 1.8); l.position.copy(at).setY(at.y + 0.1); ctx.root.add(l);
				ctx.lights.push({ light: l, base: 3, flicker: 0.03 });
				let sw = 0, t0 = Math.random() * 6;
				tick(ctx, (dt) => { t0 += dt; lamp.rotation.z = Math.sin(t0 * 1.6) * (0.02 + sw); sw *= 1 - Math.min(1, dt * 0.6); });
				ctx.reactors.push({ obj: lamp, react: () => (sw = 0.25) });
			}
			// ember glow at floor level
			const embers = motes(60, new THREE.Box3(new THREE.Vector3(-R, 0, -R), new THREE.Vector3(R, 2, R)), '#ff8a3a', 0.035, 0.7);
			ctx.root.add(embers.points); tick(ctx, (dt) => embers.update(dt * 2));
		}
	},

	starbase: {
		models: ['power_box_01', 'steel_frame_shelves_01', 'moon_rock_03', 'portable_searchlight', 'moon_rock_06', 'utility_box_01'],
		customWall(ctx, w, mat) {
			if (w !== 5) return false;
			// wall with a big window onto space
			const s = new THREE.Shape();
			s.moveTo(-WW / 2 - 0.01, 0); s.lineTo(WW / 2 + 0.01, 0); s.lineTo(WW / 2 + 0.01, H); s.lineTo(-WW / 2 - 0.01, H); s.closePath();
			const hole = new THREE.Path(); const x0 = -1.2, x1 = 1.2, y0 = 1.15, y1 = 2.95, r = 0.25;
			hole.moveTo(x0 + r, y0); hole.lineTo(x1 - r, y0); hole.quadraticCurveTo(x1, y0, x1, y0 + r); hole.lineTo(x1, y1 - r); hole.quadraticCurveTo(x1, y1, x1 - r, y1);
			hole.lineTo(x0 + r, y1); hole.quadraticCurveTo(x0, y1, x0, y1 - r); hole.lineTo(x0, y0 + r); hole.quadraticCurveTo(x0, y0, x0 + r, y0);
			s.holes.push(hole);
			const geo = withAO(new THREE.ShapeGeometry(s));
			const m2 = (mat as THREE.MeshStandardMaterial).clone();
			// ShapeGeometry UVs are in metres
			const fix = () => { for (const k of ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap'] as const) { const t = m2[k]; if (t) { const c = t.clone(); c.repeat.set(1 / ctx.theme.wallRepeat, 1 / ctx.theme.wallRepeat); m2[k] = c; } } m2.needsUpdate = true; };
			setTimeout(fix, 1500); setTimeout(fix, 4000);
			const mesh = new THREE.Mesh(geo, m2); mesh.position.copy(onWall(w, 0, 0)); faceIn(mesh, w); mesh.receiveShadow = true; ctx.root.add(mesh);
			const frame = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 8, 4, Math.PI * 2), new THREE.MeshStandardMaterial({ color: '#7ef9ff', emissive: '#7ef9ff', emissiveIntensity: 2 }));
			frame.scale.set(1.7, 1.27, 1); frame.rotation.z = Math.PI / 4; frame.position.copy(onWall(w, 0, 2.05, 0.03)); faceIn(frame, w); frame.rotateZ(Math.PI / 4); ctx.root.add(frame);
			frame.visible = false;
			const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ color: '#9fdfff', transparent: true, opacity: 0.07, metalness: 1, roughness: 0.02 }));
			glass.position.copy(onWall(w, 0, 2.05, 0.01)); faceIn(glass, w); ctx.root.add(glass);
			for (const [gw, gh, x, y] of [[2.5, 0.08, 0, 1.15], [2.5, 0.08, 0, 2.95], [0.08, 1.9, -1.22, 2.05], [0.08, 1.9, 1.22, 2.05]]) {
				const b = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.12), new THREE.MeshStandardMaterial({ color: '#2b3444', metalness: 0.9, roughness: 0.3 }));
				b.position.copy(onWall(w, x, y, 0.04)); faceIn(b, w); ctx.root.add(b);
			}
			// space outside: stars, a ringed planet and a moon
			const out = dirOf(w);
			const sg = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3);
			for (let i = 0; i < 2400; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(70); if (v.dot(out) < 0) v.negate(); sp.set([v.x, v.y, v.z], i * 3); }
			sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
			ctx.root.add(new THREE.Points(sg, new THREE.PointsMaterial({ map: softDot(), size: 0.45, color: '#ffffff', transparent: true, depthWrite: false, fog: false })));
			const pc = document.createElement('canvas'); pc.width = 512; pc.height = 256; const pg = pc.getContext('2d')!;
			for (let y = 0; y < 256; y++) { const v = Math.sin(y * 0.11) * 0.5 + Math.sin(y * 0.031 + 1) * 0.5; pg.fillStyle = `hsl(${22 + v * 14}, ${55 + v * 15}%, ${42 + v * 16}%)`; pg.fillRect(0, y, 512, 1); }
			const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
			const planet = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), new THREE.MeshStandardMaterial({ map: pt, roughness: 1, fog: false }));
			planet.position.copy(out.clone().multiplyScalar(45)).add(new THREE.Vector3(0, 6, 0)).add(rightOf(w).multiplyScalar(-9)); ctx.root.add(planet);
			const ring = new THREE.Mesh(new THREE.RingGeometry(12, 17, 80), new THREE.MeshStandardMaterial({ color: '#d9c49a', transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false }));
			ring.position.copy(planet.position); ring.rotation.set(1.2, 0.3, 0.4); ctx.root.add(ring);
			const sun = new THREE.DirectionalLight('#fff2dd', 2.2); sun.position.copy(out.clone().multiplyScalar(30).add(new THREE.Vector3(10, 20, 0))); ctx.root.add(sun);
			planet.material.onBeforeCompile = () => {}; // keep default lighting
			tick(ctx, (dt) => { planet.rotation.y += dt * 0.02; });
			return true;
		},
		async build(ctx) {
			const glow = (c: string, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
			// light strips along the cornice and skirting
			for (let w = 0; w < 8; w++) {
				ctx.box(WW - 0.4, 0.025, 0.02, glow('#7ef9ff', 2.5), onWall(w, 0, H - 0.36, 0.28)).rotation.y = (w * Math.PI) / 4;
				ctx.box(WW - 0.4, 0.02, 0.02, glow('#c08bff', 2), onWall(w, 0, 0.22, 0.12)).rotation.y = (w * Math.PI) / 4;
			}
			// ceiling light panels
			for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
				const p = ctx.box(1.0, 0.04, 1.0, glow('#dff9ff', 1.6), new THREE.Vector3(x, H - 0.02, z));
				p.castShadow = false;
			}
			// big radar screen above the centre pedestal
			const radar = screenTexture((g, t) => {
				g.fillStyle = '#031418'; g.fillRect(0, 0, 512, 288);
				g.strokeStyle = '#0f5f66'; g.lineWidth = 2;
				for (let r = 30; r < 140; r += 30) { g.beginPath(); g.arc(150, 144, r, 0, 7); g.stroke(); }
				g.beginPath(); g.moveTo(10, 144); g.lineTo(290, 144); g.moveTo(150, 4); g.lineTo(150, 284); g.stroke();
				const a = t * 1.4; const gr = g.createConicGradient(a, 150, 144); gr.addColorStop(0, '#7ef9ff99'); gr.addColorStop(0.12, '#7ef9ff00'); gr.addColorStop(1, '#7ef9ff00');
				g.fillStyle = gr; g.beginPath(); g.arc(150, 144, 130, 0, 7); g.fill();
				for (const [bx, by] of [[200, 90], [110, 200], [180, 220]]) { g.fillStyle = '#ffcc4d'; g.beginPath(); g.arc(bx, by, 4 + Math.sin(t * 4 + bx) * 1.5, 0, 7); g.fill(); }
				g.fillStyle = '#7ef9ff'; g.font = '20px JetBrains Mono, monospace';
				const lines = ['SECTOR 7G', 'HULL  98%', 'O2    OK', `T+${(t * 10 | 0).toString().padStart(5, '0')}`, 'WORDS 10'];
				lines.forEach((l, i) => g.fillText(l, 320, 50 + i * 40));
				g.fillStyle = '#7ef9ff22'; for (let y = 0; y < 288; y += 4) g.fillRect(0, y, 512, 1);
			});
			const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), new THREE.MeshStandardMaterial({ map: radar.tex, emissiveMap: radar.tex, emissive: '#ffffff', emissiveIntensity: 1.4, roughness: 0.2 }));
			scr.position.copy(onWall(0, 0, 2.7, 0.06)); faceIn(scr, 0); ctx.root.add(scr);
			const bez = ctx.box(1.75, 1.05, 0.06, new THREE.MeshStandardMaterial({ color: '#1b2230', metalness: 0.9, roughness: 0.3 }), onWall(0, 0, 2.7, 0.025)); faceIn(bez, 0);
			tick(ctx, radar.update);
			// console under the window: blinking buttons
			const btns = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 1.5, toneMapped: false }), 24);
			const cols = ['#ff4d6d', '#5cf08a', '#ffcc4d', '#7ef9ff'].map((c) => new THREE.Color(c));
			const mm = new THREE.Matrix4();
			for (let i = 0; i < 24; i++) {
				const p = onWall(5, -0.6 + (i % 12) * 0.11, 0.86, 0.6 + Math.floor(i / 12) * 0.12); mm.makeTranslation(p.x, p.y, p.z); btns.setMatrixAt(i, mm); btns.setColorAt(i, cols[i % 4]);
			}
			ctx.root.add(btns);
			tick(ctx, (_, t) => {
				for (let i = 0; i < 24; i++) btns.setColorAt(i, Math.sin(t * (1 + (i % 5)) + i * 2) > 0.2 ? cols[i % 4] : new THREE.Color('#111'));
				btns.instanceColor!.needsUpdate = true;
			});
			// hologram projector
			const hAt = onWall(7, 1.3, 0, 0.7);
			const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.5, 24), ctx.mat('blue_metal_plate', [1, 0.5])); base.position.copy(hAt).setY(0.25); base.castShadow = true; ctx.root.add(base);
			const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 24), glow('#7ef9ff', 3)); lens.position.copy(hAt).setY(0.51); ctx.root.add(lens);
			const holo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), new THREE.MeshBasicMaterial({ color: '#7ef9ff', wireframe: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }));
			holo.position.copy(hAt).setY(1.15); ctx.root.add(holo);
			const beam = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#7ef9ff', transparent: true, opacity: 0.08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
			beam.position.copy(hAt).setY(0.82); beam.rotation.x = Math.PI; ctx.root.add(beam);
			spinner(ctx, holo, 'y', 0.6);
			const hl = new THREE.PointLight('#7ef9ff', 1.2, 3, 1.5); hl.position.copy(hAt).setY(1.1); ctx.root.add(hl);
			await Promise.all([
				ctx.decor('power_box_01', 0.8, onWall(1, 0.9, 0, 0.35), 0, { byHeight: true }),
				ctx.decor('steel_frame_shelves_01', 1.0, onWall(2, 1.3, 0, 0.4), (2 * Math.PI) / 4),
				ctx.decor('moon_rock_03', 0.5, onWall(3, -0.7, 0, 0.45), 1),
				ctx.decor('portable_searchlight', 1.0, onWall(5, -1.45, 0, 0.6), 2, { byHeight: true }),
				ctx.decor('moon_rock_06', 0.55, onWall(6, 0.95, 0, 0.5), 0.3),
				ctx.decor('moon_rock_03', 0.35, onWall(2, 1.3, 1.02, 0.4), 2)
			]);
		}
	},

	castle: {
		models: ['GothicCabinet_01', 'wine_barrel_01', 'wooden_crate_01', 'wooden_bookshelf_worn', 'gothic_statue', 'Chandelier_01'],
		async build(ctx) {
			banner(ctx, onWall(0, 0, 2.75, 0.1), 0, '#8f1d2c', '🐉', [1.05, 1.5]);
			banner(ctx, onWall(7, 0, 2.7, 0.1), 7, '#1f3d8f', '🦁', [0.9, 1.4]);
			banner(ctx, onWall(3, -0.7, 2.75, 0.1), 3, '#1d5a3a', '🦉', [0.8, 1.2]);
			// heavy timber beams across the ceiling
			const beamMat = ctx.mat('rough_wood', [1, 4]);
			for (const x of [-2.4, -0.8, 0.8, 2.4]) ctx.box(0.28, 0.32, R * 2.2, beamMat, new THREE.Vector3(x, H - 0.16, 0));
			// a rug
			const rc = document.createElement('canvas'); rc.width = 256; rc.height = 384; const g = rc.getContext('2d')!;
			g.fillStyle = '#6e1424'; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#d4a645'; g.lineWidth = 10; g.strokeRect(14, 14, 228, 356);
			g.lineWidth = 4; g.strokeRect(34, 34, 188, 316);
			for (let i = 0; i < 5; i++) { g.save(); g.translate(128, 60 + i * 66); g.rotate(Math.PI / 4); g.strokeRect(-18, -18, 36, 36); g.restore(); }
			for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * 256, Math.random() * 384, 2, 2); }
			const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
			const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.0), new THREE.MeshStandardMaterial({ map: rt, roughness: 1 }));
			rug.rotation.x = -Math.PI / 2; rug.rotation.z = Math.PI / 8; rug.position.set(-0.3, 0.008, -0.5); rug.receiveShadow = true; ctx.root.add(rug);
			await Promise.all([
				ctx.decor('GothicCabinet_01', 1.6, onWall(1, 0.95, 0, 0.4), Math.PI / 4, { byHeight: true }),
				ctx.decor('wine_barrel_01', 0.75, onWall(2, 1.3, 0, 0.5), (2 * Math.PI) / 4, { byHeight: true }),
				ctx.decor('wooden_crate_01', 0.5, onWall(3, -0.7, 0, 0.4), 0.6, { byHeight: true }),
				ctx.decor('wooden_bookshelf_worn', 2.0, onWall(5, -1.3, 0, 0.35), (5 * Math.PI) / 4, { byHeight: true }),
				ctx.decor('wine_barrel_01', 0.75, onWall(6, 0.95, 0, 0.5), (6 * Math.PI) / 4, { byHeight: true }),
				ctx.decor('gothic_statue', 1.7, onWall(7, 1.35, 0, 0.55), (7 * Math.PI) / 4, { byHeight: true })
			]);
			// candle chandelier
			const ch = await ctx.decor('Chandelier_01', 1.1, new THREE.Vector3(0.3, H - 1.25, 0.4), 0, { wobble: false });
			const cb = new THREE.Box3().setFromObject(ch);
			for (let i = 0; i < 6; i++) {
				const a = (i / 6) * Math.PI * 2, f = flame(0.12, '#ffb040');
				f.position.set(0.3 + Math.cos(a) * (cb.max.x - cb.min.x) * 0.42, cb.min.y + (cb.max.y - cb.min.y) * 0.45, 0.4 + Math.sin(a) * (cb.max.z - cb.min.z) * 0.42);
				ch.attach(f);
				tick(ctx, (dt) => ((f.material as THREE.ShaderMaterial).uniforms.t.value += dt));
			}
			const cl = new THREE.PointLight('#ffc070', 4, 8, 1.7); cl.position.set(0.3, H - 1.4, 0.4); ctx.root.add(cl);
			ctx.lights.push({ light: cl, base: 4, flicker: 0.08 });
			let sw = 0, t0 = 0;
			tick(ctx, (dt) => { t0 += dt; ch.rotation.z = Math.sin(t0 * 1.3) * (0.01 + sw); ch.rotation.x = Math.cos(t0 * 1.1) * sw * 0.6; sw *= 1 - Math.min(1, dt * 0.5); });
			ctx.reactors.push({ obj: ch, react: () => (sw = 0.18) });
		}
	}
};
