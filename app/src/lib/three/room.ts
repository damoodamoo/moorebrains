// Builds an octagonal 3D room for a zone: architecture, stands for each hiding slot, lights, exit door.
import { THREE, pbr, withAO, flame, motes, model, preload, emojiSprite } from './kit.ts';
import { SLOTS, type Slot, type ZoneId } from '#lib/game/rooms.ts';
import manifest from './manifest.json';
import { ZONE_DECOR } from './decor.ts';

export const R = 4.6; // wall distance from centre
export const H = 4.4; // wall height
export const WW = 2 * R * Math.tan(Math.PI / 8); // wall width ≈ 3.81
export const EYE = 1.6;

export const dirOf = (w: number) => { const a = (w * Math.PI) / 4; return new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)); };
export const rightOf = (w: number) => { const a = (w * Math.PI) / 4; return new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); };
/** A point `inset` metres in front of wall w, `off` metres sideways, at height y. */
export const onWall = (w: number, off: number, y: number, inset = 0) =>
	dirOf(w).multiplyScalar(R - inset).add(rightOf(w).multiplyScalar(off)).setY(y);
export const faceIn = (o: THREE.Object3D, w: number) => { o.rotation.y = (w * Math.PI) / 4; return o; };

export type Theme = {
	wall: string; floor: string; ceil: string; pillar: string; trim: string; stand: string; wood: string;
	hdri: string; env: number; exposure: number; fog: string; fogDensity: number; ambient: [string, string, number];
	lamp: 'torch' | 'bulb' | 'strip' | 'candle'; light: string; lightPower: number;
	dust: string; floorRepeat: number; wallRepeat: number;
	/** darken the stone/metal trims so they sit back */
	tint?: string;
};

export const THEMES: Record<ZoneId, Theme> = {
	temple: {
		wall: 'sandstone_blocks_08', floor: 'mossy_cobblestone', ceil: 'sandstone_cracks', pillar: 'mossy_sandstone', trim: 'large_sandstone_blocks_01',
		stand: 'large_sandstone_blocks_01', wood: 'rough_wood', hdri: 'hikers_cave', env: 0.35, exposure: 0.92,
		fog: '#2a1a0c', fogDensity: 0.02, ambient: ['#ffcf9a', '#2a1a0c', 0.12], lamp: 'torch', light: '#ff9a3c', lightPower: 5,
		dust: '#ffd9a0', floorRepeat: 4, wallRepeat: 1.6
	},
	foundry: {
		wall: 'factory_brick', floor: 'concrete_floor_worn_001', ceil: 'rusty_corrugated_iron', pillar: 'rusty_metal_02', trim: 'rusty_metal_02',
		stand: 'rusty_metal_02', wood: 'rough_wood', hdri: 'industrial_workshop_foundry', env: 0.45, exposure: 0.92,
		fog: '#1c140e', fogDensity: 0.02, ambient: ['#ffd2a8', '#151210', 0.12], lamp: 'bulb', light: '#ffa45c', lightPower: 4.5,
		dust: '#ffc890', floorRepeat: 3, wallRepeat: 1.5, tint: '#6e625a'
	},
	starbase: {
		wall: 'metal_plate', floor: 'metal_plate_02', ceil: 'box_profile_metal_sheet', pillar: 'blue_metal_plate', trim: 'metal_plate_02',
		stand: 'blue_metal_plate', wood: 'metal_plate_02', hdri: 'hangar_interior', env: 0.5, exposure: 1.0,
		fog: '#060a1c', fogDensity: 0.02, ambient: ['#a8d8ff', '#0a0f2a', 0.18], lamp: 'strip', light: '#8fe8ff', lightPower: 3,
		dust: '#9fefff', floorRepeat: 3, wallRepeat: 1.3
	},
	castle: {
		wall: 'castle_brick_07', floor: 'monastery_stone_floor', ceil: 'dark_wooden_planks', pillar: 'medieval_blocks_02', trim: 'medieval_blocks_02',
		stand: 'medieval_blocks_02', wood: 'dark_wooden_planks', hdri: 'castle_zavelstein_cellar', env: 0.35, exposure: 0.92,
		fog: '#120e14', fogDensity: 0.02, ambient: ['#ffe0b0', '#14101a', 0.1], lamp: 'candle', light: '#ffc070', lightPower: 4,
		dust: '#ffe3b0', floorRepeat: 3, wallRepeat: 1.5, tint: '#6a625e'
	}
};

/** Where every lamp goes: chosen to sit between the hiding slots (dark corners stay dark). */
const LAMPS: [number, number][] = [[0, -1.45], [0, 1.45], [2, -1.3], [5, 1.35], [7, -1.35], [1, -1.55]];

export type Ctx = {
	zone: ZoneId; theme: Theme; scene: THREE.Scene; root: THREE.Group;
	updaters: ((dt: number, t: number) => void)[];
	/** things you can click for fun: they wobble (or do their own trick) */
	reactors: { obj: THREE.Object3D; react: () => void }[];
	lights: { light: THREE.PointLight | THREE.SpotLight; base: number; flicker: number }[];
	add: <T extends THREE.Object3D>(o: T) => T;
	mat: (id: string, repeat?: [number, number], extra?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial;
	box: (w: number, h: number, d: number, m: THREE.Material, at?: THREE.Vector3) => THREE.Mesh;
	decor: (id: string, size: number, at: THREE.Vector3, rotY?: number, opts?: { byHeight?: boolean; wobble?: boolean }) => Promise<THREE.Group>;
	lamp: (pos: THREE.Vector3, w: number) => void;
};

export type Built = {
	ctx: Ctx;
	/** world-space spot where a prop of each slot sits (its base), and the target size */
	slotSpots: { pos: THREE.Vector3; size: number; hang: boolean }[];
	door: { group: THREE.Group; proxy: THREE.Mesh; open: (v: boolean) => void; rattle: () => void };
	setLit: (v: boolean) => void;
};

/** Start fetching everything a zone needs (call during the intro screen). */
export function preloadZone(zone: ZoneId) {
	for (const id of Object.keys((manifest.props as Record<string, Record<string, string>>)[zone])) preload(id);
	for (const id of ZONE_DECOR[zone].models) preload(id);
}

export async function buildRoom(zone: ZoneId, scene: THREE.Scene): Promise<Built> {
	const theme = THEMES[zone];
	const root = new THREE.Group(); scene.add(root);
	const pending: Promise<unknown>[] = [];
	const ctx: Ctx = {
		zone, theme, scene, root, updaters: [], reactors: [], lights: [],
		add: (o) => { root.add(o); return o; },
		mat: (id, repeat = [1, 1], extra = {}) => pbr(id, repeat, extra),
		box: (w, h, d, m, at) => {
			const b = new THREE.Mesh(withAO(new THREE.BoxGeometry(w, h, d)), m);
			b.castShadow = b.receiveShadow = true; if (at) b.position.copy(at); root.add(b); return b;
		},
		decor: async (id, size, at, rotY = 0, opts = {}) => {
			const p = model(id, size, { byHeight: opts.byHeight });
			pending.push(p);
			const g = await p;
			g.position.copy(at); g.rotation.y = rotY; root.add(g);
			if (opts.wobble !== false) ctx.reactors.push({ obj: g, react: wobble(ctx, g) });
			return g;
		},
		lamp: (pos, w) => addLamp(ctx, pos, w)
	};

	// ---------- shell ----------
	const wallMat = ctx.mat(theme.wall, [WW / theme.wallRepeat, H / theme.wallRepeat]);
	for (let w = 0; w < 8; w++) {
		if (ZONE_DECOR[zone].customWall?.(ctx, w, wallMat)) continue;
		const m = new THREE.Mesh(withAO(new THREE.PlaneGeometry(WW + 0.02, H)), wallMat);
		m.position.copy(onWall(w, 0, H / 2)); faceIn(m, w); m.receiveShadow = true; root.add(m);
	}
	const span = R * 2.3;
	const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(span, span)), ctx.mat(theme.floor, [span / theme.floorRepeat, span / theme.floorRepeat]));
	floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
	const ceil = new THREE.Mesh(withAO(new THREE.PlaneGeometry(span, span)), ctx.mat(theme.ceil, [span / 2.5, span / 2.5]));
	ceil.rotation.x = Math.PI / 2; ceil.position.y = H; root.add(ceil);

	// corner pillars, cornice, skirting
	const tint = theme.tint ? { color: theme.tint } : {};
	const pillarMat = ctx.mat(theme.pillar, [0.6, H / 1.2], tint);
	const trimMat = ctx.mat(theme.trim, [WW / 1.2, 0.3], tint);
	const RC = R / Math.cos(Math.PI / 8);
	for (let w = 0; w < 8; w++) {
		const a = ((w + 0.5) * Math.PI) / 4;
		const p = ctx.box(0.5, H, 0.5, pillarMat, new THREE.Vector3(-Math.sin(a) * (RC - 0.12), H / 2, -Math.cos(a) * (RC - 0.12)));
		p.rotation.y = a;
		faceIn(ctx.box(WW, 0.34, 0.3, trimMat, onWall(w, 0, H - 0.17, 0.12)), w);
		faceIn(ctx.box(WW, 0.2, 0.12, trimMat, onWall(w, 0, 0.1, 0.05)), w);
	}

	// ---------- lighting ----------
	scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity);
	scene.background = new THREE.Color(theme.fog);
	const hemi = new THREE.HemisphereLight(theme.ambient[0], theme.ambient[1], theme.ambient[2]);
	scene.add(hemi);
	// one soft shadow-casting light from above, like a shaft from a hole in the roof
	const key = new THREE.SpotLight(theme.light, 14, 14, 0.95, 0.75, 1.6);
	key.position.set(0.4, H - 0.05, 0.6); key.target.position.set(0, 0, -0.5);
	key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
	scene.add(key, key.target);
	ctx.lights.push({ light: key, base: key.intensity, flicker: 0.04 });
	for (const [w, off] of LAMPS) addLamp(ctx, onWall(w, off, 2.3, 0.18), w);

	// dust in the air
	const dust = motes(260, new THREE.Box3(new THREE.Vector3(-R, 0.2, -R), new THREE.Vector3(R, H - 0.3, R)), theme.dust, 0.025, 0.45);
	root.add(dust.points); ctx.updaters.push((dt) => dust.update(dt));

	// ---------- stands for each slot ----------
	const standMat = ctx.mat(theme.stand, [0.35, 0.35], theme.tint ? { color: theme.tint } : {});
	const woodMat = ctx.mat(theme.wood, [1, 0.3]);
	const slotSpots = SLOTS.map((s) => stand(ctx, s, standMat, woodMat, pending));

	const door = exitDoor(ctx);
	await ZONE_DECOR[zone].build(ctx);
	await Promise.all(pending);

	let lit = false;
	const setLit = (v: boolean) => { lit = v; };
	ctx.updaters.push((dt, t) => {
		for (const l of ctx.lights) {
			const n = Math.sin(t * 13 + l.base) * 0.5 + Math.sin(t * 7.3 + l.base * 3) * 0.5;
			const target = l.base * (lit ? 2.2 : 1) * (1 + n * l.flicker);
			l.light.intensity += (target - l.light.intensity) * Math.min(1, dt * 12);
		}
		hemi.intensity += ((lit ? theme.ambient[2] * 2.4 : theme.ambient[2]) - hemi.intensity) * Math.min(1, dt * 4);
	});
	return { ctx, slotSpots, door, setLit };
}

// ---------- pieces ----------

function wobble(ctx: Ctx, g: THREE.Object3D) {
	let t0 = -1;
	const rz = g.rotation.z, rx = g.rotation.x;
	ctx.updaters.push((dt) => {
		if (t0 < 0) return;
		t0 += dt;
		const k = Math.exp(-t0 * 4) * Math.sin(t0 * 22) * 0.12;
		g.rotation.z = rz + k; g.rotation.x = rx + k * 0.5;
		if (t0 > 1.5) { t0 = -1; g.rotation.z = rz; g.rotation.x = rx; }
	});
	return () => { t0 = 0; };
}

function addLamp(ctx: Ctx, pos: THREE.Vector3, w: number) {
	const { theme } = ctx;
	const g = new THREE.Group(); g.position.copy(pos); faceIn(g, w); ctx.root.add(g);
	const metal = new THREE.MeshStandardMaterial({ color: '#2a2420', metalness: 0.9, roughness: 0.45 });
	let flameAt = new THREE.Vector3(0, 0.25, 0.22), flick = 0.18;
	if (theme.lamp === 'torch') {
		const wood = ctx.mat('rough_wood', [0.3, 1]);
		const stick = new THREE.Mesh(withAO(new THREE.CylinderGeometry(0.035, 0.025, 0.55, 8)), wood);
		stick.position.set(0, 0, 0.2); stick.rotation.x = 0.35; stick.castShadow = true; g.add(stick);
		const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), metal); ring.position.set(0, -0.05, 0.18); ring.rotation.x = Math.PI / 2; g.add(ring);
		const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.2), metal); bracket.position.set(0, -0.05, 0.08); g.add(bracket);
		const f = flame(0.42, '#ff7a1a'); f.position.set(0, 0.24, 0.29); g.add(f);
		ctx.updaters.push((dt) => ((f.material as THREE.ShaderMaterial).uniforms.t.value += dt));
		flameAt = new THREE.Vector3(0, 0.45, 0.32);
	} else if (theme.lamp === 'candle') {
		const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 16), metal); plate.position.set(0, 0, 0.18); g.add(plate);
		const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.18), metal); arm.position.set(0, -0.02, 0.09); g.add(arm);
		const wax = new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.6 });
		for (const dx of [-0.05, 0.05]) {
			const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16 + Math.random() * 0.05, 10), wax);
			c.position.set(dx, 0.09, 0.18); c.castShadow = true; g.add(c);
			const f = flame(0.11, '#ffb040'); f.position.set(dx, 0.18, 0.18); g.add(f);
			ctx.updaters.push((dt) => ((f.material as THREE.ShaderMaterial).uniforms.t.value += dt));
		}
		flameAt = new THREE.Vector3(0, 0.28, 0.25); flick = 0.12;
	} else if (theme.lamp === 'bulb') {
		const glass = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb060', emissiveIntensity: 3.2, roughness: 0.2 });
		const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), glass); bulb.position.set(0, 0, 0.2); g.add(bulb);
		const cage = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ color: '#222', metalness: 1, roughness: 0.4, wireframe: true }));
		cage.position.copy(bulb.position); g.add(cage);
		const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 12), metal); base.rotation.x = Math.PI / 2; base.position.set(0, 0, 0.07); g.add(base);
		flameAt = new THREE.Vector3(0, 0, 0.32); flick = 0.05;
	} else {
		const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.04), new THREE.MeshStandardMaterial({ color: '#bff6ff', emissive: '#7ef9ff', emissiveIntensity: 4 }));
		strip.position.set(0, 0, 0.03); g.add(strip);
		const hous = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: '#2b3444', metalness: 0.8, roughness: 0.35 }));
		hous.position.set(0, 0, 0.0); g.add(hous);
		flameAt = new THREE.Vector3(0, -0.1, 0.35); flick = 0.015;
	}
	const l = new THREE.PointLight(theme.light, theme.lightPower, 11, 1.8);
	l.position.copy(flameAt); g.add(l);
	ctx.lights.push({ light: l, base: theme.lightPower, flicker: flick });
}

function stand(ctx: Ctx, s: Slot, standMat: THREE.Material, woodMat: THREE.Material, pending: Promise<unknown>[]) {
	const { zone } = ctx;
	const sci = zone === 'starbase';
	const glow = new THREE.MeshStandardMaterial({ color: '#7ef9ff', emissive: '#7ef9ff', emissiveIntensity: 2.5 });
	switch (s.kind) {
		case 'pedestal': {
			const at = onWall(s.wall, s.off, 0, s.wall === 4 ? 0.5 : 0.95);
			const col = new THREE.Mesh(withAO(sci ? new THREE.CylinderGeometry(0.22, 0.28, 0.9, 24) : new THREE.CylinderGeometry(0.2, 0.22, 0.86, 16)), standMat);
			col.position.copy(at).setY(0.55); col.castShadow = col.receiveShadow = true; ctx.root.add(col);
			ctx.box(0.6, 0.12, 0.6, standMat, at.clone().setY(0.06));
			const cap = ctx.box(0.56, 0.1, 0.56, standMat, at.clone().setY(1.03));
			if (sci) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.015, 8, 40), glow); ring.rotation.x = Math.PI / 2; ring.position.copy(at).setY(1.09); ctx.root.add(ring); }
			faceIn(cap, s.wall);
			return { pos: at.clone().setY(1.08), size: 0.5, hang: false };
		}
		case 'shelf':
		case 'high': {
			const y = s.kind === 'high' ? 2.75 : 1.35, w = s.kind === 'high' ? 1.3 : 1.05;
			const at = onWall(s.wall, s.off, y, 0.19);
			faceIn(ctx.box(w, 0.07, 0.36, woodMat, at), s.wall);
			for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) {
				const b = ctx.box(0.05, 0.22, 0.05, woodMat, onWall(s.wall, s.off + dx, y - 0.13, 0.05)); faceIn(b, s.wall);
				const br = ctx.box(0.04, 0.04, 0.3, woodMat, onWall(s.wall, s.off + dx, y - 0.07, 0.17)); faceIn(br, s.wall);
			}
			return { pos: at.clone().setY(y + 0.035), size: 0.42, hang: false };
		}
		case 'niche': {
			const at = onWall(s.wall, s.off, 0, 0);
			const dark = new THREE.MeshStandardMaterial({ color: '#0d0905', roughness: 1 });
			faceIn(ctx.box(1.05, 1.45, 0.06, dark, at.clone().setY(1.75).add(dirOf(s.wall).multiplyScalar(-0.02))), s.wall);
			for (const dx of [-0.6, 0.6]) faceIn(ctx.box(0.16, 1.6, 0.36, standMat, onWall(s.wall, s.off + dx, 1.75, 0.16)), s.wall);
			faceIn(ctx.box(1.36, 0.18, 0.4, standMat, onWall(s.wall, s.off, 2.6, 0.18)), s.wall);
			faceIn(ctx.box(1.2, 0.12, 0.42, standMat, onWall(s.wall, s.off, 1.0, 0.18)), s.wall);
			const pos = onWall(s.wall, s.off, 1.06, 0.2);
			const l = new THREE.PointLight(ctx.theme.light, 0.8, 2.2, 1.5); l.position.copy(onWall(s.wall, s.off, 2.35, 0.25)); ctx.root.add(l);
			ctx.lights.push({ light: l, base: 0.8, flicker: 0.05 });
			return { pos, size: 0.48, hang: false };
		}
		case 'corner': return { pos: onWall(s.wall, s.off, 0, 0.55), size: 0.5, hang: false };
		case 'table': {
			const at = onWall(s.wall, s.off, 0, 0.85);
			const top = ctx.box(1.3, 0.08, 0.75, woodMat, at.clone().setY(0.78)); faceIn(top, s.wall);
			for (const [dx, dz] of [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]]) {
				const leg = ctx.box(0.07, 0.74, 0.07, woodMat, at.clone().add(rightOf(s.wall).multiplyScalar(dx)).add(dirOf(s.wall).multiplyScalar(dz)).setY(0.37));
				faceIn(leg, s.wall);
			}
			return { pos: at.clone().setY(0.82), size: 0.45, hang: false };
		}
		case 'crate': {
			const at = onWall(s.wall, s.off, 0, 0.75);
			const id = zone === 'foundry' ? 'Barrel_01' : zone === 'starbase' ? 'utility_box_01' : 'wooden_crate_01';
			const spot = { pos: at.clone().setY(0.8), size: 0.42, hang: false };
			const p = model(id, 0.8, { byHeight: true }).then((g) => {
				g.position.copy(at); faceIn(g, s.wall); ctx.root.add(g);
				const top = new THREE.Box3().setFromObject(g).max.y; spot.pos.y = top;
			});
			pending.push(p);
			return spot;
		}
		case 'floor': {
			const at = dirOf(s.wall).multiplyScalar(2.1);
			const rug = new THREE.Mesh(withAO(new THREE.CircleGeometry(0.75, 40)),
				sci ? new THREE.MeshStandardMaterial({ color: '#0b2030', emissive: '#1a5a70', emissiveIntensity: 0.6, metalness: 0.8, roughness: 0.3 }) : ctx.mat(ctx.theme.stand, [1, 1]));
			rug.rotation.x = -Math.PI / 2; rug.position.copy(at).setY(0.012); rug.receiveShadow = true; ctx.root.add(rug);
			const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.82, 48), sci ? glow : new THREE.MeshStandardMaterial({ color: '#b58a3a', metalness: 1, roughness: 0.35 }));
			ring.rotation.x = -Math.PI / 2; ring.position.copy(at).setY(0.014); ctx.root.add(ring);
			return { pos: at.clone().setY(0.02), size: 0.55, hang: false };
		}
		case 'hang': {
			const at = dirOf(s.wall).multiplyScalar(2.4).setY(2.95);
			return { pos: at, size: 0.42, hang: true };
		}
	}
}

/** Arched exit on wall 4 with a door that swings open onto crystal light. */
function exitDoor(ctx: Ctx) {
	const w = 4, { zone } = ctx;
	const group = new THREE.Group(); group.position.copy(onWall(w, 0, 0, 0.02)); faceIn(group, w); ctx.root.add(group);
	const DW = 1.6, DH = 2.6;
	const frameMat = ctx.mat(ctx.theme.trim, [0.4, 1.4]);
	const mk = (gw: number, gh: number, gd: number, m: THREE.Material, x: number, y: number, z: number) => {
		const b = new THREE.Mesh(withAO(new THREE.BoxGeometry(gw, gh, gd)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; group.add(b); return b;
	};
	mk(0.28, DH + 0.3, 0.36, frameMat, -DW / 2 - 0.14, (DH + 0.3) / 2, 0.12);
	mk(0.28, DH + 0.3, 0.36, frameMat, DW / 2 + 0.14, (DH + 0.3) / 2, 0.12);
	mk(DW + 0.84, 0.34, 0.42, frameMat, 0, DH + 0.3, 0.14);
	// the light beyond
	const beyond = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ color: '#7ef9ff' }));
	beyond.position.set(0, DH / 2, 0.005); beyond.visible = false; group.add(beyond);
	const glowL = new THREE.PointLight('#7ef9ff', 0, 7, 1.5); glowL.position.set(0, 1.6, 0.6); group.add(glowL);
	// door leaf, hinged on the left
	const hinge = new THREE.Group(); hinge.position.set(-DW / 2, 0, 0.06); group.add(hinge);
	const leafMat = zone === 'starbase' ? ctx.mat('blue_metal_plate', [1, 1.6]) : zone === 'foundry' ? ctx.mat('rusty_metal_02', [1, 1.6]) : ctx.mat('dark_wooden_planks', [1, 1.6]);
	const leaf = new THREE.Mesh(withAO(new THREE.BoxGeometry(DW, DH, 0.09)), leafMat);
	leaf.position.set(DW / 2, DH / 2, 0); leaf.castShadow = leaf.receiveShadow = true; hinge.add(leaf);
	const iron = new THREE.MeshStandardMaterial({ color: '#2d2a26', metalness: 1, roughness: 0.5 });
	for (const y of [0.45, DH - 0.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(DW * 0.9, 0.08, 0.03), iron); b.position.set(DW / 2, y, 0.06); hinge.add(b); }
	const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 16), iron); handle.position.set(DW - 0.2, 1.1, 0.08); hinge.add(handle);
	// sign
	const label = signPlane('EXIT');
	label.position.set(0, DH + 0.3, 0.36); group.add(label);
	const lock = emojiSprite('🔒', 128); lock.scale.setScalar(0.32); lock.position.set(DW / 2 - 0.25, 1.35, 0.25); group.add(lock);
	const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: '#bff9ff', emissive: '#4fe6ff', emissiveIntensity: 2.2, metalness: 0.1, roughness: 0.05 }));
	crystal.scale.y = 1.5; crystal.position.set(0, 1.5, 0.35); crystal.visible = false; group.add(crystal);
	const proxy = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.4, DH + 0.4, 0.8), new THREE.MeshBasicMaterial()); proxy.visible = false;
	proxy.position.set(0, DH / 2, 0.3); group.add(proxy);

	let openAmt = 0, want = 0, rattleT = -1;
	ctx.updaters.push((dt, t) => {
		openAmt += (want - openAmt) * Math.min(1, dt * 1.6);
		hinge.rotation.y = -openAmt * 1.85;
		beyond.visible = openAmt > 0.01; crystal.visible = openAmt > 0.3; lock.visible = openAmt < 0.05;
		glowL.intensity = openAmt * (14 + Math.sin(t * 3) * 3);
		crystal.rotation.y += dt * 1.5; crystal.position.y = 1.5 + Math.sin(t * 2) * 0.08;
		(label.material as THREE.MeshStandardMaterial).emissiveIntensity = want ? 1.6 + Math.sin(t * 5) * 0.8 : 0.6;
		if (rattleT >= 0) {
			rattleT += dt;
			hinge.rotation.y += Math.sin(rattleT * 50) * 0.02 * Math.exp(-rattleT * 5);
			lock.position.x = DW / 2 - 0.25 + Math.sin(rattleT * 40) * 0.03 * Math.exp(-rattleT * 5);
			if (rattleT > 1) rattleT = -1;
		}
	});
	return { group, proxy, open: (v: boolean) => (want = v ? 1 : 0), rattle: () => (rattleT = 0) };
}

function signPlane(text: string) {
	const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
	const g = cv.getContext('2d')!;
	g.fillStyle = '#141008'; g.fillRect(0, 0, 512, 128);
	g.strokeStyle = '#c99a52'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 116);
	g.font = '800 84px Cinzel, serif'; g.fillStyle = '#ffe9b0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 70);
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
	const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.6 });
	return new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), m);
}
