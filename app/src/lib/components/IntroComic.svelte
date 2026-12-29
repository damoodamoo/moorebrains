<script lang="ts">
	// The intro comic: a 4-panel strip that plays after a Year 6 player picks their card on
	// "Who's playing?", while the hub loads behind it. Captain Kitty-Cat explains the deal
	// (beat the baddies in boss rounds, get really good at SATs), with the player as the hero.
	// Three episodes, picked at random. Tap to show everything at once; Skip any time.
	import { onMount } from 'svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { CAT_HERO } from '#lib/mascot.ts';
	import { VILLAINS } from '#lib/sats/villains.ts';
	import { music } from '#lib/audio/music.ts';
	import type { Look } from '#lib/avatar/catalog.ts';

	let { name, look, colour, ondone, cta }: { name: string; look: Look; colour: string; ondone: () => void; /** the final button (default "LET'S GO, NAME!") */ cta?: string } = $props();

	type Who = 'cat' | 'me' | keyof typeof VILLAINS;
	/** x = left edge (% of panel width), h = height (% of panel height), standing on the panel floor */
	type Actor = { who: Who; x: number; h: number; flip?: boolean; ko?: boolean; anim?: 'idle' | 'wave' | 'cheer' | 'dance' };
	/** x, y = top-left (%), w = width (%); tail points down-left, down-right or straight down */
	type Bubble = { text: string; x: number; y: number; w: number; tail?: 'l' | 'r'; shout?: boolean };
	type Panel = { bg: string; caption?: string; actors: Actor[]; bubbles: Bubble[]; sfx?: { text: string; x: number; y: number; c: string } };
	type Episode = { title: string; panels: Panel[] };

	const N = '{name}';
	const EPISODES: Episode[] = [
		{
			title: 'Episode 1: The Great Apostrophe Robbery',
			panels: [
				{ bg: '#e9ddff', caption: 'Meanwhile, in a perfectly normal Year 6 classroom…', sfx: { text: 'YOINK!', x: 62, y: 30, c: '#ffcc00' },
					actors: [{ who: 'bandit', x: 46, h: 70 }],
					bubbles: [{ text: 'Mwa-ha-ha! Your apostrophes are MINE! Its… it’s… WHO KNOWS?!', x: 3, y: 22, w: 42, tail: 'r' }] },
				{ bg: '#ffe3c2', caption: 'But one hero was not afraid. (Well, a bit afraid. Mostly hungry.)', sfx: { text: 'KRASH!', x: 6, y: 34, c: '#ff3b3b' },
					actors: [{ who: 'cat', x: 50, h: 78 }],
					bubbles: [{ text: 'Not so fast, you punctuation pincher!', x: 6, y: 56, w: 44, tail: 'r', shout: true }] },
				{ bg: '#dff3ff',
					actors: [{ who: 'cat', x: 4, h: 62 }, { who: 'me', x: 56, h: 82 }],
					bubbles: [{ text: `${N}! Only YOU can stop them. Right answers are HITS!`, x: 2, y: 4, w: 50, tail: 'l' }, { text: 'Do I get snacks?', x: 58, y: 8, w: 34, tail: 'r' }] },
				{ bg: '#dcfce7', caption: 'Three hits in a boss round = K.O.!', sfx: { text: 'KA-POW!', x: 34, y: 18, c: '#22c55e' },
					actors: [{ who: 'me', x: 4, h: 84, anim: 'cheer' }, { who: 'bandit', x: 62, h: 56, ko: true }],
					bubbles: [{ text: '(No snacks.)', x: 68, y: 40, w: 26 }] }
			]
		},
		{
			title: 'Episode 2: Training Day',
			panels: [
				{ bg: '#fff3c4', caption: 'Captain Kitty-Cat’s TOP SECRET training plan:',
					actors: [{ who: 'cat', x: 52, h: 76 }],
					bubbles: [{ text: 'Step 1: Daily Dash. 20 minutes. Every. Single. Day.', x: 4, y: 20, w: 50, tail: 'r' }] },
				{ bg: '#ffe3e3', sfx: { text: 'WHAT?!', x: 34, y: 70, c: '#ff3b3b' },
					actors: [{ who: 'me', x: 6, h: 82, anim: 'wave' }, { who: 'cat', x: 60, h: 58 }],
					bubbles: [{ text: 'EVERY day?! Even on my birthday?', x: 36, y: 30, w: 36, tail: 'l' }, { text: 'Especially on your birthday.', x: 56, y: 4, w: 40, tail: 'r' }] },
				{ bg: '#e5e7eb', caption: 'Get one wrong? No biggie. It comes back later so you can put it right.', sfx: { text: 'HRRRK!', x: 66, y: 32, c: '#9ca3af' },
					actors: [{ who: 'hairball', x: 34, h: 66 }],
					bubbles: [{ text: 'Rushing makes me STRONGER!', x: 4, y: 40, w: 34, tail: 'r', shout: true }] },
				{ bg: '#dcfce7', caption: 'By May, you’ll be a SATs-smashing LEGEND.', sfx: { text: 'BOOM!', x: 64, y: 22, c: '#ffcc00' },
					actors: [{ who: 'me', x: 8, h: 86, anim: 'dance' }, { who: 'hairball', x: 66, h: 40, ko: true }],
					bubbles: [{ text: 'I’ve been… brushed… away…', x: 60, y: 46, w: 36 }] }
			]
		},
		{
			title: 'Episode 3: The Boss Round',
			panels: [
				{ bg: '#ffe3e3', caption: 'Deep in the Dungeon of Long Division…', sfx: { text: 'DUN DUN!', x: 54, y: 64, c: '#ff3b3b' },
					actors: [{ who: 'remainder', x: 8, h: 72 }],
					bubbles: [{ text: 'I ALWAYS have something left over. Usually 3. Sometimes a sandwich.', x: 50, y: 18, w: 46, tail: 'l' }] },
				{ bg: '#dff3ff',
					actors: [{ who: 'cat', x: 4, h: 74 }, { who: 'me', x: 58, h: 82 }],
					bubbles: [{ text: 'Every run ends with a BOSS ROUND. Get 3 right and… KA-POW!', x: 2, y: 4, w: 54, tail: 'l' }, { text: 'And if I lose?', x: 60, y: 6, w: 32, tail: 'r' }] },
				{ bg: '#fff3c4', caption: 'They run away and come back tomorrow. Like a smelly sock.', sfx: { text: 'PONG!', x: 12, y: 30, c: '#22c55e' },
					actors: [{ who: 'remainder', x: 54, h: 60 }],
					bubbles: [{ text: 'Toodle-oo!', x: 24, y: 50, w: 26, tail: 'r' }] },
				{ bg: '#dcfce7', caption: 'Catch them ALL for your Most Wanted wall!', sfx: { text: 'K.O.!', x: 44, y: 24, c: '#ffcc00' },
					actors: [{ who: 'me', x: 6, h: 86, anim: 'cheer' }, { who: 'remainder', x: 64, h: 50, ko: true }],
					bubbles: [{ text: 'It divides… EXACTLY?! NOOO!', x: 58, y: 40, w: 38 }] }
			]
		}
	];

	const ep = EPISODES[Math.floor(Math.random() * EPISODES.length)];
	const fill = (s: string) => s.replaceAll(N, name);
	const STEP = 1700; // ms between panels
	let shown = $state(0), ready = $state(false);
	let timers: ReturnType<typeof setTimeout>[] = [];
	let els = $state<HTMLElement[]>([]);
	// on phones the panels are one tall column, so bring each new one into view
	const reveal = (k: number) => els[k]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

	onMount(() => {
		ep.panels.forEach((_, k) => timers.push(setTimeout(() => { shown = k + 1; music.whoosh(); requestAnimationFrame(() => reveal(k)); }, 250 + k * STEP)));
		timers.push(setTimeout(() => { ready = true; music.crystal(); }, 250 + ep.panels.length * STEP));
		return () => timers.forEach(clearTimeout);
	});

	// first tap: show the whole strip; once it's all there, tap to go
	function tap() {
		if (!ready) { timers.forEach(clearTimeout); shown = ep.panels.length; ready = true; music.click(); }
		else ondone();
	}
</script>

<div class="intro" role="dialog" aria-label={ep.title} tabindex="-1" onclick={tap} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && tap()}>
	<div class="top">
		<h2>{ep.title}</h2>
		<button class="skip" onclick={(e) => { e.stopPropagation(); ondone(); }}>Skip ➜</button>
	</div>
	<div class="strip">
		{#each ep.panels as pn, k}
			<div class="panel" bind:this={els[k]} class:on={k < shown} style="--bg:{pn.bg};--tilt:{[-0.8, 0.6, 0.5, -0.6][k]}deg">
				{#if k < shown}
					{#each pn.actors as a}
						<div class="actor" class:flip={a.flip} class:ko={a.ko} style="--x:{a.x};--h:{a.h}">
							{#if a.who === 'me'}<div class="me"><AvatarView {look} rim={colour} anim={a.anim ?? 'idle'} zoom={1.1} focus={0.6} /></div>
							{:else if a.who === 'cat'}{@html CAT_HERO}
							{:else}{@html VILLAINS[a.who].svg}{/if}
						</div>
					{/each}
					{#if pn.caption}<div class="caption">{fill(pn.caption)}</div>{/if}
					{#each pn.bubbles as b, j}
						<div class="bubble t-{b.tail ?? 'n'}" class:shout={b.shout} style="left:{b.x}%;top:{b.y + (pn.caption && b.y < 20 ? 14 : 0)}%;width:{b.w}%;animation-delay:{0.35 + j * 0.45}s">{fill(b.text)}</div>
					{/each}
					{#if pn.sfx}<div class="sfx" style="left:{pn.sfx.x}%;top:{pn.sfx.y}%;--c:{pn.sfx.c}">{pn.sfx.text}</div>{/if}
				{/if}
			</div>
		{/each}
	</div>
	<div class="bottom">
		{#if ready}<button class="go" onclick={(e) => { e.stopPropagation(); ondone(); }}>{cta ?? `LET'S GO, ${name.toUpperCase()}!`} ➜</button>
		{:else}<span class="hint">Tap to see it all</span>{/if}
	</div>
</div>

<style>
	.intro {
		position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 18px 40px 20px 100px;
		font-family: 'Gochi Hand', cursive; color: #111; cursor: pointer; outline: none;
		background: repeating-linear-gradient(180deg, transparent 0 33px, #7aa7ff40 33px 35px), radial-gradient(ellipse at 50% 40%, #fffdf3, #fff3d1);
		animation: fade .3s;
	}
	.top { width: min(1240px, 100%); display: flex; align-items: center; justify-content: space-between; }
	h2 { margin: 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 38px; color: #ffcc00; -webkit-text-stroke: 2.5px #111; paint-order: stroke fill; text-shadow: 4px 4px 0 #111; transform: rotate(-1deg); }
	.skip { font-family: 'Luckiest Guy'; font-size: 22px; padding: 6px 18px 2px; background: #fff; border: 3px solid #111; border-radius: 12px; box-shadow: 3px 3px 0 #111; cursor: pointer; }
	.strip { flex: 1; min-height: 0; width: min(1240px, 100%); display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 22px; }
	.panel { position: relative; overflow: hidden; border-radius: 6px; background: #fff; transform: rotate(var(--tilt)); opacity: .25; container-type: size; }
	.panel::after { content: ''; position: absolute; inset: 0; border: 5px solid #111; border-radius: inherit; pointer-events: none; z-index: 9; }
	.panel { box-shadow: 7px 8px 0 #111; }
	.panel.on { opacity: 1; background: radial-gradient(circle at 50% 60%, #fff 0 18%, transparent 19%), repeating-conic-gradient(from 0deg at 50% 60%, var(--bg) 0 10deg, color-mix(in srgb, var(--bg) 70%, #fff) 10deg 20deg); animation: slam .45s cubic-bezier(.3, 1.5, .5, 1); }
	/* characters are sized from the panel's height (--h %), shrunk by --k on small screens, and never run off the right edge */
	.actor { --k: 1; height: calc(var(--h) * var(--k) * 1cqh); left: min(calc(var(--x) * 1cqw), calc(100cqw - var(--h) * var(--k) * .96cqh)); }
	.actor { position: absolute; bottom: 0; aspect-ratio: 1 / 1.05; animation: popin .5s cubic-bezier(.3, 1.6, .5, 1) .1s backwards; }
	.actor :global(svg) { display: block; width: 100%; height: 100%; overflow: visible; }
	.actor.flip { transform: scaleX(-1); }
	.actor.ko :global(svg) { rotate: -80deg; translate: 0 14%; filter: grayscale(.4); }
	.me { width: 100%; height: 100%; }
	.caption { position: absolute; top: 0; left: 0; z-index: 6; max-width: 70%; font-family: 'Permanent Marker'; font-size: 19px; line-height: 1.15; background: #ffcc00; border: 4px solid #111; border-width: 0 4px 4px 0; padding: 6px 14px; }
	.bubble { position: absolute; z-index: 7; font-size: 22px; line-height: 1.12; background: #fff; border: 4px solid #111; border-radius: 22px; padding: 8px 14px; box-shadow: 3px 3px 0 #111; animation: pop .35s cubic-bezier(.3, 1.6, .5, 1) backwards; }
	.bubble.shout { font-family: 'Luckiest Guy'; font-size: 22px; border-radius: 10px; background: #fffbe0; }
	.bubble::after { content: ''; position: absolute; bottom: -18px; border: 9px solid transparent; border-top: 12px solid #111; }
	.t-l::after { left: 22px; } .t-r::after { right: 22px; } .t-n::after { left: 50%; margin-left: -9px; }
	.sfx { position: absolute; z-index: 8; font-family: 'Luckiest Guy'; font-size: 54px; color: var(--c); -webkit-text-stroke: 3px #111; paint-order: stroke fill; text-shadow: 5px 5px 0 #111; rotate: -10deg; white-space: nowrap; animation: zoom .5s cubic-bezier(.3, 1.8, .5, 1) .7s backwards; }
	.bottom { height: 56px; display: grid; place-items: center; }
	.hint { font-size: 20px; opacity: .6; }
	.go { font-family: 'Luckiest Guy'; font-size: 34px; color: #fff; background: #ff3b3b; border: 4px solid #111; border-radius: 16px; padding: 6px 30px 2px; box-shadow: 5px 6px 0 #111; cursor: pointer; animation: pop .4s cubic-bezier(.3, 1.6, .5, 1), throb 1.4s ease-in-out .4s infinite; }
	/* tablets (landscape): still 2×2, smaller lettering */
	@media (max-width: 1100px) {
		.intro { padding: 14px 20px 16px; }
		h2 { font-size: 30px; }
		.bubble, .bubble.shout { font-size: 18px; padding: 6px 12px; }
		.caption { font-size: 16px; }
		.sfx { font-size: 42px; }
	}
	/* portrait tablets and phones: one scrolling column of panels, the button stuck to the bottom */
	@media (max-width: 820px) {
		.intro { display: block; overflow-y: auto; padding: 12px 14px 0; }
		.top { flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
		.strip { display: flex; flex-direction: column; gap: 22px; }
		.panel { aspect-ratio: 16 / 10; flex-shrink: 0; }
		.actor { --k: .85; }
		.bottom { position: sticky; bottom: 0; height: auto; padding: 14px 0 18px; margin-top: 8px; background: linear-gradient(transparent, #fff3d1 35%); }
	}
	@media (max-width: 700px) {
		h2 { font-size: 24px; -webkit-text-stroke: 2px #111; text-shadow: 3px 3px 0 #111; }
		.skip { font-size: 18px; padding: 4px 12px 1px; }
		.panel { aspect-ratio: 4 / 3; }
		.actor { --k: .78; }
		.bubble, .bubble.shout { font-size: 15px; line-height: 1.1; padding: 5px 9px; border-width: 3px; border-radius: 14px; }
		.bubble::after { bottom: -14px; border-width: 7px; border-top-width: 9px; }
		.t-l::after { left: 14px; } .t-r::after { right: 14px; }
		.caption { font-size: 13px; padding: 4px 8px; max-width: 88%; border-width: 0 3px 3px 0; }
		.sfx { font-size: 32px; -webkit-text-stroke: 2px #111; text-shadow: 3px 3px 0 #111; }
		.go { font-size: 24px; padding: 5px 18px 1px; }
		.hint { font-size: 17px; }
	}
	@keyframes fade { from { opacity: 0; } }
	@keyframes slam { from { transform: rotate(var(--tilt)) scale(.6); opacity: 0; } }
	@keyframes popin { from { translate: 0 60%; opacity: 0; } }
	@keyframes pop { from { scale: .3; opacity: 0; } }
	@keyframes zoom { from { scale: .1; rotate: -40deg; opacity: 0; } }
	@keyframes throb { 50% { scale: 1.06; } }
</style>
