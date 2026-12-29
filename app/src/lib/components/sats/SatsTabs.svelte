<script lang="ts">
	// SATs Dash's two halves: the fun daily stuff, and Real Practice (whole timed papers)
	import { ICONS } from '#lib/icons.ts';
	let { on }: { on: 'fun' | 'real' } = $props();
</script>

<nav class="tabs">
	<a class="tab" class:on={on === 'fun'} href="/sats">{@html ICONS.pad} Daily &amp; fun</a>
	<a class="tab real" class:on={on === 'real'} href="/sats/practice">{@html ICONS.paper} Real practice</a>
</nav>

<style>
	.tabs { display: flex; gap: 10px; margin: 4px 0 14px; flex-shrink: 0; }
	.tab { font-family: 'Luckiest Guy', cursive; font-size: 22px; letter-spacing: 1px; padding: 8px 22px 6px; border: 4px solid #111; border-radius: 14px 14px 4px 4px; background: #fff; color: #111; text-decoration: none; box-shadow: 4px 4px 0 #111; transform: rotate(-1deg); }
	.tab.real { transform: rotate(1deg); }
	.tab.on { background: var(--yellow, #ffd23f); }
	.tab:hover:not(.on) { background: #fff6cc; }
	@media (max-width: 700px) { .tabs { flex-wrap: wrap; } .tab { font-size: 18px; padding: 6px 14px 4px; } }
</style>
