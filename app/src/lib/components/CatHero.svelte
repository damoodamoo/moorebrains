<script lang="ts">
	// Captain Kitty-Cat, the SATs Cats mascot on the hub. Tap for a joke, a burp, a hero pose…
	import { CAT_HERO } from '#lib/mascot.ts';
	import { music } from '#lib/audio/music.ts';

	type Gag = { say: string; anim: 'jump' | 'squash' | 'spin' | 'shake' | 'wiggle'; sound?: 'burp' | 'meow' | 'whoosh' | 'correct' };
	const GAGS: Gag[] = [
		{ say: 'What do you call a pile of kittens? A MEOW-NTAIN!', anim: 'wiggle' },
		{ say: 'Why was the cat so good at SATs? It was PURR-PARED!', anim: 'wiggle' },
		{ say: 'Why did the cat sit on the computer? To keep an eye on the MOUSE!', anim: 'wiggle' },
		{ say: 'What do cats eat for breakfast? MICE KRISPIES!', anim: 'wiggle' },
		{ say: 'How do cats end a fight? They HISS and make up!', anim: 'wiggle' },
		{ say: 'Why don’t cats play cards in the jungle? Too many CHEETAHS!', anim: 'wiggle' },
		{ say: 'BUUUUURP! ’Scuse me. Too much tuna.', anim: 'squash', sound: 'burp' },
		{ say: 'BRRRAAAP! That one was for the Hairball of Doom.', anim: 'squash', sound: 'burp' },
		{ say: 'TO THE LITTER BOX… OF KNOWLEDGE!', anim: 'jump', sound: 'whoosh' },
		{ say: 'Captain Kitty-Cat, ready for action!', anim: 'spin', sound: 'correct' },
		{ say: 'MEOW-WOW!', anim: 'jump', sound: 'meow' },
		{ say: 'HRRK… HRRK… Oh. It was just a little hairball.', anim: 'shake' },
		{ say: 'AH… AH… A-CHOO! Sorry, I’m allergic to comma splices.', anim: 'shake' },
		{ say: 'Hee hee! That tickles!', anim: 'wiggle', sound: 'meow' },
		{ say: 'Psst… the Apostrophe Bandit is hiding in Grammar Gym!', anim: 'wiggle' }
	];

	let say = $state(''), anim = $state(''), last = -1;
	let t: ReturnType<typeof setTimeout>;

	function poke() {
		let k = Math.floor(Math.random() * GAGS.length);
		if (k === last) k = (k + 1) % GAGS.length;
		last = k;
		const g = GAGS[k];
		anim = ''; say = g.say;
		requestAnimationFrame(() => (anim = g.anim));
		if (g.sound) music[g.sound](); else music.click();
		clearTimeout(t);
		t = setTimeout(() => { say = ''; anim = ''; }, 3800);
	}
</script>

<button class="cat" onclick={poke} aria-label="Captain Kitty-Cat: tap me!" title="Tap me!">
	<span class="body a-{anim}">{@html CAT_HERO}</span>
	{#if say}<span class="say" role="status">{say}</span>{/if}
</button>

<style>
	.cat { position: relative; display: block; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; color: inherit; }
	.body { display: block; transform-origin: 50% 90%; }
	.body :global(svg) { display: block; width: 100%; overflow: visible; }
	.body :global(.pupils) { animation: look 5s ease-in-out infinite; }
	.body :global(.cape), .body :global(.tails) { transform-origin: 50% 0; animation: flap 1.2s ease-in-out infinite; }
	.cat:hover .body { scale: 1.06; }
	.a-jump { animation: jump .7s cubic-bezier(.3, 1.6, .5, 1); }
	.a-squash { animation: squash .7s ease-in-out; }
	.a-spin { animation: spin .8s ease-in-out; }
	.a-shake { animation: shake .5s 2; }
	.a-wiggle { animation: wiggle .6s ease-in-out 2; }
	.say {
		position: absolute; top: 96%; left: 10%; z-index: 20; width: 260px; text-align: left;
		font-family: 'Gochi Hand', cursive; font-size: 21px; line-height: 1.15; background: #fff;
		border: 4px solid #111; border-radius: 20px; padding: 8px 14px; box-shadow: 4px 4px 0 #111; animation: pop .3s;
	}
	.say::before { content: ''; position: absolute; top: -18px; left: 34px; border: 9px solid transparent; border-bottom: 12px solid #111; }
	/* phones: centre the speech bubble under the cat so it never runs off the screen */
	@media (max-width: 900px) {
		.say { left: 50%; translate: -50% 0; width: min(260px, 82vw); text-align: center; }
		.say::before { left: 50%; margin-left: -9px; }
	}
	@keyframes jump { 40% { translate: 0 -40px; scale: .95 1.08; } 80% { translate: 0 0; scale: 1.08 .92; } }
	@keyframes squash { 30% { scale: 1.15 .8; } 60% { scale: .92 1.12; } }
	@keyframes spin { to { rotate: 360deg; } }
	@keyframes shake { 25% { translate: -8px 0; rotate: -4deg; } 75% { translate: 8px 0; rotate: 4deg; } }
	@keyframes wiggle { 25% { rotate: -8deg; } 75% { rotate: 8deg; } }
	@keyframes look { 0%, 40%, 100% { translate: 0 0; } 50%, 80% { translate: -4px 1px; } }
	@keyframes flap { 50% { scale: 1.04 1; skew: -3deg 0; } }
	@keyframes pop { 0% { scale: .6; opacity: 0; } 70% { scale: 1.08; } 100% { scale: 1; } }
</style>
