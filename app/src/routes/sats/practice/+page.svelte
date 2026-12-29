<script lang="ts">
	// Real Practice: whole SATs papers, timed like the real thing. Real past papers by year, or brand-new ones.
	import { goto } from '$app/navigation';
	import SatsTabs from '#lib/components/sats/SatsTabs.svelte';
	import { post } from '#lib/api.ts';

	let { data } = $props();
	let busy = $state(false);
	const info = (id: string) => data.papers.find((p) => p.id === id)!;
	const SUBJ: Record<string, string> = { maths: 'Maths', reading: 'Reading', gps: 'Grammar & spelling' };
	const time = (m: number | null) => (m ? `${m} min` : 'read aloud');

	async function create(source: 'past' | 'mock', paper: string, year?: string) {
		if (busy) return;
		busy = true;
		try {
			const r = await post<{ id: number }>('/api/sats/test', { action: 'create', source, paper, year });
			await goto(`/sats/practice/${r.id}`);
		} finally { busy = false; }
	}
	const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
</script>

<svelte:head><title>Real Practice · SATs Dash</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/">← SATs Cats</a>
		<h1 class="c-title">Real Practice</h1>
	</header>
	<SatsTabs on="real" />

	<p class="intro c-bubble">The real thing: whole SATs papers, timed like the actual tests. No help and no marks until the end, then a full review. Have spare paper and a pencil ready!</p>

	{#if data.canSeePast}
		<section class="past c-panel">
			<h2 class="c-title">📜 Real past papers</h2>
			<p class="hint">Every paper from every year. Do a whole year's set for a real scaled score: 100 is the expected standard, 110+ is greater depth.</p>
			<table>
				<thead>
					<tr><th>Year</th>{#each data.papers as p}<th><span class="em">{p.emoji}</span> {p.short}<small>{p.marks} marks · {time(p.minutes)}</small></th>{/each}<th>Scaled scores</th></tr>
				</thead>
				<tbody>
					{#each data.years as y}
						<tr>
							<th class="yr">{y.name}</th>
							{#each y.papers as p}
								<td>
									<span class="pl">{info(p.paper).emoji} {info(p.paper).short}</span>
									{#if p.open}
										<a class="cell go" href="/sats/practice/{p.open}">carry on ➜</a>
									{:else if p.best}
										<a class="cell done" class:pend={p.best.pending} href="/sats/practice/{p.best.id}">{p.best.score}/{p.best.max}{#if p.best.pending}<small>to mark</small>{/if}</a>
										<button class="again" disabled={busy} onclick={() => create('past', p.paper, y.year)} title="Try again">↻</button>
									{:else}
										<button class="cell start" disabled={busy} onclick={() => create('past', p.paper, y.year)}>Start</button>
									{/if}
								</td>
							{/each}
							<td class="scaled">
								{#each y.subjects.filter((s) => s.scaled) as s}
									<span class="sc" class:met={(s.scaled?.score ?? 0) >= 100} class:gd={(s.scaled?.score ?? 0) >= 110} title="{s.raw}/{s.max} marks{s.pending ? ' (some still to mark)' : ''}">{SUBJ[s.subject]} <b>{s.scaled?.score}</b>{s.pending ? '*' : ''}</span>
								{:else}<small class="none">finish a subject's papers</small>{/each}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}
	<section class="new c-panel">
		<h2 class="c-title">✨ Brand-new papers</h2>
		<p class="hint">Freshly made papers in the same style, marks and timing as the real ones: never seen before.</p>
		<div class="newgrid">
			{#each data.papers.filter((p) => p.id !== 'reading') as p}
				<button class="paperbtn" disabled={busy} onclick={() => create('mock', p.id)}>
					<span class="em">{p.emoji}</span><b>{p.short}</b><small>{p.marks} marks · {time(p.minutes)}</small>
				</button>
			{/each}
		</div>
		{#if data.mocks.length}
			<div class="mocks">
				{#each data.mocks.slice(0, 8) as m}
					<a class="run" href="/sats/practice/{m.id}"><span>{m.label}</span><b>{m.ended_at ? `${m.score}/${m.max}${m.pending ? ' · to mark' : ''}` : m.started_at ? 'carry on ➜' : 'not started'}</b><small>{ago(m.created_at)}</small></a>
				{/each}
			</div>
		{/if}
	</section>

</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 14px 30px 40px 100px; display: flex; flex-direction: column; gap: 14px; }
	main > * { flex-shrink: 0; }
	header { display: flex; align-items: center; gap: 18px; }
	h1 { margin: 0; font-size: 54px; --c: var(--blue); transform: rotate(-2deg); }
	h2 { margin: 0 0 4px; font-size: 32px; --c: var(--yellow); }
	.intro { font-size: 20px; max-width: 900px; }
	.hint { margin: 0 0 12px; font-size: 18px; opacity: .8; }
	.new, .past { padding: 18px 22px; }
	.newgrid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
	.paperbtn { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 12px 8px; background: #fff; border: 3px solid #111; border-radius: 12px; box-shadow: 3px 4px 0 #111; cursor: pointer; font-family: inherit; color: #111; }
	.paperbtn:hover:not(:disabled) { background: #fff6cc; transform: rotate(-1deg); }
	.paperbtn b { font-family: 'Luckiest Guy'; font-size: 22px; font-weight: 400; }
	.paperbtn small { font-size: 15px; opacity: .7; }
	.em { font-size: 28px; }
	.mocks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 18px; margin-top: 14px; }
	.run { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: baseline; padding: 6px 10px; border-bottom: 2px dashed #0003; color: inherit; text-decoration: none; font-size: 18px; }
	.run:hover { background: #fff6cc; }
	.run small { opacity: .6; }
	table { width: 100%; border-collapse: collapse; font-size: 18px; }
	thead th { font-weight: 400; font-family: 'Luckiest Guy'; font-size: 18px; padding: 6px; text-align: center; vertical-align: bottom; }
	thead th small { display: block; font-family: 'Gochi Hand'; font-size: 14px; opacity: .7; }
	thead th .em { display: block; font-size: 22px; }
	tbody tr { border-top: 2px dashed #0002; }
	td { text-align: center; padding: 6px 4px; white-space: nowrap; }
	.yr { font-family: 'Luckiest Guy'; font-weight: 400; font-size: 22px; text-align: left; padding: 0 10px; white-space: nowrap; }
	.cell { display: inline-block; min-width: 82px; padding: 4px 10px; border: 3px solid #111; border-radius: 10px; font-family: inherit; font-size: 18px; color: #111; text-decoration: none; background: #fff; cursor: pointer; box-shadow: 2px 3px 0 #111; }
	.cell small { display: block; font-size: 12px; line-height: 1; }
	.cell.start:hover:not(:disabled) { background: #fff6cc; }
	.cell.done { background: #eaffef; font-weight: 700; }
	.cell.done.pend { background: #fff3d6; }
	.cell.go { background: #e8f0ff; }
	.again { margin-left: 4px; border: 0; background: none; font-size: 20px; cursor: pointer; opacity: .6; }
	.again:hover { opacity: 1; }
	.scaled { text-align: left; white-space: normal; }
	.sc { display: inline-block; margin: 2px 4px; padding: 2px 8px; border: 2px solid #111; border-radius: 99px; background: #fff; font-size: 15px; }
	.sc.met { background: #eaffef; }
	.sc.gd { background: #ffe9a8; }
	.none { opacity: .5; }
	.pl { display: none; }

	@media (max-width: 1100px) { main { padding: 14px 24px 40px 90px; } .newgrid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
	/* narrow screens: the years table becomes a card per year (paper name on each button) */
	@media (max-width: 900px) {
		table, tbody, tr, th, td { display: block; }
		thead { display: none; }
		tbody { display: flex; flex-direction: column; gap: 14px; }
		tbody tr { display: flex; flex-wrap: wrap; gap: 8px; align-items: stretch; border: 3px solid #111; border-radius: 12px; padding: 10px 10px 12px; background: #fffdf3; box-shadow: 3px 3px 0 #111; }
		.yr { flex-basis: 100%; padding: 0 2px 4px; }
		td { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 4px; flex: 1 1 100px; border: 2px dashed #0002; border-radius: 10px; }
		.pl { display: block; font-size: 15px; line-height: 1.1; }
		td.scaled { flex-basis: 100%; flex-direction: row; flex-wrap: wrap; justify-content: flex-start; border: 0; }
		.cell { min-width: 0; width: 100%; text-align: center; min-height: 40px; }
	}
	@media (max-width: 700px) {
		main { padding: 10px 12px 84px; }
		header { flex-wrap: wrap; gap: 10px; }
		h1 { flex-basis: 100%; font-size: 44px; }
		.intro { font-size: 18px; }
		h2 { font-size: 26px; }
		.new, .past { padding: 14px 12px; }
		.newgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
		.mocks { grid-template-columns: minmax(0, 1fr); }
		.run { font-size: 16px; grid-template-columns: minmax(0, 1fr) auto; }
		.run small { display: none; }
		td { flex-basis: 40%; }
	}
</style>
