<script lang="ts">
	// Sign up: a nickname, school year, favourite colour and a picture password. No personal details.
	import { goto } from '$app/navigation';
	import PicturePad from '#lib/components/PicturePad.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	const COLOURS = ['#ff3b3b', '#ff8a00', '#ffcc00', '#22c55e', '#00c2d1', '#2b6fff', '#8b5cf6', '#ff7ac8', '#a0522d', '#111111'];
	let step = $state(0);
	let name = $state(''), year = $state(6), colour = $state('#2b6fff'), pin = $state<number[]>([]), check = $state<number[]>([]);
	let msg = $state(''), busy = $state(false);

	async function next() {
		msg = '';
		if (step === 0 && name.trim().length < 2) { msg = 'Type a name with at least 2 letters.'; return; }
		if (step === 3) {
			if (check.join() !== pin.join()) { msg = "Those pictures don't match. Try again!"; check = []; music.wrong(); return; }
			busy = true;
			const r = await post<{ ok: boolean; reason?: string }>('/api/who', { action: 'join', name, year, colour, pin });
			busy = false;
			if (!r.ok) { msg = r.reason ?? 'Something went wrong'; music.wrong(); if (/name/i.test(msg)) step = 0; return; }
			music.crystal();
			await goto('/avatar', { invalidateAll: true });
			return;
		}
		music.click();
		step++;
	}
</script>

<svelte:head><title>Join Moorebrains!</title></svelte:head>

<main class="comic">
	<a class="c-btn small ghost back" href="/who">← Back</a>
	<h1 class="c-title">Join the gang!</h1>
	<div class="steps">{#each ['Name', 'Year', 'Colour', 'Password'] as s, i}<span class:on={i === step} class:done={i < step}>{i + 1}. {s}</span>{/each}</div>

	<form class="card c-panel" onsubmit={(e) => { e.preventDefault(); next(); }}>
		{#if step === 0}
			<h2>What should we call you?</h2>
			<input bind:value={name} maxlength="14" autocomplete="off" placeholder="Your first name or a nickname" />
			<p class="hint">Just your first name or a fun nickname: no surnames!</p>
		{:else if step === 1}
			<h2>Which school year are you in?</h2>
			<div class="years">{#each [1, 2, 3, 4, 5, 6] as y}<button type="button" class="c-chip" class:on={year === y} onclick={() => (year = y)}>Year {y}</button>{/each}</div>
		{:else if step === 2}
			<h2>Pick your colour</h2>
			<div class="cols">{#each COLOURS as c}<button type="button" aria-label="colour {c}" class:on={colour === c} style="background:{c}" onclick={() => (colour = c)}></button>{/each}</div>
		{:else if step === 3 && pin.length < 4}
			<h2>Make a picture password</h2>
			<p class="hint">Tap 4 pictures in order, and remember them! You'll need them to sign in on another computer.</p>
			<PicturePad pics={data.pics} bind:value={pin} />
		{:else}
			<h2>Now tap them again to check</h2>
			<PicturePad pics={data.pics} bind:value={check} />
			<button type="button" class="c-btn small ghost" onclick={() => { pin = []; check = []; }}>Start again</button>
		{/if}
		{#if msg}<p class="msg c-bubble">{msg}</p>{/if}
		<button class="c-btn go" style="--bg:var(--green)" disabled={busy || (step === 3 && (pin.length < 4 || check.length < 4))}>
			{step === 3 ? "🎉 Let's go!" : 'Next →'}
		</button>
	</form>
</main>

<style>
	main { height: 100vh; overflow-y: auto; display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 34px 20px; }
	main > * { flex-shrink: 0; }
	.back { position: absolute; top: 20px; left: 100px; }
	h1 { margin: 0; font-size: 84px; --c: var(--green); transform: rotate(-2deg); }
	.steps { display: flex; gap: 10px; font-size: 22px; }
	.steps span { padding: 0 12px; border-radius: 99px; border: 2px solid #1113; }
	.steps .on { border-color: #111; background: var(--yellow); }
	.steps .done { opacity: .5; text-decoration: line-through; }
	.card { width: min(620px, 92vw); padding: 26px 30px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
	h2 { margin: 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 34px; }
	input { font-family: 'Luckiest Guy'; font-size: 34px; padding: 8px 14px 2px; border: 4px solid #111; border-radius: 14px; text-align: center; width: 100%; }
	.hint { margin: 0; font-size: 21px; opacity: .8; }
	.years { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
	.years .c-chip { font-family: 'Luckiest Guy'; font-size: 26px; padding: 8px 18px 2px; }
	.cols { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
	.cols button { width: 62px; height: 62px; border-radius: 50%; border: 4px solid #111; cursor: pointer; box-shadow: 3px 3px 0 #111; }
	.cols button.on { transform: scale(1.15) rotate(-6deg); box-shadow: 0 0 0 5px var(--yellow), 3px 3px 0 5px #111; }
	.msg { font-size: 21px; }
	.go { font-size: 32px; }
</style>
