<script lang="ts">
	import { onMount } from 'svelte';
	import type { ZoneId } from '#lib/game/rooms.ts';
	import { THREE, makeRenderer, makeComposer, onResize, environment, model, materialsOf, emojiSprite, softDot, sparkle, ease } from '#lib/three/kit.ts';
	import { buildRoom, THEMES, EYE, H, type Built } from '#lib/three/room.ts';
	import { music } from '#lib/audio/music.ts';

	export type Prop = { slot: number; model: string; icon: string; state: 'open' | 'solved' | 'locked'; faint: boolean };

	let {
		zone, props, exitOpen = false, lit = false, disabled = false, onpick, onexit, onready
	}: {
		zone: ZoneId; props: Prop[]; exitOpen?: boolean; lit?: boolean; disabled?: boolean;
		onpick: (i: number) => void; onexit: () => void; onready?: () => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let ready = $state(false);
	let pointing = $state(false), dragging = $state(false);

	// ---- camera: yaw/pitch in radians, dolly = metres forward from the centre ----
	const cur = { yaw: 0, pitch: 0, dolly: 0 }, tgt = { yaw: 0, pitch: 0, dolly: 0 };
	const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
	const LIM = THREE.MathUtils.degToRad(55);
	const wrapTo = (from: number, to: number) => from + ((((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;

	type PropObj = {
		group: THREE.Group; inner: THREE.Group; proxy: THREE.Mesh; aura: THREE.Sprite; orbit: THREE.Points;
		centre: THREE.Vector3; size: number; mats: { m: THREE.MeshStandardMaterial; e: THREE.Color; ei: number }[];
		state: Prop['state']; hopT: number; hover: number; badge?: THREE.Sprite; phase: number;
	};
	let objs: PropObj[] = [];
	let built: Built | null = null;
	let camera: THREE.PerspectiveCamera;
	let scene: THREE.Scene;
	const bursts: { update: (dt: number) => boolean }[] = [];

	function aimAt(p: THREE.Vector3, stopShort = 1.25) {
		const d = p.clone().sub(new THREE.Vector3(0, EYE, 0));
		tgt.yaw = wrapTo(tgt.yaw, Math.atan2(-d.x, -d.z));
		tgt.pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -LIM, LIM);
		tgt.dolly = Math.max(0, d.length() - stopShort);
	}
	export function lookAtSlot(slot: number) {
		const i = props.findIndex((p) => p.slot === slot);
		if (objs[i]) aimAt(objs[i].centre, 1.1 + objs[i].size);
	}
	export function lookAt(yawDeg: number, pitchDeg: number, dolly = 0) {
		tgt.yaw = wrapTo(tgt.yaw, THREE.MathUtils.degToRad(yawDeg)); tgt.pitch = THREE.MathUtils.degToRad(pitchDeg); tgt.dolly = dolly;
	}
	export function back() { tgt.dolly = 0; }

	// ---- picking ----
	type Hit = { type: 'prop'; i: number } | { type: 'exit' } | { type: 'decor'; react: () => void };
	const ray = new THREE.Raycaster();
	function hitAt(x: number, y: number): Hit | null {
		if (!built) return null;
		ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
		const list: THREE.Object3D[] = [...objs.map((o) => o.proxy), built.door.proxy, ...built.ctx.reactors.map((r) => r.obj)];
		for (const h of ray.intersectObjects(list, true)) {
			let o: THREE.Object3D | null = h.object;
			while (o && !o.userData.hit) o = o.parent;
			if (o) return o.userData.hit as Hit;
		}
		return null;
	}
	function targets() {
		if (!built) return [];
		const out: { id: number | 'exit'; x: number; y: number; r: number }[] = [];
		const check = (p: THREE.Vector3, id: number | 'exit') => {
			const v = p.clone().project(camera);
			if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return;
			const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight, h = hitAt(x, y);
			if (h && ((h.type === 'prop' && h.i === id) || (h.type === 'exit' && id === 'exit'))) out.push({ id, x, y, r: 40 });
		};
		objs.forEach((o, i) => o.state === 'open' && check(o.centre, i));
		if (exitOpen) check(built.door.proxy.getWorldPosition(new THREE.Vector3()), 'exit');
		return out;
	}
	if (import.meta.env.DEV && typeof window !== 'undefined') (window as any).__roomTargets = targets;

	let lx = 0, ly = 0, sx = 0, sy = 0, moved = false, hover: Hit | null = null;
	function down(e: PointerEvent) { if (disabled) return; dragging = true; moved = false; lx = sx = e.clientX; ly = sy = e.clientY; }
	function move(e: PointerEvent) {
		if (!dragging) {
			hover = disabled ? null : hitAt(e.clientX, e.clientY);
			pointing = !!hover && !(hover.type === 'prop' && objs[hover.i].state !== 'open');
			return;
		}
		if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
		tgt.yaw += (e.clientX - lx) * 0.0042;
		tgt.pitch = clamp(tgt.pitch + (e.clientY - ly) * 0.0034, -LIM, LIM);
		lx = e.clientX; ly = e.clientY;
	}
	function up(e: PointerEvent) {
		const click = dragging && !moved;
		dragging = false;
		if (!click || disabled) return;
		const h = hitAt(e.clientX, e.clientY);
		if (!h) return;
		if (h.type === 'exit') { if (exitOpen) onexit(); else { built!.door.rattle(); music.click(); } }
		else if (h.type === 'decor') { h.react(); music.tile(); }
		else {
			const o = objs[h.i];
			if (o.state === 'open') { o.hopT = 0; burst(o.centre, '#ffd76a'); onpick(h.i); }
			else { o.hopT = 0.0001; music.tile(); }
		}
	}
	function key(e: KeyboardEvent) {
		if (disabled) return;
		const d = THREE.MathUtils.degToRad;
		const m = ({ ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 15], ArrowDown: [0, -15], a: [30, 0], d: [-30, 0], w: [0, 15], s: [0, -15] } as Record<string, number[]>)[e.key];
		if (m) { tgt.yaw += d(m[0]); tgt.pitch = clamp(tgt.pitch + d(m[1]), -LIM, LIM); e.preventDefault(); }
	}
	function burst(at: THREE.Vector3, colour: string, n = 50) {
		const s = sparkle(at, colour, n); scene.add(s.points); bursts.push(s);
	}

	// ---- prop looks ----
	function setState(o: PropObj, s: Prop['state']) {
		if (o.state === s) return;
		o.state = s;
		o.badge?.removeFromParent();
		if (s === 'open') return;
		for (const { m } of o.mats) {
			if (s === 'solved') { m.color.set('#ffd36b'); m.metalness = 1; m.roughness = 0.28; m.metalnessMap = null; m.roughnessMap = null; m.emissive.set('#4a3000'); m.emissiveIntensity = 0.35; }
			else { m.color.set('#7d838c'); m.metalness = 0; m.roughness = 1; m.emissive.set('#000'); }
			m.needsUpdate = true;
		}
		o.badge = emojiSprite(s === 'solved' ? '✅' : '🔒');
		o.badge.scale.setScalar(0.24);
		o.badge.position.copy(o.centre).add(new THREE.Vector3(0, o.size * 0.75 + 0.12, 0));
		scene.add(o.badge);
		if (s === 'solved') burst(o.centre, '#ffe08a', 80);
	}

	async function placeProps(b: Built) {
		const sparkTex = softDot();
		objs = await Promise.all(props.map(async (p, i) => {
			const spot = b.slotSpots[p.slot];
			const inner = await model(p.model, spot.size);
			const group = new THREE.Group(); group.add(inner);
			const box = new THREE.Box3().setFromObject(inner), h = box.max.y - box.min.y;
			group.position.copy(spot.pos);
			if (spot.hang) {
				group.position.y = spot.pos.y - h;
				const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, H - spot.pos.y, 6), new THREE.MeshStandardMaterial({ color: '#3a3530', metalness: 1, roughness: 0.5 }));
				chain.position.set(spot.pos.x, (H + spot.pos.y) / 2, spot.pos.z); scene.add(chain);
			}
			group.rotation.y = Math.atan2(-group.position.x, -group.position.z) + Math.PI + (((i * 37) % 7) - 3) * 0.15;
			scene.add(group);
			const centre = group.position.clone().add(new THREE.Vector3(0, h / 2, 0));
			const size = Math.max(spot.size, h);
			const proxy = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.32, size * 0.7), 12, 8), new THREE.MeshBasicMaterial());
			proxy.visible = false; proxy.position.copy(centre); proxy.userData.hit = { type: 'prop', i }; scene.add(proxy);
			const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: '#ffc94a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
			aura.scale.setScalar(size * 2.6); aura.position.copy(centre); scene.add(aura);
			const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
			const orbit = new THREE.Points(og, new THREE.PointsMaterial({ map: sparkTex, color: '#fff1b0', size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
			scene.add(orbit);
			const mats = materialsOf(inner).map((m) => ({ m, e: m.emissive.clone(), ei: m.emissiveIntensity }));
			const o: PropObj = { group, inner, proxy, aura, orbit, centre, size, mats, state: 'open', hopT: -1, hover: 0, phase: i * 1.7 };
			if (p.state !== 'open') setState(o, p.state);
			return o;
		}));
	}

	function animateProps(dt: number, t: number) {
		const tau = Math.PI * 2;
		objs.forEach((o, i) => {
			const isHover = hover?.type === 'prop' && hover.i === i && o.state === 'open' && !disabled;
			o.hover += ((isHover ? 1 : 0) - o.hover) * Math.min(1, dt * 10);
			const open = o.state === 'open';
			const show = open ? (props[i]?.faint && !lit ? o.hover : 0.55 + o.hover * 0.45) : 0;
			// gentle bob + glow when waiting to be found
			let y = open ? Math.sin(t * 2 + o.phase) * 0.02 + 0.015 : 0, spin = 0;
			if (o.hopT >= 0) {
				o.hopT += dt;
				const f = Math.min(1, o.hopT / 0.65);
				y += Math.sin(Math.PI * f) * (open ? 0.28 : 0.08);
				spin = open ? ease.inOut(f) * tau : Math.sin(f * 20) * 0.1 * (1 - f);
				if (f >= 1) o.hopT = -1;
			}
			o.inner.position.y = y;
			o.inner.rotation.y = spin + (open ? Math.sin(t * 0.7 + o.phase) * 0.12 : 0);
			const k = o.hover * 0.45 + (open && o.hopT >= 0 ? 0.6 : 0);
			for (const { m, e, ei } of o.mats) {
				if (!open) continue;
				m.emissive.copy(e).lerp(new THREE.Color('#ffb020'), Math.min(1, k * 1.5));
				m.emissiveIntensity = ei + k;
			}
			const pulse = 0.75 + Math.sin(t * 3 + o.phase) * 0.25;
			(o.aura.material as THREE.SpriteMaterial).opacity = show * 0.38 * pulse;
			o.aura.scale.setScalar(o.size * (2.4 + o.hover * 0.6));
			const pos = o.orbit.geometry.attributes.position as THREE.BufferAttribute;
			for (let s = 0; s < 8; s++) {
				const a = t * 0.9 + (s / 8) * tau + o.phase, r = o.size * (0.62 + 0.1 * Math.sin(t * 2 + s));
				pos.setXYZ(s, o.centre.x + Math.cos(a) * r, o.centre.y + Math.sin(t * 1.7 + s * 1.3) * o.size * 0.4, o.centre.z + Math.sin(a) * r);
			}
			pos.needsUpdate = true;
			(o.orbit.material as THREE.PointsMaterial).opacity = show;
			if (o.badge) o.badge.position.y = o.centre.y + o.size * 0.75 + 0.12 + Math.sin(t * 2 + o.phase) * 0.03;
		});
	}

	$effect(() => { const st = props.map((p) => p.state); objs.forEach((o, i) => setState(o, st[i])); });
	$effect(() => { built?.door.open(exitOpen); if (exitOpen && ready) burst(new THREE.Vector3(0, 1.5, 4.2), '#7ef9ff', 90); });
	$effect(() => { built?.setLit(lit); });

	onMount(() => {
		const theme = THEMES[zone];
		const renderer = makeRenderer(canvas, theme.exposure);
		scene = new THREE.Scene();
		camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 200);
		camera.rotation.order = 'YXZ';
		const { composer, bloom } = makeComposer(renderer, scene, camera, { strength: 0.3, radius: 0.4, threshold: 0.9 });
		bloom.strength = zone === 'starbase' ? 0.45 : 0.3;
		const stopResize = onResize(renderer, camera, composer);
		let raf = 0, alive = true;
		const clock = new THREE.Timer();

		(async () => {
			const [b, env] = await Promise.all([buildRoom(zone, scene), environment(renderer, theme.hdri).catch(() => null)]);
			if (!alive) return;
			if (env) { scene.environment = env.env; scene.environmentIntensity = theme.env; }
			built = b;
			for (const r of b.ctx.reactors) r.obj.userData.hit = { type: 'decor', react: r.react };
			b.door.proxy.userData.hit = { type: 'exit' };
			await placeProps(b);
			if (!alive) return;
			b.door.open(exitOpen); b.setLit(lit);
			renderer.compile(scene, camera);
			ready = true;
			(window as any).__roomReady = true;
			onready?.();
		})();

		const frame = () => {
			raf = requestAnimationFrame(frame);
			clock.update(); const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
			for (const k of ['yaw', 'pitch', 'dolly'] as const) cur[k] += (tgt[k] - cur[k]) * Math.min(1, dt * 7);
			const fwd = new THREE.Vector3(-Math.sin(cur.yaw) * Math.cos(cur.pitch), Math.sin(cur.pitch), -Math.cos(cur.yaw) * Math.cos(cur.pitch));
			camera.position.set(0, EYE, 0).addScaledVector(fwd, cur.dolly);
			camera.rotation.set(cur.pitch, cur.yaw, 0);
			// portrait screens: widen the vertical view so you still see ~70° side to side (68° on landscape)
			const fov = Math.min(100, Math.max(68, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) / camera.aspect))));
			if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
			if (built) {
				for (const u of built.ctx.updaters) u(dt, t);
				animateProps(dt, t);
			}
			for (let i = bursts.length - 1; i >= 0; i--) if (!bursts[i].update(dt)) bursts.splice(i, 1);
			composer.render(dt);
		};
		frame();
		return () => {
			alive = false; cancelAnimationFrame(raf); stopResize();
			(window as any).__roomReady = false;
			composer.dispose(); renderer.dispose(); renderer.forceContextLoss();
		};
	});
</script>

<svelte:window onpointermove={move} onpointerup={up} onkeydown={key} />

<div class="view" class:dragging class:pointing onpointerdown={down} role="application">
	<canvas bind:this={canvas}></canvas>
	{#if !ready}
		<div class="loading"><div class="spinner"></div>Lighting the torches…</div>
	{/if}
</div>

<style>
	.view { position: fixed; inset: 0; overflow: hidden; cursor: grab; touch-action: none; background: #000; }
	.view.dragging { cursor: grabbing; }
	.view.pointing { cursor: pointer; }
	canvas { width: 100%; height: 100%; display: block; }
	.loading { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 16px; color: #ffe7c2; font-size: 22px; font-weight: 700; background: radial-gradient(circle, #1d1004, #000); }
	.spinner { width: 54px; height: 54px; border-radius: 50%; border: 5px solid #ffcc4d33; border-top-color: #ffcc4d; animation: spin 1s linear infinite; }
	@keyframes spin { to { transform: rotate(360deg); } }
</style>
