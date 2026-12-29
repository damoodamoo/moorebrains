<script lang="ts">
	import '../app.css';
	import '#lib/styles/comic.css';
	import { ICONS } from '#lib/icons.ts';
	import { music } from '#lib/audio/music.ts';
	import ParentsPanel from '#lib/components/ParentsPanel.svelte';
	import { onMount, tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let muted = $state(false);

	// wacky sound effects: a random pop/squeak/boing/honk on every tap of a button or link, and a swoosh
	// with a pop per panel as each page arrives. Real Practice papers stay quiet (fewer distractions), as does
	// anything marked data-quiet. The corner button turns them all off.
	const quiet = () => page.url.pathname.startsWith('/sats/practice/');
	function tapped(e: MouseEvent) {
		const el = (e.target as Element | null)?.closest('button, a[href], [role="button"], summary, select');
		if (!el || el.matches(':disabled, .mute') || el.closest('[data-quiet]') || quiet()) return;
		music.tap();
	}
	afterNavigate(async () => {
		if (quiet()) return;
		await tick();
		const panels = [...document.querySelectorAll('.panel, .c-panel, .mission, .kid, .poster')]
			.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).length;
		music.arrive(panels);
	});

	onMount(() => {
		muted = music.muted;
		const unlock = () => music.unlock();
		addEventListener('pointerdown', unlock);
		addEventListener('keydown', unlock);
		addEventListener('click', tapped, true);
		return () => { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); removeEventListener('click', tapped, true); };
	});

	function toggle() { muted = !muted; music.setMuted(muted); }
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<title>SATs Cats</title>
</svelte:head>

<!-- marker-wobble filters for the comic style (see lib/styles/comic.css) -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
	<filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="5" /></filter>
	<filter id="wobble2"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9" /><feDisplacementMap in="SourceGraphic" scale="4" /></filter>
</svg>

{@render children()}

<ParentsPanel />


<button class="mute" onclick={() => { toggle(); if (!muted) music.honk(); }} title={muted ? 'Sound effects on' : 'Sound effects off'} aria-label={muted ? 'Turn sound effects on' : 'Turn sound effects off'}>{@html muted ? ICONS.soundOff : ICONS.soundOn}</button>

<style>
	.mute {
		position: fixed; right: 14px; bottom: 14px; z-index: 100; width: 52px; height: 52px; border-radius: 50%;
		display: grid; place-items: center; padding: 0; border: 3px solid #111; background: #fff;
		box-shadow: 3px 3px 0 #111; cursor: pointer; transform: rotate(-6deg); transition: transform .12s;
	}
	.mute :global(.cico) { width: 32px; height: 32px; vertical-align: 0; }
	.mute:hover { transform: rotate(4deg) scale(1.08); }
	.mute:active { transform: scale(.92); box-shadow: 1px 1px 0 #111; }
</style>
