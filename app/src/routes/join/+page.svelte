<script lang="ts">
	// Sign up ("I'm new!"): a nickname, school year, favourite colour and a picture password. No personal details.
	// Captain Kitty-Cat explains each step and a live player card shows what they're making. Then:
	// Style Studio (build your character) → "I'm done!" → the intro comic (Year 6) → the hub.
	import { goto } from '$app/navigation';
	import PicturePad from '#lib/components/PicturePad.svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { CAT_HERO } from '#lib/mascot.ts';
	import { normaliseLook, type Look } from '#lib/avatar/catalog.ts';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	const COLOURS = ['#ff3b3b', '#ff8a00', '#ffcc00', '#22c55e', '#00c2d1', '#2b6fff', '#8b5cf6', '#ff7ac8', '#a0522d', '#111111'];
	const STEPS = ['Name', 'Year', 'Colour', 'Secret code', 'Your hero'];
	// 0 name · 1 year · 2 colour · 3 pick the code · 4 repeat the code
	let step = $state(0);
	let name = $state(''), year = $state<number | null>(null), colour = $state('#2b6fff'), pin = $state<number[]>([]), check = $state<number[]>([]);
	let msg = $state(''), busy = $state(false);
	const preview = normaliseLook(null, 'new-player');
	const bar = $derived(Math.min(step, 3)); // steps 3 and 4 are both "Secret code"
	const shown = $derived(name.trim() || 'Your name');

	// what Captain Kitty-Cat says on each step
	const SAYS = $derived([
		'Hi! I’m Captain Kitty-Cat. What’s your hero name? Just your first name or a nickname. No surnames: top secret!',
		`Nice to meet you, ${name.trim()}! Which school year are you in?`,
		'Pick your hero colour! It goes on your player card and on The Board.',
		'Now make a SECRET CODE. Tap 4 pictures in order, and remember them, like a spy! You need them to sign in on another computer.',
		'Tap the same 4 pictures again, so I know you remember them.'
	][step]);

	function back() { msg = ''; if (step === 4) { check = []; step = 3; pin = []; } else if (step > 0) step--; music.click(); }

	async function next() {
		msg = '';
		if (step === 0 && name.trim().length < 2) { msg = 'Type a name with at least 2 letters.'; music.wrong(); return; }
		if (step === 1 && !year) { msg = 'Tap your school year.'; music.wrong(); return; }
		if (step === 3 && pin.length < 4) { msg = 'Tap 4 pictures first.'; return; }
		if (step === 4) {
			if (check.join() !== pin.join()) { msg = "Those pictures don't match. Try again!"; check = []; music.wrong(); return; }
			busy = true;
			const r = await post<{ ok: boolean; reason?: string; look?: Look }>('/api/who', { action: 'join', name, year, colour, pin });
			busy = false;
			if (!r.ok) { msg = r.reason ?? 'Something went wrong'; music.wrong(); if (/name/i.test(msg)) step = 0; return; }
			music.crystal();
			await goto('/avatar?welcome=1', { invalidateAll: true });
			return;
		}
		music.click();
		step++;
	}
</script>

<svelte:head><title>Join SATs Cats!</title></svelte:head>

<main class="comic">
	<a class="c-btn small ghost back" href="/who">← Who's playing?</a>
	<h1 class="c-title">Join the gang!</h1>

	<ol class="steps" aria-label="Steps">
		{#each STEPS as s, i}<li class:on={i === bar} class:done={i < bar}><b>{i < bar ? '✓' : i + 1}</b> <span class="lbl">{s}</span></li>{/each}
	</ol>

	<section class="stage">
		<!-- the guide -->
		<div class="guide">
			<div class="say">{SAYS}</div>
			<div class="cat">{@html CAT_HERO}</div>
		</div>

		<form class="card panel" onsubmit={(e) => { e.preventDefault(); next(); }}>
			<span class="cap">Step {bar + 1} of {STEPS.length}</span>
			{#if step === 0}
				<h2>What should we call you?</h2>
				<!-- svelte-ignore a11y_autofocus -->
				<input bind:value={name} maxlength="14" autocomplete="off" placeholder="First name or nickname" autofocus />
			{:else if step === 1}
				<h2>Which school year are you in?</h2>
				<div class="years">{#each [1, 2, 3, 4, 5, 6] as y}<button type="button" class="yr" class:on={year === y} onclick={() => { year = y; music.click(); }}>Year {y}</button>{/each}</div>
				{#if year === 6}<p class="note good">🎉 Year 6! You get <b>SATs Dash</b>: daily missions, boss battles and villains to catch.</p>
				{:else if year}<p class="note">You’ll start with the <b>Spelling Maze</b>. SATs Dash unlocks in Year 6!</p>{/if}
			{:else if step === 2}
				<h2>Pick your colour</h2>
				<div class="cols">{#each COLOURS as c}<button type="button" aria-label="colour {c}" class:on={colour === c} style="background:{c}" onclick={() => { colour = c; music.click(); }}></button>{/each}</div>
			{:else if step === 3}
				<h2>Make your secret code</h2>
				<PicturePad pics={data.pics} bind:value={pin} />
			{:else}
				<h2>Tap your code again</h2>
				<PicturePad pics={data.pics} bind:value={check} hidden />
			{/if}
			{#if msg}<p class="msg c-bubble">{msg}</p>{/if}
			<div class="row">
				{#if step > 0}<button type="button" class="c-btn small ghost" onclick={back}>← Back</button>{/if}
				<button class="c-btn go" style="--bg:var(--green)" disabled={busy || (step === 3 && pin.length < 4) || (step === 4 && check.length < 4)}>
					{step === 4 ? "🎉 Join the gang!" : 'Next →'}
				</button>
			</div>
		</form>

		<!-- what they're making -->
		<div class="mine">
			<div class="label">Your player card</div>
			<div class="pcard panel" style="--c:{colour}">
				{#if year}<span class="yr-tag">Year {year}</span>{/if}
				<span class="burst" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 4 L58 30 L84 16 L72 42 L98 50 L72 58 L84 84 L58 70 L50 96 L42 70 L16 84 L28 58 L2 50 L28 42 L16 16 L42 30Z" /></svg></span>
				<span class="av"><AvatarView look={preview} rim={colour} zoom={1.1} focus={0.72} anim={step === 4 ? 'cheer' : 'idle'} /></span>
				<span class="nm" class:empty={!name.trim()}>{shown}</span>
				<span class="pts">⭐ 0 <small>points</small></span>
			</div>
			<p class="soon">You’ll design your character next!</p>
		</div>
	</section>
</main>


<style>
	main {
		height: 100vh; overflow: hidden auto; position: relative; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 22px 30px 30px 100px;
		font-family: 'Gochi Hand', cursive; color: #111;
		background:
			linear-gradient(90deg, transparent var(--margin-x), #ff6b6b66 var(--margin-x), #ff6b6b66 calc(var(--margin-x) + 3px), transparent calc(var(--margin-x) + 3px)),
			repeating-linear-gradient(180deg, transparent 0 33px, #7aa7ff40 33px 35px),
			radial-gradient(ellipse at 50% 40%, #fffdf3, #fff3d1);
	}
	main > * { flex-shrink: 0; }
	.back { position: absolute; top: 20px; left: 100px; }
	h1 { margin: 0; font-size: 78px; --c: var(--green); transform: rotate(-2deg); }

	.steps { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; align-items: center; font-size: 20px; }
	.steps li { display: flex; align-items: center; gap: 6px; padding: 2px 14px 2px 4px; border-radius: 99px; border: 3px solid #1112; background: #fff8; }
	.steps li + li::before { content: ''; width: 18px; height: 3px; background: #1113; margin-left: -28px; margin-right: 6px; }
	.steps b { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; border: 2px solid #111; background: #fff; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 16px; }
	.steps .on { border-color: #111; background: var(--yellow); box-shadow: 3px 3px 0 #111; transform: rotate(-2deg) scale(1.06); }
	.steps .done { border-color: #15803d55; background: #dcfce7; }
	.steps .done b { background: #22c55e; color: #fff; }

	.stage { display: grid; grid-template-columns: 250px minmax(0, 620px) 250px; gap: 34px; align-items: center; margin-top: 6px; }
	.guide { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; }
	.say { position: relative; font-size: 21px; line-height: 1.15; background: #fff; border: 4px solid #111; border-radius: 22px; padding: 10px 14px; box-shadow: 4px 4px 0 #111; animation: pop .3s; }
	.say::after { content: ''; position: absolute; bottom: -20px; left: 50%; border: 10px solid transparent; border-top: 14px solid #111; }
	.cat { width: 200px; animation: jiggle 1.6s ease-in-out infinite; transform-origin: 50% 90%; }
	.cat :global(svg) { display: block; width: 100%; overflow: visible; }

	.panel { position: relative; }
	.panel::before { content: ''; position: absolute; inset: 0; border: 5px solid #111; border-radius: 14px 10px 16px 12px; box-shadow: 8px 9px 0 #111; filter: url(#wobble); pointer-events: none; }
	.card { box-sizing: border-box; min-width: 0; width: 100%; max-width: 620px; padding: 30px 30px 24px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; background: #fff; border-radius: 14px; min-height: 380px; justify-content: center; }
	.cap { position: absolute; top: -18px; left: 18px; font-family: 'Permanent Marker'; font-size: 18px; background: #ffcc00; border: 3px solid #111; padding: 0 12px; transform: rotate(-4deg); }
	h2 { margin: 0; font-family: 'Luckiest Guy'; font-weight: 400; font-size: 36px; }
	input { font-family: 'Luckiest Guy'; font-size: 36px; padding: 10px 14px 4px; border: 4px solid #111; border-radius: 14px; text-align: center; width: 100%; min-width: 0; box-sizing: border-box; background: #fffdf3; outline: none; }
	input:focus { box-shadow: 0 0 0 5px #ffcc0099; }
	.years { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
	.yr { font-family: 'Luckiest Guy'; font-size: 26px; padding: 10px 20px 4px; background: #fff; border: 4px solid #111; border-radius: 14px; box-shadow: 3px 3px 0 #111; cursor: pointer; }
	.yr.on { background: var(--yellow); transform: rotate(-3deg) scale(1.08); }
	.note { margin: 0; font-size: 20px; background: #fff3c4; border: 3px solid #111; border-radius: 14px; padding: 6px 14px; }
	.note.good { background: #dcfce7; }
	.cols { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
	.cols button { width: 62px; height: 62px; border-radius: 50%; border: 4px solid #111; cursor: pointer; box-shadow: 3px 3px 0 #111; }
	.cols button.on { transform: scale(1.15) rotate(-6deg); box-shadow: 0 0 0 5px var(--yellow), 3px 3px 0 5px #111; }
	.msg { margin: 0; font-size: 21px; }
	.row { display: flex; gap: 14px; align-items: center; }
	.go { font-size: 32px; }

	.mine { display: flex; flex-direction: column; align-items: center; gap: 10px; }
	.label { font-family: 'Permanent Marker'; font-size: 18px; }
	.pcard { width: 230px; display: flex; flex-direction: column; align-items: center; padding: 16px 12px 16px; border-radius: 14px; background: color-mix(in srgb, var(--c) 22%, #fff); transform: rotate(2.5deg); transition: background .3s; }
	.yr-tag { position: absolute; top: -16px; right: 14px; z-index: 3; font-family: 'Permanent Marker'; font-size: 16px; background: #fff; border: 3px solid #111; padding: 0 10px; transform: rotate(5deg); }
	.burst { position: absolute; top: 8px; left: 50%; width: 210px; margin-left: -105px; animation: spin 14s linear infinite; }
	.burst svg { display: block; fill: color-mix(in srgb, var(--c) 45%, #fff); stroke: #111; stroke-width: 2; transition: fill .3s; }
	.av { position: relative; display: block; width: 100%; height: 200px; }
	.nm { position: relative; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: 'Luckiest Guy'; font-size: 38px; line-height: 1.1; color: var(--c); -webkit-text-stroke: 2.5px #111; paint-order: stroke fill; text-shadow: 4px 4px 0 #111; }
	.nm.empty { opacity: .35; }
	.pts { margin-top: 4px; font-family: 'Luckiest Guy'; font-size: 20px; background: #ffcc00; border: 3px solid #111; border-radius: 99px; padding: 2px 12px 0; box-shadow: 3px 3px 0 #111; transform: rotate(-2deg); }
	.pts small { font-family: 'Gochi Hand'; font-size: 15px; }
	.soon { margin: 4px 0 0; font-size: 18px; opacity: .7; text-align: center; }

	@keyframes jiggle { 0%, 100% { rotate: -5deg; } 50% { rotate: 5deg; } }
	@keyframes spin { to { rotate: 360deg; } }
	@keyframes pop { from { scale: .7; opacity: 0; } }
	@media (max-width: 1200px) { .stage { grid-template-columns: 200px minmax(0, 560px) 210px; gap: 24px; } .cat { width: 160px; } .pcard { width: 200px; } }
	@media (max-height: 820px) { h1 { font-size: 62px; } .card { min-height: 340px; } .cat { width: 160px; } .av { height: 170px; } }
	/* tablets: one column. Captain Kitty-Cat and his bubble side by side above the form, the player card below */
	@media (max-width: 1100px) {
		main { padding: 16px 18px 90px; gap: 12px; }
		.back { position: static; align-self: flex-start; }
		h1 { font-size: 60px; }
		.steps { flex-wrap: wrap; justify-content: center; }
		.stage { grid-template-columns: minmax(0, 640px); justify-content: center; gap: 22px; width: 100%; }
		.guide { flex-direction: row-reverse; justify-content: center; gap: 14px; }
		.cat { width: 120px; flex-shrink: 0; }
		.say { flex: 1; max-width: 460px; }
		.say::after { bottom: auto; left: auto; right: -24px; top: 40%; border: 10px solid transparent; border-left: 14px solid #111; }
		.card { min-height: 0; }
		.pcard { width: 190px; }
		.av { height: 160px; }
		.burst { width: 170px; margin-left: -85px; }
		.nm { font-size: 30px; }
	}
	/* phones: compact step dots, smaller everything, no sideways scrolling */
	@media (max-width: 700px) {
		main { padding: 12px 12px 90px; }
		h1 { font-size: 44px; }
		.steps { gap: 4px; font-size: 17px; flex-wrap: nowrap; }
		.steps li { padding: 2px 4px; }
		.steps li:not(.on) .lbl { display: none; }
		.steps .on { padding-right: 12px; }
		.steps li + li::before { display: none; }
		.cat { width: 86px; }
		.say { font-size: 17px; padding: 8px 12px; border-width: 3px; }
		.card { padding: 26px 14px 20px; gap: 14px; }
		h2 { font-size: 26px; }
		input { font-size: 26px; }
		input::placeholder { font-size: 19px; }
		.years { gap: 10px; }
		.yr { font-size: 20px; padding: 8px 10px 3px; }
		.note { font-size: 17px; }
		.cols { gap: 10px; }
		.cols button { width: 48px; height: 48px; }
		.go { font-size: 26px; }
		.mine { gap: 10px; }
		.pcard { width: 150px; padding: 12px 8px; }
		.av { height: 120px; }
		.burst { width: 130px; margin-left: -65px; }
		.nm { font-size: 24px; -webkit-text-stroke: 2px #111; text-shadow: 3px 3px 0 #111; }
		.pts { font-size: 16px; }
		.label { font-size: 15px; } .soon { font-size: 15px; }
	}
</style>
