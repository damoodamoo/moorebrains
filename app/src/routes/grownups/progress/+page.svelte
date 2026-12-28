<script lang="ts">
	// Grown-ups' progress report, in the Moorebrains comic style: SATs Dash and the Spelling Maze, per child.
	let { data } = $props();
	// back to wherever you came from (the hub, the Maze…), or the hub if you arrived directly
	function back(e: MouseEvent) {
		if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); }
	}
	// svelte-ignore state_referenced_locally
	let who = $state(data.players[0]?.player.id ?? '');
	const r = $derived(data.players.find((p) => p.player.id === who) ?? data.players[0]);

	const label = (b: number) => (b < 0 ? 'Not tried' : b === 0 ? 'Learning' : b >= 4 ? `Secure (${b})` : `Box ${b}`);
	// Leitner boxes, red (learning) → green (secure); greys for not yet tried
	const colour = (b: number) => (b < 0 ? '#e2ddd2' : b === 0 ? '#e5484d' : b === 1 ? '#f08c2a' : b === 2 ? '#e8b923' : b === 3 ? '#8cc63f' : '#2e9e5b');
	const score = (u: { attempts: number; firsts: number; secure: number; total: number }) => (u.attempts ? u.firsts / u.attempts + u.secure / u.total : 3);
	// SATs topic rating → stars (1000 = just starting, about 1300 = SATs-ready)
	const stars = (rating: number, n: number) => (n === 0 ? 0 : Math.max(1, Math.min(5, Math.round((rating - 850) / 100))));
	const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
</script>

<svelte:head><title>Progress · Moorebrains</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/" onclick={back}>← Back</a>
		<h1 class="c-title">Progress report</h1>
		<nav>{#each data.players as p}<button class="c-chip" class:on={p.player.id === who} style="--c:{p.player.colour}" onclick={() => (who = p.player.id)}>{p.player.name}</button>{/each}</nav>
	</header>

	{#if r}
		{@const total = r.boxes.reduce((s, b) => s + b.n, 0)}
		{#if r.sats}
			<section class="c-panel">
				<h2 class="c-title" style="--c:#ff7a3a">SATs Dash</h2>
				<p class="sub">Daily streak 🔥 {r.sats.streak} · {r.sats.recent.filter((x) => x.ended_at).length} recent runs</p>
				<div class="cols">
					<div>
						<h3>Topics that need work <small>weakest first</small></h3>
						<table>
							<tbody>
								{#each [...r.sats.topics].filter((t) => t.n > 0).sort((a, b) => a.rating - b.rating).slice(0, 12) as t}
									<tr><td>{t.name}</td><td class="st">{#each [1, 2, 3, 4, 5] as k}<i class:on={k <= stars(t.rating, t.n)}>★</i>{/each}</td><td class="muted">{t.n} answered</td></tr>
								{:else}<tr><td class="muted">No SATs Dash questions answered yet.</td></tr>{/each}
							</tbody>
						</table>
					</div>
					<div>
						<h3>Recent runs</h3>
						<table>
							<tbody>
								{#each r.sats.recent as x}<tr><td>{x.label}</td><td><b>{x.ended_at ? `${x.score}/${x.max}` : 'unfinished'}</b></td><td class="muted">{ago(x.started_at)}</td></tr>
								{:else}<tr><td class="muted">None yet.</td></tr>{/each}
							</tbody>
						</table>
					</div>
				</div>
			</section>
		{/if}

		<section class="c-panel">
			<h2 class="c-title" style="--c:var(--blue)">Spelling</h2>
			<p class="sub">Year {r.player.year} · {r.player.secure} of {r.player.total} words secure</p>
			<div class="stack">{#each [...r.boxes].sort((a, b) => b.box - a.box) as b}<i style="flex:{b.n};background:{colour(b.box)}" title="{label(b.box)}: {b.n}"></i>{/each}</div>
			<div class="legend">
				{#each [...r.boxes].sort((a, b) => b.box - a.box) as b}<span><i style="background:{colour(b.box)}"></i>{label(b.box)}: {b.n}</span>{/each}
				<span>Total {total}</span>
			</div>
			<div class="cols">
				<div>
					<h3>Trickiest words</h3>
					{#if r.tricky.length}
						<table><tbody>{#each r.tricky as t}<tr><td><b>{t.word}</b></td><td>✓ {t.correct}</td><td>✗ {t.wrong}</td><td class="muted">{label(t.box)}</td></tr>{/each}</tbody></table>
					{:else}<p class="muted">Nothing tricky yet.</p>{/if}
				</div>
				<div>
					<h3>Recent mistakes</h3>
					{#if r.recent.length}<ul>{#each r.recent as m}<li><s>{m.typed}</s> → <b>{m.word}</b></li>{/each}</ul>
					{:else}<p class="muted">No mistakes yet.</p>{/if}
				</div>
			</div>
			{#if r.rules.length}
				<h3>Spelling rules <small>weakest first · "first time" = right first go, with no clues</small></h3>
				<table>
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
	{/if}

	<section class="c-panel">
		<h2 class="c-title" style="--c:var(--purple)">Spelling Maze games</h2>
		{#if data.games.length}
			<table>
				<thead><tr><th>Date</th><th>Rooms</th><th>Crystals</th><th>Dome score</th></tr></thead>
				<tbody>{#each data.games as g}<tr><td>{new Date(g.started_at).toLocaleString('en-GB')}</td><td>{g.rooms}</td><td>{g.crystals} 💎</td><td>{g.dome_score ?? '–'}</td></tr>{/each}</tbody>
			</table>
		{:else}<p class="muted">No finished games yet.</p>{/if}
		<p class="sub"><a href="/maze/scores">See the scores chart in the Spelling Maze →</a></p>
	</section>
</main>

<style>
	main { height: 100vh; overflow-y: auto; padding: 18px max(40px, calc((100% - 1140px) / 2)) 60px max(100px, calc((100% - 1140px) / 2)); display: flex; flex-direction: column; gap: 26px; user-select: text; font-family: 'Comic Neue', 'Gochi Hand', cursive; font-weight: 700; }
	header { display: flex; align-items: center; gap: 20px; }
	h1 { flex: 1; margin: 0; font-size: 60px; --c: var(--yellow); transform: rotate(-1.5deg); }
	nav { display: flex; gap: 8px; }
	nav .c-chip { font-family: 'Luckiest Guy'; font-size: 22px; padding: 4px 16px 0; }
	nav .c-chip.on { background: var(--c); color: #fff; }
	section { padding: 20px 26px 22px; }
	h2 { margin: 0; font-size: 36px; }
	.sub { margin: 4px 0 12px; font-weight: 400; font-size: 17px; }
	h3 { margin: 18px 0 8px; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 21px; }
	h3 small { font-family: 'Comic Neue', cursive; font-size: 14px; font-weight: 400; margin-left: 8px; opacity: .7; }
	.cols { display: grid; grid-template-columns: 1.3fr 1fr; gap: 28px; }
	table { border-collapse: collapse; width: 100%; font-size: 16px; }
	td, th { padding: 5px 8px; border-bottom: 2px dashed #1112; text-align: left; }
	th { font-family: 'Luckiest Guy', cursive; font-weight: 400; }
	.muted { opacity: .55; font-weight: 400; }
	.st i { font-style: normal; color: #e2ddd2; -webkit-text-stroke: 1px #111; }
	.st i.on { color: var(--yellow); }
	.stack { display: flex; height: 22px; border: 3px solid #111; border-radius: 99px; overflow: hidden; gap: 2px; background: #111; }
	.legend { display: flex; flex-wrap: wrap; gap: 16px; font-size: 15px; margin-top: 8px; font-weight: 400; }
	.legend i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid #111; margin-right: 6px; vertical-align: -1px; }
	ul { margin: 0; padding-left: 18px; line-height: 1.7; }
	s { opacity: .6; } li b { color: #157a3a; }
	.bar { display: inline-block; width: 80px; height: 10px; border: 2px solid #111; border-radius: 99px; background: #fff; vertical-align: middle; margin-right: 6px; overflow: hidden; }
	.bar i { display: block; height: 100%; background: #2e9e5b; }
	a { color: #111; }
</style>
