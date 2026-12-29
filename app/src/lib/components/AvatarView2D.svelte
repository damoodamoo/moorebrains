<script lang="ts">
	// The 2D comic avatar. Same props and methods as the old 3D AvatarView, so callers just swap the import.
	import { onMount, untrack } from 'svelte';
	import type { Look } from '#lib/avatar/catalog.ts';
	import { drawAvatar, avatarSvgDoc, VIEW, type Pose, type Anim } from '#lib/avatar2d/index.ts';

	let { look, anim = 'idle', roam = false, rim = '#ffe2c8', zoom = 1, yaw0 = 0, focus = 0.62, confetti = 0 }: {
		look: Look; anim?: Anim; roam?: boolean; rim?: string; zoom?: number; yaw0?: number; focus?: number; confetti?: number;
	} = $props();

	const pid = $props.id();
	const uid = 'av' + pid.replace(/[^a-zA-Z0-9]/g, '');
	const TICK = 0.16; // seconds per drawn frame: cartoons are "on twos", not 60fps
	const ONE_SHOT: Partial<Record<Anim, number>> = { wave: 1.9, cheer: 1.7, dance: 3.6 };

	let t = $state(0);
	let shot = $state<{ a: Anim; until: number } | null>(null);
	// svelte-ignore state_referenced_locally
	const facing = Math.cos(yaw0) < 0 ? -1 : 1; // which way you face when standing still
	let still = false;

	/** one-shot animations (wave / cheer / dance) */
	export function play(a: Anim) { if (ONE_SHOT[a]) shot = { a, until: t + ONE_SHOT[a]! }; }

	const current = $derived(shot && shot.until > t ? shot.a : anim);
	const k = $derived(Math.floor(t / TICK));
	const pose = $derived.by((): Pose => {
		const f = Math.floor(k / 2) % 2; // swap pose every other frame
		switch (current) {
			case 'wave': return { l: 'down', r: f ? 'wave1' : 'wave2' };
			case 'cheer': return f ? { l: 'up', r: 'up' } : { l: 'out', r: 'out' };
			case 'dance': return f ? { l: 'up', r: 'hip' } : { l: 'hip', r: 'up' };
			case 'ride': return { l: 'out', r: 'out' };
			default: return { l: 'down', r: 'down' };
		}
	});
	const hop = $derived(current === 'cheer' ? (Math.floor(k / 2) % 2 ? -14 : 0) : current === 'dance' ? (k % 2 ? -4 : 0) : current === 'idle' && k % 12 < 1 ? -3 : 0);
	const tilt = $derived(current === 'dance' ? (Math.floor(k / 2) % 2 ? 6 : -6) : current === 'ride' ? Math.sin(t * 1.2) * 3 : 0);
	const svg = $derived(drawAvatar(look, { pose, riding: anim === 'ride', t, uid }));
	const boil = $derived(still ? 0 : k % 3);

	// zoom shrinks the window; focus (≈0.6 whole body, ≈0.7 head and shoulders) slides it up the body
	const box = $derived.by(() => {
		const w = VIEW.w / zoom, h = VIEW.h / zoom, cy = 120 + (0.62 - focus) * 400;
		return `${100 - w / 2} ${cy - h / 2} ${w} ${h}`;
	});

	// ---- roam: on a ride, cruise back and forth across the stage, turning to face the way you're going ----
	const cruising = $derived(roam && current === 'ride' && !still);
	const ROAM_SPEED = 0.9, ROAM_RANGE = 36;
	const travel = $derived(cruising ? Math.sin(t * ROAM_SPEED) * ROAM_RANGE : 0);
	const heading = $derived(cruising ? (Math.cos(t * ROAM_SPEED) >= 0 ? 1 : -1) : facing);
	// speed lines trail behind while going fast (not at the turn-round points)
	const zoom2 = $derived(cruising && Math.abs(Math.cos(t * ROAM_SPEED)) > 0.35);

	// ---- confetti: paper bits that flutter down (CSS does the falling) ----
	type Bit = { id: number; x: number; dx: number; r: number; c: string; d: number; w: number };
	let bits = $state<Bit[]>([]);
	let nextBit = 0;
	const COLS = ['#ff4f8b', '#ffd247', '#7ef9ff', '#7dff8a', '#b07dff', '#ff9a3c'];
	$effect(() => {
		if (confetti <= 0) return;
		// only `confetti` should re-run this: reading `bits` here too would make every burst trigger
		// itself forever (the page froze after buying something)
		untrack(() => burst());
	});
	function burst() {
		const fresh = Array.from({ length: 90 }, () => ({ id: nextBit++, x: 30 + Math.random() * 40, dx: (Math.random() - 0.5) * 360, r: Math.random() * 1080 - 540, c: COLS[nextBit % COLS.length], d: 2.2 + Math.random() * 1.6, w: 6 + Math.random() * 6 }));
		bits = [...bits, ...fresh];
		const ids = new Set(fresh.map((b) => b.id));
		setTimeout(() => (bits = bits.filter((b) => !ids.has(b.id))), 4200);
	}

	// ---- portrait for the leaderboard: rasterised in the background whenever the look changes ----
	let portrait: HTMLCanvasElement | null = null;
	$effect(() => {
		const doc = avatarSvgDoc(look, { x: 14, y: -22, w: 172, h: 172 }, 320);
		const img = new Image();
		img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d')!.drawImage(img, 0, 0, 320, 320); portrait = c; };
		img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(doc);
	});
	/** a head-and-shoulders portrait (for the leaderboard) as a data URL */
	export function snapshot(size = 160): string | null {
		if (!portrait) return null;
		const c = document.createElement('canvas'); c.width = c.height = size;
		c.getContext('2d')!.drawImage(portrait, 0, 0, size, size);
		return c.toDataURL('image/webp', 0.85);
	}

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const id = setInterval(() => (t += TICK), TICK * 1000);
		return () => clearInterval(id);
	});
</script>

<div class="av" role="img" aria-label="avatar" style="--rim:{rim}">
	<svg viewBox={box} class="b{boil}" preserveAspectRatio="xMidYMid meet">
		<g transform="translate({100 + travel} 246) rotate({tilt}) scale({heading} 1) translate(-100 {-246 + hop})">
			{#if zoom2}<path class="speed" d="M28 150 H-6 M20 190 H-22 M30 228 H-2" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" opacity=".55" />{/if}
			{@html svg}
		</g>
	</svg>
	{#each bits as b (b.id)}
		<i class="bit" style="left:{b.x}%; --dx:{b.dx}px; --r:{b.r}deg; --d:{b.d}s; width:{b.w}px; background:{b.c}"></i>
	{/each}
</div>

<style>
	.av { width: 100%; height: 100%; position: relative; overflow: hidden;
		background: radial-gradient(ellipse 40% 34% at 50% 58%, color-mix(in srgb, var(--rim) 45%, transparent), transparent 70%); }
	svg { display: block; width: 100%; height: 100%; overflow: visible; }
	.b0 :global(.ink) { filter: url(#mb-boil0); }
	.b1 :global(.ink) { filter: url(#mb-boil1); }
	.b2 :global(.ink) { filter: url(#mb-boil2); }
	.bit { position: absolute; top: 18%; height: 5px; border: 1.5px solid #111; border-radius: 1px; pointer-events: none; animation: fall var(--d) cubic-bezier(.2, .6, .4, 1) forwards; }
	@keyframes fall {
		0% { transform: translate(0, 0) rotate(0); opacity: 1; }
		15% { transform: translate(calc(var(--dx) * 0.4), -60px) rotate(calc(var(--r) * 0.2)); }
		85% { opacity: 1; }
		100% { transform: translate(var(--dx), 420px) rotate(var(--r)); opacity: 0; }
	}
</style>
