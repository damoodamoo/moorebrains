<script lang="ts">
	// A picture password: tap 4 pictures in order. Easier than typing for 7–11 year olds.
	let { pics, value = $bindable([]), hidden = false }: { pics: string[]; value?: number[]; hidden?: boolean } = $props();
	const tap = (i: number) => { if (value.length < 4) value = [...value, i]; };
</script>

<div class="pad">
	<div class="slots" aria-label="Your 4 pictures">
		{#each [0, 1, 2, 3] as k}
			<span class:full={value[k] !== undefined}>{value[k] !== undefined ? (hidden ? '★' : pics[value[k]]) : ''}</span>
		{/each}
		<button type="button" class="undo" disabled={!value.length} onclick={() => (value = value.slice(0, -1))} title="Undo">⌫</button>
	</div>
	<div class="grid">
		{#each pics as p, i}
			<button type="button" class="pic" disabled={value.length >= 4} onclick={() => tap(i)} aria-label="picture {i + 1}">{p}</button>
		{/each}
	</div>
</div>

<style>
	.pad { display: flex; flex-direction: column; gap: 12px; align-items: center; }
	.slots { display: flex; gap: 10px; align-items: center; }
	.slots span { width: 58px; height: 58px; display: grid; place-items: center; font-size: 34px; background: #fff; border: 4px dashed #111a; border-radius: 14px; }
	.slots span.full { border-style: solid; border-color: #111; box-shadow: 3px 3px 0 #111; transform: rotate(-3deg); }
	.undo { font-size: 26px; background: #fff; border: 3px solid #111; border-radius: 12px; width: 48px; height: 48px; cursor: pointer; box-shadow: 2px 2px 0 #111; }
	.undo:disabled { opacity: .35; }
	.grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
	.pic { font-size: 36px; width: 64px; height: 64px; background: #fff; border: 3px solid #111; border-radius: 14px; cursor: pointer; box-shadow: 3px 4px 0 #111; transition: transform .08s; }
	.pic:hover:not(:disabled) { transform: rotate(-4deg) scale(1.08); }
	.pic:active:not(:disabled) { transform: translate(2px, 3px); box-shadow: 1px 1px 0 #111; }
	.pic:disabled { opacity: .5; cursor: default; }
	/* phones: 4 across, so the 12 pictures fit a 390px screen */
	@media (max-width: 700px) {
		.grid { grid-template-columns: repeat(4, 1fr); gap: 10px; }
		.pic { width: 58px; height: 58px; font-size: 30px; }
		.slots { gap: 8px; }
		.slots span { width: 50px; height: 50px; font-size: 28px; }
		.undo { width: 44px; height: 44px; font-size: 22px; }
	}
</style>
