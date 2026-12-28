<script lang="ts">
	// A SATs Dash run: comic-book frame around the edges, a real-looking SATs paper in the middle.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Paper from '#lib/components/sats/Paper.svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import type { Marked, Response } from '#lib/sats/q.ts';

	let { data } = $props();
	// svelte-ignore state_referenced_locally
	const s = data.s, ghost = s.ghost;
	type Result = Marked & { method?: string[] };
	// svelte-ignore state_referenced_locally
	let results = $state<(Result | null)[]>(s.qs.map((_, i) => { const a = s.answers.find((x) => x.idx === i); return a ? { marks: a.marks, correct: !!a.correct, review: !!a.review } : null; }));
	let i = $state(Math.min(results.findIndex((r) => !r) === -1 ? s.qs.length : results.findIndex((r) => !r), s.qs.length));
	let response = $state<Response | null>(null);
	let busy = $state(false), view = $state<AvatarView>(), pow = $state(''), elapsed = $state(0), qStart = 0;
	let summary = $state<null | { score: number; max: number; ms: number; answered: number; total: number; points: number; beatGhost: boolean; topics: { code: string; name: string; marks: number; max: number }[] }>(null);

	const q = $derived(s.qs[i]);
	const res = $derived(results[i]);
	const done = $derived(results.filter(Boolean).length);
	const score = $derived(results.reduce((a, r) => a + (r?.marks ?? 0), 0));
	let streak = $state(0);
	// the ghost's position: how many questions her best run had finished by now
	const ghostAt = $derived.by(() => { if (!ghost) return null; let t = 0, n = 0; for (const ms of ghost.times) { t += ms; if (t <= elapsed * 1000) n++; else break; } return n; });
	const clock = $derived(`${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`);

	onMount(() => {
		music.play('maze'); qStart = performance.now();
		if (i >= s.qs.length) finish();
		const t = setInterval(() => { if (!summary) elapsed += 1; }, 1000);
		return () => clearInterval(t);
	});

	const empty = (r: Response | null) => !r || (r.type === 'number' || r.type === 'text' ? !r.value.trim() : r.type === 'tick' || r.type === 'circle' ? !r.picked.length : !Object.keys(r.inserted).length);
	const POW = ['POW!', 'ZAP!', 'BOOM!', 'KA-CHING!', 'WHAM!', 'YES!'];

	async function check() {
		if (busy || res || empty(response)) return;
		busy = true;
		const r = await post<Result>('/api/sats', { action: 'answer', id: s.id, idx: i, response, ms: Math.round(performance.now() - qStart) });
		busy = false;
		results[i] = r;
		if (r.correct) { streak++; music.correct(); pow = POW[Math.floor(Math.random() * POW.length)]; view?.play(streak % 3 === 0 ? 'dance' : 'cheer'); setTimeout(() => (pow = ''), 900); }
		else { streak = 0; music.wrong(); }
	}
	function next() {
		if (!res) return;
		if (i + 1 >= s.qs.length) return finish();
		i++; response = null; qStart = performance.now();
	}
	async function finish() {
		music.click();
		summary = await post('/api/sats', { action: 'finish', id: s.id });
		if (summary && summary.score / Math.max(1, summary.max) >= 0.7) { music.crystal(); view?.play('dance'); }
	}
	const pct = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));
	const mins = (ms: number) => `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
</script>

<svelte:head><title>{s.label} · SATs Dash</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/sats">← SATs Dash</a>
		<h1 class="c-title">{s.label}</h1>
		<div class="watch c-panel" title="time so far">⏱ {clock}</div>
		<div class="score c-sticker">⭐ {score} mark{score === 1 ? '' : 's'}</div>
	</header>

	<!-- the race: her avatar runs one step per question; the dotted ghost is her best run -->
	<div class="track c-panel">
		<div class="lane">
			{#each s.qs as _, k}<span class="tick" class:ok={results[k]?.correct} class:bad={results[k] && !results[k]?.correct} style="left:{(k + 0.5) * (100 / s.qs.length)}%"></span>{/each}
			{#if ghostAt !== null}<div class="ghostrun" style="left:{(ghostAt / s.qs.length) * 100}%" title="Your best run"><span>👻</span></div>{/if}
			<div class="runner" style="left:{(done / s.qs.length) * 100}%"><AvatarView bind:this={view} look={data.player.look} anim="ride" rim={data.player.colour} zoom={1.25} focus={0.62} /></div>
			<div class="flag">🏁</div>
		</div>
	</div>

	{#if summary}
		<section class="end c-panel">
			<h2 class="c-title">{summary.score / Math.max(1, summary.max) >= 0.8 ? 'AMAZING!' : summary.score / Math.max(1, summary.max) >= 0.5 ? 'Great dash!' : 'Good effort!'}</h2>
			<p class="big">{summary.score} / {summary.max} marks · {pct(summary.score, summary.max)}% · {mins(summary.ms)}</p>
			<p class="pts c-sticker">+⭐ {summary.points} points</p>
			{#if summary.beatGhost}<p class="c-bubble">👻 You beat your ghost! New personal best!</p>{:else if ghost}<p>Your best: {ghost.score} / {ghost.max} in {mins(ghost.ms)}</p>{/if}
			{#if summary.topics.length}
				<h3>How each topic went</h3>
				<ul class="topics">
					{#each summary.topics as t}<li><span>{t.name}</span><i><b style="width:{pct(t.marks, t.max)}%"></b></i><em>{t.marks}/{t.max}</em></li>{/each}
				</ul>
			{/if}
			<div class="row"><a class="c-btn" style="--bg:var(--green)" href="/sats">Back to SATs Dash</a><button class="c-btn ghost" onclick={() => goto('/')}>Home</button></div>
		</section>
	{:else if q}
		<section class="desk">
			<Paper {q} n={i + 1} bind:response locked={!!res} onenter={() => (res ? next() : check())} />
			{#if pow}<div class="pow">{pow}</div>{/if}
			<div class="actions">
				{#if !res}
					<button class="c-btn" style="--bg:var(--blue)" disabled={busy || empty(response)} onclick={check}>Check ✓</button>
					<button class="c-btn small ghost" onclick={() => { response = { type: 'text', value: '' }; results[i] = { marks: 0, correct: false }; post('/api/sats', { action: 'answer', id: s.id, idx: i, response: { type: 'text', value: '' }, ms: Math.round(performance.now() - qStart) }); }}>Skip</button>
				{:else}
					<div class="fb c-bubble" class:good={res.correct}>
						{#if res.correct}<b>{res.marks} mark{res.marks === 1 ? '' : 's'}! Brilliant.</b>
						{:else if res.review}<b>Saved for marking.</b> A grown-up (or Claude, soon) will check this one.
						{:else}<b>Not this time.</b>{#if res.expected} The answer: <span class="ans">{res.expected}</span>{/if}{/if}
						{#if res.method?.length}<div class="how">{#each res.method as m}<div>{m}</div>{/each}</div>{/if}
					</div>
					<button class="c-btn" style="--bg:var(--green)" onclick={next}>{i + 1 >= s.qs.length ? 'Finish 🏁' : 'Next →'}</button>
				{/if}
			</div>
			<p class="count">Question {i + 1} of {s.qs.length}{streak >= 3 ? ` · 🔥 ${streak} in a row!` : ''}</p>
		</section>
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 14px 40px 30px 100px; display: flex; flex-direction: column; gap: 14px; }
	header { display: flex; align-items: center; gap: 18px; }
	h1 { flex: 1; margin: 0; font-size: 50px; --c: var(--yellow); transform: rotate(-1.5deg); }
	.watch { font-family: 'Luckiest Guy'; font-size: 30px; padding: 6px 18px 2px; transform: rotate(2deg); }
	.score { font-size: 22px; padding: 4px 14px; }
	.track { height: 92px; padding: 0 70px 0 30px; transform: rotate(-.4deg); background: #fff8d8; }
	.lane { position: relative; height: 100%; border-bottom: 4px dashed #111; }
	.tick { position: absolute; bottom: -9px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; border: 3px solid #111; background: #fff; }
	.tick.ok { background: var(--green); } .tick.bad { background: var(--red); }
	.runner { position: absolute; bottom: 4px; width: 84px; height: 96px; margin-left: -42px; transition: left .6s cubic-bezier(.3, 1.4, .5, 1); }
	.ghostrun { position: absolute; bottom: 10px; margin-left: -18px; font-size: 34px; opacity: .55; transition: left 1s linear; filter: grayscale(.3); }
	.flag { position: absolute; right: -54px; bottom: 8px; font-size: 38px; }
	.desk { position: relative; max-width: 1040px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
	.actions { display: flex; gap: 14px; align-items: flex-start; }
	.fb { flex: 1; font-size: 21px; }
	.fb.good { background: #eaffef; }
	.ans { font-family: Arial, sans-serif; font-weight: 700; background: #fff3b0; padding: 0 6px; }
	.how { margin-top: 8px; font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace; font-size: 16px; line-height: 1.5; white-space: pre-wrap; border-top: 2px dashed #1113; padding-top: 6px; }
	.count { margin: 0; text-align: center; font-size: 20px; opacity: .7; }
	.pow { position: absolute; right: -10px; top: -30px; font-family: 'Luckiest Guy'; font-size: 66px; color: var(--yellow); -webkit-text-stroke: 3px #111; paint-order: stroke fill; text-shadow: 5px 5px 0 #111; transform: rotate(12deg); animation: pop .5s; pointer-events: none; }
	.end { max-width: 760px; margin: 10px auto; padding: 24px 34px; text-align: center; display: flex; flex-direction: column; gap: 8px; align-items: center; }
	.end h2 { margin: 0; font-size: 64px; --c: var(--green); }
	.big { font-family: 'Luckiest Guy'; font-size: 32px; margin: 0; }
	.pts { font-size: 24px; }
	.end h3 { margin: 10px 0 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 24px; }
	.topics { list-style: none; margin: 0; padding: 0; width: 100%; display: flex; flex-direction: column; gap: 6px; font-size: 20px; }
	.topics li { display: grid; grid-template-columns: 1fr 180px 60px; gap: 10px; align-items: center; text-align: left; }
	.topics i { height: 14px; border: 2px solid #111; border-radius: 99px; overflow: hidden; background: #fff; }
	.topics b { display: block; height: 100%; background: var(--green); }
	.row { display: flex; gap: 14px; margin-top: 10px; }
</style>
