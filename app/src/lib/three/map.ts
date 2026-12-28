// The Maze map: a sunset landscape with four zones, twelve buildings and the glass Dome in the middle.
import { THREE, pbr, withAO, model, flame, plume, waveCloth, preload } from './kit.ts';
import { ROOMS, type ZoneId } from '#lib/game/rooms.ts';
import { seeded } from '#lib/game/engine.ts';

export const SIGN: Record<ZoneId, [number, number]> = { temple: [-1, -1], foundry: [1, -1], starbase: [-1, 1], castle: [1, 1] };
const SPOTS: [number, number][] = [[7.5, 16.5], [16.5, 7.5], [16, 16]];
const Q0 = 2.2, Q1 = 25; // quadrant spans this far from the centre lines

export type MapBuilt = {
	buildings: { id: string; zone: ZoneId; group: THREE.Group; proxy: THREE.Mesh; top: THREE.Vector3; ring: THREE.Mesh; marker: THREE.Group }[];
	dome: { proxy: THREE.Mesh; top: THREE.Vector3 };
	updaters: ((dt: number, t: number) => void)[];
};

export function preloadMap() {
	for (const id of ['island_tree_01', 'tree_small_02', 'fern_02', 'shrub_01', 'shrub_03', 'boulder_01', 'Barrel_01', 'wooden_barrels_01', 'propane_tank',
		'street_lamp_01', 'moon_rock_01', 'moon_rock_03', 'moon_rock_05', 'moon_rock_06', 'pine_tree_01', 'wooden_crate_01', 'wooden_lantern_01']) preload(id);
}

const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
	const b = new THREE.Mesh(withAO(new THREE.BoxGeometry(w, h, d)), m);
	b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b;
};
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, seg = 24, x = 0, y = 0, z = 0) => {
	const c = new THREE.Mesh(withAO(new THREE.CylinderGeometry(rt, rb, h, seg)), m);
	c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; return c;
};

export async function buildMap(scene: THREE.Scene): Promise<MapBuilt> {
	const updaters: MapBuilt['updaters'] = [];
	const tick = (f: (dt: number, t: number) => void) => updaters.push(f);
	const pending: Promise<unknown>[] = [];
	const rand = seeded(7);

	// ---------- ground ----------
	const grass = new THREE.Mesh(withAO(new THREE.CircleGeometry(260, 64)), pbr('leafy_grass', [90, 90]));
	grass.rotation.x = -Math.PI / 2; grass.position.y = -0.05; grass.receiveShadow = true; scene.add(grass);
	const ground: Record<ZoneId, string> = { temple: 'forest_ground_04', foundry: 'cracked_concrete', starbase: 'moon_dusted_02', castle: 'grassy_cobblestone' };
	for (const [z, [sx, sz]] of Object.entries(SIGN) as [ZoneId, [number, number]][]) {
		const span = Q1 - Q0;
		const g = new THREE.Mesh(withAO(new THREE.PlaneGeometry(span, span)), pbr(ground[z], [span / 4, span / 4]));
		g.rotation.x = -Math.PI / 2; g.position.set(sx * (Q0 + span / 2), 0.0, sz * (Q0 + span / 2)); g.receiveShadow = true; scene.add(g);
		// low boundary wall on the two outer edges
		const wallMat = pbr(z === 'temple' ? 'mossy_stone_wall' : z === 'foundry' ? 'red_brick' : z === 'starbase' ? 'blue_metal_plate' : 'castle_brick_07', [span / 2, 0.5]);
		const w1 = box(span, 1.1, 0.5, wallMat, sx * (Q0 + span / 2), 0.55, sz * Q1); scene.add(w1);
		const w2 = box(0.5, 1.1, span, wallMat, sx * Q1, 0.55, sz * (Q0 + span / 2)); scene.add(w2);
		for (let k = 0; k <= 6; k++) {
			const f = Q0 + (k / 6) * span;
			scene.add(box(0.8, 1.5, 0.8, wallMat, sx * f, 0.75, sz * Q1), box(0.8, 1.5, 0.8, wallMat, sx * Q1, 0.75, sz * f));
		}
	}
	// paths and plaza
	const path = pbr('stone_pathway', [1, 12]);
	for (const rot of [0, Math.PI / 2]) {
		const p = new THREE.Mesh(withAO(new THREE.PlaneGeometry(Q0 * 2, Q1 * 2 + 6)), path);
		p.rotation.set(-Math.PI / 2, 0, rot); p.position.y = 0.01; p.receiveShadow = true; scene.add(p);
	}
	const plaza = new THREE.Mesh(withAO(new THREE.CircleGeometry(8.5, 64)), pbr('marble_01', [4, 4], { metalness: 0 }));
	plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03; plaza.receiveShadow = true; scene.add(plaza);
	const brass = new THREE.MeshStandardMaterial({ color: '#c9a050', metalness: 1, roughness: 0.25 });
	const rim = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.12, 8, 96), brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; scene.add(rim);

	// ---------- the Dome ----------
	const DR = 5;
	const glass = new THREE.MeshPhysicalMaterial({ color: '#e8fbff', metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.25, ior: 1.45, envMapIntensity: 1.2, specularIntensity: 1, clearcoat: 1, side: THREE.DoubleSide });
	const shell = new THREE.Mesh(new THREE.SphereGeometry(DR, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), glass);
	shell.position.y = 0.6; scene.add(shell);
	const base = cyl(DR + 0.35, DR + 0.5, 0.6, pbr('marble_01', [6, 0.4], { metalness: 0 }), 64, 0, 0.3, 0); scene.add(base);
	for (let i = 0; i < 12; i++) {
		const rib = new THREE.Mesh(new THREE.TorusGeometry(DR + 0.02, 0.07, 8, 64, Math.PI), brass);
		rib.rotation.y = (i / 12) * Math.PI; rib.position.y = 0.6; rib.castShadow = true; scene.add(rib);
	}
	for (const lat of [0.35, 0.65, 0.88]) {
		const r = Math.cos(lat * Math.PI / 2) * DR, y = Math.sin(lat * Math.PI / 2) * DR;
		const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.06, 8, 96), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.6 + y; scene.add(ring);
	}
	const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: '#bff9ff', emissive: '#4fe6ff', emissiveIntensity: 2.5, roughness: 0.05 }));
	finial.scale.y = 1.6; finial.position.y = DR + 1.3; scene.add(finial);
	tick((dt, t) => { finial.rotation.y += dt; finial.position.y = DR + 1.3 + Math.sin(t * 1.5) * 0.1; });
	const fan = new THREE.Mesh(new THREE.CircleGeometry(DR - 0.3, 48), new THREE.MeshStandardMaterial({ color: '#0e2a33', emissive: '#1a8fa0', emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.3 }));
	fan.rotation.x = -Math.PI / 2; fan.position.y = 0.62; scene.add(fan);
	const tokens = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20), new THREE.MeshStandardMaterial({ color: '#ffcc4d', metalness: 1, roughness: 0.2, emissive: '#7a4a00', emissiveIntensity: 0.4 }), 70);
	tokens.castShadow = true; scene.add(tokens);
	const tk = Array.from({ length: 70 }, () => ({ a: rand() * 6.28, r: 0.6 + rand() * 3.4, y: 0.8 + rand() * 3.4, s: 0.6 + rand() * 1.4, sp: rand() * 6 }));
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
	tick((_, t) => {
		tk.forEach((k, i) => {
			const a = k.a + t * k.s;
			v.set(Math.cos(a) * k.r, k.y + Math.sin(t * 1.3 + k.sp) * 0.7, Math.sin(a) * k.r);
			e.set(t * 3 + k.sp, t * 2, t * k.s * 2); m4.compose(v, q.setFromEuler(e), one); tokens.setMatrixAt(i, m4);
		});
		tokens.instanceMatrix.needsUpdate = true;
	});
	const domeLight = new THREE.PointLight('#7ef9ff', 30, 14, 1.6); domeLight.position.set(0, 2.5, 0); scene.add(domeLight);
	const domeProxy = new THREE.Mesh(new THREE.SphereGeometry(DR + 0.5, 16, 8), new THREE.MeshBasicMaterial()); domeProxy.visible = false; scene.add(domeProxy);

	// ---------- buildings ----------
	const buildings: MapBuilt['buildings'] = [];
	const mats = {
		sand: pbr('sandstone_blocks_08', [2, 0.6], { color: '#d6b482' }), sand2: pbr('large_sandstone_blocks_01', [1, 1], { color: '#cfa978' }),
		brick: pbr('factory_brick', [2.5, 1.5]), red: pbr('red_brick', [1.5, 4]), iron: pbr('rusty_corrugated_iron', [2, 1]), rust: pbr('rusty_metal_02', [1, 1]),
		plate: pbr('metal_plate', [3, 1], { color: '#e6edf5', metalness: 0.35 }), blue: pbr('metal_plate', [4, 2], { color: '#f2f6fb', metalness: 0.3 }),
		castle: pbr('castle_brick_07', [2, 2]), slate: pbr('roof_slates_02', [3, 2]), wood: pbr('dark_wooden_planks', [1, 1])
	};
	const glowMat = (c: string, i = 2.5) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

	const makers: Record<ZoneId, (g: THREE.Group) => number> = {
		temple(g) {
			let y = 0;
			for (const [w, h] of [[6.4, 1.1], [5.2, 1.1], [4.0, 1.1], [2.8, 1.0]]) { g.add(box(w, h, w, mats.sand, 0, y + h / 2, 0)); y += h; }
			g.add(box(2.0, 1.4, 2.0, mats.sand2, 0, y + 0.7, 0));
			g.add(box(0.8, 1.0, 0.1, new THREE.MeshStandardMaterial({ color: '#0b0603' }), 0, y + 0.55, 1.01));
			for (let s = 0; s < 9; s++) g.add(box(1.4, 0.24, 0.5, mats.sand2, 0, s * 0.49 + 0.12, 3.2 - s * 0.3 + 0.05));
			const top = y + 1.4;
			for (const sx of [-1.1, 1.1]) {
				g.add(cyl(0.12, 0.14, 0.9, mats.sand2, 8, sx, top + 0.1, 1.1));
				const f = flame(0.9, '#ff7a1a'); f.position.set(sx, top + 0.55, 1.1); g.add(f);
				tick((dt) => ((f.material as THREE.ShaderMaterial).uniforms.t.value += dt));
				const l = new THREE.PointLight('#ff8a2a', 6, 8, 1.8); l.position.set(sx, top + 1, 1.2); g.add(l);
			}
			return top + 0.4;
		},
		foundry(g) {
			g.add(box(6.5, 4.2, 5, mats.brick, 0, 2.1, 0));
			for (let k = 0; k < 3; k++) {
				const roof = box(2.3, 0.12, 5.2, mats.iron, -2.15 + k * 2.15, 4.75, 0); roof.rotation.z = -0.45; g.add(roof);
				g.add(box(0.1, 1.0, 5.1, glowMat('#ffd9a0', 0.12), -1.1 + k * 2.15, 4.7, 0));
			}
			g.add(box(2.2, 2.6, 0.12, mats.rust, 0, 1.3, 2.52));
			for (const x of [-2.4, 2.4]) g.add(box(1.0, 0.9, 0.08, glowMat('#ffb060', 0.35), x, 2.6, 2.52));
			const ch = cyl(0.45, 0.6, 9, mats.red, 20, 2.3, 4.5, -1.6); g.add(ch);
			const smoke = plume(new THREE.Vector3(2.3, 9.2, -1.6), { color: '#8a8580', opacity: 0.3, rise: 1.2, spread: 1.2, size: 3, life: 7, n: 18 });
			g.add(smoke.group); tick((dt) => smoke.update(dt));
			return 6.2;
		},
		starbase(g) {
			g.add(cyl(2.8, 2.8, 2.2, mats.plate, 40, 0, 1.1, 0));
			const cap = new THREE.Mesh(withAO(new THREE.SphereGeometry(2.8, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mats.blue); cap.position.y = 2.2; cap.castShadow = true; g.add(cap);
			const band = cyl(2.83, 2.83, 0.25, glowMat('#7ef9ff', 2.2), 48, 0, 1.6, 0); band.castShadow = false; g.add(band);
			g.add(box(1.3, 1.8, 0.4, mats.plate, 0, 0.9, 2.75)); g.add(box(0.9, 1.4, 0.05, glowMat('#bff6ff', 1.6), 0, 0.85, 2.97));
			const mast = cyl(0.06, 0.08, 3, mats.plate, 8, 1.2, 5.6, -0.6); g.add(mast);
			const blink = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), glowMat('#ff4d6d', 4)); blink.position.set(1.2, 7.15, -0.6); g.add(blink);
			tick((_, t) => (blink.visible = Math.sin(t * 4 + g.position.x) > 0.3));
			const dish = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: '#dfe6ee', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
			dish.position.set(-1.3, 5.3, -0.4); dish.rotation.x = Math.PI * 0.75; dish.castShadow = true; g.add(dish);
			tick((dt) => (dish.rotation.z += dt * 0.3));
			for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; const l = box(0.2, 0.9, 0.2, mats.plate, Math.cos(a) * 2.9, 0.45, Math.sin(a) * 2.9); g.add(l); }
			return 5.4;
		},
		castle(g) {
			g.add(box(4.6, 5.2, 4.6, mats.castle, 0, 2.6, 0));
			for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
				const f = -1.9 + k * 1.27, side = [[f, 2.2], [f, -2.2], [2.2, f], [-2.2, f]][i];
				g.add(box(0.55, 0.6, 0.55, mats.castle, side[0], 5.5, side[1]));
			}
			g.add(box(1.4, 2.2, 0.12, mats.wood, 0, 1.1, 2.33));
			for (const [x, z] of [[-2.3, 2.3], [2.3, 2.3], [2.3, -2.3]]) {
				g.add(cyl(1.0, 1.1, 7, mats.castle, 24, x, 3.5, z));
				const roof = new THREE.Mesh(withAO(new THREE.ConeGeometry(1.35, 2.6, 24)), mats.slate); roof.position.set(x, 8.3, z); roof.castShadow = true; g.add(roof);
				g.add(box(0.3, 0.5, 0.1, glowMat('#ffc070', 1.8), x, 5.2, z + 1.02));
			}
			const pole = cyl(0.04, 0.04, 2, mats.wood, 6, 2.3, 10.5, 2.3); g.add(pole);
			const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8, 10, 4), new THREE.MeshStandardMaterial({ color: '#b0233f', side: THREE.DoubleSide, roughness: 0.9 }));
			flag.geometry.translate(0.7, 0, 0); flag.position.set(2.33, 11.1, 2.3); flag.castShadow = true; g.add(flag);
			tick((_, t) => waveCloth(flag, t * 2 + g.position.x, 0.12, false));
			return 7.5;
		}
	};

	for (const r of ROOMS) {
		const [sx, sz] = SIGN[r.zone], i = ROOMS.filter((o) => o.zone === r.zone).indexOf(r);
		const [u, w] = SPOTS[i];
		const g = new THREE.Group(); g.position.set(sx * u, 0, sz * w);
		g.rotation.y = Math.atan2(-g.position.x, -g.position.z); // door faces the Dome
		const h = makers[r.zone](g) * (r.zone === 'castle' ? 0.72 : 1);
		if (r.zone === 'castle') g.scale.setScalar(0.72);
		scene.add(g);
		const bb = new THREE.Box3().setFromObject(g), size = bb.getSize(new THREE.Vector3());
		const proxy = new THREE.Mesh(new THREE.BoxGeometry(size.x + 1, size.y + 1, size.z + 1), new THREE.MeshBasicMaterial());
		proxy.position.copy(bb.getCenter(new THREE.Vector3())); proxy.visible = false; proxy.userData.room = r.id; scene.add(proxy);
		const ring = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.8, 64), new THREE.MeshBasicMaterial({ color: '#ffcc4d', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
		ring.rotation.x = -Math.PI / 2; ring.position.set(g.position.x, 0.08, g.position.z); scene.add(ring);
		const marker = new THREE.Group(); marker.position.set(g.position.x, h + 2.2, g.position.z); scene.add(marker);
		buildings.push({ id: r.id, zone: r.zone, group: g, proxy, top: new THREE.Vector3(g.position.x, h + 1.2, g.position.z), ring, marker });
	}

	// ---------- set dressing ----------
	const scatter = (zone: ZoneId, id: string, n: number, size: [number, number], opts: { byHeight?: boolean; edge?: boolean } = {}) => {
		const [sx, sz] = SIGN[zone];
		for (let k = 0; k < n; k++) {
			let u = 0, w = 0, tries = 0;
			do {
				u = Q0 + 1.5 + rand() * (Q1 - Q0 - 3); w = Q0 + 1.5 + rand() * (Q1 - Q0 - 3);
				if (opts.edge) { if (rand() < 0.5) u = Q1 - 1.5 - rand() * 3; else w = Q1 - 1.5 - rand() * 3; }
				tries++;
			} while (tries < 30 && (SPOTS.some(([a, b]) => Math.hypot(a - u, b - w) < 5.8) || Math.hypot(u, w) < 10));
			const s = size[0] + rand() * (size[1] - size[0]);
			const p = model(id, s, { byHeight: opts.byHeight }).then((m) => { m.position.set(sx * u, 0, sz * w); m.rotation.y = rand() * 6.28; scene.add(m); });
			pending.push(p);
		}
	};
	scatter('temple', 'island_tree_01', 6, [6, 9], { byHeight: true, edge: true });
	scatter('temple', 'tree_small_02', 4, [3.5, 5], { byHeight: true });
	scatter('temple', 'fern_02', 14, [1, 1.8], { byHeight: true });
	scatter('temple', 'shrub_01', 8, [1, 1.8], { byHeight: true });
	scatter('temple', 'boulder_01', 4, [1, 2]);
	scatter('foundry', 'Barrel_01', 10, [0.9, 1], { byHeight: true });
	scatter('foundry', 'wooden_barrels_01', 4, [1, 1.2], { byHeight: true });
	scatter('foundry', 'propane_tank', 4, [1.1, 1.3], { byHeight: true });
	scatter('foundry', 'street_lamp_01', 4, [4.5, 5], { byHeight: true, edge: true });
	scatter('starbase', 'moon_rock_01', 6, [1, 2.5]);
	scatter('starbase', 'moon_rock_03', 6, [0.8, 2]);
	scatter('starbase', 'moon_rock_05', 5, [1.5, 3]);
	scatter('starbase', 'moon_rock_06', 5, [1, 2.2]);
	scatter('castle', 'pine_tree_01', 9, [6, 9], { byHeight: true, edge: true });
	scatter('castle', 'shrub_03', 8, [1, 1.6], { byHeight: true });
	scatter('castle', 'wooden_crate_01', 4, [0.7, 0.9], { byHeight: true });
	// trees beyond the walls
	for (let k = 0; k < 40; k++) {
		const a = rand() * Math.PI * 2, d = 34 + rand() * 40;
		const id = rand() < 0.5 ? 'pine_tree_01' : 'island_tree_01';
		pending.push(model(id, 7 + rand() * 6, { byHeight: true }).then((m) => { m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.y = rand() * 6; scene.add(m); }));
	}
	await Promise.all(pending);
	return { buildings, dome: { proxy: domeProxy, top: new THREE.Vector3(0, DR + 2.6, 0) }, updaters };
}
