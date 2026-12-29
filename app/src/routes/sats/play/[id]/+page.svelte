<script lang="ts">
	import { isEmpty } from '#lib/sats/marking.ts';
	// A SATs Dash run: comic-book frame around the edges, a real-looking SATs paper in the middle.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Paper from '#lib/components/sats/Paper.svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import ComicStrip from '#lib/components/ComicStrip.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import type { Marked, Response } from '#lib/sats/q.ts';
	import { pickVillain, wrongLine, pick, bossStart, BOSS_HP } from '#lib/sats/villains.ts';

	let { data } = $props();
	// svelte-ignore state_referenced_locally
	const s = data.s, ghost = s.ghost;
	type Shown = (typeof s.qs)[number] & { review?: boolean; retryOf?: number };
	type Result = Marked & { method?: string[]; twin?: boolean; updated?: { idx: number; q: Shown } | null };
	// svelte-ignore state_referenced_locally
	let qs = $state<Shown[]>(s.qs);
	// svelte-ignore state_referenced_locally
	let results = $state<(Result | null)[]>(qs.map((_, i) => { const a = s.answers.find((x) => x.idx === i); return a ? { marks: a.marks, correct: !!a.correct, review: !!a.review } : null; }));
	let i = $state(Math.min(results.findIndex((r) => !r) === -1 ? qs.length : results.findIndex((r) => !r), qs.length));
	let response = $state<Response | null>(null);
	let busy = $state(false), view = $state<AvatarView>(), pow = $state(''), elapsed = $state(0), qStart = 0;
	let summary = $state<null | { score: number; max: number; ms: number; answered: number; total: number; points: number; beatGhost: boolean; stars: number | null; pace: { avg: number; target: number; accurate: boolean } | null; topics: { code: string; name: string; marks: number; max: number }[] }>(null);
	let qSecs = $state(0);
	// the Daily Dash reward: a fresh 3-panel comic starring her avatar
	let comic = $state<{ id: number; strip: any } | null>(null);

	const q = $derived(qs[i]);
	const res = $derived(results[i]);
	const done = $derived(results.filter(Boolean).length);
	const score = $derived(results.reduce((a, r) => a + (r?.marks ?? 0), 0));
	let streak = $state(0);
	// the ghost's position: how many questions her best run had finished by now
	const ghostAt = $derived.by(() => { if (!ghost) return null; let t = 0, n = 0; for (const ms of ghost.times) { t += ms; if (t <= elapsed * 1000) n++; else break; } return n; });
	const clock = $derived(`${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`);

	onMount(() => {
		music.play('maze'); qStart = performance.now();
		if (i >= qs.length) finish();
		const t = setInterval(() => { if (!summary) { elapsed += 1; if (!results[i]) qSecs = Math.round((performance.now() - qStart) / 1000); } }, 1000);
		return () => clearInterval(t);
	});

	// the boss round: the last few questions of the run, against a villain who matches their topic.
	// Three hits beats them. (Short SATs Dash runs only: Real Practice papers have no villains.)
	const bossFrom = $derived(bossStart(qs));
	// svelte-ignore state_referenced_locally
	const villain = pickVillain(s.qs.slice(bossStart(s.qs)), s.id);
	const inBoss = $derived(i >= bossFrom);
	const bossDone = $derived(results.slice(bossFrom).filter(Boolean).length);
	const bossHits = $derived(results.slice(bossFrom).filter((r) => r?.correct).length);
	const hp = $derived(Math.max(0, BOSS_HP - bossHits));
	let taunt = $state(''), vAnim = $state(''), oops = $state('');
	let tauntT: ReturnType<typeof setTimeout>;
	function villainSays(line: string, anim: string) {
		taunt = line; vAnim = anim; clearTimeout(tauntT);
		tauntT = setTimeout(() => { taunt = ''; vAnim = ''; }, 2600);
	}

	const empty = isEmpty;
	const POW = ['POW!', 'ZAP!', 'BOOM!', 'KA-CHING!', 'WHAM!', 'YES!'];

	async function check() {
		if (busy || res || empty(response)) return;
		busy = true;
		const r = await post<Result>('/api/sats', { action: 'answer', id: s.id, idx: i, response, ms: Math.round(performance.now() - qStart) });
		busy = false;
		results[i] = r;
		// the dash adapts: a later question on this topic got harder (3 right in a row) or easier (2 wrong)
		if (r.updated) qs[r.updated.idx] = r.updated.q;
		if (i >= bossFrom && !r.review) {
			if (r.correct) villainSays(hp === 0 ? villain.defeat : pick(['OOF!', 'OUCH!', 'Not my whiskers!', 'ARGH!']), hp === 0 ? 'ko' : 'hit');
			else villainSays(pick(villain.taunts), 'laugh');
		}
		if (!r.correct && !r.review) oops = wrongLine();
		if (r.correct) { streak++; music.correct(); pow = POW[Math.floor(Math.random() * POW.length)]; view?.play(streak % 3 === 0 ? 'dance' : 'cheer'); setTimeout(() => (pow = ''), 900); }
		else { streak = 0; music.wrong(); }
	}
	function next() {
		if (!res) return;
		if (i + 1 >= qs.length) return finish();
		i++; response = null; qStart = performance.now(); qSecs = 0;
	}
	// "have another go": a fresh question on the same topic, straight after this one
	async function another() {
		if (busy) return;
		busy = true;
		const r = await post<{ idx: number; q: Shown }>('/api/sats', { action: 'another', id: s.id, idx: i }).catch(() => null);
		busy = false;
		if (!r) return next();
		qs.splice(r.idx, 0, r.q); results.splice(r.idx, 0, null);
		music.click(); next();
	}
	async function finish() {
		music.click();
		summary = await post('/api/sats', { action: 'finish', id: s.id, villain: villain.id });
		if (summary && summary.score / Math.max(1, summary.max) >= 0.7) { music.crystal(); view?.play('dance'); }
		if (s.mode === 'daily') comic = await fetch(`/api/comic?session=${s.id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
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
			{#each qs as _, k}<span class="tick" class:ok={results[k]?.correct} class:bad={results[k] && !results[k]?.correct} style="left:{(k + 0.5) * (100 / qs.length)}%"></span>{/each}
			{#if ghostAt !== null}<div class="ghostrun" style="left:{(ghostAt / qs.length) * 100}%" title="Your best run"><span>👻</span></div>{/if}
			<div class="runner" style="left:{(done / qs.length) * 100}%"><AvatarView bind:this={view} look={data.player.look} anim="ride" rim={data.player.colour} zoom={1.25} focus={0.62} /></div>
			{#if inBoss || summary}
				<div class="villain v-{vAnim}" class:ko={hp === 0} title={villain.name}>
					<div class="hp" aria-label="{hp} hits left">{#each Array(BOSS_HP) as _, k}<i class:gone={k >= hp}>❤</i>{/each}</div>
					{@html villain.svg}
					{#if taunt}<div class="taunt c-bubble">{taunt}</div>{/if}
				</div>
			{:else}<div class="flag">🏁</div>{/if}
		</div>
	</div>

	{#if summary}
		<section class="end c-panel">
			<h2 class="c-title">{summary.score / Math.max(1, summary.max) >= 0.8 ? 'AMAZING!' : summary.score / Math.max(1, summary.max) >= 0.5 ? 'Great dash!' : 'Good effort!'}</h2>
			<p class="big">{summary.score} / {summary.max} marks · {pct(summary.score, summary.max)}% · {mins(summary.ms)}</p>
			<p class="pts c-sticker">+⭐ {summary.points} points</p>
			{#if summary.stars !== null}<p class="stars" aria-label="{summary.stars} of 3 stars">{#each [1, 2, 3] as k}<i class:on={k <= (summary.stars ?? 0)}>★</i>{/each}</p><p class="sub">Today's mission: ★ finish it · ★★ 60% · ★★★ 85%</p>{/if}
			{#if summary.pace}<p class="sub">Pace: {summary.pace.avg}s a question (the real paper is about {summary.pace.target}s). {summary.pace.accurate ? (summary.pace.avg > summary.pace.target ? 'Nice and accurate: now try for a bit more speed!' : 'Accurate AND on pace: SATs-ready!') : 'Accuracy first: speed comes later.'}</p>{/if}
			{#if bossDone}
				<div class="boss-end c-panel" class:won={hp === 0}>
					<div class="be-art" class:ko={hp === 0}>{@html villain.svg}{#if hp === 0}<span class="kos c-sticker">K.O.!</span>{/if}</div>
					<div>
						<b class="c-title">{hp === 0 ? `You beat ${villain.name}!` : `${villain.name} got away!`}</b>
						<p class="says">“{hp === 0 ? villain.defeat : villain.escape}”</p>
						<p class="sub">{bossHits} hit{bossHits === 1 ? '' : 's'} out of {BOSS_HP} needed{hp === 0 ? '. Captain Kitty-Cat saves the day!' : '. Try again tomorrow!'}</p>
					</div>
				</div>
			{/if}
			{#if summary.beatGhost}<p class="c-bubble">👻 You beat your ghost! New personal best!</p>{:else if ghost}<p>Your best: {ghost.score} / {ghost.max} in {mins(ghost.ms)}</p>{/if}
			{#if summary.topics.length}
				<h3>How each topic went</h3>
				<ul class="topics">
					{#each summary.topics as t}<li><span>{t.name}</span><i><b style="width:{pct(t.marks, t.max)}%"></b></i><em>{t.marks}/{t.max}</em></li>{/each}
				</ul>
			{/if}
			{#if comic}
				<h3>🎁 Your reward comic!</h3>
				<div class="comic-wrap"><ComicStrip strip={comic.strip} saved /></div>
			{:else if s.mode === 'daily'}<p class="sub">Drawing your comic…</p>{/if}
			<div class="row"><a class="c-btn" style="--bg:var(--green)" href="/sats">Back to SATs Dash</a><button class="c-btn ghost" onclick={() => goto('/')}>Home</button></div>
		</section>
	{:else if q}
		<section class="desk">
			{#if q.review || q.retryOf !== undefined || s.mode === 'sprint'}
				<div class="tags">
					{#if q.review}<span class="c-sticker">🔁 Putting right one you missed before</span>{/if}
					{#if q.retryOf !== undefined}<span class="c-sticker">💪 Another go: same idea, new numbers</span>{/if}
					{#if s.mode === 'sprint' && !res}<span class="pace c-sticker" class:slow={qSecs > 45}>⏱ {qSecs}s · aim for 45s</span>{/if}
				</div>
			{/if}
			{#if i === bossFrom && !res}
				<div class="boss-intro c-panel">
					<div class="bi-art">{@html villain.svg}</div>
					<div>
						<b class="c-title">BOSS ROUND! {villain.name} has appeared!</b>
						<p class="crime">{villain.crime}</p>
						<p class="says">“{villain.intro}”</p>
						<p class="rules">Land <b>{BOSS_HP} hits</b> in the last {qs.length - bossFrom} questions to beat them!</p>
					</div>
				</div>
			{/if}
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
						{:else}<b>{oops || 'Not this time.'}</b>{' '}{#if res.expected} The answer: <span class="ans">{res.expected}</span>{/if}{/if}
						{#if res.method?.length}<div class="how">{#each res.method as m}<div>{m}</div>{/each}</div>{/if}
					</div>
					{#if res.twin && !qs[i + 1]?.retryOf}<button class="c-btn" style="--bg:var(--purple)" disabled={busy} onclick={another}>🔁 Have another go</button>{/if}
					<button class="c-btn" style="--bg:var(--green)" onclick={next}>{i + 1 >= qs.length ? 'Finish 🏁' : 'Next →'}</button>
				{/if}
			</div>
			<p class="count">Question {i + 1} of {qs.length}{streak >= 3 ? ` · 🔥 ${streak} in a row!` : ''}</p>
		</section>
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 14px 40px 30px 100px; display: flex; flex-direction: column; gap: 14px; }
	main > * { flex-shrink: 0; }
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
	.end { max-width: 1160px; margin: 10px auto; padding: 24px 34px; text-align: center; display: flex; flex-direction: column; gap: 8px; align-items: center; }
	.end h2 { margin: 0; font-size: 64px; --c: var(--green); }
	.big { font-family: 'Luckiest Guy'; font-size: 32px; margin: 0; }
	.pts { font-size: 24px; }
	.end h3 { margin: 10px 0 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 24px; }
	.topics { list-style: none; margin: 0; padding: 0; width: 100%; display: flex; flex-direction: column; gap: 6px; font-size: 20px; }
	.topics li { display: grid; grid-template-columns: 1fr 180px 60px; gap: 10px; align-items: center; text-align: left; }
	.topics i { height: 14px; border: 2px solid #111; border-radius: 99px; overflow: hidden; background: #fff; }
	.topics b { display: block; height: 100%; background: var(--green); }
	.row { display: flex; gap: 14px; margin-top: 10px; }
	.comic-wrap { width: min(1100px, 92vw); }
	.tags { display: flex; gap: 10px; flex-wrap: wrap; }
	.tags .c-sticker { font-size: 17px; }
	.pace.slow { background: #ffd2c2; }
	.stars { margin: 0; font-size: 56px; letter-spacing: 6px; }
	.stars i { font-style: normal; color: #e2ddd2; -webkit-text-stroke: 2px #111; }
	.stars i.on { color: var(--yellow); }
	.sub { margin: 0; font-size: 19px; }
	/* villains */
	.villain { position: absolute; right: -78px; bottom: -6px; width: 92px; }
	.villain :global(svg) { display: block; width: 100%; overflow: visible; }
	.villain .hp { position: absolute; right: 100%; bottom: 10px; margin-right: 4px; display: flex; gap: 2px; font-size: 20px; white-space: nowrap; }
	.hp i { font-style: normal; color: var(--red); -webkit-text-stroke: 1.5px #111; transition: opacity .3s, scale .3s; }
	.hp i.gone { opacity: .2; scale: .7; filter: grayscale(1); }
	.taunt { position: absolute; right: calc(100% + 78px); top: 4px; width: max-content; max-width: 460px; font-size: 19px; padding: 6px 14px; z-index: 5; animation: pop .3s; }
	.v-hit { animation: v-hit .5s; } .v-laugh { animation: v-laugh .5s 3; }
	.villain.ko :global(svg) { rotate: 80deg; translate: 0 18px; transition: .6s; filter: grayscale(.6); }
	@keyframes v-hit { 20% { translate: 14px 0; rotate: 12deg; filter: brightness(2); } 60% { translate: -6px 0; rotate: -6deg; } }
	@keyframes v-laugh { 50% { translate: 0 -12px; scale: 1.06; } }
	.boss-intro, .boss-end { display: flex; gap: 20px; align-items: center; padding: 14px 22px; text-align: left; background: #ffe3e3; transform: rotate(-.6deg); }
	.bi-art, .be-art { position: relative; width: 110px; flex-shrink: 0; }
	.bi-art { animation: v-laugh 1.2s ease-in-out infinite; }
	.bi-art :global(svg), .be-art :global(svg) { display: block; width: 100%; overflow: visible; }
	.be-art.ko :global(svg) { rotate: -70deg; filter: grayscale(.5); }
	.kos { position: absolute; top: 30%; left: 50%; translate: -50% 0; font-size: 22px; background: var(--yellow); }
	.boss-intro b, .boss-end b { font-size: 30px; --c: var(--red); }
	.boss-end.won { background: #eaffef; } .boss-end.won b { --c: var(--green); }
	.crime, .says, .rules { margin: 4px 0 0; font-size: 19px; }
	.rules b { font-size: inherit; }
	.says { font-family: 'Luckiest Guy'; font-size: 22px; }
	.end .boss-end { width: 100%; max-width: 760px; }

	/* tablets: a little less margin */
	/* small laptops: the 1100px comic is wider than the end panel, so fit it to the panel */
	@media (max-width: 1300px) { .comic-wrap { width: 100%; } }
	@media (max-width: 1100px) {
		main { padding: 14px 24px 30px 90px; }
		h1 { font-size: 40px; }
		.end { width: 100%; }
	}
	/* phones: header wraps (title on its own row), race track and villain shrink, taunts drop below the track,
	   everything stacks and the page scrolls */
	@media (max-width: 700px) {
		main { padding: 10px 12px 84px; gap: 12px; }
		header { flex-wrap: wrap; gap: 8px 10px; }
		h1 { order: 3; flex-basis: 100%; font-size: 30px; }
		.watch { font-size: 22px; padding: 4px 12px 1px; margin-left: auto; }
		.score { font-size: 17px; padding: 2px 10px; }
		.track { height: 78px; padding: 0 52px 0 12px; }
		.runner { width: 60px; height: 72px; margin-left: -30px; }
		.ghostrun { font-size: 26px; margin-left: -13px; }
		.flag { right: -42px; font-size: 30px; }
		.tick { width: 11px; height: 11px; margin-left: -5px; bottom: -7px; border-width: 2px; }
		.villain { right: -58px; width: 66px; }
		.villain .hp { font-size: 15px; bottom: 6px; }
		.taunt { right: 0; top: calc(100% + 16px); max-width: min(320px, 80vw); font-size: 17px; }
		.tags .c-sticker { font-size: 15px; }
		.actions { flex-wrap: wrap; gap: 10px; }
		.fb { flex-basis: 100%; font-size: 19px; }
		.how { font-size: 14px; }
		.count { font-size: 17px; }
		.pow { font-size: 46px; right: 0; top: -20px; }
		.boss-intro, .boss-end { flex-direction: column; text-align: center; gap: 8px; padding: 14px; }
		.bi-art, .be-art { width: 84px; }
		.boss-intro b, .boss-end b { font-size: 24px; }
		.crime, .says, .rules { font-size: 17px; }
		.says { font-size: 19px; }
		.end { padding: 18px 14px; margin: 4px 0; }
		.end h2 { font-size: 46px; }
		.big { font-size: 24px; }
		.stars { font-size: 44px; }
		.sub { font-size: 17px; }
		.topics { font-size: 17px; }
		.topics li { grid-template-columns: minmax(0, 1fr) 80px 40px; gap: 8px; }
		.row { flex-wrap: wrap; justify-content: center; }
		.comic-wrap { width: 100%; }
	}
</style>
