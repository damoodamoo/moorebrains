<script lang="ts">
	let { data } = $props();
	const label = (b: number) => (b < 0 ? 'Not tried' : b === 0 ? 'Learning' : b >= 4 ? `Secure (${b})` : `Box ${b}`);
	// untried rules sort after tried-but-weak ones, so the list starts with what needs work
	const score = (u: { attempts: number; firsts: number; secure: number; total: number }) =>
		u.attempts ? u.firsts / u.attempts + u.secure / u.total : 3;
	const colour = (b: number) => (b < 0 ? '#ffffff22' : b === 0 ? '#ff4d6d' : b === 1 ? '#ff9f4d' : b === 2 ? '#ffcc4d' : b === 3 ? '#b6e35c' : '#5cf08a');
</script>

<main>
	<a href="/maze" class="back">← Back to the game</a>
	<h1 class="title">Progress</h1>

	{#each data.report as r}
		{@const total = r.boxes.reduce((s, b) => s + b.n, 0)}
		<section style="--c:{r.player.colour}">
			<h2>{r.player.avatar} {r.player.name} <small>Year {r.player.year} · {r.player.secure} of {r.player.total} secure</small></h2>
			<div class="stack">
				{#each [...r.boxes].sort((a, b) => b.box - a.box) as b}
					<i style="flex:{b.n};background:{colour(b.box)}" title="{label(b.box)}: {b.n}"></i>
				{/each}
			</div>
			<div class="legend">
				{#each [...r.boxes].sort((a, b) => b.box - a.box) as b}
					<span><i style="background:{colour(b.box)}"></i>{label(b.box)}: {b.n}</span>
				{/each}
				<span>Total {total}</span>
			</div>
			<div class="cols">
				<div>
					<h3>Trickiest words</h3>
					{#if r.tricky.length}
						<table>
							<tbody>
								{#each r.tricky as t}<tr><td>{t.word}</td><td>✓ {t.correct}</td><td>✗ {t.wrong}</td><td>{label(t.box)}</td></tr>{/each}
							</tbody>
						</table>
					{:else}<p class="muted">Nothing tricky yet.</p>{/if}
				</div>
				<div>
					<h3>Recent mistakes</h3>
					{#if r.recent.length}
						<ul>{#each r.recent as m}<li><s>{m.typed}</s> → <b>{m.word}</b></li>{/each}</ul>
					{:else}<p class="muted">No mistakes yet.</p>{/if}
				</div>
			</div>
			{#if r.rules.length}
				<h3>Spelling rules <small>weakest first · "first time" = right first go, with no clues</small></h3>
				<table class="rules">
					<thead><tr><th>Rule</th><th>Secure</th><th>Tried</th><th>Right first time</th></tr></thead>
					<tbody>
						{#each [...r.rules].sort((a, b) => score(a) - score(b)) as u}
							<tr>
								<td>{u.name}</td>
								<td><span class="bar"><i style="width:{(u.secure / u.total) * 100}%"></i></span> {u.secure} / {u.total}</td>
								<td>{u.tried} / {u.total}</td>
								<td>{u.attempts ? `${Math.round((u.firsts / u.attempts) * 100)}% of ${u.attempts}` : '–'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</section>
	{/each}

	<section>
		<h2>Past games</h2>
		{#if data.games.length}
			<table>
				<thead><tr><th>Date</th><th>Rooms</th><th>Crystals</th><th>Dome score</th></tr></thead>
				<tbody>
					{#each data.games as g}<tr><td>{new Date(g.started_at).toLocaleString('en-GB')}</td><td>{g.rooms}</td><td>{g.crystals} 💎</td><td>{g.dome_score ?? '–'}</td></tr>{/each}
				</tbody>
			</table>
		{:else}<p class="muted">No finished games yet.</p>{/if}
	</section>
</main>

<style>
	main { height: 100vh; overflow: auto; padding: 30px 40px 80px; max-width: 1100px; margin: 0 auto; user-select: text; }
	.back { color: #fff9; }
	h1 { color: var(--crystal); font-size: 42px; margin: 10px 0 20px; }
	section { background: #ffffff0a; border: 1px solid #ffffff1a; border-left: 4px solid var(--c, #fff3); border-radius: 16px; padding: 20px 24px; margin-bottom: 24px; }
	h2 { margin: 0 0 12px; } h2 small { font-size: 16px; opacity: .7; font-weight: 400; }
	h3 { margin: 16px 0 8px; font-size: 17px; opacity: .8; }
	.stack { display: flex; height: 22px; border-radius: 99px; overflow: hidden; gap: 2px; }
	.legend { display: flex; flex-wrap: wrap; gap: 16px; font-size: 14px; margin-top: 8px; opacity: .85; }
	.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
	.cols { display: grid; grid-template-columns: 1.3fr 1fr; gap: 24px; }
	table { border-collapse: collapse; width: 100%; font-size: 15px; }
	td, th { padding: 5px 8px; border-bottom: 1px solid #ffffff14; text-align: left; }
	ul { margin: 0; padding-left: 18px; line-height: 1.7; }
	s { opacity: .6; } li b { color: var(--ok); }
	.muted { opacity: .5; }
	h3 small { font-weight: 400; font-size: 13px; opacity: .7; margin-left: 8px; }
	.bar { display: inline-block; width: 80px; height: 8px; border-radius: 99px; background: #ffffff1a; vertical-align: middle; margin-right: 6px; overflow: hidden; }
	.bar i { display: block; height: 100%; background: var(--ok); }
</style>
