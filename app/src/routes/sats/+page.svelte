<script lang="ts">
	// SATs Dash home: pick a mode. Comic style around the edges, like the rest of SATs Cats.
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import SatsTabs from '#lib/components/sats/SatsTabs.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import { ICONS } from '#lib/icons.ts';

	let { data } = $props();
	let busy = $state(false), filter = $state<'maths' | 'gps'>('maths');
	onMount(() => music.play('maze'));

	async function start(mode: string, extra: Record<string, unknown> = {}) {
		if (busy) return;
		busy = true; music.whoosh();
		const r = await post<{ id: number }>('/api/sats', { action: 'start', mode, ...extra });
		await goto(`/sats/play/${r.id}`);
	}
	// rating → a star level for kids (1000 = just starting, ~1300 = SATs-ready)
	const stars = (r: number, n: number) => (n === 0 ? 0 : Math.max(1, Math.min(5, Math.round((r - 850) / 100))));
	const topics = $derived(data.topics.filter((t) => t.subject === filter).sort((a, b) => a.rating - b.rating));
	const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
	const MAY = new Date('2027-05-10');
	const weeks = Math.max(0, Math.round((MAY.getTime() - Date.now()) / (7 * 864e5)));
</script>

<svelte:head><title>SATs Dash · SATs Cats</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/">← SATs Cats</a>
		<h1 class="c-title">SATs Dash!</h1>
		{#if data.onTrack}<div class="track c-sticker" class:yes={data.onTrack.yes} title={data.onTrack.subjects.map((x) => `${x.name}: ${x.ok ? 'on track' : 'getting there'}`).join(' · ')}>{data.onTrack.yes ? 'On track for 100+ ✓' : 'Getting there…'}</div>{/if}
		<div class="count c-panel"><b>{weeks}</b> weeks<br />to SATs</div>
	</header>

	{#if data.player.year === 6}<SatsTabs on="fun" />{/if}

	{#if data.player.year !== 6}
		<p class="c-bubble">SATs Dash is for Year 6. Try the Spelling Maze, {data.player.name}!</p>
	{:else}
		<section class="top">
			<div class="me c-panel" style="--c:{data.player.colour}">
				<div class="av"><AvatarView look={data.player.look} anim="ride" rim={data.player.colour} zoom={1} /></div>
				<div class="streak">{@html ICONS.flame} {data.streak} day{data.streak === 1 ? '' : 's'}</div>
				<small>daily streak{data.freezeUsed ? ' · 🧊 freeze used this week' : ' · 1 freeze a week'}</small>
			</div>

			<button class="mode daily c-panel" disabled={busy} onclick={() => start('daily')}>
				<span class="cap c-sticker">Every day</span>
				<b class="c-title">Daily Dash</b>
				<span>About 20 minutes: a maths warm-up, your trickiest topics, then a few to put right.</span>
				{#if data.reviewsDue}<span class="due">🔁 {data.reviewsDue} to put right today</span>{/if}
				{#if data.dailyToday}<em class="done"><span class="mstars">{#each [1, 2, 3] as k}<i class:on={k <= (data.stars ?? 0)}>★</i>{/each}</span> Done today: go again for more stars!</em>{:else}<em class="go">START ➜</em>{/if}
			</button>

			<div class="mode sprint c-panel">
				<span class="cap c-sticker">Paper 1</span>
				<b class="c-title">Arithmetic Sprint</b>
				<span>Calculations against the clock: race your ghost!</span>
				<div class="pick">
					<button class="c-btn small" style="--bg:var(--blue)" disabled={busy} onclick={() => start('sprint', { n: 10 })}>10</button>
					<button class="c-btn small" style="--bg:var(--purple)" disabled={busy} onclick={() => start('sprint', { n: 20 })}>20</button>
				</div>
			</div>

			<button class="mode probs c-panel" disabled={busy} onclick={() => start('problems')}>
				<span class="cap c-sticker">Papers 2 &amp; 3</span>
				<b class="c-title">Problem Solver</b>
				<span>10 maths reasoning problems: money, time, shapes, charts and more.</span>
				<em class="go">START ➜</em>
			</button>

			<button class="mode gym c-panel" disabled={busy} onclick={() => start('grammar')}>
				<span class="cap c-sticker">GPS</span>
				<b class="c-title">Grammar Gym</b>
				<span>15 grammar and punctuation questions, like the real paper.</span>
				<em class="go">START ➜</em>
			</button>
		</section>

		<section class="lower">
			<div class="topics c-panel">
				<div class="th">
					<h2 class="c-title">Topic Training</h2>
					<div class="tabs"><button class="c-chip" class:on={filter === 'maths'} onclick={() => (filter = 'maths')}>Maths</button><button class="c-chip" class:on={filter === 'gps'} onclick={() => (filter = 'gps')}>Grammar</button></div>
				</div>
				<p class="hint">Weakest first. Tap one for 8 questions that get harder as you go.</p>
				<div class="grid">
					{#each topics as t}
						<button class="topic" disabled={busy} onclick={() => start('topic', { topic: t.code, kind: t.kind })} title={t.code}>
							<span class="tn">{t.name}</span>
							<span class="st">{#each [1, 2, 3, 4, 5] as k}<i class:on={k <= stars(t.rating, t.n)}>★</i>{/each}</span>
						</button>
					{/each}
				</div>
			</div>
			<div class="recent c-panel">
				<h2 class="c-title">Recent runs</h2>
				{#each data.recent as r}
					<a class="run" href="/sats/play/{r.id}"><span>{r.label}</span><b>{r.ended_at ? `${r.score}/${r.max}` : 'carry on ➜'}</b><small>{ago(r.started_at)}</small></a>
				{:else}<p class="hint">No runs yet. Start with today's Daily Dash!</p>{/each}
				<a class="c-btn" style="--bg:var(--green); margin-top: 14px" href="/sats/reading">{@html ICONS.reading} Reading Room</a>
				<a class="c-btn" style="--bg:var(--pink); margin-top: 10px" href="/comics">{@html ICONS.comics} My comics</a>
				<p class="soon">Coming soon: Spelling Paper · Mock papers</p>
			</div>
		</section>
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 16px 40px 30px 100px; display: flex; flex-direction: column; gap: 22px; }
	main > * { flex-shrink: 0; }
	header { display: flex; align-items: center; gap: 22px; }
	h1 { flex: 1; margin: 0; font-size: 72px; --c: #ff7a3a; transform: rotate(-2deg); }
	.track { font-size: 22px; padding: 4px 14px; transform: rotate(-3deg); background: #fff3c4; }
	.track.yes { background: #b8f5c8; }
	.count { padding: 8px 18px; text-align: center; font-size: 20px; line-height: 1.1; transform: rotate(3deg); background: #fff3c4; }
	.count b { font-family: 'Luckiest Guy'; font-size: 40px; }
	.top { display: grid; grid-template-columns: 210px 1.2fr 1fr 1fr 1fr; gap: 22px; align-items: stretch; }
	.me { padding: 10px; text-align: center; background: color-mix(in srgb, var(--c) 18%, #fff); transform: rotate(-2deg); }
	.av { height: 190px; }
	.streak { font-family: 'Luckiest Guy'; font-size: 30px; }
	.due { font-size: 18px; background: #fff; border: 2px solid #111; border-radius: 99px; padding: 0 10px; align-self: flex-start; }
	.mstars i { font-style: normal; font-size: 26px; color: #e2ddd2; -webkit-text-stroke: 1.5px #111; }
	.mstars i.on { color: var(--yellow); }
	.mode { display: flex; flex-direction: column; gap: 10px; padding: 26px 20px 18px; text-align: left; font: inherit; font-size: 20px; color: #111; cursor: pointer; background: #fff; }
	.mode:disabled { cursor: wait; }
	button.mode:hover:not(:disabled) { transform: rotate(-1deg) scale(1.02); }
	.mode .cap { position: absolute; top: -16px; left: 16px; z-index: 3; }
	.mode b { font-size: 38px; }
	.daily { background: #ffe9d6; transform: rotate(-1deg); } .daily b { --c: #ff7a3a; }
	.sprint { background: #e3f0ff; transform: rotate(1deg); } .sprint b { --c: var(--blue); }
	.gym { background: #f0e6ff; transform: rotate(-.6deg); } .gym b { --c: var(--purple); }
	.probs { background: #dcf7e6; transform: rotate(.8deg); } .probs b { --c: var(--green); }
	.go { margin-top: auto; font-family: 'Luckiest Guy'; font-style: normal; font-size: 30px; color: var(--red); }
	.done { margin-top: auto; font-style: normal; color: #157a3a; }
	.pick { margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap; }
	.lower { display: grid; grid-template-columns: 2fr 1fr; gap: 26px; }
	.topics, .recent { padding: 18px 20px; }
	.th { display: flex; justify-content: space-between; align-items: center; }
	h2 { margin: 0; font-size: 34px; --c: var(--yellow); }
	.tabs { display: flex; gap: 8px; }
	.hint { margin: 6px 0 10px; font-size: 18px; opacity: .7; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; padding: 4px; }
	.topic { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; padding: 8px 12px; border: 3px solid #111; border-radius: 12px; background: #fff; box-shadow: 3px 3px 0 #111; font: inherit; font-size: 18px; cursor: pointer; text-align: left; }
	.topic:hover:not(:disabled) { transform: rotate(-1deg); background: #fffbe8; }
	.st i { font-style: normal; color: #ddd; font-size: 18px; -webkit-text-stroke: 1px #111; }
	.st i.on { color: var(--yellow); }
	.run { display: grid; grid-template-columns: 1fr auto; gap: 0 10px; padding: 8px 0; border-bottom: 2px dashed #1112; color: #111; text-decoration: none; font-size: 20px; }
	.run b { font-family: 'Luckiest Guy'; font-weight: 400; }
	.run small { opacity: .6; font-size: 15px; }
	.soon { margin-top: 14px; font-size: 16px; opacity: .6; }

	/* tablets: you + Daily Dash on top, the three other modes below; topics and recent runs stack */
	@media (max-width: 1100px) {
		main { padding: 16px 24px 40px 90px; }
		header { flex-wrap: wrap; gap: 12px 18px; }
		h1 { font-size: 58px; }
		.top { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		.daily { grid-column: span 2; }
		.lower { grid-template-columns: minmax(0, 1fr); }
		.mode b { font-size: 26px; overflow-wrap: anywhere; }
	}
	/* phones: one column of big buttons, two small ones side by side */
	@media (max-width: 700px) {
		main { padding: 10px 12px 84px; gap: 18px; }
		header { gap: 10px; }
		h1 { order: 3; flex-basis: 100%; font-size: 46px; }
		.track { font-size: 17px; }
		.count { margin-left: auto; font-size: 17px; padding: 6px 12px; }
		.count b { font-size: 30px; }
		.top { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; }
		.me { grid-column: 1 / -1; display: grid; grid-template-columns: 110px 1fr; grid-template-rows: auto auto; align-items: center; text-align: left; gap: 0 12px; }
		.me .av { grid-row: 1 / 3; height: 130px; }
		.streak { font-size: 26px; }
		.daily, .gym { grid-column: 1 / -1; }
		.mode { padding: 22px 14px 14px; font-size: 17px; gap: 8px; }
		.mode b { font-size: 22px; overflow-wrap: anywhere; }
		.go { font-size: 24px; }
		.topics, .recent { padding: 14px 12px; }
		.th { flex-wrap: wrap; gap: 8px; }
		h2 { font-size: 28px; }
		.grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
		.topic { font-size: 16px; min-height: 44px; }
		.run { font-size: 18px; }
	}
</style>
