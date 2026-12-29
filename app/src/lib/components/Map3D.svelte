<script lang="ts">
	import { onMount } from 'svelte';
	import { ROOMS } from '#lib/game/rooms.ts';
	import { THREE, makeRenderer, makeComposer, onResize, environment, emojiSprite } from '#lib/three/kit.ts';
	import { buildMap, preloadMap, type MapBuilt } from '#lib/three/map.ts';

	export type RoomState = { outcome: 'crystal' | 'escaped' | 'locked_in'; avatar: string; score: number } | undefined;

	let { states, crystals, starred = {}, onroom, ondome }: {
		states: Record<string, RoomState>; crystals: number; starred?: Record<string, string>;
		onroom: (id: string) => void; ondome: () => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let labelEls: HTMLDivElement[] = $state([]);
	let domeEl: HTMLDivElement | undefined = $state();
	let ready = $state(false), dragging = $state(false), hoverId = $state<string | null>(null);
	let built: MapBuilt | null = null;

	// orbit camera
	let az = 0.6, taz = 0.6, radius = 74, tradius = 74, idle = 0;
	const ELEV = THREE.MathUtils.degToRad(38);
	let lx = 0, sx = 0, moved = false;
	function down(e: PointerEvent) { dragging = true; moved = false; lx = sx = e.clientX; }
	function move(e: PointerEvent) {
		if (dragging) {
			if (Math.abs(e.clientX - sx) > 5) moved = true;
			taz -= (e.clientX - lx) * 0.005; lx = e.clientX; idle = 0;
		} else hoverId = pick(e.clientX, e.clientY);
	}
	function up(e: PointerEvent) {
		const click = dragging && !moved; dragging = false;
		if (!click) return;
		const id = pick(e.clientX, e.clientY);
		if (id === 'dome') ondome(); else if (id && !states[id]) onroom(id);
	}
	function wheel(e: WheelEvent) { tradius = Math.max(40, Math.min(95, tradius + e.deltaY * 0.03)); idle = 0; }

	let camera: THREE.PerspectiveCamera;
	const ray = new THREE.Raycaster();
	function pick(x: number, y: number): string | null {
		if (!built) return null;
		ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
		const hits = ray.intersectObjects([...built.buildings.map((b) => b.proxy), built.dome.proxy], false);
		if (!hits.length) return null;
		return hits[0].object === built.dome.proxy ? 'dome' : (hits[0].object.userData.room as string);
	}

	// markers above finished rooms
	function refreshMarkers() {
		if (!built) return;
		for (const b of built.buildings) {
			b.marker.clear();
			const st = states[b.id];
			b.ring.visible = !st;
			if (!st) continue;
			if (st.outcome === 'crystal') {
				const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshStandardMaterial({ color: '#bff9ff', emissive: '#3fd8f0', emissiveIntensity: 2.4, roughness: 0.05, metalness: 0.2 }));
				c.scale.y = 1.5; b.marker.add(c);
				const l = new THREE.PointLight('#7ef9ff', 8, 10, 1.6); b.marker.add(l);
			} else {
				const s = emojiSprite(st.outcome === 'escaped' ? '🏃' : '🔒'); s.scale.setScalar(2.2); b.marker.add(s);
			}
		}
	}
	$effect(() => { void states; refreshMarkers(); });

	onMount(() => {
		preloadMap();
		const renderer = makeRenderer(canvas, 0.9);
		const scene = new THREE.Scene();
		camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.5, 700);
		const { composer } = makeComposer(renderer, scene, camera, { strength: 0.35, radius: 0.5, threshold: 0.9 });
		const stopResize = onResize(renderer, camera, composer);
		scene.fog = new THREE.Fog('#c8a58a', 90, 260);
		const sun = new THREE.DirectionalLight('#ffd3a3', 3.2);
		sun.position.set(-45, 34, -30); sun.castShadow = true;
		sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
		Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
		scene.add(sun, new THREE.HemisphereLight('#ffe2c4', '#3a3020', 0.5));

		let raf = 0, alive = true;
		const clock = new THREE.Timer();
		(async () => {
			const [env, b] = await Promise.all([environment(renderer, 'belfast_sunset_puresky').catch(() => null), buildMap(scene)]);
			if (!alive) return;
			if (env) { scene.background = env.hdr; scene.environment = env.env; scene.environmentIntensity = 0.7; scene.backgroundIntensity = 0.9; }
			built = b; refreshMarkers();
			renderer.compile(scene, camera);
			ready = true; (window as any).__mapReady = true;
		})();

		const v = new THREE.Vector3();
		const place = (el: HTMLElement | undefined, p: THREE.Vector3) => {
			if (!el) return;
			v.copy(p).project(camera);
			if (v.z > 1) { el.style.display = 'none'; return; }
			el.style.display = '';
			el.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
			el.style.zIndex = String(Math.round((1 - v.z) * 100000));
		};
		const frame = () => {
			raf = requestAnimationFrame(frame);
			clock.update();
			const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
			if (!dragging && ++idle > 150) taz += dt * 0.03;
			az += (taz - az) * Math.min(1, dt * 6); radius += (tradius - radius) * Math.min(1, dt * 6);
			// portrait screens (phones, tablets held upright) see less side-to-side: pull back so the Maze still fits
			const fit = Math.min(2.1, Math.max(1, 1.3 / (innerWidth / innerHeight)) ** 0.85);
			const r = radius * fit;
			camera.position.set(Math.sin(az) * Math.cos(ELEV) * r, Math.sin(ELEV) * r, Math.cos(az) * Math.cos(ELEV) * r);
			camera.lookAt(0, 1.5, 0);
			if (built) {
				for (const u of built.updaters) u(dt, t);
				built.buildings.forEach((b, i) => {
					const hov = hoverId === b.id && !states[b.id];
					(b.ring.material as THREE.MeshBasicMaterial).opacity = (0.35 + Math.sin(t * 3 + i) * 0.2) * (hov ? 2 : 1);
					b.ring.scale.setScalar(hov ? 1.08 : 1);
					b.marker.rotation.y += dt; b.marker.position.y = b.top.y + 1.4 + Math.sin(t * 2 + i) * 0.3;
					place(labelEls[i], b.top);
				});
				place(domeEl, built.dome.top);
			}
			composer.render(dt);
		};
		frame();
		return () => {
			alive = false; cancelAnimationFrame(raf); stopResize(); (window as any).__mapReady = false;
			composer.dispose(); renderer.dispose(); renderer.forceContextLoss();
		};
	});
</script>

<svelte:window onpointermove={move} onpointerup={up} />

<div class="view" class:dragging class:pointing={hoverId && (hoverId === 'dome' || !states[hoverId])} onpointerdown={down} onwheel={wheel} role="application">
	<canvas bind:this={canvas}></canvas>
	<div class="labels">
		{#each ROOMS as r, i}
			{@const st = states[r.id]}
			<div class="bb" bind:this={labelEls[i]}>
				{#if st}
					<div class="rlabel done out-{st.outcome}">
						<span class="res">{st.outcome === 'crystal' ? '💎 Crystal!' : st.outcome === 'escaped' ? '🏃 Escaped' : '🔒 Locked in'}</span>
						{st.avatar} {r.name} · <b>{st.score}</b>
					</div>
				{:else}
					<button class="rlabel" class:hover={hoverId === r.id} onpointerdown={(e) => e.stopPropagation()} onclick={() => onroom(r.id)}>
						{starred[r.id] ? '⭐ ' : ''}{r.name}{#if starred[r.id]}<small>{starred[r.id]}</small>{/if}
					</button>
				{/if}
			</div>
		{/each}
		<div class="bb" bind:this={domeEl}>
			<button class="dlabel" onpointerdown={(e) => e.stopPropagation()} onclick={ondome}>THE DOME <small>{crystals} 💎 = {Math.max(10, crystals * 5)} s</small></button>
		</div>
	</div>
	{#if !ready}<div class="loading"><div class="spinner"></div>Building the Maze…</div>{/if}
</div>

<style>
	.view { position: fixed; inset: 0; cursor: grab; touch-action: none; background: #120c10; }
	.view.dragging { cursor: grabbing; }
	.view.pointing { cursor: pointer; }
	canvas { width: 100%; height: 100%; display: block; }
	.labels { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
	.bb { position: absolute; left: 0; top: 0; will-change: transform; }
	.bb > * { white-space: nowrap; pointer-events: auto; font-family: inherit; border: none; cursor: pointer; }
	/* phones: smaller labels so the rooms don't pile up (the 3D labels are tap targets too) */
	@media (max-width: 700px) { .bb > * { scale: .74; transform-origin: 50% 100%; } }
	.rlabel { display: block; background: var(--gold); color: var(--ink); padding: 5px 14px; border-radius: 99px; font-size: 19px; font-weight: 700; box-shadow: 0 4px 14px #000a; transition: transform .15s; }
	.rlabel.hover, .rlabel:hover { transform: scale(1.12); }
	.rlabel small { display: block; font-size: 13px; font-weight: 600; opacity: .75; text-align: center; }
	.rlabel.done { cursor: default; background: #0b0f1eee; color: #fff; text-align: center; box-shadow: 0 0 0 3px #ffffff55, 0 4px 14px #000a; }
	.rlabel.done .res { display: block; font-size: 15px; letter-spacing: 1px; }
	.rlabel.done.out-crystal { box-shadow: 0 0 0 3px var(--crystal), 0 0 24px var(--crystal); }
	.rlabel.done.out-crystal .res { color: var(--crystal); }
	.rlabel.done.out-escaped .res { color: var(--gold); }
	.rlabel.done.out-locked_in .res { color: #ff8095; }
	.dlabel { display: block; font-family: 'Cinzel', serif; font-weight: 800; font-size: 30px; color: var(--crystal); background: #000b; padding: 6px 18px; border-radius: 16px; box-shadow: 0 0 0 2px #7ef9ff66; text-align: center; }
	.dlabel small { display: block; font-family: 'Fredoka'; font-size: 17px; color: #fff; }
	.loading { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 16px; color: #ffe7c2; font-size: 22px; font-weight: 700; background: radial-gradient(circle, #2a1a20, #0a0608); }
	.spinner { width: 54px; height: 54px; border-radius: 50%; border: 5px solid #ffcc4d33; border-top-color: #ffcc4d; animation: spin 1s linear infinite; }
	@keyframes spin { to { transform: rotate(360deg); } }
</style>
