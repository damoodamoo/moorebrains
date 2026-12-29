<script lang="ts">
	// "Who's playing?": tap someone on this device, sign in as someone who's played before, or join.
	// The landing page, so it gets the full comic treatment: Captain Kitty-Cat, heckling villains,
	// a starburst behind every player and a POW! when you pick one.
	import { onMount } from 'svelte';
	import { goto, invalidateAll, preloadData } from '$app/navigation';
	import IntroComic from '#lib/components/IntroComic.svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import PicturePad from '#lib/components/PicturePad.svelte';
	import CatHero from '#lib/components/CatHero.svelte';
	import { VILLAINS } from '#lib/sats/villains.ts';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	let mode = $state<'pick' | 'login'>('pick');
	let name = $state(''), pin = $state<number[]>([]), msg = $state(''), busy = $state(false);
	let views = $state<(AvatarView | undefined)[]>([]);
	let chosen = $state<string | null>(null);
	// Year 6: the intro comic plays while the hub loads behind it
	let intro = $state<(typeof data.players)[number] | null>(null);
	const home = () => goto('/', { invalidateAll: true });

	// the title, letter by letter, grouped into words so it only wraps between words on phones
	const WORDS = (() => { let n = 0; return "WHO'S PLAYING?".split(' ').map((w) => w.split('').map((l) => ({ l, i: n++ }))); })();
	const INK = ['#ff3b3b', '#2b6fff', '#ffcc00', '#22c55e', '#ff7ac8', '#ff8a00', '#8b5cf6', '#00c2d1', '#ff3b3b', '#2b6fff', '#ffcc00', '#22c55e', '#ff7ac8', '#ff8a00'];
	// svelte-ignore state_referenced_locally
	const hecklers = data.hecklers.map((id) => VILLAINS[id]);
	const HECKLES = ['Pick ME! Oh wait… I’m the baddie.', 'Bet you can’t beat me today!', 'Mwa-ha-ha! Who dares?', 'I’m not scared of you. (I’m a bit scared.)', 'Ooh, a new challenger!', 'Go on then, press PLAY. I dare you.'];
	const heckle = (k: number) => HECKLES[(data.hecklers[k].length * 7 + k * 3 + data.players.length) % HECKLES.length];

	onMount(() => music.play('maze'));

	async function pick(id: string, i: number) {
		if (chosen) return;
		chosen = id;
		music.whoosh(); views[i]?.play('cheer');
		await post('/api/who', { action: 'switch', id });
		const p = data.players[i];
		if (p.year === 6) { preloadData('/').catch(() => {}); setTimeout(() => (intro = p), 650); }
		else setTimeout(home, 650);
	}
	async function login() {
		busy = true; msg = '';
		const r = await post<{ ok: boolean; reason?: string }>('/api/who', { action: 'login', name, pin });
		busy = false;
		if (r.ok) { music.crystal(); await goto('/', { invalidateAll: true }); }
		else { music.wrong(); msg = r.reason ?? 'Try again'; pin = []; }
	}
	async function leave(id: string) {
		await post('/api/who', { action: 'leave', id });
		await invalidateAll();
	}
</script>

<svelte:head><title>Who's playing? · SATs Cats</title></svelte:head>

<main class="comic">
	<!-- doodles and sound effects in the margins -->
	<div class="doodles" aria-hidden="true">
		<svg class="d d1" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ffcc00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d2" viewBox="0 0 100 100"><path d="M10 60 C 20 20, 40 90, 55 45 S 85 20, 92 60" fill="none" stroke="#2b6fff" stroke-width="7" stroke-linecap="round" /></svg>
		<svg class="d d3" viewBox="0 0 100 100"><path d="M58 4 L22 56 L48 56 L36 96 L80 38 L52 38 Z" fill="#ff8a00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d5" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ff7ac8" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d6" viewBox="0 0 100 60"><path d="M5 30 Q 20 5 35 30 T 65 30 T 95 30" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round" /></svg>
		<div class="burst b1"><svg viewBox="0 0 100 100"><path d="M50 2 L60 30 L92 18 L72 44 L98 58 L66 64 L74 96 L50 74 L26 96 L34 64 L2 58 L28 44 L8 18 L40 30Z" fill="#ff3b3b" stroke="#111" stroke-width="4" stroke-linejoin="round" /></svg><b>POW!</b></div>
		<div class="burst b2"><svg viewBox="0 0 100 100"><path d="M50 2 L60 30 L92 18 L72 44 L98 58 L66 64 L74 96 L50 74 L26 96 L34 64 L2 58 L28 44 L8 18 L40 30Z" fill="#2b6fff" stroke="#111" stroke-width="4" stroke-linejoin="round" /></svg><b>ZAP!</b></div>
		<span class="sfx s1">MEOW!</span><span class="sfx s2">KA-BOOM!</span>
	</div>

	<!-- villains peeking up from the bottom corners -->
	{#each hecklers as v, k}
		<div class="heckler h{k}" aria-hidden="true">
			<div class="hb">{heckle(k)}</div>
			<div class="hv">{@html v.svg}</div>
		</div>
	{/each}

	<header>
		<div class="mascot"><CatHero /></div>
		<h1 aria-label="Who's playing?">
			{#each WORDS as w}<span class="word">{#each w as { l, i }}<span style="--c:{INK[i]};--r:{((i * 37) % 11) - 5}deg;--y:{((i * 53) % 7) - 3}px;--d:{i * 0.08}s">{l}</span>{/each}</span>{/each}
		</h1>
		<div class="tag">Tap your player to start. <b>Paws at the ready!</b></div>
	</header>

	{#if mode === 'pick'}
		{#if data.players.length}
			<div class="kids">
				{#each data.players as p, i}
					<div class="kid panel" class:chosen={chosen === p.id} class:faded={chosen && chosen !== p.id} style="--c:{p.colour};--t:{i % 2 ? 2.4 : -2.4}deg;--k:{i}">
						<span class="cap">Player {i + 1}</span>
						<button class="hit" onclick={() => pick(p.id, i)} onpointerenter={() => views[i]?.play('wave')} aria-label="Play as {p.name}">
							<span class="star" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 4 L58 30 L84 16 L72 42 L98 50 L72 58 L84 84 L58 70 L50 96 L42 70 L16 84 L28 58 L2 50 L28 42 L16 16 L42 30Z" /></svg></span>
							<span class="av">
								{#if i < 4}<AvatarView bind:this={views[i]} look={p.look} rim={p.colour} zoom={1.15} focus={0.72} />{:else if p.thumb}<img src={p.thumb} alt="" />{/if}
							</span>
							<span class="nm">{p.name}</span>
							<span class="pts">⭐ {p.points} <small>points</small></span>
							<span class="go">PLAY! ➜</span>
						</button>
						{#if p.id === data.current}<span class="now">playing now</span>{/if}
						<button class="x" onclick={() => leave(p.id)} title="Take {p.name} off this computer">✕</button>
						{#if chosen === p.id}<div class="pow" aria-hidden="true">LET'S GO!</div>{/if}
					</div>
				{/each}
			</div>
		{:else}
			<p class="c-bubble hello">Hello! Is this your first time? Join in, or sign in if you've played on another computer.</p>
		{/if}
		<div class="actions">
			<a class="c-btn" href="/join" style="--bg:var(--green)">🌟 I'm new!</a>
			<button class="c-btn" style="--bg:var(--blue)" onclick={() => { mode = 'login'; name = ''; pin = []; msg = ''; }}>🔑 I've played before</button>
		</div>
	{:else}
		<form class="login c-panel" onsubmit={(e) => { e.preventDefault(); login(); }}>
			<span class="cap">Top secret!</span>
			<label>Your name <input bind:value={name} autocomplete="off" maxlength="14" required /></label>
			<p>Your secret code:</p>
			<PicturePad pics={data.pics} bind:value={pin} hidden />
			{#if msg}<p class="msg c-bubble">{msg}</p>{/if}
			<div class="row">
				<button type="button" class="c-btn small ghost" onclick={() => (mode = 'pick')}>← Back</button>
				<button class="c-btn" style="--bg:var(--green)" disabled={busy || !name || pin.length < 4}>Let me in!</button>
			</div>
		</form>
	{/if}
</main>

{#if intro}<IntroComic name={intro.name} look={intro.look} colour={intro.colour} ondone={home} />{/if}

<style>
	main {
		height: 100vh; overflow: hidden auto; position: relative; display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 26px 20px 40px;
		font-family: 'Gochi Hand', 'Comic Neue', cursive; color: #111;
		background:
			linear-gradient(90deg, transparent var(--margin-x), #ff6b6b66 var(--margin-x), #ff6b6b66 calc(var(--margin-x) + 3px), transparent calc(var(--margin-x) + 3px)),
			repeating-linear-gradient(180deg, transparent 0 33px, #7aa7ff40 33px 35px),
			radial-gradient(ellipse at 50% 40%, #fffdf3, #fff3d1);
	}
	main > * { flex-shrink: 0; }

	.doodles { position: absolute; inset: 0; pointer-events: none; }
	.d { position: absolute; width: 64px; filter: url(#wobble2); animation: bob 4s ease-in-out infinite; }
	.d1 { left: 8%; top: 8%; } .d2 { right: 7%; top: 30%; width: 110px; animation-delay: -1s; }
	.d3 { left: 12%; top: 46%; width: 54px; animation-delay: -2s; } .d5 { right: 16%; top: 6%; width: 44px; animation-delay: -3s; }
	.d6 { left: 18%; top: 26%; width: 90px; animation-delay: -1.5s; }
	.burst { position: absolute; width: 130px; height: 130px; display: grid; place-items: center; animation: throb 2.4s ease-in-out infinite; }
	.burst svg { position: absolute; inset: 0; }
	.burst b { position: relative; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 26px; color: #fff; -webkit-text-stroke: 1.5px #111; paint-order: stroke fill; }
	.b1 { left: 9%; bottom: 4%; rotate: -12deg; } .b2 { right: 8%; bottom: 5%; rotate: 10deg; animation-delay: -1.2s; }
	.sfx { position: absolute; font-family: 'Luckiest Guy'; font-size: 36px; color: #fff; -webkit-text-stroke: 2px #111; paint-order: stroke fill; text-shadow: 4px 4px 0 #111; }
	.s1 { left: 4%; top: 30%; rotate: -14deg; color: #22c55e; } .s2 { right: 4%; top: 14%; rotate: 12deg; color: #ffcc00; }

	.heckler { position: absolute; width: 140px; z-index: 1; pointer-events: none; }
	.h0 { left: -34px; top: 64%; rotate: 28deg; animation: peekl 5s ease-in-out infinite; }
	.h1 { right: -34px; top: 38%; rotate: -28deg; animation: peekr 5s ease-in-out -2.5s infinite; }
	.hv :global(svg) { display: block; width: 100%; overflow: visible; }
	.hb { position: absolute; bottom: 96%; width: 190px; font-size: 19px; line-height: 1.1; background: #fff; border: 3px solid #111; border-radius: 18px; padding: 6px 12px; box-shadow: 3px 3px 0 #111; }
	.h0 .hb { left: 40%; rotate: -30deg; } .h1 .hb { right: 40%; rotate: 30deg; }

	header { position: relative; display: flex; flex-direction: column; align-items: center; z-index: 3; }
	.mascot { position: absolute; left: -250px; top: -22px; width: 230px; animation: jiggle 1.6s ease-in-out infinite; transform-origin: 50% 90%; }
	h1 { margin: 0; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 96px; line-height: 1.05; display: flex; }
	h1 span { display: inline-block; color: var(--c); transform: rotate(var(--r)) translateY(var(--y)); -webkit-text-stroke: 5px #111; paint-order: stroke fill; text-shadow: 6px 7px 0 #111; animation: boing 2.2s ease-in-out infinite; animation-delay: var(--d); }
	h1 { flex-wrap: wrap; justify-content: center; column-gap: .3em; }
	h1 .word { display: inline-flex; }
	.tag { margin-top: 4px; font-size: 26px; background: #fff; border: 4px solid #111; border-radius: 40px 34px 44px 30px; padding: 2px 24px; box-shadow: 5px 5px 0 #111; transform: rotate(-1.5deg); }
	.tag b { color: #ff3b3b; font-weight: 400; }

	.kids { position: relative; z-index: 2; display: flex; gap: 40px; flex-wrap: wrap; justify-content: center; margin-top: 14px; }
	.panel { position: relative; }
	.panel::before { content: ''; position: absolute; inset: 0; border: 5px solid #111; border-radius: 14px 10px 16px 12px; box-shadow: 8px 9px 0 #111; filter: url(#wobble); pointer-events: none; }
	.kid { width: 250px; border-radius: 14px; transform: rotate(var(--t)); background: color-mix(in srgb, var(--c) 22%, #fff); transition: transform .25s, opacity .3s; animation: dealt .5s cubic-bezier(.3, 1.5, .5, 1) backwards; animation-delay: calc(var(--k) * .12s); }
	.kid:hover { transform: rotate(0) scale(1.05); }
	.kid.chosen { transform: rotate(0) scale(1.12); z-index: 3; }
	.kid.faded { opacity: .35; transform: rotate(var(--t)) scale(.92); }
	.cap { position: absolute; top: -18px; left: 18px; z-index: 4; font-family: 'Permanent Marker'; font-size: 18px; background: #ffcc00; border: 3px solid #111; padding: 0 12px; transform: rotate(-4deg); }
	.hit { position: relative; display: flex; flex-direction: column; align-items: center; width: 100%; padding: 14px 12px 16px; background: none; border: 0; cursor: pointer; font: inherit; color: #111; }
	.star { position: absolute; top: 8px; left: 50%; width: 240px; margin-left: -120px; opacity: .9; animation: spin 14s linear infinite; pointer-events: none; }
	.star svg { display: block; fill: color-mix(in srgb, var(--c) 45%, #fff); stroke: #111; stroke-width: 2; }
	.av { position: relative; display: block; width: 100%; height: 230px; }
	.av img { width: 100%; height: 100%; object-fit: contain; }
	.nm { font-family: 'Luckiest Guy'; font-size: 44px; line-height: 1; color: var(--c); -webkit-text-stroke: 2.5px #111; paint-order: stroke fill; text-shadow: 4px 4px 0 #111; }
	.pts { margin-top: 6px; font-family: 'Luckiest Guy'; font-size: 22px; background: #ffcc00; border: 3px solid #111; border-radius: 99px; padding: 2px 14px 0; box-shadow: 3px 3px 0 #111; transform: rotate(-2deg); }
	.pts small { font-family: 'Gochi Hand'; font-size: 16px; }
	.go { margin-top: 12px; font-family: 'Luckiest Guy'; font-size: 28px; color: #fff; background: #ff3b3b; border: 4px solid #111; border-radius: 14px; padding: 4px 22px 0; box-shadow: 4px 5px 0 #111; transform: rotate(-1deg); opacity: 0; translate: 0 6px; transition: opacity .2s, translate .2s; }
	.kid:hover .go, .hit:focus-visible .go, .kid.chosen .go { opacity: 1; translate: 0 0; }
	.now { position: absolute; bottom: -16px; right: 16px; z-index: 4; font-family: 'Permanent Marker'; font-size: 15px; background: #b8f5c8; border: 3px solid #111; padding: 0 10px; transform: rotate(5deg); }
	.x { position: absolute; top: 10px; right: 10px; z-index: 4; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #111; background: #fff; cursor: pointer; opacity: .35; }
	.x:hover { opacity: 1; }
	.pow { position: absolute; top: 2%; left: 50%; z-index: 5; translate: -50% 0; white-space: nowrap; font-family: 'Luckiest Guy'; font-size: 48px; color: #ffcc00; -webkit-text-stroke: 3px #111; paint-order: stroke fill; text-shadow: 5px 5px 0 #111; animation: zoom .5s cubic-bezier(.3, 1.8, .5, 1); pointer-events: none; }

	.hello { font-size: 26px; max-width: 640px; text-align: center; z-index: 2; }
	.actions { position: relative; z-index: 2; display: flex; gap: 22px; margin-top: 6px; }
	.actions .c-btn { font-size: 30px; }
	.actions .c-btn:first-child { transform: rotate(-2deg); } .actions .c-btn:last-child { transform: rotate(1.5deg); }
	.login { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 30px 30px 26px; font-size: 26px; transform: rotate(.6deg); }
	.login label { display: flex; flex-direction: column; align-items: center; gap: 6px; }
	.login input { font-family: 'Luckiest Guy'; font-size: 30px; padding: 6px 12px 2px; border: 4px solid #111; border-radius: 12px; text-align: center; width: 300px; }
	.login p { margin: 4px 0 0; }
	.msg { font-size: 21px; }
	.row { display: flex; gap: 14px; align-items: center; margin-top: 6px; }

	@keyframes boing { 0%, 100% { translate: 0 0; } 50% { translate: 0 -8px; } }
	@keyframes jiggle { 0%, 100% { rotate: -6deg; } 50% { rotate: 6deg; } }
	@keyframes bob { 0%, 100% { translate: 0 0; rotate: -4deg; } 50% { translate: 0 -10px; rotate: 4deg; } }
	@keyframes throb { 50% { scale: 1.08; } }
	@keyframes spin { to { rotate: 360deg; } }
	@keyframes peekl { 0%, 100% { translate: -80px 0; } 12%, 88% { translate: 0 0; } }
	@keyframes peekr { 0%, 100% { translate: 80px 0; } 12%, 88% { translate: 0 0; } }
	@keyframes dealt { from { opacity: 0; transform: translateY(80px) rotate(-14deg) scale(.7); } }
	@keyframes zoom { from { scale: .2; rotate: -20deg; } }
	/* touch screens: no hover, so always show the PLAY! button */
	@media (hover: none) { .go { opacity: 1; translate: 0 0; } }
	/* tablets: the mascot sits above the title; villains stay small, low and clear of the buttons */
	@media (max-width: 1100px) {
		main { padding: 18px 20px 90px; }
		.mascot { position: static; width: 130px; margin-bottom: -6px; }
		h1 { font-size: clamp(48px, 8.5vw, 96px); }
		.heckler { width: 96px; }
		.hb { display: none; }
		.h0 { top: 78%; } .h1 { top: 44%; }
		.b1, .b2, .s1, .s2, .d3 { display: none; }
	}
	/* phones: one tidy column, two cards side by side, no villains */
	@media (max-width: 700px) {
		main { padding: 12px 12px 90px; gap: 14px; }
		.heckler, .doodles { display: none; }
		.mascot { width: 104px; margin-bottom: 2px; }
		header { gap: 2px; }
		h1 { font-size: clamp(38px, 12vw, 60px); }
		h1 span { -webkit-text-stroke: 3.5px #111; text-shadow: 4px 5px 0 #111; }
		.tag { font-size: 19px; padding: 2px 14px; }
		.kids { gap: 18px 14px; margin-top: 10px; }
		.kid { width: min(168px, 44vw); }
		.hit { padding: 12px 6px 12px; }
		.av { height: 150px; }
		.star { width: 150px; margin-left: -75px; }
		.nm { font-size: 28px; -webkit-text-stroke: 2px #111; text-shadow: 3px 3px 0 #111; }
		.pts { font-size: 16px; } .pts small { font-size: 13px; }
		.go { font-size: 20px; padding: 3px 14px 0; margin-top: 8px; }
		.cap { font-size: 14px; top: -15px; left: 10px; }
		.now { font-size: 12px; }
		.pow { font-size: 34px; }
		.actions { flex-direction: column; align-items: stretch; width: min(340px, 100%); gap: 14px; }
		.actions .c-btn { font-size: 26px; text-align: center; }
		.login { padding: 24px 14px 20px; font-size: 22px; width: 100%; }
		.login input { width: min(300px, 78vw); font-size: 26px; }
	}
	@media (max-height: 820px) {
		h1 { font-size: 78px; } .mascot { width: 185px; left: -200px; top: -16px; }
		.av { height: 190px; } .star { width: 200px; margin-left: -100px; }
		.heckler { width: 120px; }
	}
</style>
