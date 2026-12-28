<script lang="ts">
	// Moorebrains: the hub. A hand-drawn comic-book front page where the girls pick a game.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { GAMES } from '#lib/games/registry.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	const LETTERS = 'MOOREBRAINS'.split('');
	const INK = ['#ff3b3b', '#2b6fff', '#ffcc00', '#22c55e', '#ff7ac8', '#ff8a00', '#8b5cf6', '#00c2d1', '#ff3b3b', '#2b6fff', '#ffcc00'];
	let view = $state<AvatarView>();
	const p = $derived(data.me);

	onMount(() => music.play('maze'));

	function play(href: string) { music.whoosh(); view?.play('cheer'); setTimeout(() => goto(href), 450); }
	const greet = (id: string) => ({ pip: 'Brain power: MAX!', elodie: 'Let’s goooo!' } as Record<string, string>)[id] ?? ['Ready!', 'Let’s do this!', 'Brains ON!'][id.length % 3];
</script>


<main>
	<!-- doodles in the margins -->
	<div class="doodles" aria-hidden="true">
		<svg class="d d1" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ffcc00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d2" viewBox="0 0 100 100"><path d="M10 60 C 20 20, 40 90, 55 45 S 85 20, 92 60" fill="none" stroke="#2b6fff" stroke-width="7" stroke-linecap="round" /></svg>
		<svg class="d d3" viewBox="0 0 100 100"><path d="M58 4 L22 56 L48 56 L36 96 L80 38 L52 38 Z" fill="#ff8a00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d4" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#ff3b3b" stroke-width="6" stroke-dasharray="14 9" /><circle cx="50" cy="50" r="10" fill="#ff3b3b" /></svg>
		<svg class="d d5" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ff7ac8" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d6" viewBox="0 0 100 60"><path d="M5 30 Q 20 5 35 30 T 65 30 T 95 30" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round" /></svg>
		<span class="sfx s1">ZING!</span><span class="sfx s2">KA-BLAM!</span><span class="sfx s3">WHOOSH!</span>
	</div>

	<header>
		<!-- the mascot: a very excited brain -->
		<svg class="brain" viewBox="0 0 200 170" aria-hidden="true">
			<g stroke="#111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
				<path d="M40 120 C 5 115, 5 70, 30 60 C 20 25, 65 10, 85 30 C 100 5, 150 10, 150 40 C 190 40, 200 90, 170 105 C 180 140, 130 155, 115 135 C 95 160, 50 150, 40 120 Z" fill="#ff9fcf" />
				<path d="M60 60 C 70 70, 60 85, 75 92 M110 40 C 100 55, 120 62, 108 78 M140 70 C 128 80, 150 92, 138 105 M70 115 C 85 108, 95 120, 105 112" fill="none" stroke-width="5" />
			</g>
			<g class="eyes"><circle cx="78" cy="78" r="17" fill="#fff" stroke="#111" stroke-width="5" /><circle cx="124" cy="74" r="20" fill="#fff" stroke="#111" stroke-width="5" /><circle class="p" cx="82" cy="80" r="7" /><circle class="p" cx="129" cy="77" r="8" /></g>
			<path d="M85 112 Q 105 132 128 108" fill="#c2185b" stroke="#111" stroke-width="5" stroke-linecap="round" />
			<path d="M12 40 L26 52 M8 70 L24 72 M182 30 L170 46 M192 64 L176 70" stroke="#111" stroke-width="5" stroke-linecap="round" />
		</svg>
		<h1 aria-label="Moorebrains">
			{#each LETTERS as l, i}<span style="--c:{INK[i]};--r:{((i * 37) % 11) - 5}deg;--y:{((i * 53) % 7) - 3}px;--d:{i * 0.09}s">{l}</span>{/each}
		</h1>
		<div class="tag">Brain-busting games for <b>super-smart kids</b>!</div>
	</header>

	<section class="row">
		<div class="panel kid" style="--c:{p.colour};order:0">
			<div class="bubble">{greet(p.id)}</div>
			<a class="av" href="/avatar?player={p.id}" title="Change my look" onpointerenter={() => view?.play('wave')}>
				<AvatarView bind:this={view} look={p.look} rim={p.colour} zoom={1.05} />
			</a>
			<div class="nm">{p.name}</div>
			<div class="pts" title="Points from every game, to spend in the Style Studio">⭐ {p.wallet.balance} <small>points</small></div>
			<a class="studio" href="/avatar?player={p.id}">✨ Style Studio</a>
			<div class="switch">
				{#each data.others as o}<a href="/who?switch={o.id}" style="--c:{o.colour}" title="Switch to {o.name}">{o.name}</a>{/each}
				<a class="new" href="/who">+ Who's playing?</a>
			</div>
		</div>

		<div class="panel board" style="order:3">
			<div class="cap">The Board</div>
			<div class="when">this week</div>
			<ol>
				{#each data.board as b, i}
					<li class:me={b.id === p.id} class:fam={b.household === p.household && b.id !== p.id} style="--c:{b.colour}">
						<span class="rank">{i === 0 && b.week ? '👑' : i + 1}</span>
						{#if b.thumb}<img src={b.thumb} alt="" />{:else}<span class="dot">{b.name[0]}</span>{/if}
						<span class="bn">{b.name}</span>
						<b>{b.week}</b>
					</li>
				{/each}
			</ol>
		</div>

		<div class="games" style="order:1">
			{#each GAMES as g, i}
				<div class="panel game g-{g.id}" class:soon={!g.ready} style="--gc:{g.colour};--gi:{g.ink};--tilt:{i ? 1.4 : -1.2}deg">
					<div class="cap">Chapter {i + 1}</div>
					{#if g.id === 'maze'}
						<svg class="art" viewBox="0 0 220 120" aria-hidden="true">
							<rect x="6" y="6" width="208" height="108" rx="10" fill="#0d1a3a" stroke="#111" stroke-width="5" />
							<path d="M30 25 H110 V55 H70 V85 H150 M140 25 V45 H190 M40 100 V60 M180 70 V100 H110" fill="none" stroke="#7ef9ff" stroke-width="7" stroke-linecap="round" />
							<g transform="translate(160 42)"><path d="M0 -26 L16 -6 L0 26 L-16 -6 Z" fill="#7ef9ff" stroke="#111" stroke-width="4" /><path d="M-16 -6 H16 M0 -26 V26" stroke="#fff" stroke-width="2" opacity=".7" /></g>
							<circle cx="34" cy="96" r="9" fill="#ffcc00" stroke="#111" stroke-width="3" />
						</svg>
						<div class="meta">
							{#if data.maze.playing}<span>🏃 {data.maze.rooms}/{data.maze.target} rooms · 💎 {data.maze.crystals}</span>{/if}
							{#if data.maze.best}<span>🏆 Dome best {data.maze.best}</span>{/if}
						</div>
					{:else}
						<svg class="art" viewBox="0 0 220 120" aria-hidden="true">
							<rect x="6" y="6" width="208" height="108" rx="10" fill="#fff3c4" stroke="#111" stroke-width="5" />
							<path d="M20 40 H70 M14 60 H64 M22 80 H72" stroke="#ff7a3a" stroke-width="6" stroke-linecap="round" />
							<g transform="translate(118 62)"><circle r="34" fill="#fff" stroke="#111" stroke-width="5" /><path d="M0 0 L0 -22 M0 0 L16 8" stroke="#111" stroke-width="5" stroke-linecap="round" /><rect x="-7" y="-46" width="14" height="10" rx="3" fill="#111" /></g>
							<text x="176" y="72" font-family="Luckiest Guy" font-size="40" fill="#22c55e" stroke="#111" stroke-width="2">A+</text>
							<path d="M160 100 L205 30" stroke="#ffcc00" stroke-width="10" stroke-linecap="round" /><path d="M160 100 L205 30" stroke="#111" stroke-width="2" />
						</svg>
						<div class="meta"><span>⏱️ Maths · Reading · Grammar</span></div>
					{/if}
					<h2>{g.name}</h2>
					<p>{g.tagline}</p>
					{#if g.ready}
						<button class="go" onclick={() => play(g.href)}>PLAY! <span>➜</span></button>
					{:else}
						<div class="sticker">COMING<br />SOON!</div>
						<button class="go" disabled>Get ready…</button>
					{/if}
					{#if g.for}<div class="for">for {g.for}</div>{/if}
				</div>
			{/each}
		</div>
	</section>

	<footer>
		<a href="/comics">🎞️ My comics</a>
		<a class="grown" href="/grownups/progress">Grown-ups: progress report →</a>
	</footer>
</main>

<style>
	main {
		height: 100vh; overflow: hidden; position: relative; color: #111;
		font-family: 'Gochi Hand', 'Comic Neue', cursive;
		/* notebook paper */
		background:
			linear-gradient(90deg, transparent 78px, #ff6b6b66 78px, #ff6b6b66 81px, transparent 81px),
			repeating-linear-gradient(180deg, transparent 0 33px, #7aa7ff40 33px 35px),
			radial-gradient(ellipse at 50% 40%, #fffdf3, #fff3d1);
		display: flex; flex-direction: column; align-items: center;
	}
	.doodles { position: absolute; inset: 0; pointer-events: none; }
	.d { position: absolute; width: 70px; filter: url(#wobble2); animation: bob 4s ease-in-out infinite; }
	.d1 { left: 5%; top: 6%; width: 64px; } .d2 { right: 6%; top: 22%; width: 110px; animation-delay: -1s; }
	.d3 { left: 9%; bottom: 14%; width: 58px; animation-delay: -2s; } .d4 { left: 4%; bottom: 4%; animation-delay: -.5s; }
	.d5 { right: 18%; top: 4%; width: 44px; animation-delay: -3s; } .d6 { left: 16%; top: 30%; width: 90px; animation-delay: -1.5s; }
	.sfx { position: absolute; font-family: 'Luckiest Guy'; font-size: 34px; color: #fff; -webkit-text-stroke: 2px #111; text-shadow: 4px 4px 0 #111; transform: rotate(var(--r, -12deg)); }
	.s1 { left: 2.5%; top: 26%; --r: -14deg; color: #22c55e; } .s2 { right: 2%; top: 13%; --r: 10deg; color: #ff3b3b; } .s3 { right: 6%; bottom: 3%; --r: -6deg; color: #2b6fff; font-size: 28px; }

	header { position: relative; display: flex; flex-direction: column; align-items: center; margin-top: 34px; z-index: 1; }
	.brain { position: absolute; left: -190px; top: -4px; width: 170px; animation: jiggle 1.6s ease-in-out infinite; }
	.brain .p { fill: #111; animation: look 5s ease-in-out infinite; }
	h1 { margin: 0; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 124px; line-height: 1.05; letter-spacing: 2px; display: flex; }
	h1 span {
		display: inline-block; color: var(--c); transform: rotate(var(--r)) translateY(var(--y));
		-webkit-text-stroke: 5px #111; paint-order: stroke fill;
		text-shadow: 6px 7px 0 #111;
		animation: boing 2.2s ease-in-out infinite; animation-delay: var(--d);
	}
	.tag { margin-top: 2px; font-size: 30px; background: #fff; border: 4px solid #111; border-radius: 40px 34px 44px 30px; padding: 2px 26px; box-shadow: 5px 5px 0 #111; transform: rotate(-1.5deg); filter: url(#wobble2); }
	.tag b { color: #ff3b3b; }

	.row { flex: 1; width: min(1360px, 96vw); display: flex; align-items: center; justify-content: center; gap: 26px; z-index: 1; padding-bottom: 10px; }
	.panel { position: relative; background: #fff; }
	/* marker-drawn border on a separate layer, so the 3D avatars aren't distorted */
	.panel::before { content: ''; position: absolute; inset: 0; border: 5px solid #111; border-radius: 14px 10px 16px 12px; box-shadow: 7px 8px 0 #111; filter: url(#wobble); pointer-events: none; }

	.kid { width: 230px; padding: 14px 14px 16px; border-radius: 14px; text-align: center; transform: rotate(-2deg); background: color-mix(in srgb, var(--c) 18%, #fff); }
		.av { display: block; height: 250px; margin: -6px -6px 0; }
	.bubble { position: absolute; top: -34px; left: 50%; transform: translateX(-50%) rotate(-3deg); white-space: nowrap; font-size: 22px; background: #fff; border: 4px solid #111; border-radius: 22px; padding: 2px 14px; z-index: 2; }
	.bubble::after { content: ''; position: absolute; bottom: -14px; left: 40%; border: 8px solid transparent; border-top: 10px solid #111; }
	.nm { font-family: 'Luckiest Guy'; font-size: 40px; color: var(--c); -webkit-text-stroke: 2px #111; paint-order: stroke fill; text-shadow: 3px 3px 0 #111; line-height: 1; }
	.pts { display: inline-block; margin: 8px 0 10px; font-family: 'Luckiest Guy'; font-size: 26px; background: #ffcc00; border: 3px solid #111; border-radius: 99px; padding: 2px 14px 0; box-shadow: 3px 3px 0 #111; transform: rotate(-2deg); }
	.pts small { font-family: 'Gochi Hand'; font-size: 18px; }
	.studio { display: block; font-size: 22px; color: #fff; background: #8b5cf6; border: 3px solid #111; border-radius: 12px; padding: 4px 8px; text-decoration: none; box-shadow: 3px 3px 0 #111; }
	.studio:hover, .studio:focus-visible { transform: translateY(-2px); box-shadow: 5px 5px 0 #111; }

	.games { display: flex; gap: 30px; }
	.game { width: 360px; padding: 16px 18px 18px; border-radius: 14px; transform: rotate(var(--tilt)); background: color-mix(in srgb, var(--gc) 22%, #fff); text-align: center; transition: transform .15s; }
	.game:not(.soon):hover { transform: rotate(0deg) scale(1.03); }
	.cap { position: absolute; top: -18px; left: 18px; font-family: 'Permanent Marker'; font-size: 18px; background: #ffcc00; border: 3px solid #111; padding: 0 12px; transform: rotate(-4deg); z-index: 2; }
	.art { width: 100%; display: block; margin-top: 8px; }
	.meta { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; min-height: 30px; margin-top: 6px; font-size: 20px; }
	.meta span { background: #fff; border: 2px solid #111; border-radius: 99px; padding: 0 10px; }
	h2 { margin: 6px 0 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 40px; line-height: 1.05; color: var(--gc); -webkit-text-stroke: 2.5px #111; paint-order: stroke fill; text-shadow: 4px 4px 0 #111; }
	.game p { margin: 6px 0 12px; font-size: 22px; line-height: 1.15; }
	.go { font-family: 'Luckiest Guy'; font-size: 38px; padding: 6px 30px 2px; color: #fff; background: #ff3b3b; border: 4px solid #111; border-radius: 16px; box-shadow: 5px 6px 0 #111; cursor: pointer; transform: rotate(-1deg); }
	.go span { display: inline-block; animation: nudge 1s ease-in-out infinite; }
	.go:hover:not(:disabled) { transform: rotate(1deg) scale(1.06); }
	.go:active:not(:disabled) { transform: translate(4px, 5px); box-shadow: 1px 1px 0 #111; }
	.go:disabled { background: #bbb; cursor: default; font-size: 28px; }
	.soon .art, .soon h2, .soon p, .soon .meta { opacity: .75; }
	.sticker { position: absolute; top: 74px; right: -22px; font-family: 'Luckiest Guy'; font-size: 30px; line-height: .95; color: #fff; background: #ff3b3b; border: 4px solid #111; border-radius: 50%; width: 120px; height: 120px; display: grid; place-items: center; transform: rotate(14deg); box-shadow: 4px 4px 0 #111; animation: throb 1.8s ease-in-out infinite; z-index: 3; }
	.for { position: absolute; bottom: -16px; right: 20px; font-family: 'Permanent Marker'; font-size: 16px; background: #fff; border: 3px solid #111; padding: 0 10px; transform: rotate(3deg); }

	footer { display: flex; gap: 26px; align-items: center; margin-bottom: 16px; font-size: 22px; z-index: 1; }
	footer a { color: #111; }
	footer .grown { font-size: 17px; opacity: .65; }

	@keyframes boing { 0%, 100% { translate: 0 0; } 50% { translate: 0 -8px; } }
	@keyframes jiggle { 0%, 100% { rotate: -6deg; } 50% { rotate: 6deg; } }
	@keyframes look { 0%, 40%, 100% { translate: 0 0; } 50%, 80% { translate: -6px 2px; } }
	@keyframes bob { 0%, 100% { translate: 0 0; rotate: -4deg; } 50% { translate: 0 -10px; rotate: 4deg; } }
	@keyframes nudge { 50% { translate: 6px 0; } }
	@keyframes throb { 50% { scale: 1.08; } }
	.switch { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 10px; }
	.switch a { font-size: 17px; color: #111; text-decoration: none; background: #fff; border: 2px solid #111; border-radius: 99px; padding: 0 10px; box-shadow: 2px 2px 0 #111; }
	.switch a:not(.new) { background: color-mix(in srgb, var(--c) 30%, #fff); }
	.board { width: 260px; padding: 22px 14px 14px; transform: rotate(1.6deg); background: #fffbe8; align-self: stretch; max-height: 520px; display: flex; flex-direction: column; }
	.board .cap { position: absolute; top: -18px; left: 16px; font-family: 'Luckiest Guy'; font-size: 24px; background: #ff3b3b; color: #fff; border: 3px solid #111; padding: 2px 14px 0; transform: rotate(-4deg); z-index: 3; }
	.board .when { position: absolute; top: 8px; right: 14px; font-size: 16px; opacity: .6; }
	.board ol { list-style: none; margin: 8px 0 0; padding: 0; overflow: auto; display: flex; flex-direction: column; gap: 6px; }
	.board li { display: grid; grid-template-columns: 28px 40px 1fr auto; align-items: center; gap: 6px; font-size: 21px; padding: 3px 6px; border-radius: 10px; border: 2px solid transparent; }
	.board li.me { background: color-mix(in srgb, var(--c) 30%, #fff); border-color: #111; transform: rotate(-1deg); }
	.board li.fam { background: color-mix(in srgb, var(--c) 12%, #fff); }
	.board .rank { font-family: 'Luckiest Guy'; font-size: 20px; text-align: center; }
	.board img, .board .dot { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #111; object-fit: cover; object-position: 50% 12%; background: color-mix(in srgb, var(--c) 40%, #fff); }
	.board .dot { display: grid; place-items: center; font-family: 'Luckiest Guy'; font-size: 20px; }
	.board .bn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.board b { font-family: 'Luckiest Guy'; font-weight: 400; font-size: 20px; }
</style>
