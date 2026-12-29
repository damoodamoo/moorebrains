<script lang="ts">
	// SATs Cats: the hub. A hand-drawn comic-book front page. For Year 6 it's SATs Dash's front page
	// (the Spelling Maze is a corner icon); for everyone else it lists the games.
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { GAMES } from '#lib/games/registry.ts';
	import { music } from '#lib/audio/music.ts';
	import CatHero from '#lib/components/CatHero.svelte';
	import { VILLAINS } from '#lib/sats/villains.ts';
	import { post } from '#lib/api.ts';
	import { ICONS } from '#lib/icons.ts';

	let { data } = $props();
	const LETTERS = 'SATs CATS'.split('');
	const INK = ['#ff3b3b', '#2b6fff', '#ffcc00', '#22c55e', '#ff7ac8', '#ff8a00', '#8b5cf6', '#00c2d1', '#ff3b3b', '#2b6fff', '#ffcc00'];
	let view = $state<AvatarView>();
	const p = $derived(data.me);
	// The Board fits without scrolling: the top 8, plus you if you're further down
	// (shorter when the Most Wanted wall shares the column)
	const boardRows = $derived.by(() => {
		const n = data.wanted ? 5 : 8;
		const all = data.board.map((b, i) => ({ b, i }));
		const top = all.slice(0, n), mine = all.find((x) => x.b.id === p.id);
		return mine && !top.includes(mine) ? [...all.slice(0, n - 1), mine] : top;
	});
	// the Most Wanted wall: tap a poster for the villain's case file
	let suspect = $state<string | null>(null);
	const caught = $derived(data.wanted?.filter((w) => w.caught).length ?? 0);
	const file = $derived(suspect ? { v: VILLAINS[suspect], w: data.wanted!.find((w) => w.id === suspect)! } : null);

	// full screen (handy on a tablet); hidden where the browser can't do it (iPhone Safari)
	let canFull = $state(false), full = $state(false);
	onMount(() => {
		music.play('maze');
		canFull = !!document.fullscreenEnabled;
		const sync = () => (full = !!document.fullscreenElement);
		sync(); document.addEventListener('fullscreenchange', sync);
		return () => document.removeEventListener('fullscreenchange', sync);
	});
	function toggleFull() {
		if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
		else document.documentElement.requestFullscreen().catch(() => {});
	}

	// start a SATs Dash run straight from the hub
	let busy = $state(false);
	async function start(mode: string, extra: Record<string, unknown> = {}) {
		if (busy) return;
		busy = true; music.whoosh(); view?.play('cheer');
		const r = await post<{ id: number }>('/api/sats', { action: 'start', mode, ...extra }).catch(() => null);
		if (r) await goto(`/sats/play/${r.id}`); else busy = false;
	}
	const weeks = Math.max(0, Math.round((new Date('2027-05-10').getTime() - Date.now()) / (7 * 864e5)));

	function play(href: string) { music.whoosh(); view?.play('cheer'); setTimeout(() => goto(href), 450); }
	const greet = (id: string) => ({ pip: 'Cat power: MAX!', elodie: 'Let’s goooo!' } as Record<string, string>)[id] ?? ['Ready!', 'Let’s do this!', 'Paws ON!'][id.length % 3];
</script>


<svelte:head><title>SATs Cats</title></svelte:head>

<main>
	<!-- doodles in the margins -->
	<div class="doodles" aria-hidden="true">
		<svg class="d d1" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ffcc00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d2" viewBox="0 0 100 100"><path d="M10 60 C 20 20, 40 90, 55 45 S 85 20, 92 60" fill="none" stroke="#2b6fff" stroke-width="7" stroke-linecap="round" /></svg>
		<svg class="d d3" viewBox="0 0 100 100"><path d="M58 4 L22 56 L48 56 L36 96 L80 38 L52 38 Z" fill="#ff8a00" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d4" class:hide={!!data.sats} viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="#ff3b3b" stroke-width="6" stroke-dasharray="14 9" /><circle cx="50" cy="50" r="10" fill="#ff3b3b" /></svg>
		<svg class="d d5" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ff7ac8" stroke="#111" stroke-width="5" stroke-linejoin="round" /></svg>
		<svg class="d d6" viewBox="0 0 100 60"><path d="M5 30 Q 20 5 35 30 T 65 30 T 95 30" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round" /></svg>
		<span class="sfx s1">ZING!</span>{#if !data.sats}<span class="sfx s2">KA-BLAM!</span><span class="sfx s3">WHOOSH!</span>{/if}
	</div>

	<header>
		<!-- the mascot: the SATs Cats hero -->
		<div class="mascot"><CatHero /></div>
		<h1 aria-label="SATs Cats">
			{#each LETTERS as l, i}<span class:gap={l === ' '} style="--c:{INK[i]};--r:{((i * 37) % 11) - 5}deg;--y:{((i * 53) % 7) - 3}px;--d:{i * 0.09}s">{l}</span>{/each}
		</h1>
		<div class="tag">{data.tagline}</div>
	</header>

	<section class="row">
		<div class="panel kid" style="--c:{p.colour};order:0">
			<div class="bubble">{greet(p.id)}</div>
			<a class="av" href="/avatar?player={p.id}" title="Change my look" onpointerenter={() => view?.play('wave')}>
				<AvatarView bind:this={view} look={p.look} rim={p.colour} zoom={1.05} />
			</a>
			<div class="nm">{p.name}</div>
			<div class="pts" title="Points from every game, to spend in the Style Studio">⭐ {p.wallet.balance} <small>points</small></div>
			{#if data.sats}<div class="streak" title="Days in a row of SATs practice (one missed day a week is forgiven)">{@html ICONS.flame} {data.sats.streak} <small>day streak</small></div>{/if}
			<a class="studio" href="/avatar?player={p.id}">{@html ICONS.studio} Style Studio</a>
			<div class="switch">
				{#each data.others as o}<a href="/who?switch={o.id}" style="--c:{o.colour}" title="Switch to {o.name}">{o.name}</a>{/each}
				<a class="new" href="/who">+ Who's playing?</a>
			</div>
		</div>

		<div class="side" style="order:3">
		<div class="panel board">
			<div class="cap">The Board</div>
			<div class="when">this week</div>
			<ol>
				{#each boardRows as { b, i }}
					<li class:me={b.id === p.id} class:fam={b.household === p.household && b.id !== p.id} style="--c:{b.colour}">
						<span class="rank">{i === 0 && b.week ? '👑' : i + 1}</span>
						{#if b.thumb}<img src={b.thumb} alt="" />{:else}<span class="dot">{b.name[0]}</span>{/if}
						<span class="bn">{b.name}</span>
						<b>{b.week}</b>
					</li>
				{/each}
			</ol>
		</div>
		{#if data.wanted}
			<div class="panel wanted">
				<div class="cap">Most Wanted</div>
				<div class="when">{caught}/{data.wanted.length} caught</div>
				<div class="posters">
					{#each data.wanted as w}
						{@const v = VILLAINS[w.id]}
						<button class="poster" class:got={w.caught} class:on={suspect === w.id} title={v.name} onclick={() => (suspect = suspect === w.id ? null : w.id)}>
							<span class="wt">WANTED</span>
							<span class="mug">{@html v.svg}</span>
							<span class="stamp" class:escaped={!w.caught && w.fights}>{w.caught ? `CAUGHT ×${w.caught}` : w.fights ? 'ESCAPED!' : 'AT LARGE'}</span>
						</button>
					{/each}
				</div>
				<p class="case">
					{#if file}<b>{file.v.name}</b> {file.v.crime} {file.w.caught ? `Caught ${file.w.caught} time${file.w.caught === 1 ? '' : 's'}!` : file.w.fights ? `Got away ${file.w.fights} time${file.w.fights === 1 ? '' : 's'}…` : 'Never caught. Yet.'}
					{:else}Beat villains in SATs Dash boss rounds. Tap a poster!{/if}
				</p>
			</div>
		{/if}
		</div>

		{#if data.sats}
		{@const sd = data.sats}
		<div class="missions" style="order:1">
			<button class="panel mission daily" disabled={busy} onclick={() => start('daily')}>
				<span class="cap">Every day</span>
				<svg class="art" viewBox="0 0 220 120" aria-hidden="true">
					<rect x="6" y="6" width="208" height="108" rx="10" fill="#fff3c4" stroke="#111" stroke-width="5" />
					<path d="M20 40 H70 M14 60 H64 M22 80 H72" stroke="#ff7a3a" stroke-width="6" stroke-linecap="round" />
					<g transform="translate(118 62)"><circle r="34" fill="#fff" stroke="#111" stroke-width="5" /><path d="M0 0 L0 -22 M0 0 L16 8" stroke="#111" stroke-width="5" stroke-linecap="round" /><rect x="-7" y="-46" width="14" height="10" rx="3" fill="#111" /></g>
					<text x="176" y="72" font-family="Luckiest Guy" font-size="40" fill="#22c55e" stroke="#111" stroke-width="2">A+</text>
					<path d="M160 100 L205 30" stroke="#ffcc00" stroke-width="10" stroke-linecap="round" /><path d="M160 100 L205 30" stroke="#111" stroke-width="2" />
				</svg>
				<h2>Daily Dash</h2>
				<p>About 20 minutes: a warm-up, your trickiest topics, then a <b>boss battle!</b></p>
				<span class="badges">
					{#if sd.reviewsDue}<span class="due">🔁 {sd.reviewsDue} to put right</span>{/if}
					{#if sd.dailyToday}<span class="mstars" aria-label="{sd.stars} of 3 stars">{#each [1, 2, 3] as k}<i class:on={k <= sd.stars}>★</i>{/each}</span>{/if}
				</span>
				<span class="go">{sd.dailyToday ? 'AGAIN!' : 'PLAY!'} <span>➜</span></span>
			</button>
			<div class="minis">
				<div class="panel mission mini sprint">
					<span class="cap">Paper 1</span>
					<span class="ico">{@html ICONS.sprint}</span>
					<h3>Arithmetic Sprint</h3>
					<p>Calculations against the clock!</p>
					<span class="pick"><button class="n" disabled={busy} onclick={() => start('sprint', { n: 10 })}>10</button><button class="n" disabled={busy} onclick={() => start('sprint', { n: 20 })}>20</button></span>
				</div>
				<button class="panel mission mini probs" disabled={busy} onclick={() => start('problems')}>
					<span class="cap">Papers 2 &amp; 3</span>
					<span class="ico">{@html ICONS.probs}</span>
					<h3>Problem Solver</h3>
					<p>Money, time, shapes and charts.</p>
				</button>
				<button class="panel mission mini gym" disabled={busy} onclick={() => start('grammar')}>
					<span class="cap">GPS</span>
					<span class="ico">{@html ICONS.gym}</span>
					<h3>Grammar Gym</h3>
					<p>15 grammar &amp; punctuation questions.</p>
				</button>
				<a class="panel mission mini reading" href="/sats/reading">
					<span class="cap">Reading</span>
					<span class="ico">{@html ICONS.reading}</span>
					<h3>Reading Room</h3>
					<p>Read a story, then answer questions.</p>
				</a>
			</div>
			<div class="more">
				<a class="real" href="/sats/practice">{@html ICONS.paper} Real practice papers</a>
				<a href="/sats">{@html ICONS.target} Topic training &amp; recent runs</a>
			</div>
		</div>
		{:else}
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
		{/if}
	</section>

	{#if data.sats}
		<div class="countdown">
			<div class="weeks"><b>{weeks}</b> weeks<br />to SATs</div>
			{#if data.sats.onTrack}<div class="ontrack" class:yes={data.sats.onTrack.yes} title={data.sats.onTrack.subjects.map((x) => `${x.name}: ${x.ok ? 'on track' : 'getting there'}`).join(' · ')}>{data.sats.onTrack.yes ? 'On track for 100+ ✓' : 'Getting there…'}</div>{/if}
		</div>
		<!-- the Spelling Maze, tucked into the corner -->
		<a class="maze-corner" href="/maze" onclick={(e) => { e.preventDefault(); play('/maze'); }} title="The Spelling Maze{data.maze.playing ? ` · ${data.maze.rooms}/${data.maze.target} rooms` : ''}">
			<svg viewBox="0 0 100 100" aria-hidden="true">
				<rect x="5" y="5" width="90" height="90" rx="18" fill="#0d1a3a" stroke="#111" stroke-width="5" />
				<path d="M20 22 H62 V42 H40 V62 H78 M72 22 V34 H82 M24 80 V48 M80 50 V80 H56" fill="none" stroke="#7ef9ff" stroke-width="6" stroke-linecap="round" />
				<path d="M30 66 L38 76 L30 86 L22 76 Z" fill="#7ef9ff" stroke="#111" stroke-width="3" />
			</svg>
			<span class="lbl">Spelling Maze</span>
			{#if data.maze.playing}<span class="prog">{data.maze.rooms}/{data.maze.target}</span>{/if}
		</a>
	{/if}

	{#if canFull}
		<button class="full" class:solo={!data.sats} onclick={toggleFull} title={full ? 'Leave full screen' : 'Full screen'} aria-label={full ? 'Leave full screen' : 'Go full screen'}>{@html full ? ICONS.fullOff : ICONS.fullOn}</button>
	{/if}

	<footer>
		<a href="/comics">{@html ICONS.comics} My comics</a>
		<a class="grown" href="/grownups/progress">Grown-ups: progress report →</a>
	</footer>
</main>

<style>
	main {
		height: 100vh; overflow: hidden; position: relative; color: #111;
		font-family: 'Gochi Hand', 'Comic Neue', cursive;
		/* notebook paper */
		background:
			linear-gradient(90deg, transparent var(--margin-x), #ff6b6b66 var(--margin-x), #ff6b6b66 calc(var(--margin-x) + 3px), transparent calc(var(--margin-x) + 3px)),
			repeating-linear-gradient(180deg, transparent 0 33px, #7aa7ff40 33px 35px),
			radial-gradient(ellipse at 50% 40%, #fffdf3, #fff3d1);
		display: flex; flex-direction: column; align-items: center;
	}
	.doodles { position: absolute; inset: 0; pointer-events: none; }
	.d { position: absolute; width: 70px; filter: url(#wobble2); animation: bob 4s ease-in-out infinite; }
	.d1 { left: 5%; top: 6%; width: 64px; } .d2 { right: 6%; top: 22%; width: 110px; animation-delay: -1s; }
	.d3 { left: 9%; bottom: 14%; width: 58px; animation-delay: -2s; } .d4 { left: 4%; bottom: 4%; animation-delay: -.5s; }
	.d5 { right: 23%; top: 4%; width: 44px; animation-delay: -3s; } .d6 { left: 16%; top: 30%; width: 90px; animation-delay: -1.5s; }
	.sfx { position: absolute; font-family: 'Luckiest Guy'; font-size: 34px; color: #fff; -webkit-text-stroke: 2px #111; text-shadow: 4px 4px 0 #111; transform: rotate(var(--r, -12deg)); }
	.s1 { left: 2.5%; top: 26%; --r: -14deg; color: #22c55e; } .s2 { right: 2%; top: 13%; --r: 10deg; color: #ff3b3b; } .s3 { right: 6%; bottom: 3%; --r: -6deg; color: #2b6fff; font-size: 28px; }

	header { position: relative; display: flex; flex-direction: column; align-items: center; margin-top: 34px; z-index: 3; }
	.mascot { position: absolute; left: -200px; top: -18px; width: 180px; z-index: 5; animation: jiggle 1.6s ease-in-out infinite; transform-origin: 50% 90%; }
	h1 { margin: 0; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 124px; line-height: 1.05; letter-spacing: 2px; display: flex; }
	h1 span {
		display: inline-block; color: var(--c); transform: rotate(var(--r)) translateY(var(--y));
		-webkit-text-stroke: 5px #111; paint-order: stroke fill;
		text-shadow: 6px 7px 0 #111;
		animation: boing 2.2s ease-in-out infinite; animation-delay: var(--d);
	}
	.tag { margin-top: 2px; font-size: 30px; background: #fff; border: 4px solid #111; border-radius: 40px 34px 44px 30px; padding: 2px 26px; box-shadow: 5px 5px 0 #111; transform: rotate(-1.5deg); filter: url(#wobble2); }
	h1 .gap { width: .3em; }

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

	/* Year 6: SATs Dash on the front page */
	.d.hide { display: none; }
	.streak { margin: -4px 0 10px; font-family: 'Luckiest Guy'; font-size: 22px; }
	.streak small { font-family: 'Gochi Hand'; font-size: 17px; }
	.missions { display: grid; grid-template-columns: 330px 1fr; grid-template-rows: 1fr auto; gap: 22px 28px; width: 800px; height: min(560px, 100%); }
	.mission { display: flex; flex-direction: column; align-items: center; text-align: center; border: 0; border-radius: 14px; font: inherit; color: #111; cursor: pointer; text-decoration: none; transition: transform .15s; }
	.mission:disabled { cursor: wait; }
	.mission:hover:not(:disabled) { transform: rotate(0deg) scale(1.03); }
	.daily { grid-row: 1; padding: 16px 18px 18px; background: #ffe9d6; transform: rotate(-1.2deg); }
	.daily h2 { --gc: #ff7a3a; }
	.daily p { margin: 6px 0 8px; font-size: 22px; line-height: 1.15; }
	.daily p b { color: var(--red, #ff3b3b); }
	.badges { display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; min-height: 30px; }
	.due { font-size: 18px; background: #fff; border: 2px solid #111; border-radius: 99px; padding: 0 10px; }
	.mstars i { font-style: normal; font-size: 28px; color: #e2ddd2; -webkit-text-stroke: 1.5px #111; }
	.mstars i.on { color: #ffcc00; }
	.mission .go { display: inline-block; margin-top: auto; }
	.minis { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 26px 24px; }
	.mini { justify-content: center; gap: 2px; padding: 16px 12px 12px; }
	.mini .ico { display: block; width: 60px; height: 60px; line-height: 0; transform: rotate(-4deg); }
	.mini .ico :global(.cico) { width: 100%; height: 100%; vertical-align: 0; }
	.mini:nth-child(even) .ico { transform: rotate(5deg); }
	.mini h3 { margin: 2px 0 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 27px; line-height: 1; color: var(--mc); -webkit-text-stroke: 2px #111; paint-order: stroke fill; text-shadow: 3px 3px 0 #111; }
	.mini p { margin: 4px 0 0; font-size: 19px; line-height: 1.1; }
	.sprint { --mc: #2b6fff; background: #e3f0ff; transform: rotate(1.2deg); cursor: default; }
	.probs { --mc: #22c55e; background: #dcf7e6; transform: rotate(-1deg); }
	.gym { --mc: #8b5cf6; background: #f0e6ff; transform: rotate(.8deg); }
	.reading { --mc: #ff7ac8; background: #ffe6f3; transform: rotate(-1.4deg); }
	.pick { display: flex; gap: 10px; margin-top: 6px; }
	.pick .n { font-family: 'Luckiest Guy'; font-size: 24px; padding: 4px 16px 0; color: #fff; background: #2b6fff; border: 3px solid #111; border-radius: 12px; box-shadow: 3px 3px 0 #111; cursor: pointer; }
	.pick .n + .n { background: #8b5cf6; }
	.pick .n:hover:not(:disabled) { transform: scale(1.08); }
	.more { grid-column: 1 / -1; display: flex; gap: 20px; justify-content: center; }
	.more a { font-size: 22px; color: #111; text-decoration: none; background: #fff; border: 3px solid #111; border-radius: 14px; padding: 4px 18px; box-shadow: 4px 4px 0 #111; transform: rotate(-1deg); }
	.more a.real { background: #fff3c4; transform: rotate(1deg); }
	.more a:hover { transform: rotate(0) scale(1.04); }
	.countdown { position: absolute; top: 26px; right: 40px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; z-index: 2; }
	.weeks { font-size: 20px; line-height: 1.05; text-align: center; background: #fff3c4; border: 4px solid #111; border-radius: 12px; padding: 6px 16px; box-shadow: 4px 4px 0 #111; transform: rotate(3deg); }
	.weeks b { font-family: 'Luckiest Guy'; font-weight: 400; font-size: 40px; }
	.ontrack { font-size: 19px; background: #fff3c4; border: 3px solid #111; border-radius: 99px; padding: 2px 12px; box-shadow: 3px 3px 0 #111; transform: rotate(-3deg); }
	.ontrack.yes { background: #b8f5c8; }
	.maze-corner { position: absolute; left: 100px; bottom: 14px; display: flex; align-items: center; gap: 8px; color: #111; text-decoration: none; z-index: 2; transform: rotate(-3deg); transition: transform .15s; }
	.maze-corner svg { width: 64px; filter: drop-shadow(3px 4px 0 #111); }
	.maze-corner .lbl { font-family: 'Luckiest Guy'; font-size: 20px; color: #7ef9ff; -webkit-text-stroke: 1.5px #111; paint-order: stroke fill; text-shadow: 2px 2px 0 #111; }
	.maze-corner .prog { position: absolute; top: -8px; left: 46px; font-size: 14px; background: #ffcc00; border: 2px solid #111; border-radius: 99px; padding: 0 6px; }
	.maze-corner:hover { transform: rotate(0) scale(1.08); }
	.mission .cap { white-space: nowrap; }
	.missions { width: min(800px, 58vw); }
	/* shorter screens (e.g. 1280×800 laptops): tighten everything so the hub still fits without scrolling */
	@media (max-height: 860px) {
		header { margin-top: 8px; }
		h1 { font-size: 100px; }
		.mascot { width: 150px; left: -170px; }
		.av { height: 190px; }
		.row { gap: 22px; }
		.missions { gap: 26px 24px; height: min(500px, 100%); }
		.daily .art { width: 86%; }
		.daily p { font-size: 20px; }
		.minis { gap: 28px 20px; }
		.mini { padding: 14px 10px 10px; }
		.mini .ico { width: 48px; height: 48px; }
		.mini h3 { font-size: 23px; }
		.mini p { font-size: 17px; }
		.board li { font-size: 19px; padding: 2px 6px; }
		.poster .mug { width: 44px; height: 44px; }
		.case { min-height: 40px; font-size: 15px; }
		footer { margin-bottom: 10px; }
		h1 { font-size: 92px; }
		.tag { font-size: 26px; }
		.side { gap: 24px; }
		.wanted { padding-top: 22px; padding-bottom: 8px; }
		.posters { gap: 6px; }
		/* The Board: top 4 on short screens (your own row always stays) */
		.board li:nth-child(n+5):not(.me) { display: none; }
		.case { min-height: 34px; margin-top: 6px; }
		footer { margin-bottom: 6px; }
	}

	/* top-right, next to the SATs countdown (or in the corner when there isn't one) */
	.full {
		position: absolute; top: 32px; right: 200px; z-index: 3; width: 52px; height: 52px; border-radius: 12px;
		display: grid; place-items: center; padding: 0; border: 3px solid #111; background: #fff;
		box-shadow: 3px 3px 0 #111; cursor: pointer; transform: rotate(5deg); transition: transform .12s;
	}
	.full :global(.cico) { width: 30px; height: 30px; vertical-align: 0; }
	.full:hover { transform: rotate(-4deg) scale(1.08); }
	.full:active { transform: scale(.92); box-shadow: 1px 1px 0 #111; }
	.full.solo { right: 40px; }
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
	.side { width: 270px; align-self: stretch; max-height: 600px; display: flex; flex-direction: column; gap: 30px; }
	.board { padding: 22px 14px 14px; transform: rotate(1.6deg); background: #fffbe8; flex: 1; min-height: 0; display: flex; flex-direction: column; }
	.wanted { padding: 24px 12px 10px; transform: rotate(-1.2deg); background: #fff1d6; }
	.wanted .cap { position: absolute; top: -18px; left: 16px; font-family: 'Luckiest Guy'; font-size: 24px; background: #111; color: #ffcc00; border: 3px solid #111; padding: 2px 14px 0; transform: rotate(-3deg); z-index: 3; }
	.wanted .when { position: absolute; top: 6px; right: 12px; font-size: 16px; opacity: .7; }
	.posters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
	.poster { position: relative; display: flex; flex-direction: column; align-items: center; padding: 3px 2px 4px; background: #f6e3b4; border: 2.5px solid #111; border-radius: 3px; box-shadow: 2px 3px 0 #111; cursor: pointer; font: inherit; color: #111; }
	.poster:nth-child(odd) { rotate: -2deg; } .poster:nth-child(even) { rotate: 2.5deg; }
	.poster:hover, .poster.on { scale: 1.08; z-index: 2; background: #fff4cf; }
	.poster .wt { font-family: 'Luckiest Guy'; font-size: 12px; letter-spacing: 1px; color: #b91c1c; line-height: 1; }
	.poster .mug { width: 54px; height: 54px; }
	.poster .mug :global(svg) { width: 100%; height: 100%; overflow: visible; }
	.poster:not(.got) .mug { filter: grayscale(.35); }
	.stamp { font-family: 'Permanent Marker'; font-size: 11px; line-height: 1.1; padding: 1px 4px; border: 2px solid; border-radius: 3px; color: #b91c1c; transform: rotate(-6deg); white-space: nowrap; }
	.got .stamp { color: #15803d; background: #dcfce7; }
	.stamp.escaped { color: #b45309; }
	.case { margin: 8px 2px 0; font-size: 16px; line-height: 1.15; min-height: 56px; }
	.case b { font-family: 'Luckiest Guy'; font-weight: 400; font-size: 16px; }
	.board .cap { position: absolute; top: -18px; left: 16px; font-family: 'Luckiest Guy'; font-size: 24px; background: #ff3b3b; color: #fff; border: 3px solid #111; padding: 2px 14px 0; transform: rotate(-4deg); z-index: 3; }
	.board .when { position: absolute; top: 8px; right: 14px; font-size: 16px; opacity: .6; }
	.board ol { list-style: none; margin: 8px 0 0; padding: 0 2px; overflow: hidden; display: flex; flex-direction: column; gap: 6px; }
	.board li { display: grid; grid-template-columns: 28px 40px 1fr auto; align-items: center; gap: 6px; font-size: 21px; padding: 3px 6px; border-radius: 10px; border: 2px solid transparent; }
	.board li.me { background: color-mix(in srgb, var(--c) 30%, #fff); border-color: #111; transform: rotate(-1deg); }
	.board li.fam { background: color-mix(in srgb, var(--c) 12%, #fff); }
	.board .rank { font-family: 'Luckiest Guy'; font-size: 20px; text-align: center; }
	.board img, .board .dot { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #111; object-fit: cover; object-position: 50% 12%; background: color-mix(in srgb, var(--c) 40%, #fff); }
	.board .dot { display: grid; place-items: center; font-family: 'Luckiest Guy'; font-size: 20px; }
	.board .bn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.board b { font-family: 'Luckiest Guy'; font-weight: 400; font-size: 20px; }

	/* ---- tablets (≤1100px): the page scrolls; kid + missions side by side, The Board and Most Wanted underneath ---- */
	@media (max-width: 1100px) {
		main { overflow: hidden auto; padding: 0 20px 90px 90px; }
		.doodles .sfx { display: none; }
		h1 { font-size: 88px; }
		.mascot { width: 130px; left: -150px; top: -4px; }
		.tag { font-size: 24px; max-width: 92vw; text-align: center; }
		.row { flex: none; width: 100%; flex-wrap: wrap; align-items: flex-start; gap: 34px 24px; margin-top: 52px; padding-bottom: 0; }
		.kid { flex: none; width: 210px; }
		.missions { flex: 1 1 520px; width: auto; height: auto; grid-template-rows: auto auto; }
		.daily { grid-row: auto; }
		.minis { grid-template-rows: auto auto; }
		.games { flex: 1 1 520px; flex-wrap: wrap; justify-content: center; gap: 34px 24px; }
		.game { width: min(360px, 100%); flex: 1 1 300px; }
		.side { order: 4 !important; flex: 1 1 100%; width: 100%; max-height: none; align-self: auto; flex-direction: row; align-items: stretch; gap: 30px; }
		.side > * { flex: 1 1 0; min-width: 0; }
		.case { min-height: 0; }
		.maze-corner { position: static; order: 3; margin: 26px auto 0; }
		footer { order: 4; margin: 22px 0 0; flex-wrap: wrap; justify-content: center; }
	}
	/* ---- tablet portrait / small tablets (≤900px): one column, countdown under the header ---- */
	@media (max-width: 900px) {
		.full, .full.solo { top: 14px; right: 14px; width: 46px; height: 46px; }
		.full :global(.cico) { width: 26px; height: 26px; }
		main { padding: 0 18px 90px 18px; }
		header { margin-top: 14px; }
		.mascot { position: static; width: 110px; margin-bottom: 8px; }
		h1 { font-size: 74px; }
		.countdown { position: static; order: 1; flex-direction: row; align-items: center; justify-content: center; margin-top: 14px; }
		.weeks b { font-size: 30px; } .weeks { font-size: 18px; }
		.row { order: 2; flex-direction: column; align-items: center; margin-top: 44px; }
		.kid { width: 100%; max-width: 560px; display: grid; grid-template-columns: 150px 1fr; column-gap: 14px; align-items: center; justify-items: start; text-align: left; transform: rotate(-1deg); }
		.kid > :not(.bubble) { grid-column: 2; }
		.kid > .av { grid-column: 1; grid-row: 1 / span 6; width: 150px; height: 180px; margin: 0; }
		.kid .studio { justify-self: stretch; text-align: center; }
		.kid .switch { justify-content: flex-start; }
		.missions { flex: none; width: 100%; max-width: 640px; grid-template-columns: 1fr; }
		.daily .art { width: min(320px, 80%); }
		.games { flex: none; width: 100%; max-width: 640px; }
		.side { width: 100%; max-width: 640px; flex: none; }
		.maze-corner { order: 3; }
	}
	/* ---- phones (≤700px) ---- */
	@media (max-width: 700px) {
		main { padding: 0 12px 84px; }
		.doodles { display: none; }
		.mascot { width: 96px; }
		h1 { font-size: clamp(40px, 13.5vw, 64px); letter-spacing: 0; }
		h1 span { -webkit-text-stroke: 3px #111; text-shadow: 3px 4px 0 #111; }
		.tag { font-size: 19px; padding: 2px 14px; margin-top: 6px; }
		.row { gap: 30px; margin-top: 40px; }
		.kid { grid-template-columns: 116px 1fr; transform: none; }
		.kid > .av { width: 116px; height: 150px; }
		.nm { font-size: 32px; }
		.pts { font-size: 21px; margin: 6px 0; }
		.missions { gap: 26px; }
		.daily, .mini, .game { transform: none; }
		.daily h2, .game h2 { font-size: 34px; }
		.minis { gap: 26px 14px; }
		.mini { padding: 16px 8px 10px; }
		.mini h3 { font-size: 21px; }
		.mini p { font-size: 16px; }
		.mini .cap, .daily .cap, .game .cap { font-size: 15px; left: 10px; }
		.more { flex-direction: column; align-items: stretch; gap: 12px; }
		.more a { text-align: center; transform: none; }
		.side { flex-direction: column; gap: 34px; }
		.side > * { flex: none; }
		.board, .wanted { transform: none; }
		.poster .mug { width: 48px; height: 48px; }
		.go { font-size: 32px; }
		footer { gap: 12px 20px; font-size: 20px; }
	}
	/* touch screens: there's no hover, so keep things looking tappable */
	@media (hover: none) {
		.game:not(.soon):hover, .mission:hover:not(:disabled), .more a:hover, .maze-corner:hover { transform: none; }
	}
</style>
