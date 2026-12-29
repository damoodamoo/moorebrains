<script lang="ts">
	// One Real Practice paper: the front cover, then the timed paper (no marks until the end), then the review.
	import { onDestroy, onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Paper from '#lib/components/sats/Paper.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import { say, stopSpeaking } from '#lib/audio/speech.ts';
	import { isEmpty, punctuate } from '#lib/sats/marking.ts';
	import type { Q, Response } from '#lib/sats/q.ts';
	import type { ShownQ } from '#lib/server/sats.ts';
	import type { Result } from '#lib/server/tests.ts';

	let { data } = $props();
	type T = typeof data.t;
	// svelte-ignore state_referenced_locally
	let t = $state<T>(data.t);
	$effect(() => { t = data.t; });

	const spelling = $derived(t.paper === 'spelling');
	const reading = $derived(t.paper === 'reading');
	let i = $state(0), flagged = $state<Set<number>>(new Set()), response = $state<Response | null>(null);
	// svelte-ignore state_referenced_locally
	let answers = $state<Record<number, Response>>({ ...data.t.responses });
	let busy = $state(false), confirmHandIn = $state(false), timeUp = $state(false), extraTime = $state(false);
	let offset = 0, nowMs = $state(Date.now()), tick: ReturnType<typeof setInterval> | undefined;

	const running = $derived(!!t.started_at && !t.ended_at);
	const q = $derived(t.qs[i] as unknown as ShownQ);
	const left = $derived(t.deadline && t.minutes ? Math.min(t.minutes * 60_000, Math.max(0, t.deadline - (nowMs + offset))) : null);
	const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
	const answeredCount = $derived(t.qs.filter((_, k) => !isEmpty(answers[k] ?? null)).length);

	onMount(() => {
		music.stop?.();
		offset = data.t.now - Date.now();
		tick = setInterval(() => {
			nowMs = Date.now();
			if (running && left === 0 && !timeUp && !extraTime) { timeUp = true; music.crystal?.(); }
		}, 250);
		if (running && spelling) speak();
	});
	onDestroy(() => { clearInterval(tick); clearTimeout(saveTimer); stopSpeaking(); });

	// ---- autosave each answer as she goes (so a flat battery never loses a paper)
	let saveTimer: ReturnType<typeof setTimeout> | undefined, savedKey = '';
	$effect(() => {
		if (!running || !response) return;
		const idx = i, r = $state.snapshot(response) as Response, key = `${idx}:${JSON.stringify(r)}`;
		const before = answers[idx];
		if (isEmpty(r) && !before) return;
		if (JSON.stringify(before ?? null) === JSON.stringify(r)) return;
		answers[idx] = r;
		clearTimeout(saveTimer);
		saveTimer = setTimeout(() => { if (key !== savedKey) { savedKey = key; send(idx, r); } }, 500);
	});
	// saves run in the background (moving between questions never waits); hand-in waits for them all
	const inflight = new Set<Promise<unknown>>();
	function send(idx: number, r: Response) {
		const p = post('/api/sats/test', { action: 'save', id: t.id, idx, response: r }).catch(() => null);
		inflight.add(p); p.finally(() => inflight.delete(p));
		return p;
	}
	function flush() {
		clearTimeout(saveTimer);
		const r = answers[i];
		if (r) { savedKey = `${i}:${JSON.stringify(r)}`; send(i, r); }
		return Promise.all([...inflight]);
	}

	async function begin() {
		busy = true;
		const r = await post<T>('/api/sats/test', { action: 'begin', id: t.id });
		offset = r.now - Date.now(); t = r; busy = false; i = 0;
		if (spelling) setTimeout(speak, 400);
	}
	function go(k: number) {
		if (k < 0 || k >= t.qs.length) return;
		flush();
		i = k; response = null;
		if (spelling) setTimeout(speak, 250);
	}
	async function handIn() {
		busy = true; confirmHandIn = false; timeUp = false;
		await flush();
		t = await post<T>('/api/sats/test', { action: 'finish', id: t.id });
		busy = false; music.crystal?.(); stopSpeaking();
		document.querySelector('main')?.scrollTo(0, 0);
	}
	function toggleFlag() { const f = new Set(flagged); if (f.has(i)) f.delete(i); else f.add(i); flagged = f; }

	// ---- spelling: "Spelling 3. The word is …" → the sentence → "The word is …", as the teacher reads it
	function speak() {
		const s = (t.qs[i] as Q).spoken;
		if (!s) return;
		say([`Spelling ${i + 1}.`, `The word is ${s.word}.`, s.sentence, `The word is ${s.word}.`], 0.85);
	}

	// ---- reading: the booklet shows the text this question is about
	let textTab = $state(0);
	$effect(() => { const id = (t.qs[i] as Q | undefined)?.textId; const k = t.texts.findIndex((x) => x.id === id); if (k >= 0) textTab = k; });

	// ---- review
	let show = $state<'all' | 'wrong' | 'mark'>('all'), open = $state<Set<number>>(new Set());
	const results = $derived((t.results ?? {}) as Record<number, Result>);
	const status = (k: number) => { const r = results[k]; if (!r) return 'none'; if (r.review && r.by === null) return 'mark'; return r.marks === r.max ? 'right' : r.marks > 0 ? 'part' : 'wrong'; };
	const visible = $derived(t.qs.map((_, k) => k).filter((k) => show === 'all' || (show === 'mark' ? status(k) === 'mark' : status(k) === 'wrong' || status(k) === 'part')));
	const toMark = $derived(t.qs.filter((_, k) => status(k) === 'mark').length);
	function given(q: Q, r: Response | undefined): string {
		if (!r || isEmpty(r)) return '(no answer)';
		switch (r.type) {
			case 'number': case 'text': return r.value;
			case 'tick': return r.picked.join(' / ');
			case 'circle': return q.input.type === 'circle' ? r.picked.map((k) => (q.input as { words: string[] }).words[k]).join(', ') : '';
			case 'punct': return q.input.type === 'punct' ? punctuate(q.input.tokens, r.inserted) : '';
			case 'paper': return 'Answered on paper';
		}
	}
	async function grade(k: number, marks: number) {
		t = await post<T>('/api/sats/test', { action: 'grade', id: t.id, idx: k, marks });
	}
	function toggle(k: number) { const o = new Set(open); if (o.has(k)) o.delete(k); else o.add(k); open = o; }
	const SKILL: Record<string, string> = { '2a': 'word meanings', '2b': 'finding information', '2c': 'summarising', '2d': 'inference', '2e': 'prediction', '2f': 'text structure', '2g': "the writer's language", '2h': 'comparing' };
	const verdict = $derived(t.score !== null && t.scaled?.needForExpected ? (t.score >= t.scaled.needForExpected ? 'on track for 100+' : `about ${t.scaled.needForExpected} marks is on track for 100`) : '');
</script>

<svelte:head><title>{t.label} · Real Practice</title></svelte:head>

<main class="comic" class:exam={running}>
	<header>
		<a class="c-btn small ghost" href="/sats/practice" onclick={() => flush()}>← Real Practice</a>
		<h1 class="c-title">{t.label}</h1>
		{#if running}
			{#if left !== null}<div class="clock c-sticker" class:low={left < 5 * 60_000} class:out={left === 0}>⏱ {clock(left)}{#if left === 0} · extra time{/if}</div>{/if}
			<div class="done-count c-sticker">{answeredCount} / {t.qs.length} answered</div>
		{:else if t.ended_at}
			<div class="c-sticker score">⭐ {t.score} / {t.max}</div>
		{/if}
	</header>

	{#if !t.started_at}
		<!-- the front cover, like a real paper -->
		<section class="cover">
			<div class="cover-page">
				<p class="ks">Key stage 2</p>
				<h2>{t.label.replace(/^New paper \d+: /, '')}</h2>
				{#if t.source === 'mock'}<p class="sub">A brand-new practice paper</p>{:else}<p class="sub">{t.year === '2016-sample' ? 'Sample paper' : `${t.year} paper`}</p>{/if}
				<div class="facts">
					<div><b>{t.max}</b> marks</div>
					<div><b>{t.qs.length}</b> questions</div>
					<div><b>{t.minutes ? `${t.minutes} min` : '~15 min'}</b>{t.minutes ? '' : ' (not timed)'}</div>
				</div>
				<h3>Instructions</h3>
				{#if spelling}
					<ul>
						<li>You'll hear each spelling read out: <i>"Spelling 1. The word is … ."</i> Then a sentence with the word in it, then the word again.</li>
						<li>Type the missing word in the gap in the sentence.</li>
						<li>You can press <b>🔊 Hear it again</b> as many times as you like.</li>
						<li>Turn the sound up first. Press the button below to check you can hear.</li>
					</ul>
					<button class="c-btn small" style="--bg:var(--purple)" onclick={() => say('Can you hear me? Great! Get ready for your spelling test.')}>🔊 Test the sound</button>
				{:else}
					<ul>
						<li>You have <b>{t.minutes} minutes</b>. The clock starts when you press Start.</li>
						<li>Answer as many questions as you can. If you get stuck, skip it and come back: use the numbers along the top.</li>
						<li>There's no marking until the end, just like the real test.</li>
						{#if t.paper !== 'arithmetic'}<li>Some questions say <b>answer on your spare paper</b>: write your answer there, then tick the box. A grown-up marks those afterwards.</li>{/if}
						{#if t.paper === 'arithmetic'}<li>Use your spare paper for working out. Long multiplication and long division are worth 2 marks: keep your working for a grown-up to check.</li>{/if}
						{#if t.paper.startsWith('reasoning')}<li>Show your working on paper. No calculators!</li>{/if}
						{#if reading}<li>The reading booklet is on the left: switch between the 3 texts with the tabs.</li>{/if}
						<li>Answers save as you go, so if something goes wrong just come back.</li>
					</ul>
				{/if}
				<button class="c-btn start" style="--bg:var(--green)" disabled={busy} onclick={begin}>{spelling ? 'Start the spelling test' : `Start the clock: ${t.minutes} minutes`} ➜</button>
			</div>
		</section>
	{:else if running}
		<nav class="strip">
			{#each t.qs as _, k}
				<button class="num" class:on={k === i} class:ans={!isEmpty(answers[k] ?? null)} class:flag={flagged.has(k)} onclick={() => go(k)}>{k + 1}</button>
			{/each}
		</nav>
		<div class="desk" class:two={reading}>
			{#if reading}
				<article class="booklet">
					<div class="btabs">{#each t.texts as x, k}<button class:on={k === textTab} onclick={() => (textTab = k)}>{x.title}</button>{/each}</div>
					{#if t.texts[textTab]}<h2>{t.texts[textTab].title}</h2>{#each t.texts[textTab].paragraphs as p}<p>{p}</p>{/each}{/if}
				</article>
			{/if}
			<section class="answers">
				{#if q}
					{#if spelling}<button class="c-btn small hear" style="--bg:var(--purple)" onclick={speak}>🔊 Hear it again</button>{/if}
					{#key i}<Paper {q} n={i + 1} bind:response initial={answers[i] ?? null} onenter={() => go(i + 1)} />{/key}
					<div class="actions">
						<button class="c-btn small ghost" disabled={i === 0} onclick={() => go(i - 1)}>← Back</button>
						<button class="c-btn small ghost flagbtn" class:on={flagged.has(i)} onclick={toggleFlag}>{flagged.has(i) ? '🚩 Flagged' : '🏳️ Come back to this'}</button>
						<span class="sp"></span>
						{#if i + 1 < t.qs.length}<button class="c-btn" style="--bg:var(--blue)" onclick={() => go(i + 1)}>Next →</button>{/if}
						<button class="c-btn" style="--bg:var(--red)" onclick={() => (confirmHandIn = true)}>Hand in 🏁</button>
					</div>
				{/if}
			</section>
		</div>
	{:else}
		<!-- review -->
		<section class="summary c-panel">
			<div class="big">
				<b class="c-title">{t.score} / {t.max}</b>
				<span>marks{t.in_time !== t.score ? ` · ${t.in_time} in time, ${(t.score ?? 0) - (t.in_time ?? 0)} in extra time` : ''}</span>
			</div>
			{#if verdict}<p class="verdict c-sticker" class:yes={(t.score ?? 0) >= (t.scaled?.needForExpected ?? 1e9)}>{verdict}</p>{/if}
			{#if toMark}
				<p class="pending">✏️ {toMark} question{toMark === 1 ? '' : 's'} for a grown-up to mark{data.grownup ? ': use the buttons below.' : '. Ask a grown-up to open this page.'}</p>
			{/if}
			<div class="filters">
				<button class="c-chip" class:on={show === 'all'} onclick={() => (show = 'all')}>All</button>
				<button class="c-chip" class:on={show === 'wrong'} onclick={() => (show = 'wrong')}>Not right</button>
				<button class="c-chip" class:on={show === 'mark'} onclick={() => (show = 'mark')}>To mark ({toMark})</button>
			</div>
		</section>
		<section class="review">
			{#each visible as k (k)}
				{@const rq = t.qs[k] as Q}
				{@const r = results[k]}
				{@const st = status(k)}
				<article class="rv {st}">
					<div class="rh">
						<span class="rn">{k + 1}</span>
						<span class="badge">{st === 'right' ? '✓' : st === 'part' ? '½' : st === 'mark' ? '✏️' : '✗'}</span>
						<span class="ref">{rq.ref ?? ''}{rq.subject === 'reading' && SKILL[rq.domains[0]] ? ` · ${SKILL[rq.domains[0]]}` : ''}</span>
						<b class="mk">{st === 'mark' ? '?' : r?.marks ?? 0} / {rq.marks}</b>
					</div>
					{#if rq.input.type !== 'paper'}
						{#if rq.prompt.length || rq.target}<div class="qtext">{#each rq.prompt as l}<p>{@html l.replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</p>{/each}{#if rq.target}<p class="tg">{rq.target}</p>{/if}{#if rq.input.type === 'number'}<p class="tg">{rq.input.template}</p>{/if}</div>{/if}
						<div class="ans"><span>{spelling ? 'You wrote' : 'Your answer'}:</span> <b class:no={st === 'wrong'}>{given(rq, t.responses[k])}</b></div>
						{#if st !== 'right' && r?.expected}<div class="ans"><span>{spelling ? 'Spelling' : 'Answer'}:</span> <b class="yes">{r.expected}</b></div>{/if}
					{:else}
						{#if rq.pageImage}<img class="pg" src={rq.pageImage} alt="the question" />{:else}{#each rq.prompt as l}<p>{l}</p>{/each}{/if}
						<div class="ans"><span>Your answer:</span> <b>{t.responses[k] && !isEmpty(t.responses[k]) ? 'on your spare paper' : '(not done)'}</b></div>
					{/if}
					{#if r?.feedback}<div class="fb">💬 {r.feedback}</div>{/if}
					{#if rq.method?.length && st !== 'right'}<pre class="method">{rq.method.join('\n')}</pre>{/if}
					{#if rq.msImage || rq.markScheme?.award?.length}
						<button class="msbtn" onclick={() => toggle(k)}>{open.has(k) || st === 'mark' ? '▾' : '▸'} Mark scheme</button>
						{#if open.has(k) || st === 'mark'}
							{#if rq.msImage}<img class="ms" src={rq.msImage} alt="mark scheme" />{:else}<ul class="mslist">{#each rq.markScheme?.award ?? [] as a}<li>{a}</li>{/each}</ul>{/if}
						{/if}
					{/if}
					{#if data.grownup && (st === 'mark' || r?.by === 'grownup' || r?.by === 'claude' || rq.input.type === 'paper' || rq.marks > 1)}
						<div class="grade">
							<span>{st === 'mark' ? 'Grown-up: how many marks?' : 'Change the mark:'}</span>
							{#each Array.from({ length: rq.marks + 1 }, (_, m) => m) as m}
								<button class="c-btn small" class:sel={st !== 'mark' && r?.marks === m} style="--bg:{m === 0 ? 'var(--red)' : m === rq.marks ? 'var(--green)' : 'var(--yellow)'}" onclick={() => grade(k, m)}>{m}</button>
							{/each}
							{#if r?.by === 'claude'}<small>marked by Claude</small>{/if}
						</div>
					{/if}
				</article>
			{:else}
				<p class="c-bubble">Nothing here!</p>
			{/each}
		</section>
	{/if}

	{#if confirmHandIn}
		<div class="modal"><div class="c-panel box">
			<h2 class="c-title">Hand it in?</h2>
			<p>You've answered {answeredCount} of {t.qs.length} questions.{flagged.size ? ` ${flagged.size} flagged to come back to.` : ''}{left ? ` There's still ${clock(left)} left.` : ''}</p>
			<div class="row"><button class="c-btn" style="--bg:var(--blue)" onclick={() => (confirmHandIn = false)}>Keep going</button><button class="c-btn" style="--bg:var(--red)" disabled={busy} onclick={handIn}>{busy ? 'Marking…' : 'Hand in 🏁'}</button></div>
		</div></div>
	{/if}
	{#if timeUp}
		<div class="modal"><div class="c-panel box">
			<h2 class="c-title">⏰ Time's up!</h2>
			<p>Pens down! In the real test, that's the end. You can hand in now, or keep going for practice: we'll show which marks came in extra time.</p>
			<div class="row"><button class="c-btn" style="--bg:var(--purple)" onclick={() => { timeUp = false; extraTime = true; }}>Keep going</button><button class="c-btn" style="--bg:var(--red)" disabled={busy} onclick={handIn}>{busy ? 'Marking…' : 'Hand in 🏁'}</button></div>
		</div></div>
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 14px 30px 40px 100px; display: flex; flex-direction: column; gap: 12px; }
	main > * { flex-shrink: 0; }
	main.exam { overflow: hidden; padding-bottom: 16px; }
	header { display: flex; align-items: center; gap: 16px; }
	h1 { flex: 1; margin: 0; font-size: 34px; --c: var(--blue); transform: rotate(-1deg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.clock { font-family: 'Luckiest Guy'; font-size: 28px; padding: 4px 16px; background: #fff; }
	.clock.low { background: #ffe1a8; }
	.clock.out { background: #ffc9c9; }
	.done-count, .score { font-size: 20px; padding: 4px 12px; }
	/* front cover */
	.cover { display: grid; place-items: center; padding: 10px 0 30px; }
	.cover-page { width: min(760px, 100%); background: #fff; color: #111; border: 1px solid #222; box-shadow: 6px 8px 0 #0003; padding: 36px 48px; font-family: Arial, Helvetica, sans-serif; font-size: 19px; line-height: 1.5; }
	.ks { margin: 0; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; font-size: 15px; }
	.cover-page h2 { margin: 6px 0 2px; font-size: 32px; line-height: 1.2; }
	.sub { margin: 0 0 18px; color: #555; }
	.facts { display: flex; gap: 14px; margin: 0 0 18px; }
	.facts div { flex: 1; border: 2px solid #111; padding: 8px 12px; text-align: center; }
	.facts b { display: block; font-size: 26px; }
	.cover-page h3 { margin: 10px 0 4px; font-size: 20px; }
	.cover-page ul { margin: 0 0 16px; padding-left: 22px; }
	.cover-page li { margin: 4px 0; }
	.start { margin-top: 12px; font-size: 26px; }
	/* exam */
	.strip { display: flex; flex-wrap: wrap; gap: 5px; }
	.num { width: 36px; height: 34px; border: 2px solid #111; background: #fff; border-radius: 7px; font: 700 15px Arial, sans-serif; cursor: pointer; color: #111; position: relative; }
	.num.ans { background: #dff3df; }
	.num.on { outline: 3px solid var(--blue); outline-offset: 1px; }
	.num.flag::after { content: '🚩'; position: absolute; top: -10px; right: -7px; font-size: 12px; }
	.desk { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
	.desk.two { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); }
	.booklet { overflow-y: auto; background: #fff; color: #111; border: 1px solid #222; padding: 18px 34px 40px; font-family: Georgia, 'Times New Roman', serif; font-size: 19px; line-height: 1.65; box-shadow: 4px 5px 0 #0002; }
	.btabs { display: flex; gap: 6px; margin: 0 -14px 14px; position: sticky; top: -18px; background: #fff; padding: 8px 0; }
	.btabs button { flex: 1; font: 14px Arial, sans-serif; padding: 6px; border: 2px solid #111; background: #f4f4f4; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.btabs button.on { background: #ffe9a8; font-weight: 700; }
	.booklet h2 { margin: 0 0 14px; font-size: 28px; line-height: 1.2; }
	.booklet p { margin: 0 0 13px; }
	.answers { overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 4px 6px 20px 4px; max-width: 1100px; width: 100%; }
	.answers > :global(*) { flex-shrink: 0; }
	.hear { align-self: flex-start; }
	.actions { display: flex; gap: 12px; align-items: center; }
	.sp { flex: 1; }
	.flagbtn.on { background: #ffe1e1; }
	/* review */
	.summary { padding: 16px 22px; display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; }
	.big { display: flex; align-items: baseline; gap: 12px; font-size: 20px; }
	.big b { font-size: 56px; --c: var(--yellow); }
	.verdict { font-size: 20px; padding: 4px 14px; background: #fff3d6; }
	.verdict.yes { background: #dff3df; }
	.pending { margin: 0; font-size: 19px; flex-basis: 100%; }
	.filters { display: flex; gap: 8px; flex-basis: 100%; }
	.review { display: flex; flex-direction: column; gap: 12px; max-width: 1100px; }
	.rv { background: #fff; color: #111; border: 1px solid #222; border-left: 8px solid #bbb; padding: 12px 18px 14px; font-family: Arial, Helvetica, sans-serif; font-size: 18px; }
	.rv.right { border-left-color: var(--green); }
	.rv.part { border-left-color: var(--yellow); }
	.rv.wrong { border-left-color: var(--red); }
	.rv.mark { border-left-color: var(--purple); background: #fbf8ff; }
	.rh { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
	.rn { font-weight: 700; font-size: 22px; min-width: 30px; }
	.badge { font-size: 20px; }
	.ref { flex: 1; color: #666; font-size: 15px; }
	.mk { font-size: 18px; }
	.qtext p { margin: 2px 0; }
	.qtext .tg { margin: 6px 0 6px 14px; font-size: 19px; }
	.ans { margin: 6px 0 0; }
	.ans span { color: #555; }
	.ans b.no { color: #b00; }
	.ans b.yes { color: #08752b; }
	.pg, .ms { display: block; max-width: 100%; margin: 8px 0; border: 1px solid #ddd; }
	.fb { margin-top: 8px; padding: 8px 12px; background: #eef4ff; border-radius: 8px; font-size: 17px; }
	.method { margin: 8px 0 0; padding: 10px 12px; background: #f4f4f4; font-size: 15px; white-space: pre-wrap; font-family: ui-monospace, Menlo, monospace; }
	.msbtn { margin-top: 8px; border: 0; background: none; font: 700 15px Arial, sans-serif; color: #2b5bd7; cursor: pointer; padding: 0; }
	.mslist { margin: 6px 0; font-size: 16px; }
	.grade { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #bbb; flex-wrap: wrap; font-size: 16px; }
	.grade .c-btn { font-size: 20px; padding: 2px 14px 0; }
	.grade .sel { outline: 4px solid #111; }
	.modal { position: fixed; inset: 0; background: #0006; display: grid; place-items: center; z-index: 50; }
	.box { padding: 26px 30px; max-width: 560px; text-align: center; font-size: 20px; }
	.box h2 { margin: 0 0 8px; font-size: 44px; --c: var(--red); }
	.row { display: flex; gap: 14px; justify-content: center; margin-top: 14px; }

	/* tablets in portrait: the reading booklet sits above the answers, each with its own scroll */
	@media (max-width: 900px) {
		main { padding: 12px 18px 30px 90px; }
		header { flex-wrap: wrap; gap: 8px 12px; }
		h1 { order: 3; flex-basis: 100%; white-space: normal; font-size: 30px; }
		.desk.two { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 40%) minmax(0, 1fr); gap: 14px; }
		.booklet { padding: 14px 22px 26px; font-size: 18px; }
		.actions { flex-wrap: wrap; }
	}
	/* phones: question numbers in one scrolling row, buttons wrap, cover and review pages fit */
	@media (max-width: 700px) {
		main { padding: 10px 10px 80px; gap: 10px; }
		main.exam { padding-bottom: 70px; }
		h1 { font-size: 24px; }
		.clock { font-size: 22px; padding: 2px 10px; margin-left: auto; }
		.done-count, .score { font-size: 16px; padding: 2px 8px; }
		.strip { flex-wrap: nowrap; overflow-x: auto; padding: 10px 2px 4px; flex-shrink: 0; scrollbar-width: thin; }
		.num { flex: none; width: 40px; height: 40px; }
		.desk.two { grid-template-rows: minmax(0, 36%) minmax(0, 1fr); }
		.booklet { padding: 10px 14px 20px; font-size: 17px; line-height: 1.55; }
		.btabs { margin: 0 0 10px; top: -10px; }
		.booklet h2 { font-size: 22px; }
		.answers { padding: 2px 0 16px; }
		.actions { gap: 8px; }
		.sp { display: none; }
		.cover { padding: 4px 0 20px; }
		.cover-page { padding: 20px 16px; font-size: 17px; }
		.cover-page h2 { font-size: 24px; }
		.facts { flex-wrap: wrap; gap: 8px; }
		.facts div { flex: 1 1 90px; padding: 6px; }
		.facts b { font-size: 21px; }
		.start { font-size: 20px; white-space: normal; }
		.summary { padding: 14px; }
		.big b { font-size: 42px; }
		.filters { flex-wrap: wrap; }
		.rv { padding: 10px 12px 12px; font-size: 16px; }
		.rh { flex-wrap: wrap; gap: 6px 10px; }
		.ref { flex-basis: 100%; order: 5; }
		.box { margin: 0 14px; padding: 20px 16px; font-size: 18px; }
		.box h2 { font-size: 34px; }
		.row { flex-wrap: wrap; }
	}
</style>
