<script lang="ts">
	import LineChart, { type Series } from '#lib/components/LineChart.svelte';
	import { roomById } from '#lib/game/rooms.ts';

	let { data } = $props();
	let showTable = $state(false);
	const OUT = { crystal: '💎 crystal', escaped: '🏃 escaped', locked_in: '🔒 locked in' };
	const dayKey = (t: number) => new Date(t).toDateString();

	function dailyAvg(pts: { t: number; y: number }[]) {
		const by = new Map<string, { t: number; y: number }[]>();
		for (const p of pts) (by.get(dayKey(p.t)) ?? by.set(dayKey(p.t), []).get(dayKey(p.t))!).push(p);
		return [...by.values()].map((ps) => ({ t: ps.reduce((a, p) => a + p.t, 0) / ps.length, y: Math.round(ps.reduce((a, p) => a + p.y, 0) / ps.length) }));
	}

	const series: Series[] = $derived(data.players.map((p) => {
		const runs = data.rooms.filter((r) => r.playerId === p.id);
		const points = runs.map((r) => ({ t: r.at, y: r.score, tip: `${roomById(r.roomId)?.name ?? r.roomId}: ${r.first} first time, ${r.solved}/10 in the end · ${OUT[r.outcome]}` }));
		return { id: p.id, name: p.name, colour: p.colour, points, line: dailyAvg(points) };
	}));

	const stats = $derived(data.players.map((p) => {
		const rs = data.rooms.filter((r) => r.playerId === p.id);
		const last5 = rs.slice(-5), prev5 = rs.slice(-10, -5);
		const avg = (a: typeof rs) => (a.length ? Math.round(a.reduce((s, r) => s + r.score, 0) / a.length) : 0);
		return {
			p, rooms: rs.length, best: rs.length ? Math.max(...rs.map((r) => r.score)) : 0,
			recent: avg(last5), trend: prev5.length ? avg(last5) - avg(prev5) : null,
			crystals: rs.filter((r) => r.outcome === 'crystal').length
		};
	}));

	const dome: Series[] = $derived(data.dome.length ? [{
		id: 'team', name: 'Team', colour: '#00a888',
		points: data.dome.map((d) => ({ t: d.at, y: d.score, tip: 'Dome team score' })),
		line: data.dome.map((d) => ({ t: d.at, y: d.score }))
	}] : []);
	const domeMax = $derived(Math.max(100, Math.ceil(Math.max(0, ...data.dome.map((d) => d.score)) / 50) * 50));
	const fmt = (t: number) => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
</script>

<main>
	<nav><a href="/maze">← Home</a><a href="/maze/map">The Maze</a></nav>
	<h1 class="title">Hall of Fame</h1>
	<p class="intro">Every room scores up to <b>100</b>: 10 for each word right first time, 5 for each one you got in the end. Beat your own best!</p>

	<div class="tiles">
		{#each stats as s}
			<div class="tile" style="--c:{s.p.colour}">
				<div class="name"><span>{s.p.avatar}</span>{s.p.name}</div>
				<div class="row">
					<div><b>{s.best}</b><small>best room</small></div>
					<div><b>{s.recent}</b><small>last 5 average
						{#if s.trend !== null}<span class="trend" class:up={s.trend > 0} class:down={s.trend < 0}>{s.trend > 0 ? '▲' : s.trend < 0 ? '▼' : '='} {Math.abs(s.trend)}</span>{/if}
					</small></div>
					<div><b>{s.rooms}</b><small>rooms · {s.crystals} 💎</small></div>
					<div><b>{s.p.secure}</b><small>words secure</small></div>
				</div>
			</div>
		{/each}
	</div>

	<section>
		<div class="head">
			<h2>Room scores</h2>
			<div class="legend">
				{#each series as s}<span><i style="background:{s.colour}"></i>{s.name}</span>{/each}
				<span class="note">dots = each room · line = daily average</span>
			</div>
			<button class="toggle" onclick={() => (showTable = !showTable)}>{showTable ? 'Show chart' : 'Show table'}</button>
		</div>
		{#if !data.rooms.length}
			<p class="empty">Play a room and your scores will appear here.</p>
		{:else if showTable}
			<table>
				<thead><tr><th>When</th><th>Who</th><th>Room</th><th class="n">Score</th><th class="n">First time</th><th class="n">Solved</th><th>Result</th></tr></thead>
				<tbody>
					{#each [...data.rooms].reverse() as r}
						{@const p = data.players.find((x) => x.id === r.playerId)}
						<tr><td>{fmt(r.at)}</td><td>{p?.avatar} {p?.name}</td><td>{roomById(r.roomId)?.name}</td><td class="n"><b>{r.score}</b></td><td class="n">{r.first}</td><td class="n">{r.solved}/10</td><td>{OUT[r.outcome]}</td></tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<LineChart {series} label="Room scores over time for each child" />
		{/if}
	</section>

	{#if dome.length}
		<section>
			<div class="head"><h2>The Dome: team scores</h2></div>
			<LineChart series={dome} yMax={domeMax} yTicks={[0, domeMax / 2, domeMax]} height={220} label="Dome team scores over time" />
		</section>
	{/if}
</main>

<style>
	main { height: 100vh; overflow: auto; padding: 24px 40px 80px; max-width: 1150px; margin: 0 auto; user-select: text; }
	nav { display: flex; gap: 18px; } nav a { color: #fff9; }
	h1 { font-size: 46px; margin: 10px 0 4px; color: var(--gold); text-shadow: 0 0 20px #ffcc4d66; }
	.intro { opacity: .75; margin: 0 0 20px; }
	.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 22px; }
	.tile { background: #111631; border-radius: 18px; padding: 16px 20px; border-top: 4px solid var(--c); }
	.tile .name { font-size: 24px; font-weight: 700; display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
	.tile .row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
	.tile b { display: block; font-size: 32px; }
	.tile small { color: #9c9c9c; font-size: 13px; }
	.trend { display: block; font-weight: 700; color: #9c9c9c; }
	.trend.up { color: #53c556; } .trend.down { color: #ff8095; }
	section { background: #111631; border-radius: 18px; padding: 18px 22px; margin-bottom: 22px; }
	.head { display: flex; align-items: center; gap: 18px; margin-bottom: 10px; flex-wrap: wrap; }
	h2 { margin: 0; font-size: 20px; }
	.legend { display: flex; gap: 16px; flex: 1; font-size: 14px; color: #efefef; align-items: center; }
	.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
	.legend .note { color: #9c9c9c; font-size: 13px; }
	.toggle { background: #ffffff14; border: 1px solid #ffffff2a; color: #fff; border-radius: 99px; padding: 6px 14px; cursor: pointer; }
	.empty { color: #9c9c9c; padding: 40px 0; text-align: center; }
	table { width: 100%; border-collapse: collapse; font-size: 15px; }
	th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #ffffff14; }
	th { color: #9c9c9c; font-weight: 600; }
	.n { text-align: right; font-variant-numeric: tabular-nums; }
	.tiles > *, section { min-width: 0; }
	section:has(table) { overflow-x: auto; }
	@media (max-width: 1100px) { main { padding: 24px 28px 80px 64px; } }
	@media (max-width: 700px) {
		main { padding: 16px 14px 84px; }
		nav { padding-left: 0; }
		h1 { font-size: 36px; }
		.tiles { grid-template-columns: 1fr; gap: 12px; }
		.tile { padding: 14px 16px; }
		.tile .name { font-size: 21px; }
		.tile .row { gap: 6px; }
		.tile b { font-size: 26px; }
		section { padding: 14px 12px; }
		.legend { flex-wrap: wrap; gap: 6px 12px; order: 3; flex-basis: 100%; }
		.toggle { min-height: 40px; }
		table { font-size: 14px; }
		th, td { padding: 6px 5px; }
	}
</style>
