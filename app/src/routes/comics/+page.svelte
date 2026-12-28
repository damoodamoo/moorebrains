<script lang="ts">
	// My comics: every reward strip from the Daily Dash, newest first.
	import ComicStrip from '#lib/components/ComicStrip.svelte';

	let { data } = $props();
	const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<svelte:head><title>My comics</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/">← Moorebrains</a>
		<h1 class="c-title" style="--c:{data.colour}">{data.name}’s Comics!</h1>
		<span class="c-sticker">{data.strips.length} {data.strips.length === 1 ? 'strip' : 'strips'}</span>
	</header>

	{#if data.strips.length}
		<ol>
			{#each data.strips as s, i (s.id)}
				<li style="--tilt:{[-0.6, 0.5, -0.3, 0.7][i % 4]}deg">
					<p class="date">{day(s.createdAt)}</p>
					<ComicStrip strip={s.strip} reveal={false} uid={`mc${s.id}`} />
				</li>
			{/each}
		</ol>
	{:else}
		<div class="empty c-panel">
			<p class="c-title">No comics yet!</p>
			<p>Finish a <b>Daily Dash</b> and a brand-new comic starring YOU pops out at the end.</p>
			<a class="c-btn" href="/sats">Go Dash! ⚡</a>
		</div>
	{/if}
</main>

<style>
	/* the body doesn't scroll (overflow:hidden), so this page does */
	main { height: 100vh; overflow-y: auto; box-sizing: border-box; padding: 18px 20px 60px 100px; }
	main > * { flex-shrink: 0; }
	header { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 18px; }
	h1 { font-size: clamp(36px, 6vw, 64px); margin: 0; }
	ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 38px; max-width: 1200px; }
	li { transform: rotate(var(--tilt)); }
	.date { font-family: 'Permanent Marker', cursive; font-size: 20px; margin: 0 0 6px; }
	.empty { max-width: 520px; padding: 28px; text-align: center; font-size: 22px; }
	.empty .c-title { font-size: 40px; margin: 0 0 10px; }
	@media (max-width: 700px) { main { padding-left: 16px; } }
</style>
