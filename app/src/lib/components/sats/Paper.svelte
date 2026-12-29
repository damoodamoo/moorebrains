<script lang="ts">
	// One question, laid out like a real KS2 SATs paper: number in the margin, instructions,
	// the sentence or sum, answer boxes or tick boxes, and "1 mark" on the right.
	import type { Response } from '#lib/sats/q.ts';
	import type { ShownQ } from '#lib/server/sats.ts';
	import { punctuate } from '#lib/sats/marking.ts';

	import { untrack } from 'svelte';

	let { q, n, response = $bindable(), locked = false, onenter, initial = null }: {
		q: ShownQ; n: number; response: Response | null; locked?: boolean; onenter?: () => void;
		/** an answer given earlier (Real Practice: going back to a question) */
		initial?: Response | null;
	} = $props();

	// **bold** in prompts (e.g. "Tick **one**.")
	const rich = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

	// ---- per-kind local state, mirrored into `response`
	let value = $state(''), picked = $state<string[]>([]), circled = $state<number[]>([]), inserted = $state<Record<number, string>>({});
	let done = $state(false), gap = $state<number | null>(null);
	$effect(() => {
		// reset when the question changes (or bring back an earlier answer)
		void q.id;
		const r = untrack(() => initial);
		value = r && (r.type === 'number' || r.type === 'text') ? r.value : '';
		picked = r?.type === 'tick' ? [...r.picked] : []; circled = r?.type === 'circle' ? [...r.picked] : [];
		inserted = r?.type === 'punct' ? { ...r.inserted } : {}; done = r?.type === 'paper' ? r.done : false; gap = null;
	});
	$effect(() => {
		const i = q.input;
		response = i.type === 'number' ? { type: 'number', value } : i.type === 'tick' ? { type: 'tick', picked: [...picked] }
			: i.type === 'circle' ? { type: 'circle', picked: [...circled] } : i.type === 'punct' ? { type: 'punct', inserted: { ...inserted } }
			: i.type === 'paper' ? { type: 'paper', done } : { type: 'text', value };
	});

	function tick(o: string, pick: number) {
		if (locked) return;
		if (picked.includes(o)) picked = picked.filter((x) => x !== o);
		else picked = pick === 1 ? [o] : [...picked, o].slice(-pick);
	}
	function circle(i: number, pick: number) {
		if (locked) return;
		if (circled.includes(i)) circled = circled.filter((x) => x !== i);
		else circled = pick === 1 ? [i] : [...circled, i].slice(-pick);
	}
	function put(mark: string) {
		if (gap === null || locked) return;
		const next = { ...inserted };
		if (next[gap] === mark || mark === '') delete next[gap]; else next[gap] = mark;
		inserted = next; gap = null;
	}
	const parts = $derived(q.input.type === 'number' ? q.input.template.split('□') : []);
	// stacked fractions like a real paper: "2 1/3" → 2 with ⅓ drawn over/under
	const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	const maths = (t: string) => esc(t).replace(/(\d+)\s*\/\s*(\d+)/g, '<span class="frac"><span>$1</span><span>$2</span></span>');
	const key = (e: KeyboardEvent) => { if (e.key === 'Enter' && onenter) { e.preventDefault(); onenter(); } };
</script>

<article class="paper">
	<div class="qn">{n}</div>
	<div class="body">
		{#each q.prompt as line}<p class="prompt">{@html rich(line)}</p>{/each}
		{#if q.image && q.input.type !== 'paper'}<img class="fig" src={q.image} alt="" />{#if q.source === 'past'}<p class="boxnote">Write your answer in the box below.</p>{/if}{/if}

		{#if q.input.type === 'paper'}
			{#if q.pageImage}<img class="page" src={q.pageImage} alt="the question as printed on the paper" />{/if}
			<button class="onpaper" class:on={done} onclick={() => (done = !done)} disabled={locked}>
				<span class="tbox">{done ? '✓' : ''}</span> Answer this one on your spare paper, then tick here
			</button>
		{:else if q.input.type === 'number'}
			<div class="sum">
				{#each parts as part, i}
					<span>{@html maths(part)}</span>
					{#if i < parts.length - 1}
						<input class="box" class:wide={q.marks > 1} bind:value inputmode="decimal" autocomplete="off" disabled={locked} onkeydown={key} aria-label="answer" />
					{/if}
				{/each}
				{#if q.input.unit}<span>{q.input.unit}</span>{/if}
			</div>
			{#if q.marks > 1}<div class="method">Show your method on paper. You may get a mark.</div>{/if}
		{:else if q.input.type === 'tick'}
			{#if q.target}<p class="target">{q.target}</p>{/if}
			<div class="ticks">
				{#each q.input.options as o}
					<button class="tickrow" class:on={picked.includes(o)} onclick={() => tick(o, (q.input as { pick: number }).pick)} disabled={locked}>
						<span class="opt">{o}</span><span class="tbox">{picked.includes(o) ? '✓' : ''}</span>
					</button>
				{/each}
			</div>
		{:else if q.input.type === 'circle'}
			<p class="target words">
				{#each q.input.words as w, i}
					<button class="word" class:on={circled.includes(i)} onclick={() => circle(i, (q.input as { pick: number }).pick)} disabled={locked}>{w}</button>{' '}
				{/each}
			</p>
		{:else if q.input.type === 'punct'}
			{@const tokens = q.input.tokens}
			<p class="target words punct">
				<button class="gap" class:on={gap === -1} class:has={!!inserted[-1]} onclick={() => (gap = -1)} disabled={locked}>{inserted[-1] ?? ''}</button>
				{#each tokens as t, i}
					<span class="tok">{t}</span><button class="gap" class:on={gap === i} class:has={!!inserted[i]} onclick={() => (gap = i)} disabled={locked}>{inserted[i] ?? ''}</button>
				{/each}
			</p>
			{#if gap !== null && !locked}
				<div class="palette">
					{#each q.input.palette as m}<button onclick={() => put(m)}>{m.trim()}</button>{/each}
					<button class="clear" onclick={() => put('')}>clear</button>
				</div>
			{:else if !locked}
				<p class="hint">Tap a gap between the words to add punctuation.</p>
			{/if}
			<p class="preview">{punctuate(tokens, inserted)}</p>
		{:else if q.input.type === 'text'}
			{#if q.target}<p class="target">{q.target}</p>{/if}
			{#if q.input.lines === 2}
				<textarea class="lines" bind:value rows="2" disabled={locked} placeholder={q.input.placeholder ?? ''}></textarea>
			{:else}
				<input class="line" bind:value disabled={locked} autocomplete="off" placeholder={q.input.placeholder ?? ''} onkeydown={key} />
			{/if}
		{/if}
	</div>
	<div class="mk">{q.marks} mark{q.marks > 1 ? 's' : ''}</div>
</article>

<style>
	/* a real SATs paper: white, thin black lines, plain sans-serif */
	.paper { position: relative; display: grid; grid-template-columns: 64px 1fr 86px; gap: 0 18px; background: #fff; color: #111; padding: 30px 26px 34px 18px; font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif; font-size: 22px; line-height: 1.45; min-height: 300px; border: 1px solid #222; box-shadow: 0 2px 0 #0002; }
	.qn { font-weight: 700; font-size: 26px; text-align: center; padding-top: 2px; }
	.mk { align-self: end; justify-self: end; font-size: 16px; font-weight: 700; white-space: nowrap; border-top: 1px solid #111; padding-top: 4px; }
	.prompt { margin: 0 0 10px; }
	.target { margin: 18px 0 14px 18px; font-size: 23px; }
	.fig { display: block; max-width: 100%; max-height: 420px; width: auto; object-fit: contain; object-position: left top; margin: 6px 0 12px; }
	.page { display: block; max-width: 100%; margin: 0 0 14px; border: 1px solid #ddd; }
	.onpaper { display: flex; align-items: center; gap: 14px; font: inherit; font-size: 18px; background: #fffbe6; border: 2px dashed #b9a24a; padding: 10px 14px; cursor: pointer; color: #111; text-align: left; }
	.onpaper.on { background: #eaf7ea; border-color: #3a8a3a; }
	.boxnote { margin: 0 0 4px; font-size: 15px; color: #555; }
	.sum { display: flex; align-items: center; gap: 12px; font-size: 30px; margin: 22px 0 10px 10px; flex-wrap: wrap; }
	.sum :global(.frac) { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; font-size: .8em; line-height: 1.1; margin: 0 3px; }
	.sum :global(.frac > span:first-child) { border-bottom: 2px solid #111; padding: 0 4px; }
	.box { width: 150px; height: 64px; border: 2px solid #111; font: inherit; font-size: 30px; text-align: center; background: #fff; }
	.box.wide { width: 220px; }
	.box:focus { outline: 4px solid #2b6fff55; }
	.method { margin: 16px 0 0; padding: 14px; border: 2px dashed #777; background: #f4f4f4; font-size: 17px; color: #444; }
	.ticks { display: flex; flex-direction: column; gap: 10px; margin: 10px 0 0 18px; max-width: 760px; }
	.tickrow { display: flex; align-items: center; justify-content: space-between; gap: 18px; font: inherit; background: none; border: 0; text-align: left; cursor: pointer; padding: 4px 0; color: #111; }
	.tbox { flex: none; width: 40px; height: 40px; border: 2px solid #111; display: grid; place-items: center; font-size: 30px; font-weight: 700; color: #111; }
	.tickrow.on .tbox { background: #eef4ff; }
	.tickrow:hover:not(:disabled) .tbox { background: #f2f2f2; }
	.words { line-height: 2.1; }
	.word { font: inherit; background: none; border: 2px solid transparent; border-radius: 50%; padding: 0 6px; margin: 0 -2px; cursor: pointer; color: #111; }
	.word:hover:not(:disabled) { background: #f2f2f2; }
	.word.on { border-color: #111; }
	.punct { display: flex; flex-wrap: wrap; align-items: baseline; row-gap: 6px; }
	.tok { padding: 0 1px; }
	.gap { min-width: 16px; height: 34px; margin: 0 2px; font: inherit; font-weight: 700; font-size: 26px; background: none; border: 0; border-bottom: 2px dotted #aaa; cursor: pointer; color: #111; padding: 0 2px; line-height: 1; }
	.gap.on { border-bottom-color: #2b6fff; background: #eef4ff; }
	.gap.has { border-bottom-color: transparent; }
	.palette { display: flex; gap: 8px; margin: 4px 0 10px 18px; flex-wrap: wrap; }
	.palette button { font: inherit; font-size: 26px; font-weight: 700; min-width: 48px; height: 48px; border: 2px solid #111; background: #fff; cursor: pointer; }
	.palette .clear { font-size: 16px; font-weight: 400; }
	.hint { margin: 4px 0 0 18px; font-size: 16px; color: #666; }
	.preview { margin: 8px 0 0 18px; font-size: 16px; color: #666; }
	.line, .lines { display: block; width: calc(100% - 18px); margin: 14px 0 0 18px; font: inherit; border: 0; border-bottom: 2px dotted #111; background: repeating-linear-gradient(transparent 0 46px, transparent 46px 48px); padding: 6px 2px; }
	.lines { resize: none; line-height: 48px; background: repeating-linear-gradient(transparent 0 46px, #111 46px 47px, transparent 47px 48px); border-bottom: 0; }
	.line:focus, .lines:focus { outline: none; background-color: #f7faff; }

	/* phones: number in a narrow margin, marks under the question, bigger tap targets, nothing wider than the screen */
	@media (max-width: 700px) {
		.paper { grid-template-columns: 28px minmax(0, 1fr); gap: 0 10px; padding: 16px 12px 14px 6px; font-size: 19px; line-height: 1.4; min-height: 0; }
		.qn { font-size: 21px; }
		.mk { grid-column: 1 / -1; margin-top: 12px; font-size: 14px; }
		.target { margin: 12px 0 10px 2px; font-size: 20px; }
		.fig { max-height: 300px; }
		.sum { font-size: 24px; gap: 8px; margin: 14px 0 8px 0; }
		.box { width: 120px; height: 56px; font-size: 26px; }
		.box.wide { width: 160px; }
		.ticks { margin: 8px 0 0; }
		.tickrow { min-height: 46px; gap: 12px; }
		.words { line-height: 2.5; }
		.word { padding: 4px 8px; }
		.gap { min-width: 24px; height: 40px; }
		.palette { margin: 4px 0 10px; }
		.palette button { min-width: 52px; height: 52px; }
		.hint, .preview { margin-left: 2px; }
		.line, .lines { width: 100%; margin-left: 0; }
		.onpaper { font-size: 16px; }
	}
</style>
