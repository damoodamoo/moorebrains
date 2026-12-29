<script lang="ts">
	// Grown-ups' progress report, in the SATs Cats comic style: SATs Dash and the Spelling Maze, per child.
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
	// ---- on track?: scaled scores run 80–120; 100 = expected standard, 110 = greater depth
	const pos = (v: number) => ((Math.max(80, Math.min(120, v)) - 80) / 40) * 100;
	const SUBJ: Record<string, { colour: string; dash: string }> = {
		maths: { colour: '#338ced', dash: '' }, reading: { colour: '#e24d8b', dash: '7 5' }, gps: { colour: '#c2620a', dash: '2 4' }
	};
	const SHORT: Record<string, string> = { maths: 'Maths', reading: 'Reading', gps: 'GPS' };
	// trend chart geometry: weeks along x, scaled 80–120 on y
	const W = 560, H = 190, ML = 40, MR = 74, MT = 12, MB = 26;
	const trend = $derived.by(() => {
		const weeks = [...new Set((r?.history ?? []).map((h) => h.week))].sort();
		const xs = (i: number) => ML + (weeks.length < 2 ? (W - ML - MR) / 2 : (i / (weeks.length - 1)) * (W - ML - MR));
		const ys = (v: number) => MT + (1 - (v - 80) / 40) * (H - MT - MB);
		const lines = (['maths', 'reading', 'gps'] as const).map((sub) => {
			const pts = weeks.map((w, i) => { const h = r!.history.find((x) => x.week === w && x.subject === sub); return h ? { x: xs(i), y: ys(h.mid), v: h.mid, w } : null; }).filter((p): p is { x: number; y: number; v: number; w: string } => !!p);
			return { sub, pts };
		}).filter((l) => l.pts.length);
		// direct labels at the line ends, nudged apart
		const ends = lines.map((l) => ({ sub: l.sub, y: l.pts.at(-1)!.y, v: l.pts.at(-1)!.v })).sort((a, b) => a.y - b.y);
		for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;
		return { weeks, lines, ends, ys, xs };
	});
	// heat map: one hue, lighter → darker with mastery; grey = not tried yet
	const HEAT = ['#ebe6dc', '#dbe9fb', '#a9cbf3', '#6fa6ea', '#3a7fd8', '#1f4f99'];
	const ink = (b: number) => (b >= 4 ? '#fff' : '#111');
	const week = $derived(data.weekly.find((w) => w.id === who));

	const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
</script>

<svelte:head><title>Progress · SATs Cats</title></svelte:head>

<main class="comic">
	<header>
		<a class="c-btn small ghost" href="/" onclick={back}>← Back</a>
		<h1 class="c-title">Progress report</h1>
		<nav>{#each data.players as p}<button class="c-chip" class:on={p.player.id === who} style="--c:{p.player.colour}" onclick={() => (who = p.player.id)}>{p.player.name}</button>{/each}</nav>
	</header>

	{#if r}
		{@const total = r.boxes.reduce((s, b) => s + b.n, 0)}
		{#if r.prediction}
			<section class="c-panel" aria-labelledby="ontrack">
				<h2 class="c-title" id="ontrack" style="--c:var(--green)">On track?</h2>
				<p class="sub">Predicted SATs scaled scores, from {r.player.name}'s SATs Dash topic ratings (and the Spelling Maze for the spelling test), converted with the official {r.prediction[0].thresholds.year} tables. The bar shows the likely range; 100 is the expected standard, 110 greater depth.</p>
				<div class="preds">
					{#each r.prediction as p}
						<div class="pred">
							<div class="pname">{p.name}</div>
							{#if p.enough && p.scaled.mid !== null}
								<div class="scale" role="img" aria-label="{p.name}: predicted about {p.scaled.mid}, likely {p.scaled.lo} to {p.scaled.hi}">
									<span class="ref" style="left:{pos(100)}%"><em>100</em></span><span class="ref gd" style="left:{pos(110)}%"><em>110</em></span>
									<span class="range" style="left:{pos(p.scaled.lo ?? 80)}%;width:{pos(p.scaled.hi ?? 80) - pos(p.scaled.lo ?? 80)}%;--c:{SUBJ[p.subject].colour}"></span>
									<span class="mid" style="left:{pos(p.scaled.mid)}%;--c:{SUBJ[p.subject].colour}"></span>
								</div>
								<div class="pval"><b>about {p.scaled.mid}</b> <span class="muted">({p.scaled.lo}–{p.scaled.hi}) · raw {p.raw.mid}/{p.raw.max} · {p.confidence} confidence</span></div>
							{:else}
								<div class="scale empty"><span>Not enough practice yet</span></div>
								<div class="pval muted">{p.subject === 'reading' ? 'Reading practice arrives with the Reading Room.' : 'A few more dashes and a prediction appears.'}</div>
							{/if}
						</div>
					{/each}
				</div>
				{#if trend.lines.length}
					<h3>Week by week</h3>
					<svg class="trend" viewBox="0 0 {W} {H}" role="img" aria-label="Predicted scaled score each week">
						{#each [80, 90, 100, 110, 120] as v}
							<line x1={ML} x2={W - MR} y1={trend.ys(v)} y2={trend.ys(v)} stroke={v === 100 ? '#111' : '#1112'} stroke-width={v === 100 ? 1.5 : 1} stroke-dasharray={v === 110 ? '4 4' : ''} />
							<text x={ML - 6} y={trend.ys(v) + 4} text-anchor="end">{v}</text>
						{/each}
						{#each trend.weeks as w, i}{#if trend.weeks.length <= 8 || i % Math.ceil(trend.weeks.length / 8) === 0}<text x={trend.xs(i)} y={H - 6} text-anchor="middle">{w.slice(5)}</text>{/if}{/each}
						{#each trend.lines as l}
							<polyline points={l.pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={SUBJ[l.sub].colour} stroke-width="2" stroke-dasharray={SUBJ[l.sub].dash} />
							{#each l.pts as pt}<circle cx={pt.x} cy={pt.y} r="4.5" fill={SUBJ[l.sub].colour} stroke="#fff" stroke-width="2"><title>{SHORT[l.sub]} {pt.w}: {pt.v}</title></circle>{/each}
						{/each}
						{#each trend.ends as e}<text class="end" x={W - MR + 8} y={e.y + 4}>{SHORT[e.sub]} {e.v}</text>{/each}
					</svg>
				{/if}
			</section>

			<section class="c-panel" aria-labelledby="heat">
				<h2 class="c-title" id="heat" style="--c:var(--blue)">Topic map</h2>
				<p class="sub">Every SATs topic, darker when stronger (★ 1–5); grey means not tried yet. Hover for details.</p>
				<div class="hkey" aria-hidden="true">{#each HEAT as c, i}<span><i style="background:{c}"></i>{i ? '★'.repeat(i) : 'not tried'}</span>{/each}</div>
				{#each r.heat as g}
					<div class="strand">
						<div class="sname">{g.name}</div>
						<div class="tiles">
							{#each g.tiles as t}
								<span class="tile" style="background:{HEAT[t.band]};color:{ink(t.band)}" title="{t.name} ({t.code}) · {t.n ? `${'★'.repeat(t.band)} · ${t.n} answered` : 'not tried yet'} · about {t.weight} marks a year">
									<b>{t.code}</b>{#if t.band}<small>{'★'.repeat(t.band)}</small>{/if}
								</span>
							{/each}
						</div>
					</div>
				{/each}
			</section>
		{/if}

		{#if week}
			<section class="c-panel" aria-labelledby="wk">
				<h2 class="c-title" id="wk" style="--c:var(--purple)">This week</h2>
				<div class="weekgrid">
					<div class="stat"><b>{week.minutes}</b><span>minutes practised</span><small>{week.satsMinutes} SATs Dash · {week.mazeRooms} Maze room{week.mazeRooms === 1 ? '' : 's'}</small></div>
					<div class="stat"><b>{week.questions}</b><span>SATs questions</span><small>{week.accuracy === null ? 'none yet' : `${Math.round(week.accuracy * 100)}% of marks`}</small></div>
					<div>
						<h3>Improved most</h3>
						{#if week.improved.length}<ul>{#each week.improved as t}<li>{t.name} <span class="muted">+{t.change}</span></li>{/each}</ul>{:else}<p class="muted">Nothing yet this week.</p>{/if}
					</div>
					<div>
						<h3>To work on together</h3>
						{#if week.together.length}<ul>{#each week.together as t}<li>{t.name} <span class="muted">{t.n ? `${t.n} answered` : 'not tried'}</span></li>{/each}</ul>{:else}<p class="muted">—</p>{/if}
					</div>
				</div>
			</section>
		{/if}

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
	main > * { flex-shrink: 0; }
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
	.preds { display: flex; flex-direction: column; gap: 26px; margin-top: 26px; }
	.pred { display: grid; grid-template-columns: 230px 1fr; gap: 4px 18px; align-items: center; }
	.pname { font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 19px; grid-row: span 2; }
	.scale { position: relative; height: 26px; border: 3px solid #111; border-radius: 99px; background: #fff; }
	.scale.empty { border-style: dashed; display: grid; place-items: center; font-weight: 400; font-size: 15px; opacity: .7; }
	.scale .ref { position: absolute; top: -3px; bottom: -3px; width: 0; border-left: 2px solid #111; }
	.scale .ref.gd { border-left-style: dashed; }
	.scale .ref em { position: absolute; top: -20px; left: -12px; font-style: normal; font-size: 13px; }
	.scale .range { position: absolute; top: 4px; bottom: 4px; min-width: 6px; border-radius: 99px; background: color-mix(in srgb, var(--c) 45%, #fff); border: 2px solid var(--c); }
	.scale .mid { position: absolute; top: -5px; width: 12px; height: 30px; margin-left: -6px; border-radius: 6px; background: var(--c); border: 2px solid #111; }
	.pval { font-size: 16px; }
	.trend { width: 100%; max-width: 720px; height: auto; font-family: 'Comic Neue', sans-serif; font-size: 12px; font-weight: 700; }
	.trend text { fill: #444; } .trend .end { fill: #111; font-size: 13px; }
	.hkey { display: flex; gap: 14px; flex-wrap: wrap; font-size: 14px; font-weight: 400; margin-bottom: 10px; }
	.hkey i { display: inline-block; width: 16px; height: 16px; border: 1.5px solid #111; border-radius: 4px; vertical-align: -3px; margin-right: 5px; }
	.strand { display: grid; grid-template-columns: 190px 1fr; gap: 12px; align-items: start; padding: 6px 0; border-bottom: 2px dashed #1112; }
	.sname { font-size: 15px; padding-top: 6px; }
	.tiles { display: flex; flex-wrap: wrap; gap: 5px; }
	.tile { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; min-width: 58px; height: 38px; padding: 0 5px; border: 2px solid #111; border-radius: 8px; font-size: 13px; line-height: 1.05; cursor: default; }
	.tile small { font-size: 9px; letter-spacing: -1px; }
	.weekgrid { display: grid; grid-template-columns: 170px 170px 1fr 1fr; gap: 22px; align-items: start; margin-top: 8px; }
	.stat { display: flex; flex-direction: column; }
	.stat b { font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 44px; line-height: 1; }
	.stat span { font-size: 16px; } .stat small { font-weight: 400; font-size: 13px; opacity: .7; }
	.cols > *, section { min-width: 0; }
	.cols > *, section > table { overflow-x: auto; }
	@media (max-width: 1100px) {
		main { padding: 18px 28px 60px 72px; gap: 20px; }
		h1 { font-size: 48px; }
		.weekgrid { grid-template-columns: 1fr 1fr; }
		.pred { grid-template-columns: 180px 1fr; }
	}
	@media (max-width: 900px) {
		.cols { grid-template-columns: 1fr; gap: 10px; }
	}
	@media (max-width: 700px) {
		main { padding: 14px 12px 84px; gap: 16px; }
		header { flex-wrap: wrap; gap: 10px; }
		h1 { font-size: 36px; flex-basis: 100%; }
		nav { flex-wrap: wrap; }
		nav .c-chip { font-size: 18px; min-height: 40px; }
		section { padding: 14px 12px 16px; }
		h2 { font-size: 28px; }
		table { font-size: 14px; }
		td, th { padding: 5px 5px; }
		.pred { grid-template-columns: 1fr; }
		.pname { grid-row: auto; }
		.strand { grid-template-columns: 1fr; gap: 4px; }
		.sname { padding-top: 0; }
		.weekgrid { gap: 14px; }
		.stat b { font-size: 34px; }
	}
</style>
