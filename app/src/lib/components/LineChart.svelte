<script lang="ts">
	// Time-series chart: one dot per result (≥8px), a 2px line through the daily average,
	// a single 0–yMax axis, recessive grid, direct labels at line ends, nearest-mark tooltip.
	export type Pt = { t: number; y: number; tip: string };
	export type Series = { id: string; name: string; colour: string; points: Pt[]; line: { t: number; y: number }[] };

	let { series, yMax = 100, yTicks = [0, 25, 50, 75, 100], height = 320, label = '' }: {
		series: Series[]; yMax?: number; yTicks?: number[]; height?: number; label?: string;
	} = $props();

	let width = $state(800);
	const M = { l: 44, r: 96, t: 14, b: 34 };
	const DAY = 86_400_000;

	const all = $derived(series.flatMap((s) => s.points));
	const t0 = $derived(all.length ? Math.min(...all.map((p) => p.t)) : Date.now());
	const t1 = $derived(all.length ? Math.max(...all.map((p) => p.t)) : Date.now());
	const span = $derived(Math.max(t1 - t0, DAY));
	const lo = $derived(t0 - span * 0.06 - (t1 - t0 < DAY ? DAY / 2 : 0));
	const hi = $derived(t1 + span * 0.06 + (t1 - t0 < DAY ? DAY / 2 : 0));
	const pw = $derived(Math.max(100, width - M.l - M.r));
	const ph = $derived(height - M.t - M.b);
	const x = (t: number) => M.l + ((t - lo) / (hi - lo)) * pw;
	const y = (v: number) => M.t + ph - (v / yMax) * ph;

	// day ticks: at most ~7, at local midnight
	const ticks = $derived.by(() => {
		const out: number[] = [];
		const d = new Date(lo); d.setHours(0, 0, 0, 0);
		const days = Math.ceil((hi - d.getTime()) / DAY);
		const step = Math.max(1, Math.ceil(days / 7));
		for (let k = 0; k <= days; k += step) {
			const t = new Date(d); t.setDate(d.getDate() + k); t.setHours(12);
			if (t.getTime() >= lo && t.getTime() <= hi) out.push(t.getTime());
		}
		return out;
	});
	const fmt = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

	// direct labels at the end of each line, nudged apart if they collide
	const endLabels = $derived.by(() => {
		const ls = series.filter((s) => s.line.length).map((s) => ({ s, ty: y(s.line[s.line.length - 1].y) }));
		ls.sort((a, b) => a.ty - b.ty);
		for (let k = 1; k < ls.length; k++) if (ls[k].ty - ls[k - 1].ty < 18) ls[k].ty = ls[k - 1].ty + 18;
		return ls;
	});

	let hover = $state<{ s: Series; p: Pt } | null>(null);
	let svg: SVGSVGElement | undefined = $state();
	function move(e: PointerEvent) {
		const r = svg!.getBoundingClientRect();
		const mx = e.clientX - r.left, my = e.clientY - r.top;
		let best: { s: Series; p: Pt } | null = null, bd = 28;
		for (const s of series) for (const p of s.points) {
			const d = Math.hypot(x(p.t) - mx, y(p.y) - my);
			if (d < bd) { bd = d; best = { s, p }; }
		}
		hover = best;
	}
</script>

<div class="chart" bind:clientWidth={width}>
	<svg bind:this={svg} {width} {height} onpointermove={move} onpointerleave={() => (hover = null)} role="img" aria-label={label}>
		{#each yTicks as v}
			<line class="grid" x1={M.l} x2={M.l + pw} y1={y(v)} y2={y(v)} />
			<text class="tick" x={M.l - 8} y={y(v) + 4} text-anchor="end">{v}</text>
		{/each}
		<line class="axis" x1={M.l} x2={M.l + pw} y1={y(0)} y2={y(0)} />
		{#each ticks as t}
			<text class="tick" x={x(t)} y={height - 10} text-anchor="middle">{fmt(t)}</text>
		{/each}

		{#if hover}
			<line class="guide" x1={x(hover.p.t)} x2={x(hover.p.t)} y1={M.t} y2={M.t + ph} />
		{/if}

		{#each series as s}
			{#if s.line.length > 1}
				<polyline fill="none" stroke={s.colour} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"
					points={s.line.map((p) => `${x(p.t)},${y(p.y)}`).join(' ')} />
			{/if}
			{#each s.points as p}
				<circle cx={x(p.t)} cy={y(p.y)} r={hover?.p === p ? 6 : 4.5} fill={s.colour} stroke="var(--surface)" stroke-width="2" />
			{/each}
		{/each}

		{#each endLabels as { s, ty }}
			{@const last = s.line[s.line.length - 1]}
			<text class="end" x={x(last.t) + 12} y={ty + 4}>{s.name}</text>
		{/each}
	</svg>

	{#if hover}
		{@const left = Math.min(width - 230, Math.max(0, x(hover.p.t) - 110))}
		<div class="tip" style="left:{left}px;top:{Math.max(0, y(hover.p.y) - 86)}px">
			<div class="who"><i style="background:{hover.s.colour}"></i>{hover.s.name} · {fmt(hover.p.t)}</div>
			<div class="val">{hover.p.y}</div>
			<div class="sub">{hover.p.tip}</div>
		</div>
	{/if}
</div>

<style>
	.chart { position: relative; --surface: #111631; }
	svg { display: block; overflow: visible; }
	.grid { stroke: #ffffff14; stroke-width: 1; }
	.axis { stroke: #ffffff40; stroke-width: 1; }
	.guide { stroke: #ffffff55; stroke-width: 1; stroke-dasharray: 3 3; }
	.tick { fill: #9c9c9c; font-size: 12px; font-variant-numeric: tabular-nums; font-family: system-ui, sans-serif; }
	.end { fill: #efefef; font-size: 14px; font-weight: 600; font-family: system-ui, sans-serif; }
	.tip { position: absolute; width: 220px; pointer-events: none; background: #0b0f1e; border: 1px solid #ffffff22; border-radius: 10px; padding: 8px 12px; box-shadow: 0 8px 24px #000a; font-family: system-ui, sans-serif; }
	.who { font-size: 13px; color: #9c9c9c; display: flex; align-items: center; gap: 6px; }
	.who i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
	.val { font-size: 22px; font-weight: 700; color: #efefef; }
	.sub { font-size: 13px; color: #c8c8c8; }
</style>
