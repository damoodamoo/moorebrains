<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
	import { Avatar, type Anim } from '#lib/avatar/model.ts';
	import type { Look } from '#lib/avatar/catalog.ts';

	let { look, anim = 'idle', spin = false, rim = '#ffe2c8', zoom = 1, yaw0 = 0, focus = 0.62, confetti = 0 }: {
		look: Look; anim?: Anim; spin?: boolean; rim?: string; zoom?: number; yaw0?: number; focus?: number; confetti?: number;
	} = $props();

	let host: HTMLDivElement;
	let avatar: Avatar | null = null;
	// svelte-ignore state_referenced_locally
	let yaw = yaw0, tyaw = yaw0;

	/** one-shot animations (wave / cheer) */
	export function play(a: Anim) { avatar?.play(a, anim); }

	$effect(() => { const l = JSON.stringify(look); if (avatar) avatar.setLook(JSON.parse(l)); });
	$effect(() => { const a = anim; if (avatar && avatar.current !== a && (a === 'ride' || a === 'idle')) avatar.play(a); });

	// confetti: little paper pieces with gravity, air drag, flutter and floor bounce
	const N = 160;
	let burst: ((n: number) => void) | null = null;
	$effect(() => { if (confetti > 0) burst?.(confetti); });

	let dragging = false, lx = 0;
	function down(e: PointerEvent) { if (!spin) return; dragging = true; lx = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
	function move(e: PointerEvent) { if (!dragging) return; tyaw += (e.clientX - lx) * 0.012; lx = e.clientX; }
	function up() { dragging = false; }

	onMount(() => {
		const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		r.setPixelRatio(Math.min(devicePixelRatio, 2));
		r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95;
		r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
		host.appendChild(r.domElement);
		const scene = new THREE.Scene();
		const pm = new THREE.PMREMGenerator(r);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
		const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
		// soft warm key, cool fill, coloured rim and a warm bounce from below: a classic animated-film setup
		const key = new THREE.DirectionalLight('#ffe8d0', 3.2); key.position.set(1.8, 3.2, 2.6); key.castShadow = true;
		const fill = new THREE.DirectionalLight('#bcd4ff', 0.9); fill.position.set(-2.5, 1.2, 1.8);
		const bounce = new THREE.DirectionalLight('#ffd2b0', 0.45); bounce.position.set(0, -1.5, 1.5);
		scene.add(fill, bounce);
		key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.01; Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.5, bottom: -0.5 }); key.shadow.radius = 4; key.shadow.bias = -0.0005;
		const rimL = new THREE.DirectionalLight(rim, 3.4); rimL.position.set(-2.2, 2.4, -2.6);
		const rim2 = new THREE.DirectionalLight('#fff0e0', 1.6); rim2.position.set(2.4, 1.8, -2.2); scene.add(rim2);
		scene.add(key, rimL, new THREE.HemisphereLight('#fff6ee', '#40304a', 0.45));
		const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.ShadowMaterial({ opacity: 0.35 }));
		floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

		const paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 0.02), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2 }), N);
		paper.count = 0; paper.frustumCulled = false; scene.add(paper);
		const cols = ['#ff4f8b', '#ffd247', '#7ef9ff', '#7dff8a', '#b07dff', '#ff9a3c'];
		const parts = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0 }));
		const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
		burst = () => {
			parts.forEach((pt, i) => {
				pt.p.set((Math.random() - 0.5) * 0.3, 1.25 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3);
				const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.4;
				pt.v.set(Math.cos(a) * sp, 1.5 + Math.random() * 2, Math.sin(a) * sp * 0.6);
				pt.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
				pt.w.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
				pt.life = 3 + Math.random() * 1.5;
				paper.setColorAt(i, new THREE.Color(cols[i % cols.length]));
			});
			paper.count = N; if (paper.instanceColor) paper.instanceColor.needsUpdate = true;
		};
		const stepConfetti = (dt: number) => {
			if (!paper.count) return;
			let alive = 0;
			parts.forEach((pt, i) => {
				pt.life -= dt;
				if (pt.life > 0) {
					alive++;
					pt.v.y -= 9.8 * dt; pt.v.multiplyScalar(1 - Math.min(1, dt * 2.6)); // paper drag
					pt.v.x += Math.sin(pt.r.x * 2) * dt * 1.5; // flutter
					pt.p.addScaledVector(pt.v, dt);
					if (pt.p.y < 0.005) { pt.p.y = 0.005; pt.v.y *= -0.2; pt.v.x *= 0.5; pt.v.z *= 0.5; pt.w.multiplyScalar(0.5); }
					pt.r.x += pt.w.x * dt; pt.r.y += pt.w.y * dt; pt.r.z += pt.w.z * dt;
				}
				const s = pt.life > 0 ? Math.min(1, pt.life * 2) : 0;
				m4.compose(pt.p, q4.setFromEuler(pt.r), one.set(s, s, s)); paper.setMatrixAt(i, m4);
			});
			paper.instanceMatrix.needsUpdate = true;
			if (!alive) paper.count = 0;
		};

		avatar = new Avatar(JSON.parse(JSON.stringify(look)));
		avatar.play(anim);
		scene.add(avatar.root);

		const size = () => {
			const w = host.clientWidth, h = host.clientHeight;
			r.setSize(w, h); cam.aspect = w / h;
			const dist = 3.3 / zoom;
			cam.position.set(0, focus + 0.18, dist); cam.lookAt(0, focus, 0); cam.updateProjectionMatrix();
		};
		size();
		const ro = new ResizeObserver(size); ro.observe(host);
		const clock = new THREE.Timer();
		let raf = 0;
		const frame = () => {
			raf = requestAnimationFrame(frame);
			clock.update();
			const dt = Math.min(clock.getDelta(), 0.05);
			yaw += (tyaw - yaw) * Math.min(1, dt * 8);
			avatar!.root.rotation.y = yaw + (anim === 'ride' ? Math.sin(clock.getElapsed() * 0.5) * 0.25 : 0);
			avatar!.update(dt, clock.getElapsed());
			stepConfetti(dt);
			r.render(scene, cam);
		};
		frame();
		if (import.meta.env.DEV) (window as any).__av = { avatar, scene, cam, r };
		return () => { cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); avatar = null; };
	});
</script>

<div class="av" bind:this={host} class:spin onpointerdown={down} onpointermove={move} onpointerup={up} role="img" aria-label="avatar"></div>

<style>
	.av { width: 100%; height: 100%; position: relative; }
	.av.spin { cursor: grab; touch-action: none; }
	.av :global(canvas) { display: block; width: 100% !important; height: 100% !important; }
</style>
