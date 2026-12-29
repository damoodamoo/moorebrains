<script lang="ts">
	// Review the SATs question bank: each item drawn like a real paper, with the parsed answer,
	// mark scheme, crops and any parse issues beside it.
	import { page } from '$app/state';
	let { data } = $props();

	const PAPERS = [['', 'Everything'], ['arithmetic', 'Arithmetic'], ['reasoning2', 'Reasoning 2'], ['reasoning3', 'Reasoning 3'], ['gps1', 'GPS questions'], ['spelling', 'Spelling'], ['reading', 'Reading']] as const;
	const href = (patch: Record<string, string | number | boolean | null>) => {
		const u = new URLSearchParams(page.url.search);
		for (const [k, v] of Object.entries(patch)) { if (v === null || v === '' || v === false) u.delete(k); else u.set(k, String(v)); }
		if (!('page' in patch)) u.delete('page');
		return `?${u}`;
	};
	let openText = $state<string | null>(null);
</script>

<svelte:head><title>Question bank · SATs Dash</title></svelte:head>

<div class="bank comic">
	<header>
		<a class="c-btn small ghost" href="/">← SATs Cats</a>
		<h1 class="c-title">Question bank</h1>
		<span class="c-sticker">grown-ups only</span>
		<span class="count">{data.total} shown · <a href={href({ flagged: !data.filters.flagged })}>{data.flaggedTotal} flagged</a></span>
	</header>

	<nav class="filters">
		<div class="row">
			{#each PAPERS as [p, label]}
				<a class="c-chip" class:on={data.filters.paper === p} href={href({ paper: p, domain: null })}>{label}{#if p}<small> {data.counts[p]}</small>{/if}</a>
			{/each}
		</div>
		<div class="row">
			<a class="c-chip" class:on={!data.filters.year} href={href({ year: null })}>All years</a>
			{#each data.years as y}<a class="c-chip" class:on={data.filters.year === y} href={href({ year: y })}>{y}</a>{/each}
			<a class="c-chip warn" class:on={data.filters.flagged} href={href({ flagged: !data.filters.flagged })}>⚠ flagged only</a>
		</div>
		<form class="row" method="get">
			{#each Object.entries(data.filters) as [k, v]}{#if k !== 'domain' && k !== 'q' && v}<input type="hidden" name={k} value={v === true ? '1' : v} />{/if}{/each}
			<select name="domain" value={data.filters.domain} onchange={(e) => (e.currentTarget as HTMLSelectElement).form?.submit()}>
				<option value="">Any domain</option>
				{#each data.domains as d}<option value={d}>{d}</option>{/each}
			</select>
			<input name="q" placeholder="search words…" value={data.filters.q} />
			<button class="c-btn small">Search</button>
		</form>
	</nav>

	<main>
		{#each data.items as it (it.id)}
			<article class="item" class:flag={it.issues?.length}>
				<section class="paper">
					<div class="num">{it.number}</div>
					<div class="body">
						{#if it.textId && data.texts[it.textId]}
							<button class="text-link" onclick={() => (openText = openText === it.id ? null : it.id)}>📖 {data.texts[it.textId].title}</button>
							{#if openText === it.id}<pre class="extract">{data.texts[it.textId].body}…</pre>{/if}
						{/if}
						{#each it.stem.split('\n') as line, i}
							<p class:instr={i === 0 || /^(Tick|Circle|Underline|Draw|Insert|Write|Complete)/.test(line)}>{line}</p>
						{/each}
						{#if it.options?.length}
							<ul class="opts">{#each it.options as o}<li><span class="box" class:ticked={it.answer.values.includes(o)}></span>{o}</li>{/each}</ul>
						{/if}
						{#if it.image}<img src={it.image} alt="question {it.number} as printed" loading="lazy" />{/if}
						{#if it.subject === 'maths' && it.paper === 'arithmetic'}<div class="ansbox"></div>{/if}
					</div>
					<div class="mark">{it.marks} mark{it.marks === 1 ? '' : 's'}</div>
				</section>
				<aside class="key c-panel">
					<div class="meta"><b>{it.id}</b> · {it.kind}{#if it.needsImage} · 🖼{/if}</div>
					<div class="doms">{#each it.domains as d}<a class="dom" href={href({ domain: d })}>{d}</a>{:else}<span class="dom none">no domain</span>{/each}</div>
					<h4>Answer</h4>
					<ul class="ans">{#each it.answer.values as v}<li>{v}</li>{:else}<li class="none">— none parsed —</li>{/each}</ul>
					{#if it.answer.exact?.length}<div class="small">exact: {it.answer.exact.join(', ')}</div>{/if}
					{#if it.answer.accept?.length}<div class="small">accept: {it.answer.accept.join('; ')}</div>{/if}
					{#if it.markScheme}
						<details>
							<summary>Mark scheme</summary>
							{#each it.markScheme.award as a}<p>{a}</p>{/each}
							{#if it.markScheme.accept.length}<h5>Accept</h5>{#each it.markScheme.accept as a}<p>{a}</p>{/each}{/if}
							{#if it.markScheme.reject.length}<h5>Do not accept</h5>{#each it.markScheme.reject as a}<p>{a}</p>{/each}{/if}
							{#if it.markScheme.guidance}<h5>Guidance</h5><p>{it.markScheme.guidance}</p>{/if}
						</details>
					{/if}
					{#if it.msImage}<img class="ms" src={it.msImage} alt="mark scheme for {it.id}" loading="lazy" />{/if}
					{#if it.issues?.length}<ul class="issues">{#each it.issues as x}<li>⚠ {x}</li>{/each}</ul>{/if}
					{#if it.pdf}<div class="small">{it.pdf.split('/').at(-1)} · p{it.page}</div>{/if}
				</aside>
			</article>
		{:else}
			<p class="empty c-bubble">Nothing matches. {#if !data.counts.arithmetic}Run <code>node scripts/sats/ingest.ts</code> first.{/if}</p>
		{/each}
	</main>

	{#if data.pages > 1}
		<footer class="pager">
			{#if data.page > 1}<a class="c-btn small ghost" href={href({ page: data.page - 1 })}>← Prev</a>{/if}
			<span>page {data.page} of {data.pages}</span>
			{#if data.page < data.pages}<a class="c-btn small" href={href({ page: data.page + 1 })}>Next →</a>{/if}
		</footer>
	{/if}
</div>

<style>
	.bank { min-height: 100vh; height: 100vh; overflow: auto; padding: 20px 34px 40px 100px; user-select: text; }
	header { display: flex; align-items: center; gap: 18px; margin-bottom: 12px; }
	h1 { margin: 0; font-size: 48px; --c: var(--yellow); transform: rotate(-1.5deg); }
	.count { margin-left: auto; font-size: 20px; }
	.count a { color: var(--red); }
	.filters { display: flex; flex-direction: column; gap: 8px; margin-bottom: 22px; }
	.row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
	.row a.c-chip { text-decoration: none; font-size: 18px; padding: 1px 12px; }
	.c-chip small { opacity: .6; font-size: 14px; }
	.c-chip.warn.on { background: #ffb3b3; }
	select, input { font-family: 'Comic Neue', sans-serif; font-weight: 700; font-size: 16px; border: 3px solid #111; border-radius: 10px; padding: 4px 10px; background: #fff; }

	main { display: flex; flex-direction: column; gap: 26px; }
	.item { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(300px, 1fr); gap: 22px; align-items: start; }
	/* the question, drawn like a real SATs paper */
	.paper { position: relative; display: grid; grid-template-columns: 54px 1fr 70px; gap: 10px; background: #fff; border: 1px solid #999; box-shadow: 0 2px 8px #0002; padding: 22px 16px 26px 12px;
		font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif; color: #111; font-size: 16px; line-height: 1.45; }
	.num { width: 36px; height: 30px; border-radius: 8px; background: #222; color: #fff; font-weight: 700; display: grid; place-items: center; font-size: 15px; }
	.body p { margin: 0 0 6px; white-space: pre-wrap; }
	.body p.instr { font-weight: 700; }
	.opts { list-style: none; padding: 0; margin: 10px 0 0 10px; display: flex; flex-direction: column; gap: 9px; }
	.opts li { display: flex; align-items: center; gap: 12px; }
	.box { width: 22px; height: 22px; border: 1.5px solid #111; flex: none; position: relative; }
	.box.ticked::after { content: '✓'; position: absolute; inset: -6px 0 0 3px; font-size: 22px; color: #1a7f37; }
	.body img { display: block; max-width: 100%; margin-top: 10px; border: 1px dashed #bbb; }
	.ansbox { width: 140px; height: 44px; border: 1.5px solid #111; margin-top: 12px; }
	.mark { align-self: end; text-align: right; font-size: 13px; font-weight: 700; border-top: 1px solid #111; padding-top: 2px; }
	.text-link { font: inherit; font-size: 14px; background: #eef4ff; border: 1px solid #99b; border-radius: 6px; padding: 2px 8px; cursor: pointer; margin-bottom: 8px; }
	.extract { white-space: pre-wrap; font-family: Georgia, serif; font-size: 14px; background: #fafafa; border-left: 3px solid #99b; padding: 8px 12px; max-height: 260px; overflow: auto; }

	.key { padding: 14px 16px 16px; font-family: 'Comic Neue', sans-serif; font-weight: 700; font-size: 15px; }
	.item.flag .key { background: #fff1f1; }
	.meta { font-size: 13px; opacity: .75; word-break: break-all; }
	.doms { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0; }
	.dom { font-size: 13px; background: var(--yellow); border: 2px solid #111; border-radius: 99px; padding: 0 8px; color: #111; text-decoration: none; }
	.dom.none { background: #ffd0d0; }
	h4 { margin: 8px 0 2px; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 18px; }
	h5 { margin: 8px 0 2px; font-size: 14px; }
	.ans { margin: 0; padding-left: 18px; color: #145c2c; }
	.ans .none { color: #b00; }
	.small { font-size: 12px; opacity: .7; margin-top: 4px; }
	details { margin-top: 8px; font-weight: 400; font-size: 14px; }
	details p { margin: 3px 0; }
	summary { cursor: pointer; font-weight: 700; }
	img.ms { width: 100%; margin-top: 8px; border: 2px solid #111; border-radius: 6px; }
	.issues { margin: 8px 0 0; padding-left: 16px; color: #b00020; }
	.pager { display: flex; gap: 14px; align-items: center; justify-content: center; margin-top: 26px; font-size: 20px; }
	.empty { font-size: 20px; }
	@media (max-width: 1100px) {
		.bank { padding: 20px 24px 40px 72px; }
		.item { grid-template-columns: 1fr; gap: 10px; }
	}
	@media (max-width: 700px) {
		.bank { padding: 14px 12px 84px; }
		header { flex-wrap: wrap; gap: 8px; }
		h1 { font-size: 34px; }
		.count { margin-left: 0; font-size: 17px; }
		.row a.c-chip { min-height: 36px; display: inline-flex; align-items: center; }
		select, input { min-height: 40px; max-width: 100%; }
		.paper { grid-template-columns: 40px minmax(0, 1fr); padding: 16px 10px 18px 8px; }
		.mark { grid-column: 2; }
		.meta { word-break: break-word; overflow-wrap: anywhere; }
	}
</style>
