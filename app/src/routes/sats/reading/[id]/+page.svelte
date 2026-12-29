<script lang="ts">
	import { isEmpty } from '#lib/sats/marking.ts';
	// Reading Room: the reading booklet on the left (like the real SATs booklet), the answer booklet on the right.
	import { onMount } from 'svelte';
	import Paper from '#lib/components/sats/Paper.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import type { Marked, Response } from '#lib/sats/q.ts';

	let { data } = $props();
	// svelte-ignore state_referenced_locally
	const s = data.s, text = data.text;
	type Result = Marked & { feedback?: string; reason?: string };
	// svelte-ignore state_referenced_locally
	let results = $state<(Result | null)[]>(s.qs.map((_, i) => { const a = s.answers.find((x) => x.idx === i); return a ? { marks: a.marks, correct: !!a.correct, review: !!a.review } : null; }));
	const first = results.findIndex((r) => !r);
	let i = $state(first === -1 ? s.qs.length : first);
	let response = $state<Response | null>(null), busy = $state(false), qStart = 0;
	let summary = $state<null | { score: number; max: number; points: number; topics: { name: string; marks: number; max: number }[] }>(null);

	const q = $derived(s.qs[i]);
	const res = $derived(results[i]);
	const score = $derived(results.reduce((a, r) => a + (r?.marks ?? 0), 0));
	const max = s.qs.reduce((a, x) => a + x.marks, 0);

	onMount(() => { music.play('maze'); qStart = performance.now(); if (i >= s.qs.length) finish(); });

	const empty = isEmpty;
	async function check() {
		if (busy || res || empty(response)) return;
		busy = true;
		results[i] = await post<Result>('/api/sats', { action: 'answer', id: s.id, idx: i, response, ms: Math.round(performance.now() - qStart) });
		busy = false;
		if (results[i]!.marks > 0) music.correct(); else if (!results[i]!.review) music.wrong();
	}
	function next() {
		if (i + 1 >= s.qs.length) return finish();
		i++; response = null; qStart = performance.now();
	}
	async function finish() { summary = await post('/api/sats', { action: 'finish', id: s.id }); music.crystal(); }
	// "2d" → the reading skill being tested, in kid language
	const SKILL: Record<string, string> = { '2a': 'word meanings', '2b': 'finding information', '2c': 'summarising', '2d': 'inference', '2e': 'prediction', '2f': 'how the text is organised', '2g': "the writer's language", '2h': 'comparing' };
</script>

<svelte:head><title>{text.title} · Reading Room</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/sats/reading">← Reading Room</a>
		<h1 class="c-title">{text.title}</h1>
		<div class="score c-sticker">⭐ {score} / {max}</div>
	</header>

	<div class="desk">
		<!-- the reading booklet -->
		<article class="booklet">
			<h2>{text.title}</h2>
			{#each text.paragraphs as p}<p>{p}</p>{/each}
		</article>

		<!-- the answer booklet -->
		<section class="answers">
			{#if summary}
				<div class="end c-panel">
					<h2 class="c-title">Brilliant reading!</h2>
					<p class="big">{summary.score} / {summary.max} marks</p>
					<p class="c-sticker">+⭐ {summary.points} points</p>
					{#if results.some((r) => r?.review)}<p>Some answers are waiting for a grown-up to mark them.</p>{/if}
					<a class="c-btn" style="--bg:var(--green)" href="/sats/reading">Another text</a>
				</div>
			{:else if q}
				<p class="count">Question {i + 1} of {s.qs.length}{q.domains[0] && SKILL[q.domains[0]] ? ` · ${SKILL[q.domains[0]]}` : ''}</p>
				<Paper {q} n={i + 1} bind:response locked={!!res} onenter={() => (res ? next() : check())} />
				<div class="actions">
					{#if !res}
						<button class="c-btn" style="--bg:var(--blue)" disabled={busy || empty(response)} onclick={check}>{busy ? 'Marking…' : 'Check ✓'}</button>
					{:else}
						<div class="fb c-bubble" class:good={res.marks > 0}>
							{#if res.review}<b>Saved.</b> A grown-up will mark this one.
							{:else if res.marks === q.marks}<b>{res.marks} mark{res.marks === 1 ? '' : 's'}!</b>
							{:else if res.marks > 0}<b>{res.marks} of {q.marks} marks.</b>
							{:else}<b>No mark this time.</b>{/if}
							{#if res.feedback}<div class="say">{res.feedback}</div>{:else if !res.correct && !res.review && res.expected}<div class="say">The answer: <b>{res.expected}</b></div>{/if}
						</div>
						<button class="c-btn" style="--bg:var(--green)" onclick={next}>{i + 1 >= s.qs.length ? 'Finish 🏁' : 'Next →'}</button>
					{/if}
				</div>
			{/if}
		</section>
	</div>
</main>

<style>
	main { height: 100vh; overflow: hidden; padding: 14px 30px 20px 100px; display: flex; flex-direction: column; gap: 12px; }
	main > * { flex-shrink: 0; }
	header { display: flex; align-items: center; gap: 18px; }
	h1 { flex: 1; margin: 0; font-size: 40px; --c: #22c55e; transform: rotate(-1deg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.score { font-size: 22px; padding: 4px 14px; }
	.desk { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 22px; }
	/* the reading booklet: like the printed SATs booklet, a calm serif page */
	.booklet { overflow-y: auto; background: #fff; color: #111; border: 1px solid #222; padding: 30px 38px 40px; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; line-height: 1.65; user-select: text; box-shadow: 4px 5px 0 #0002; }
	.booklet h2 { margin: 0 0 16px; font-size: 32px; line-height: 1.2; }
	.booklet p { margin: 0 0 14px; }
	.answers { overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 4px 6px 20px 4px; }
	.answers > :global(*) { flex-shrink: 0; }
	.count { margin: 0; font-size: 19px; opacity: .7; }
	.actions { display: flex; gap: 14px; align-items: flex-start; }
	.fb { flex: 1; font-size: 20px; }
	.fb.good { background: #eaffef; }
	.say { margin-top: 6px; font-family: Arial, sans-serif; font-size: 17px; }
	.end { padding: 24px; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center; }
	.end h2 { margin: 0; font-size: 50px; --c: var(--green); }
	.big { font-family: 'Luckiest Guy'; font-size: 32px; margin: 0; }

	/* tablets in portrait and phones: the text on top (its own scroll), questions underneath */
	@media (max-width: 900px) {
		main { padding: 12px 16px 16px 90px; }
		header { flex-wrap: wrap; gap: 8px 12px; }
		h1 { order: 3; flex-basis: 100%; font-size: 30px; }
		.score { margin-left: auto; }
		.desk { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 42%) minmax(0, 1fr); gap: 14px; }
		.booklet { padding: 18px 22px 26px; font-size: 18px; }
		.booklet h2 { font-size: 26px; }
	}
	@media (max-width: 700px) {
		main { padding: 10px 10px 74px; gap: 10px; }
		h1 { font-size: 26px; }
		.desk { grid-template-rows: minmax(0, 38%) minmax(0, 1fr); }
		.booklet { padding: 14px 14px 20px; font-size: 17px; line-height: 1.55; }
		.booklet h2 { font-size: 22px; margin-bottom: 10px; }
		.answers { padding: 2px 2px 16px; }
		.actions { flex-wrap: wrap; gap: 10px; }
		.fb { flex-basis: 100%; font-size: 18px; }
		.end h2 { font-size: 40px; }
	}
</style>
