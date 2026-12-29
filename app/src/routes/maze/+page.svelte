<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { music } from '#lib/audio/music.ts';
	import { post } from '#lib/api.ts';
	import { say } from '#lib/audio/speech.ts';
	import AvatarView from '#lib/components/AvatarView2D.svelte';

	let { data } = $props();
	let confirmNew = $state(false);

	const T = { sub: 'Sweet spellings, sweeter crystals!', start: '🍭 Start a new game', cont: '▶ Keep playing' };
	const theme = '1'; // Candy Pop

	// deterministic scatter for background decorations
	const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
	const bits = Array.from({ length: 40 }, (_, i) => ({ x: rnd(i, 1) * 100, y: rnd(i, 2) * 100, s: rnd(i, 3), d: rnd(i, 4) * 10, h: Math.floor(rnd(i, 5) * 6) }));

	onMount(() => music.play('maze'));

	async function start() {
		music.unlock(); music.whoosh();
		await post('/api/maze/game', {});
		say('Welcome to the Spelling Maze! Six rooms. Five minutes each. Good luck!');
		goto('/maze/map', { refreshAll: true });
	}
	function cont() { music.click(); goto('/maze/map'); }
</script>

<main class="t{theme}">
	<div class="deco" aria-hidden="true">
		{#each bits.slice(0, 22) as b, i}
			<span class="candy c{b.h} k{i % 3}" style="left:{b.x}%;top:{b.y}%;--s:{0.6 + b.s};--d:{b.d}s"></span>
		{/each}
	</div>
	<a class="hub" href="/">← SATs Cats</a>

	<h1 class="title">The Spelling Maze</h1>
	<div class="sub">{T.sub}</div>

	<div class="players">
		{#each data.players as p}
			<div class="pcard" style="--c:{p.colour}">
				<a class="avatar" href="/avatar?player={p.id}" title="Change my look"><AvatarView look={p.look} rim={p.colour} zoom={1.1} /></a>
				<div class="name">{p.name}</div>
				<div class="yr">Year {p.year}</div>
				<div class="bar"><i style="width:{(p.secure / p.total) * 100}%"></i></div>
				<div class="stat"><b>{p.secure}</b> / {p.total} words secure · {p.seen} tried</div>
				<a class="shop" href="/avatar?player={p.id}">✨ Style Studio · ⭐ {p.points}</a>
			</div>
		{/each}
	</div>

	<div class="actions">
		{#if data.game}
			{@const done = data.game.runs.length}
			<button class="btn big" onclick={cont}>{T.cont} <small>({done}/{data.game.rooms_target} rooms · {data.game.crystals} 💎)</small></button>
			{#if confirmNew}
				<button class="btn ghost" onclick={start}>Yes, start again</button>
				<button class="btn ghost" onclick={() => (confirmNew = false)}>No</button>
			{:else}
				<button class="btn ghost" onclick={() => (confirmNew = true)}>New game</button>
			{/if}
		{:else}
			<button class="btn big" onclick={start}>{T.start}</button>
		{/if}
	</div>
	<p class="rules">Play {6} rooms between you: 5 minutes and 10 spellings each. Then take your crystals into the Dome! {#if data.best}Team best in the Dome: <b>{data.best}</b>.{/if}</p>
	<div class="links"><a class="hof" href="/maze/scores">📈 Hall of Fame: see your scores</a><a class="grown" href="/grownups/progress">Grown-ups: progress &amp; tricky words →</a></div>
</main>

<style>
	main {
		height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
		background: radial-gradient(ellipse at 50% 120%, #2bb6d655 0, transparent 60%), radial-gradient(ellipse at 50% -20%, #6a2bd655 0, transparent 55%), #070a16;
		position: relative; overflow: hidden;
	}
	main > :not(.deco) { position: relative; z-index: 1; }
	h1 {
		font-weight: 900; font-size: clamp(44px, 7vw, 88px); margin: 0; line-height: 1;
		background: linear-gradient(180deg, #fff, var(--crystal) 55%, var(--crystal-deep));
		-webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 0 18px #7ef9ff88);
	}
	.sub { font-family: 'Cinzel', serif; letter-spacing: 6px; text-transform: uppercase; color: var(--gold); margin: 12px 0 40px; }
	.players { display: flex; gap: 36px; margin-bottom: 36px; }
	.pcard { width: 290px; padding: 24px; border-radius: 24px; background: linear-gradient(180deg, #ffffff17, #ffffff05); border: 2px solid color-mix(in srgb, var(--c) 50%, transparent); }
	.avatar { display: block; width: 180px; height: 200px; margin: -10px auto 4px; border-radius: 50% 50% 24px 24px; background: radial-gradient(circle at 50% 80%, color-mix(in srgb, var(--c) 55%, transparent), transparent 65%); }
	.shop { display: inline-block; margin-top: 12px; padding: 6px 14px; border-radius: 99px; background: #ffffff1a; color: #fff; text-decoration: none; font-weight: 700; }
	.shop:hover { background: color-mix(in srgb, var(--c) 45%, transparent); }
	.name { font-family: 'Cinzel', serif; font-weight: 800; font-size: 34px; }
	.yr { opacity: .7; margin-bottom: 12px; }
	.bar { height: 10px; border-radius: 99px; background: #ffffff18; overflow: hidden; }
	.bar i { display: block; height: 100%; background: var(--c); }
	.stat { font-size: 15px; opacity: .85; margin-top: 6px; }
	.actions { display: flex; gap: 14px; align-items: center; }
	.actions small { font-size: 16px; opacity: .7; }
	.rules { opacity: .75; max-width: 640px; }
	.links { display: flex; gap: 22px; align-items: center; margin-top: 8px; }
	.hof { color: var(--gold); font-weight: 700; font-size: 18px; }
	.grown { color: #fff8; font-size: 14px; }
	.deco { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }

	/* ================= 1 · CANDY POP ================= */
	.t1 { font-family: 'Baloo 2', sans-serif; color: #5a1e4a;
		background: radial-gradient(circle at 20% 20%, #fff6 0 2px, transparent 3px) 0 0 / 34px 34px, linear-gradient(160deg, #ff9ecf 0%, #ffc3a0 50%, #ffe680 100%); }
	.t1 h1 { font-family: 'Chewy', cursive; font-weight: 400; font-size: 96px; letter-spacing: 2px; color: #fff; background: none; filter: none;
		-webkit-text-stroke: 3px #e83e8c; text-shadow: 0 6px 0 #e83e8c, 0 10px 0 #b02a6c, 0 16px 24px #b02a6c66; animation: wobble 3s ease-in-out infinite; }
	.t1 .sub { font-family: 'Baloo 2'; font-weight: 800; letter-spacing: 1px; text-transform: none; font-size: 24px; color: #fff; background: #e83e8c; padding: 4px 22px; border-radius: 99px; margin: 22px 0 30px; box-shadow: 0 4px 0 #b02a6c; }
	.t1 .pcard { background: #fff; border: 6px solid transparent; border-radius: 34px; box-shadow: 0 10px 0 #0000001a, 0 18px 30px #b02a6c33;
		background-image: linear-gradient(#fff, #fff), repeating-linear-gradient(45deg, var(--c) 0 14px, #fff 14px 28px); background-origin: border-box; background-clip: padding-box, border-box; }
	.t1 .avatar { background: radial-gradient(circle at 50% 75%, color-mix(in srgb, var(--c) 35%, #fff), #fff0 68%); }
	.t1 .name { font-family: 'Chewy'; font-weight: 400; font-size: 40px; color: var(--c); }
	.t1 .yr, .t1 .stat { color: #7a3a68; opacity: 1; }
	.t1 .bar { background: #f3dbe9; height: 14px; } .t1 .bar i { background: repeating-linear-gradient(45deg, var(--c) 0 8px, color-mix(in srgb, var(--c) 60%, #fff) 8px 16px); }
	.t1 .shop { background: var(--c); color: #fff; box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 60%, #000); }
	.t1 .btn.big { font-family: 'Chewy'; font-weight: 400; font-size: 32px; background: linear-gradient(180deg, #7ee8fa, #39c3e8); color: #fff; border-radius: 99px; box-shadow: 0 7px 0 #1f8fb3, 0 12px 20px #0003; text-shadow: 0 2px 0 #1f8fb3; }
	.t1 .btn.ghost { background: #fff; color: #e83e8c; box-shadow: 0 5px 0 #e9b6cf; }
	.t1 .actions small { color: #ffffffcc; }
	.t1 .rules { color: #6a2a5a; opacity: 1; font-weight: 500; }
	.t1 .hof { color: #e83e8c; } .t1 .grown { color: #7a3a68aa; }
	.t1 .candy { position: absolute; width: calc(46px * var(--s)); height: calc(46px * var(--s)); border-radius: 50%; animation: float 6s ease-in-out infinite; animation-delay: calc(var(--d) * -1); opacity: .85; }
	.t1 .candy.k0 { background: repeating-conic-gradient(var(--a) 0 30deg, #fff 30deg 60deg); box-shadow: inset 0 0 0 4px #fff8; }
	.t1 .candy.k1 { border-radius: 40%; background: radial-gradient(circle at 35% 30%, #fff9, transparent 35%), var(--a); }
	.t1 .candy.k2 { width: calc(70px * var(--s)); height: calc(26px * var(--s)); border-radius: 99px; background: radial-gradient(circle at 30% 30%, #fff8, transparent 40%), var(--a); transform: rotate(30deg); }
	.t1 .c0 { --a: #ff5fa2; } .t1 .c1 { --a: #7ee8fa; } .t1 .c2 { --a: #ffd84d; } .t1 .c3 { --a: #9b7bff; } .t1 .c4 { --a: #6be08a; } .t1 .c5 { --a: #ff8a4c; }

	/* ================= 2 · ARCADE NEON ================= */

	/* ================= 3 · COMIC BOOK ================= */

	/* ================= 4 · SUNNY STORYBOOK ================= */

	/* ================= 5 · SPACE GALAXY ================= */

	@keyframes float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -18px; } }
	@keyframes wobble { 0%, 100% { transform: rotate(-2deg) scale(1); } 50% { transform: rotate(2deg) scale(1.03); } }
	@keyframes blink { 50% { opacity: .35; } }
	@keyframes flicker { 0%, 92%, 100% { opacity: 1; } 93% { opacity: .6; } 95% { opacity: 1; } 96% { opacity: .7; } }
	@keyframes grid { to { background-position: 0 70px, 0 0; } }
	@keyframes spin { to { rotate: 360deg; } }
	@keyframes pop2 { 0%, 100% { scale: 1; } 50% { scale: 1.08; } }
	@keyframes drift { to { left: 110%; } }
	@keyframes sway { 0%, 100% { rotate: -8deg; } 50% { rotate: 8deg; } }
	@keyframes twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .2; } }
	@keyframes sheen { to { background-position: 200% 0; } }
	@keyframes shoot { 0% { opacity: 0; translate: 0 0; } 5% { opacity: 1; } 20% { opacity: 0; translate: 500px 180px; } 100% { opacity: 0; translate: 500px 180px; } }
	main > .hub { position: fixed; top: 16px; left: 60px; z-index: 3; font-family: 'Chewy', cursive; font-size: 22px; color: #fff; text-decoration: none; background: #e2387f; padding: 6px 16px; border-radius: 99px; box-shadow: 0 4px 0 #a51f58; }

	/* ---- tablets and phones ---- */
	/* never clip: if it doesn't fit, it scrolls (and stays centred when it does fit) */
	main { overflow-y: auto; overflow-x: hidden; justify-content: safe center; }
	main > * { flex-shrink: 0; }
	@media (max-width: 1100px) and (max-height: 860px) {
		main { padding: 64px 20px 24px; }
		.t1 h1 { font-size: 70px; }
		.t1 .sub { margin: 14px 0 20px; font-size: 21px; }
		.players { margin-bottom: 22px; gap: 26px; }
		.pcard { padding: 16px 20px; }
		.avatar { width: 150px; height: 160px; }
	}
	@media (max-width: 700px) {
		main { justify-content: flex-start; padding: 70px 14px 84px; }
		main > .hub { left: 14px; top: 12px; font-size: 19px; }
		.t1 h1 { font-size: clamp(44px, 14vw, 60px); line-height: 1.05; }
		.t1 .sub { font-size: 18px; margin: 14px 0 18px; padding: 4px 16px; }
		.players { flex-direction: column; align-items: center; gap: 18px; margin-bottom: 22px; width: 100%; }
		.pcard { width: min(340px, 100%); padding: 14px 16px; display: grid; grid-template-columns: 110px 1fr; grid-template-areas: 'av name' 'av yr' 'av bar' 'av stat' 'av shop'; column-gap: 12px; text-align: left; align-items: center; }
		.avatar { grid-area: av; width: 110px; height: 130px; margin: 0; }
		.name { grid-area: name; font-size: 30px; line-height: 1; } .t1 .name { font-size: 32px; }
		.yr { grid-area: yr; margin-bottom: 6px; } .bar { grid-area: bar; } .stat { grid-area: stat; font-size: 14px; }
		.shop { grid-area: shop; justify-self: start; margin-top: 8px; font-size: 15px; padding: 8px 12px; }
		.actions { flex-direction: column; width: 100%; max-width: 340px; }
		.actions .btn { width: 100%; min-height: 48px; }
		.t1 .btn.big { font-size: 28px; padding: 14px 20px; }
		.actions small { display: block; font-size: 14px; }
		.rules { font-size: 15px; }
		.links { flex-direction: column; gap: 10px; }
	}
</style>
