// Tops, bottoms, shoes and costumes as skinned garments on the body skeleton.
// Skirts/tutus/gowns are verlet cloth (ring chains on the hips); hoodie strings dangle on chains.
import * as THREE from 'three';
import { V, tube, mesh, clothMat, metal, plastic, weave, knit, shade, mix, ellipsoid } from './kit.ts';
import { colourOf } from './catalog.ts';
import type { Ctx } from './parts.ts';
import { garments, shape, openTube, band, patch, seam, path, smoothPath, skirt, dangle, PRINT, UP, ringPoint, onTorso, torsoBone, type G } from './clothes-kit.ts';
import { detailed, grained, button, rivet, eyelet, stitchLine, stitchMat as stitchMatOf, placeOn, zipMat, zipPull, label, type Grain, type Layout } from './clothes-detail.ts';
import { buildShoes } from './clothes-shoes.ts';
import { buildOutfit } from './clothes-outfits.ts';

/** a cloth material with a tiling surface texture (colour variation + relief). `knit` = ribbed by default. */
export const fabric = (c: string, map?: THREE.Texture | null, o: { rough?: number; knit?: boolean; side?: THREE.Side; sheen?: number; grain?: Grain | false; strength?: number } = {}) => {
	const m = clothMat({ color: map ? '#ffffff' : c, map: map ?? null, rough: o.rough ?? 0.85, normalMap: o.knit ? knit() : weave(), side: o.side, sheen: o.sheen });
	return o.grain === false ? m : grained(m, o.grain ?? (o.knit ? 'rib' : 'twill'), o.strength ?? 0.8);
};
const STITCH = '#f4efe2';

export const heroAccent = (b: string) => (b === '#4a6fa5' ? '#e0483a' : b);

export function buildClothes(ctx: Ctx) {
	const g = garments(ctx);
	const L = ctx.look;
	const topC = colourOf(L.topColour, '#3a7fd8'), botC = colourOf(L.bottomColour, '#4a6fa5');
	ctx.flags.outfit = L.outfit;
	if (L.outfit) {
		const forced = buildOutfit(g, L.outfit, topC, botC);
		buildShoes(ctx, forced ?? L.shoes ?? 'shoes-sneakers', forced === 'force-hero' ? heroAccent(botC) : topC);
		return;
	}
	bottom(g, L.bottom ?? 'bottom-jeans', botC);
	top(g, L.top ?? 'top-tee', topC);
	buildShoes(ctx, L.shoes ?? 'shoes-sneakers', topC);
}

// ------------------------------------------------------------------ tops
type TopKind = { grow: number; sleeve: number; map: THREE.Texture | null; colour: string; knit?: boolean; rough?: number; sheen?: number; hem?: number; puff?: number; grain?: Grain };

/** torso + sleeves + collar; returns the torso rings it used */
export function shirt(g: G, k: TopKind) {
	const hem = k.hem ?? 0.5;
	const t = shape(g.torso(k.grow, hem, 0.775), (u) => 0.004 * Math.sin(u * Math.PI) - 0.002 * u + 0.012 * Math.max(0, 1 - u * 6));
	if (k.map) k.map.repeat.x = -Math.abs(k.map.repeat.x); // tube u runs right→left across the front: flip so prints read correctly
	const base = fabric(k.colour, k.map, { knit: k.knit, rough: k.rough, sheen: k.sheen, grain: false });
	const gr = k.grain ?? 'jersey';
	const mat = detailed(base, 'torso', gr), sleeveMat = detailed(base, k.sleeve < 0.6 ? 'sleeveShort' : 'sleeveLong', gr);
	const inner = g.torso(0.001, hem, 0.775);
	// hem rolls in at the bottom, neckline rolls in at the top
	const rings = [...t];
	const top = rings.at(-1)!;
	rings.push({ ...top, p: top.p.clone().add(V(0, 0.008, 0)), rx: 0.036, rz: 0.035 });
	g.add(tube([{ ...rings[0], p: rings[0].p.clone().add(V(0, 0.004, 0)), rx: inner[0].rx + 0.002, rz: (inner[0].rz ?? 0) + 0.002 }, ...rings], { radial: 36, open: true, up: UP }), mat);
	if (k.sleeve > 0) [0, 1].forEach((i) => {
		const skin = g.arm(i, 0, k.sleeve);
		const sl = shape(g.arm(i, k.grow * 0.85, k.sleeve), (u) => (k.puff ?? 0.004) * Math.sin(Math.min(1, u) * Math.PI) + (k.sleeve < 0.6 ? 0.006 * u : 0));
		g.add(openTube(sl, skin.at(-1)!.rx + 0.002, 'cap'), sleeveMat);
	});
	return t;
}
const collarBand = (g: G, mat: THREE.Material, h = 0.012, out = 0.004) => g.add(band(shape(g.torso(0, 0.768, 0.79), (u) => 0.012 + out - u * 0.006), 0.003, 0.03), mat);
const cuffs = (g: G, k: TopKind, mat: THREE.Material) => [0, 1].forEach((i) => {
	const r = g.arm(i, k.grow * 0.85 + 0.004, 1, 0.9);
	g.add(band(r, 0.002, g.arm(i, 0, 1).at(-1)!.rx + 0.002), mat);
});
const hemBand = (g: G, k: TopKind, mat: THREE.Material) => g.add(band(shape(g.torso(k.grow + 0.004, k.hem ?? 0.5, (k.hem ?? 0.5) + 0.028), (u) => 0.012 * Math.max(0, 1 - u * 1.2)), 0.002, 0.085), mat);

function top(g: G, id: string, c: string) {
	const ctx = g.ctx;
	const rib = (col: string) => fabric(col, null, { knit: true, rough: 0.9, grain: 'rib', strength: 1 });
	const tee = (map: THREE.Texture | null, colour = c): TopKind => ({ grow: 0.012, sleeve: 0.36, map, colour, grain: 'jersey' });
	switch (id) {
		case 'top-tank': {
			const k: TopKind = { grow: 0.01, sleeve: 0, map: null, colour: c };
			const t = shape(g.torso(k.grow, 0.5, 0.73), (u) => 0.003 * Math.sin(u * Math.PI) + 0.012 * Math.max(0, 1 - u * 6));
			const mat = detailed(fabric(c, PRINT.plain(c), { grain: false }), 'torso', 'rib', 0.9);
			const inner = g.torso(0.001, 0.5, 0.73);
			g.add(openTube(t, inner.at(-1)!.rx + 0.002, inner[0].rx + 0.002), mat);
			const trim = rib(shade(c, 0.85));
			[1, -1].forEach((s) => {
				const pts = smoothPath([V(s * 0.05, 0.725, 0.066), V(s * 0.062, 0.765, 0.04), V(s * 0.066, 0.782, 0.0), V(s * 0.062, 0.768, -0.04), V(s * 0.05, 0.725, -0.064)], 16);
				g.add(tube(path(pts, 0.0065, [[g.ix.chest, 1]]).map((r) => ({ ...r, rz: 0.0028 })), { radial: 10, up: V(0, 1, 0) }), trim);
			});
			hemTag(g, 0.5, k.grow, shade(c, 0.6));
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-stripe': { const k = tee(PRINT.stripes(c)); shirt(g, k); collarBand(g, rib(c)); hemTag(g, 0.5, k.grow, '#e0483a'); ctx.flags.bulkyTop = k.grow; return; }
		case 'top-flame': { const k = tee(PRINT.flame(c)); shirt(g, k); collarBand(g, rib(shade(c, 0.8))); hemTag(g, 0.5, k.grow, '#1b1b1b'); ctx.flags.bulkyTop = k.grow; return; }
		case 'top-jersey': {
			const trim = c === '#f2f0ea' ? '#3a7fd8' : '#ffffff';
			const k: TopKind = { grow: 0.014, sleeve: 0.4, map: PRINT.jersey(c, trim, String(L10(ctx))), colour: c, puff: 0.006, grain: 'mesh' };
			shirt(g, k);
			[0, 1].forEach((i) => g.add(band(g.arm(i, 0.02, 0.4, 0.34), 0.001, g.arm(i, 0, 0.4).at(-1)!.rx + 0.002), rib(trim)));
			collarBand(g, rib(trim));
			// side panels in a contrast mesh
			[1, -1].forEach((s) => g.add(patch(g.torso(k.grow + 0.0025, 0.52, 0.71), s * (Math.PI / 2 - 0.18), s * (Math.PI / 2 + 0.18), 0, { cols: 6 }), fabric(trim, null, { grain: 'mesh', strength: 1 })));
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-sweater': {
			const k: TopKind = { grow: 0.017, sleeve: 0.9, map: PRINT.knitBand(c), colour: c, knit: true, rough: 0.95, puff: 0.007, grain: 'knit' };
			shirt(g, k); collarBand(g, rib(c), 0.016, 0.008); cuffs(g, k, rib(c)); hemBand(g, k, rib(c));
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-flannel': {
			const k: TopKind = { grow: 0.014, sleeve: 0.92, map: PRINT.plaid(c), colour: c, grain: 'canvas' };
			const t = shirt(g, k); cuffs(g, k, fabric(shade(c, 0.6), PRINT.plaid(shade(c, 0.8)), { grain: 'canvas' }));
			placket(g, t, k.grow, plastic('#f0e8d8', 0.35), fabric(shade(c, 0.9), PRINT.plaid(c), { grain: 'canvas' }));
			collarFlaps(g, fabric(c, PRINT.plaid(c), { grain: 'canvas' }), k.grow);
			// chest pocket with flap and button
			chestPocket(g, k.grow, 0.7, fabric(shade(c, 0.95), PRINT.plaid(c), { grain: 'canvas' }), plastic('#f0e8d8', 0.35));
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-bomber': {
			const k: TopKind = { grow: 0.026, sleeve: 0.9, map: null, colour: c, rough: 0.38, sheen: 0.6, puff: 0.012, hem: 0.475, grain: 'satin' };
			const t = shirt(g, k);
			const ribC = shade(c, 0.45), rmat = fabric(ribC, PRINT.stripes(ribC, '#f2a33a', 3), { knit: true, grain: 'rib', strength: 1 });
			cuffs(g, k, rmat); hemBand(g, k, rmat); collarBand(g, rmat, 0.018, 0.012);
			// zip: tape + teeth strip down the front, and a pull at the top
			const zr = seam(t, 0, 0.0035, 0.0062, 1, t.length - 2).map((r) => ({ ...r, rz: 0.0016 }));
			g.add(tube(zr, { radial: 16, up: V(0, 0, 1) }), zipMat(shade(c, 0.5), '#cfd3d8', 70));
			const zt = onTorso(g, k.grow, 0.735, 0, 0.0062);
			placeOn(g.ctx.rig.chest, zipPull(), zt.p, zt.n);
			// sleeve pocket (satin with a zip and a woven badge)
			const pk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.008), detailed(fabric(shade(c, 0.85), null, { rough: 0.4, grain: false }), null, 'satin', 0.6));
			g.on(g.ctx.rig.arm[0], pk, V(0.138, 0.67, 0.012)).rotation.set(0, 0.25, -0.2);
			mesh(new THREE.BoxGeometry(0.024, 0.003, 0.002), metal('#cfd3d8', 0.3), pk, [0, 0.013, 0.0045]);
			const patchL = label('★', '#f2a33a', shade(c, 0.6), 0.026, 0.02, 0.0015);
			const lp = onTorso(g, k.grow, 0.69, 0.55, 0.001); placeOn(g.ctx.rig.chest, patchL, lp.p, lp.n);
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-denim': {
			const dc = c === '#f2f0ea' ? '#4a6fa5' : mix(c, '#4a6fa5', 0.55);
			const k: TopKind = { grow: 0.024, sleeve: 0.9, map: PRINT.jacket(dc, '#f6f4ee'), colour: c, rough: 0.9, puff: 0.006, grain: 'denim' };
			shirt(g, k);
			const den = fabric('#fff', PRINT.denim(dc), { grain: 'denim', strength: 1 });
			cuffs(g, k, den); hemBand(g, k, den);
			collarFlaps(g, den, k.grow + 0.004, 1.25);
			const copper = metal('#c98a3a', 0.32);
			[1, -1].forEach((s) => {
				const p = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.006), den);
				g.on(g.ctx.rig.chest, p, V(s * 0.045, 0.69, 0.088)).rotation.y = s * 0.3;
				// flap + shank button
				mesh(new THREE.BoxGeometry(0.038, 0.012, 0.004), den, p, [0, 0.012, 0.004]);
				p.add(button(0.0048, copper, '#9a6020').translateY(0.009).translateZ(0.0065));
				[-0.016, 0.016].forEach((x) => p.add(rivet(0.0018).translateX(x).translateY(0.013).translateZ(0.006)));
			});
			// front buttons each side of the opening
			for (const y of [0.52, 0.58, 0.64, 0.7]) [1, -1].forEach((s) => { const q = onTorso(g, k.grow, y, s * 0.2, 0.002); placeOn(torsoBone(g, y), button(0.0045, copper, '#9a6020'), q.p, q.n); });
			ctx.flags.bulkyTop = k.grow; return;
		}
		case 'top-hoodie':
		case 'top-galaxy': {
			const map = id === 'top-galaxy' ? PRINT.galaxy() : null;
			const k: TopKind = { grow: 0.022, sleeve: 0.92, map, colour: c, knit: false, puff: 0.012, hem: 0.48, grain: 'heather' };
			shirt(g, k);
			const rmat = map ? rib('#3a1d6a') : rib(shade(c, 0.85));
			cuffs(g, k, rmat); hemBand(g, k, rmat);
			const hm = map ? fabric('#fff', map, { grain: 'heather', strength: 1 }) : fabric(c, null, { grain: 'heather', strength: 1 });
			hood(g, hm, fabric(shade(c, 0.55), null, { grain: 'jersey' }), k.grow);
			// kangaroo pocket with topstitched edges
			const pocket = mesh(ellipsoid(0.07, 0.034, 0.014), map ? hm : fabric(shade(c, 0.95), null, { grain: 'heather', strength: 1 }));
			g.on(g.ctx.rig.spine, pocket, V(0, 0.545, 0.084)).scale.set(1, 1, 0.8);
			mesh(new THREE.TorusGeometry(0.035, 0.0018, 4, 30, Math.PI), fabric(shade(c, 0.7)), pocket, [0, 0.022, 0.012]).rotation.z = Math.PI;
			const thread = map ? '#c9b8ff' : mix(c, '#ffffff', 0.55);
			const pp = (x: number, y: number) => onTorso(g, k.grow + 0.0095, y, x, 0).p;
			stitchLine(g.ctx.rig.spine, [pp(-0.62, 0.518), pp(-0.5, 0.56), pp(-0.32, 0.574)], thread, 0.0008);
			stitchLine(g.ctx.rig.spine, [pp(0.62, 0.518), pp(0.5, 0.56), pp(0.32, 0.574)], thread, 0.0008);
			stitchLine(g.ctx.rig.spine, [pp(-0.3, 0.578), pp(0, 0.581), pp(0.3, 0.578)], thread, 0.0008);
			// drawstrings through metal eyelets, with plastic aglets
			const sm = fabric('#f4f1ea', null, { rough: 0.7, grain: 'rib' }), tip = plastic('#d8dce2', 0.25);
			[1, -1].forEach((s) => {
				const at = V(s * 0.024, 0.758, 0.072);
				dangle(g, g.ctx.rig.chest, at, { len: 0.085, r: 0.0026, mat: sm, segs: 3, stiffness: 0.03, tip, tipLen: 0.16 });
				placeOn(g.ctx.rig.chest, eyelet(0.0042), at.clone().add(V(0, 0.002, 0.004)), V(0, 0.25, 1));
			});
			hemTag(g, 0.48, k.grow + 0.004, map ? '#ffd84a' : shade(c, 0.5));
			ctx.flags.hood = true; ctx.flags.bulkyTop = k.grow; return;
		}
		default: { const k = tee(PRINT.plain(c)); shirt(g, k); collarBand(g, rib(shade(c, 0.85))); hemTag(g, 0.5, k.grow, shade(c, 0.55)); ctx.flags.bulkyTop = k.grow; }
	}
}
/** a little folded woven tab sewn into the left side seam at the hem */
function hemTag(g: G, hem: number, grow: number, col: string) {
	const q = onTorso(g, grow, hem + 0.022, 1.15, 0.0015);
	const t = label('', col, '#ffffff', 0.009, 0.014, 0.0012);
	placeOn(torsoBone(g, hem + 0.02), t, q.p, q.n);
}
function chestPocket(g: G, grow: number, y: number, mat: THREE.Material, btn: THREE.Material) {
	const q = onTorso(g, grow, y, 0.42, 0.0025);
	const p = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.003), mat);
	placeOn(g.ctx.rig.chest, p, q.p, q.n);
	mesh(new THREE.BoxGeometry(0.034, 0.011, 0.003), mat, p, [0, 0.014, 0.0026]);
	p.add(button(0.0038, btn).translateY(0.011).translateZ(0.0045));
}
const L10 = (ctx: Ctx) => (ctx.look.skin === 'skin-1' ? 7 : 10);

function placket(g: G, t: ReturnType<typeof shape>, grow: number, btnMat: THREE.Material, mat: THREE.Material) {
	g.add(tube(seam(t, 0, 0.002, 0.008, 0, t.length - 2).map((r) => ({ ...r, rz: 0.002 })), { radial: 8, up: V(0, 0, 1) }), mat);
	for (let k = 2; k < t.length - 2; k += 5) {
		const p = ringPoint(t[k], 0, 0.0035);
		placeOn(torsoBone(g, t[k].p.y), button(0.0048, btnMat, '#e8dcc6'), p, V(0, 0, 1));
	}
	void grow;
}
function collarFlaps(g: G, mat: THREE.Material, grow: number, size = 1) {
	[1, -1].forEach((s) => {
		const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.lineTo(0.038 * size, 0.006); shp.lineTo(0.012 * size, -0.04 * size); shp.closePath();
		const geo = new THREE.ExtrudeGeometry(shp, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 });
		const m = new THREE.Mesh(geo, mat);
		g.on(g.ctx.rig.chest, m, V(s * 0.006, 0.787, 0.04 + grow * 0.6));
		m.rotation.set(-0.5, s > 0 ? -0.35 : Math.PI + 0.35, s > 0 ? 0 : Math.PI);
	});
}
function hood(g: G, mat: THREE.Material, inner: THREE.Material, grow: number) {
	// the hood lies down behind the neck: a thick rolled rim over a soft back panel
	const rim = smoothPath([V(0.05, 0.775, 0.045), V(0.075, 0.79, -0.005), V(0.05, 0.8, -0.062), V(0, 0.805, -0.078), V(-0.05, 0.8, -0.062), V(-0.075, 0.79, -0.005), V(-0.05, 0.775, 0.045)], 30);
	g.add(tube(path(rim, (u) => 0.018 + 0.008 * Math.sin(u * Math.PI), [[g.ix.chest, 1]]), { radial: 16, up: V(0, 1, 0) }), mat);
	const back = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
	back.scale.set(0.085, 0.075, 0.035);
	g.on(g.ctx.rig.chest, back, V(0, 0.735, -0.068 - grow * 0.6)).rotation.set(-1.9, 0, 0);
	const lining = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), inner);
	lining.scale.set(0.05, 0.03, 0.012);
	g.on(g.ctx.rig.chest, lining, V(0, 0.803, -0.06)).rotation.set(-0.3, 0, 0);
}

// ------------------------------------------------------------------ bottoms
/** pelvis + legs; `to` is how far down the legs go (1 = ankle) */
export function trousers(g: G, mat: THREE.Material, o: { grow?: number; to?: number; flare?: number; cuff?: THREE.Material; gather?: number; waist?: number; grain?: Grain; strength?: number } = {}) {
	const gr = o.grow ?? 0.009, to = o.to ?? 1, grn = o.grain ?? 'twill';
	const legLayout: Layout = to >= 0.9 ? 'leg' : 'legShort';
	const pm = detailed(mat, 'pelvis', grn, o.strength ?? 1), lm = detailed(mat, legLayout, grn, o.strength ?? 1);
	// pelvis: snug at the crotch (it sits between the legs), full growth from the hips up
	g.add(tube(shape(g.torso(0, 0.425, o.waist ?? 0.565), (_, r) => pelvisGrow(gr, r.p.y)), { radial: 36, capEnd: false, up: UP }), pm);
	[0, 1].forEach((i) => {
		const skin = g.leg(i, 0, to);
		const r = shape(g.leg(i, gr + 0.003, to), (u) => (o.flare ?? 0) * u * u + (to < 0.6 ? 0.008 * u : 0) - (o.gather ?? 0) * Math.max(0, (u - 0.85) / 0.15) * 0.8);
		g.add(openTube(r, skin.at(-1)!.rx + 0.002, 'cap'), lm);
		if (o.cuff) g.add(band(g.leg(i, gr + 0.004, to, to - 0.06), 0.001, skin.at(-1)!.rx + 0.002), o.cuff);
	});
}
const pelvisGrow = (gr: number, y: number) => 0.003 + (gr - 0.003) * Math.min(1, Math.max(0, (y - 0.46) / 0.05));
function waistband(g: G, mat: THREE.Material, grow = 0.011) {
	g.add(band(g.torso(grow, 0.535, 0.565), 0.001, 0.07), mat);
}
/** five-pocket jeans hardware: fly, pocket openings, rivets, back pockets, belt loops, button, leather patch */
function jeanDetails(g: G, gr: number, c: string, den: THREE.Material) {
	const hips = g.ctx.rig.hips, thread = '#e2a24a', copper = '#c98a3a';
	const on = (y: number, a: number, out = 0.0007) => onTorso(g, pelvisGrow(gr, y), y, a, out).p;
	// fly J-stitch
	stitchLine(hips, [on(0.515, -0.17), on(0.495, -0.17), on(0.482, -0.12), on(0.476, -0.02)], thread);
	// front pocket openings (double stitched) + rivets
	[1, -1].forEach((s) => {
		const curve = (o: number) => [on(0.534, s * (0.5 + o)), on(0.52, s * (0.62 + o)), on(0.503, s * (0.95 + o * 0.5)), on(0.497, s * (1.28 + o * 0.3))];
		stitchLine(hips, curve(0), '#1d2a44', 0.0011, 120);
		stitchLine(hips, curve(0.06), thread);
		for (const [y, a] of [[0.499, 1.26]]) { const q = onTorso(g, pelvisGrow(gr, y), y, s * a, 0.0005); placeOn(hips, rivet(0.0021, copper), q.p, q.n); }
	});
	// back pockets: a patch of denim with a stitched shield outline + a little red tab
	[1, -1].forEach((s) => {
		const a0 = Math.PI + s * 0.2, a1 = Math.PI + s * 0.82;
		g.add(patch(shape(g.torso(gr + 0.0022, 0.468, 0.527), () => 0), Math.min(a0, a1), Math.max(a0, a1), 0, { cols: 10 }), den);
		const o = (y: number, a: number) => onTorso(g, gr + 0.0022, y, Math.PI + s * a, 0.0009).p;
		stitchLine(hips, [o(0.524, 0.25), o(0.48, 0.27), o(0.47, 0.51), o(0.48, 0.77), o(0.524, 0.79)], thread);
		stitchLine(hips, [o(0.519, 0.26), o(0.519, 0.78)], thread);
		if (s > 0) { const q = onTorso(g, gr + 0.0024, 0.505, Math.PI + 0.2, 0.0006); placeOn(hips, label('', '#d8352a', '#fff', 0.004, 0.009, 0.001), q.p, q.n); }
	});
	// (belt loops, waist button and the back patch sit under every top's hem, so they're left out: they'd poke through)
	void c;
}

function bottom(g: G, id: string, c: string) {
	const ctx = g.ctx;
	const rib = (col: string) => fabric(col, null, { knit: true, grain: 'rib', strength: 1 });
	switch (id) {
		case 'bottom-shorts': {
			const den = fabric('#fff', PRINT.denim(c), { grain: 'denim', strength: 1 });
			trousers(g, den, { to: 0.34, grow: 0.011, grain: 'denim' });
			waistband(g, den, 0.012); jeanDetails(g, 0.011, c, den);
			return;
		}
		case 'bottom-joggers': {
			trousers(g, fabric(c, null, { rough: 0.95, grain: false }), { grow: 0.013, gather: 0.008, cuff: rib(shade(c, 0.8)), grain: 'heather' });
			waistband(g, rib(shade(c, 0.85)), 0.017);
			const sm = fabric('#f4f1ea', null, { grain: 'rib' }), tip = plastic('#d8dce2', 0.25);
			[1, -1].forEach((s) => {
				const at = V(s * 0.016, 0.545, 0.085);
				dangle(g, ctx.rig.hips, at, { len: 0.06, r: 0.0024, mat: sm, segs: 3, tip, tipLen: 0.18 });
				placeOn(ctx.rig.hips, eyelet(0.0036), at.clone().add(V(0, 0.003, 0.003)), V(0, 0, 1));
			});
			// contrast side stripes
			[0, 1].forEach((i) => g.add(patch(shape(g.leg(i, 0.0165, 0.96), () => 0).map((r) => ({ ...r })), (i ? -1 : 1) * (Math.PI / 2 - 0.1), (i ? -1 : 1) * (Math.PI / 2 + 0.1), 0, { cols: 3 }), fabric('#f4f1ea', null, { grain: 'rib' })));
			return;
		}
		case 'bottom-leggings': trousers(g, fabric(c, null, { rough: 0.5, sheen: 0.6, grain: false }), { grow: 0.004, grain: 'jersey', strength: 0.6 }); return;
		case 'bottom-cargo': {
			const m = fabric(c, null, { rough: 0.95, grain: false });
			trousers(g, m, { to: 0.56, grow: 0.013, grain: 'canvas' });
			const cv = fabric(shade(c, 0.85), null, { grain: 'canvas', strength: 1 }), flap = fabric(shade(c, 0.75), null, { grain: 'canvas', strength: 1 });
			[0, 1].forEach((i) => {
				const pk = mesh(new THREE.BoxGeometry(0.012, 0.05, 0.045), cv);
				const s = i ? -1 : 1;
				g.on(ctx.rig.thigh[i], pk, V(s * 0.112, 0.34, 0.01));
				const f = mesh(new THREE.BoxGeometry(0.014, 0.012, 0.047), flap, pk, [0, 0.024, 0]);
				const b = button(0.0042, plastic(shade(c, 0.4), 0.4), shade(c, 0.3)); b.rotation.y = s * Math.PI / 2; b.position.set(s * 0.0072, -0.001, 0); f.add(b);
				// pleat seam down the middle of the pocket
				mesh(new THREE.BoxGeometry(0.0125, 0.036, 0.0012), flap, pk, [0, -0.006, 0]);
			});
			waistband(g, fabric(shade(c, 0.7), null, { grain: 'canvas' }), 0.017);
			const b = onTorso(g, 0.019, 0.55, 0, 0.001); placeOn(ctx.rig.hips, button(0.0055, metal('#8a8e94', 0.35)), b.p, b.n);
			return;
		}
		case 'bottom-checker': trousers(g, fabric('#fff', PRINT.checker('#1b1b1b', '#f4f4f4'), { grain: false }), { grow: 0.012, flare: 0.006, grain: 'canvas' }); waistband(g, fabric('#1b1b1b', null, { grain: 'canvas' }), 0.014); return;
		case 'bottom-ripped': {
			const map = PRINT.denim(c);
			const holes = ripMask();
			const m = clothMat({ color: '#fff', map, rough: 0.9 }); m.alphaMap = holes; m.alphaTest = 0.5; m.side = THREE.DoubleSide;
			trousers(g, m, { grow: 0.011, grain: 'denim' });
			const den = fabric('#fff', map, { grain: 'denim', strength: 1 });
			waistband(g, den, 0.012); jeanDetails(g, 0.011, c, den);
			return;
		}
		case 'bottom-dungarees': {
			const den = fabric('#fff', PRINT.denim(c), { grain: 'denim', strength: 1 });
			trousers(g, den, { grow: 0.011, flare: 0.004, grain: 'denim' });
			const bib = detailed(den, 'torso', 'denim');
			const t = g.torso(0.03, 0.55, 0.715);
			g.add(patch(t, -0.75, 0.75, 0, { cols: 14 }), bib);
			g.add(patch(g.torso(0.03, 0.55, 0.64), Math.PI - 0.8, Math.PI + 0.8, 0, { cols: 14 }), bib);
			const pk = mesh(new THREE.BoxGeometry(0.05, 0.04, 0.004), fabric('#fff', PRINT.denim(shade(c, 0.85)), { grain: 'denim', strength: 1 }));
			g.on(ctx.rig.chest, pk, V(0, 0.672, 0.096));
			// stitched bib pocket outline
			const thread = '#e2a24a';
			const P = (x: number, y: number) => V(x, y, 0.0025);
			pk.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(-0.022, 0.016), P(-0.022, -0.017), P(0.022, -0.017), P(0.022, 0.016)]), 24, 0.0008, 4), stitchMatOf(thread, 34)));
			const brass = metal('#d9b44a', 0.3);
			[1, -1].forEach((s) => {
				const pts = smoothPath([V(s * 0.05, 0.712, 0.094), V(s * 0.06, 0.765, 0.05), V(s * 0.064, 0.786, 0.0), V(s * 0.058, 0.77, -0.05), V(s * 0.04, 0.64, -0.092)], 18);
				g.add(tube(path(pts, 0.009, [[g.ix.chest, 1]]).map((r) => ({ ...r, rz: 0.003 })), { radial: 10, up: V(0, 1, 0) }), den);
				// strap clasp: a brass plate with a button through it
				const plate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.002), brass);
				placeOn(ctx.rig.chest, plate, V(s * 0.05, 0.712, 0.1), V(0, 0.2, 1));
				plate.add(button(0.0052, brass, '#a8862a').translateZ(0.0018).translateY(-0.002));
				// side buttons at the hips
				const q = onTorso(g, 0.013, 0.555, s * 1.3, 0.001); placeOn(ctx.rig.hips, button(0.005, brass, '#a8862a'), q.p, q.n);
			});
			return;
		}
		case 'bottom-skirt':
		case 'bottom-sparkle': {
			trousers(g, fabric(shade(c, 0.6), null, { grain: false }), { to: 0.12, grow: 0.006, grain: 'jersey' }); // little under-shorts
			const mat = id === 'bottom-sparkle'
				? detailed(new THREE.MeshPhysicalMaterial({ map: PRINT.sparkle(c), metalness: 0.45, roughness: 0.32, clearcoat: 1, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#fff') }), 'drape', 'sequin', 1.2)
				: detailed(fabric(c, null, { side: THREE.DoubleSide, grain: false }), 'drape', 'twill');
			skirt(g, { y: 0.552, rx: 0.098, rz: 0.08, len: 0.17, flare: 0.62, folds: 10, foldAmp: 0.012, mat, cols: 16, segs: 4 });
			waistband(g, fabric(shade(c, 0.8), null, { grain: 'rib' }), 0.018);
			return;
		}
		case 'bottom-tutu': {
			trousers(g, fabric(c, null, { rough: 0.5, sheen: 0.8, grain: false }), { grow: 0.004, grain: 'jersey', strength: 0.5 }); // tights
			tutu(g, c);
			waistband(g, fabric(shade(c, 0.85), null, { rough: 0.4, grain: 'satin' }), 0.016);
			return;
		}
		default: { // jeans
			const den = fabric('#fff', PRINT.denim(c), { grain: 'denim', strength: 1 });
			trousers(g, fabric('#fff', PRINT.denim(c), { grain: false }), { grow: 0.011, flare: 0.003, cuff: fabric('#fff', PRINT.denim(shade(c, 1.15)), { grain: 'denim', strength: 1 }), grain: 'denim' });
			waistband(g, den, 0.012);
			jeanDetails(g, 0.011, c, den);
		}
	}
}
export function tutu(g: G, c: string, o: { y?: number; layers?: number } = {}) {
	const tulle = (k: number) => detailed(new THREE.MeshPhysicalMaterial({ color: mix(c, '#ffffff', 0.08 + k * 0.1), roughness: 0.6, alphaHash: true, opacity: 0.88, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), 'drape', 'tulle', 0.8);
	const n = o.layers ?? 3;
	for (let k = 0; k < n; k++) {
		const r = skirt(g, { y: (o.y ?? 0.548) - k * 0.012, rx: 0.098 + k * 0.003, rz: 0.08 + k * 0.003, len: 0.15 - k * 0.012, flare: 1.5 - k * 0.22, folds: 13 + k * 4, foldAmp: 0.016, ruffle: 0.01, mat: tulle(k), cols: 14, segs: 3, stiffness: 0.25, damping: 0.14 });
		r.mesh.renderOrder = 2 + k;
	}
}
function ripMask() {
	const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
	const x = cv.getContext('2d')!;
	x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
	// knees sit about halfway down the leg, front = u 0.5. canvas y=0 is the ankle (v=1 at the top of the leg)
	x.fillStyle = '#000';
	x.beginPath(); x.ellipse(128, 132, 26, 13, 0, 0, 7); x.fill();
	x.beginPath(); x.ellipse(118, 196, 12, 6, 0.2, 0, 7); x.fill();
	x.strokeStyle = '#fff'; x.lineWidth = 2;
	for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(104, 124 + k * 5); x.lineTo(152, 125 + k * 5); x.stroke(); }
	const t = new THREE.CanvasTexture(cv);
	return t;
}
