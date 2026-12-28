<script lang="ts">
	// One reward comic strip. The panels pop in one at a time (reveal) and can show a "Saved to My comics" stamp.
	import { renderStrip } from '#lib/comic/strip.ts';
	import type { Strip } from '#lib/comic/types.ts';

	let { strip, reveal = true, saved = false, uid = 'cs' }: {
		strip: Strip;
		/** pop the panels in one by one (the Daily Dash reward); false for the My comics list */
		reveal?: boolean;
		/** show the "Saved to My comics" stamp with a link to /comics */
		saved?: boolean;
		/** unique per strip on the page (SVG ids) */
		uid?: string;
	} = $props();

	const svg = $derived(renderStrip(strip, uid));
</script>

<figure class={["strip", { reveal }]}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own SVG; every text in it is escaped -->
	{@html svg}
	{#if saved}
		<a class="saved c-sticker" href="/comics">📥 Saved to My comics</a>
	{/if}
</figure>

<style>
	.strip { position: relative; margin: 0; width: 100%; max-width: 1200px; }
	.strip :global(svg) { display: block; width: 100%; height: auto; filter: drop-shadow(6px 7px 0 #111); }
	.reveal :global(.cs-panel) {
		transform-box: fill-box; transform-origin: center; opacity: 0;
		animation: pop 0.55s cubic-bezier(.2, 1.6, .4, 1) forwards; animation-delay: calc(0.35s + var(--i) * 1.1s);
	}
	@keyframes pop {
		0% { opacity: 0; transform: scale(.4) rotate(-8deg); }
		60% { opacity: 1; }
		100% { opacity: 1; transform: none; }
	}
	.saved {
		position: absolute; right: 2%; bottom: -14px; text-decoration: none; color: #111; font-size: 18px;
		animation: stamp .4s ease-out both; animation-delay: 3.9s;
	}
	.strip:not(.reveal) .saved { animation-delay: 0s; }
	@keyframes stamp { from { opacity: 0; transform: scale(2.2) rotate(-14deg); } to { opacity: 1; transform: rotate(-4deg); } }
	@media (prefers-reduced-motion: reduce) {
		.reveal :global(.cs-panel), .saved { animation: none; opacity: 1; }
	}
</style>
