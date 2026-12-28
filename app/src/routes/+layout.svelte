<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { music } from '#lib/audio/music.ts';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let muted = $state(false);

	onMount(() => {
		muted = music.muted;
		const unlock = () => music.unlock();
		addEventListener('pointerdown', unlock);
		addEventListener('keydown', unlock);
		return () => { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
	});

	function toggle() { muted = !muted; music.setMuted(muted); }
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Moorebrains</title>
</svelte:head>

{@render children()}


<button class="mute" onclick={toggle} title={muted ? 'Music on' : 'Music off'}>{muted ? '🔇' : '🎵'}</button>

<style>
	.mute {
		position: fixed; right: 14px; bottom: 14px; z-index: 100; width: 48px; height: 48px; border-radius: 50%;
		border: 2px solid #ffffff33; background: #000a; font-size: 22px; cursor: pointer;
	}
</style>
