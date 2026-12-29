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
	// phones: the three panels stacked, each a copy of the strip cropped to one panel (own SVG ids).
	// Panel positions match PX / PY / PW in lib/comic/strip.ts.
	const CROP = [12, 410, 808].map((x) => `${x - 12} ${52 - 12} ${380 + 24} ${380 + 24}`);
	const stacked = $derived([0, 1, 2].map((k) => renderStrip(strip, `${uid}p${k}`).replace(/viewBox="[^"]*"/, `viewBox="${CROP[k]}"`).replace(/ width="\d+" height="\d+"/, '')));
</script>

<figure class={["strip", { reveal }]}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own SVG; every text in it is escaped -->
	<div class="wide">{@html svg}</div>
	<div class="stack">
		<p class="ttl">{strip.title}</p>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own SVG, as above -->
		{#each stacked as panel}<div class="one">{@html panel}</div>{/each}
	</div>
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
		position: absolute; right: 2%; bottom: -14px; text-decoration: none; color: #111; font-size: 18px; transform-origin: right bottom;
		animation: stamp .4s ease-out both; animation-delay: 3.9s;
	}
	.strip:not(.reveal) .saved { animation-delay: 0s; }
	@keyframes stamp { from { opacity: 0; transform: scale(2.2) rotate(-14deg); } to { opacity: 1; transform: rotate(-4deg); } }
	.stack { display: none; }
	@media (max-width: 700px) {
		.wide { display: none; }
		.stack { display: flex; flex-direction: column; align-items: center; gap: 14px; }
		.one { width: min(100%, 420px); }
		.ttl { margin: 0; font-family: 'Luckiest Guy', cursive; font-size: 24px; text-align: center; }
		.saved { position: static; display: inline-block; margin-top: 14px; }
	}
	/* tablets and phones: a gentler stamp, as the big 2.2x start would push the page wider than the screen */
	@media (max-width: 1100px) { .saved { animation-name: stamp-sm; } }
	@keyframes stamp-sm { from { opacity: 0; transform: scale(1.3) rotate(-10deg); } to { opacity: 1; transform: rotate(-4deg); } }
	@media (prefers-reduced-motion: reduce) {
		.reveal :global(.cs-panel), .saved { animation: none; opacity: 1; }
	}
</style>
