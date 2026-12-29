<script lang="ts">
	// Reading Room: choose a text to read, then answer its questions like the real reading paper.
	import { goto } from '$app/navigation';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	let busy = $state(false);
	const LEVEL = ['', 'Warm-up', 'Middle', 'Tricky'];

	async function start(textId: string) {
		if (busy) return;
		busy = true; music.whoosh();
		const r = await post<{ id: number }>('/api/sats', { action: 'start', mode: 'reading', textId });
		await goto(`/sats/reading/${r.id}`);
	}
	const years = $derived([...new Set(data.texts.map((t) => t.year))]);
</script>

<svelte:head><title>Reading Room · SATs Dash</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/sats">← SATs Dash</a>
		<h1 class="c-title">Reading Room</h1>
	</header>

	{#if data.year !== 6}
		<p class="c-bubble">The Reading Room is for Year 6.</p>
	{:else if !data.texts.length}
		<p class="c-bubble">New reading texts are coming soon, {data.name}! Keep dashing in the meantime.</p>
	{:else}
		<p class="intro c-bubble">Every real SATs reading paper has three texts that get harder. Pick one, read it, then answer the questions. Look back at the text as much as you like!</p>
		{#each years as y}
			<section>
				<h2 class="c-title">{y.replace('-sample', ' sample')}</h2>
				<div class="row">
					{#each data.texts.filter((t) => t.year === y) as t, i}
						<button class="book c-panel" style="--t:{i % 2 ? 1.2 : -1.2}deg" disabled={busy} onclick={() => start(t.id)}>
							<span class="lvl c-sticker">{LEVEL[t.n]}</span>
							<b>{t.title}</b>
							<small>{t.playable} questions</small>
						</button>
					{/each}
				</div>
			</section>
		{/each}
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 16px 40px 40px 100px; display: flex; flex-direction: column; gap: 18px; }
	main > * { flex-shrink: 0; }
	header { display: flex; align-items: center; gap: 20px; }
	h1 { margin: 0; font-size: 68px; --c: #22c55e; transform: rotate(-2deg); }
	.intro { font-size: 21px; max-width: 900px; }
	h2 { margin: 0 0 10px; font-size: 32px; --c: var(--yellow); }
	.row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
	.book { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; text-align: left; padding: 26px 20px 16px; font: inherit; cursor: pointer; background: #fff; transform: rotate(var(--t)); }
	.book:hover:not(:disabled) { transform: rotate(0) scale(1.03); }
	.book b { font-family: Georgia, 'Times New Roman', serif; font-size: 24px; line-height: 1.2; }
	.book small { font-size: 17px; opacity: .65; }
	.lvl { position: absolute; top: -14px; left: 14px; z-index: 3; }
	@media (max-width: 1100px) { main { padding: 16px 24px 40px 90px; } .row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 700px) {
		main { padding: 10px 12px 84px; gap: 16px; }
		header { flex-wrap: wrap; gap: 10px; }
		h1 { flex-basis: 100%; font-size: 46px; }
		.intro { font-size: 19px; }
		h2 { font-size: 28px; }
		.row { grid-template-columns: minmax(0, 1fr); gap: 22px; }
		.book { padding: 22px 16px 14px; }
		.book b { font-size: 21px; }
	}
</style>
