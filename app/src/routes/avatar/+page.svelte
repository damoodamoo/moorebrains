<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import IntroComic from '#lib/components/IntroComic.svelte';
	import { ITEMS, SLOTS, itemById, type Item, type Look, type SlotId } from '#lib/avatar/catalog.ts';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';
	import { ICONS } from '#lib/icons.ts';

	let { data } = $props();

	// local, editable copies of each player's wallet + look
	// svelte-ignore state_referenced_locally
	let players = $state(data.players.map((p) => ({ ...p, look: { ...p.look }, saved: JSON.stringify(p.look) })));
	// svelte-ignore state_referenced_locally
	let who = $state(data.who);
	let slot = $state<SlotId>('head');
	let ride = $state(false);
	let confetti = $state(0);
	let group = $state<'me' | 'clothes' | 'extras' | 'fun'>('me');
	const GROUPS = [['me', '🙂 Me'], ['clothes', '👗 Clothes'], ['extras', '🎩 Extras'], ['fun', '🛹 Fun']] as const;
	let toast = $state('');
	let view = $state<AvatarView>();

	const me = $derived(players.find((p) => p.id === who) ?? players[0]);
	const owned = (it: Item) => (it.price === 0 && it.unlockAt === 0) || me.wallet.owned.includes(it.id);
	const unlocked = (it: Item) => me.wallet.earned >= it.unlockAt;
	const items = $derived(ITEMS.filter((i) => i.slot === slot).sort((a, b) => a.unlockAt - b.unlockAt || a.price - b.price));
	const slotInfo = $derived(SLOTS.find((s) => s.id === slot)!);
	const notOwned = $derived(Object.values(me.look).filter((id): id is string => !!id && !owned(itemById(id)!)));
	const dirty = $derived(JSON.stringify(me.look) !== me.saved);
	const lockedCount = (s: SlotId) => ITEMS.filter((i) => i.slot === s && !owned(i)).length;

	// your hero name: animal mash-up + costume, e.g. "Super Shark-Pip"
	// options that can't show on the current look are hidden: animal heads have fur (not skin or hair),
	// your own head has no fur, and a costume covers your top and bottoms
	const COVERED = ['top', 'topColour', 'bottom', 'bottomColour'];
	const hidden = (s: SlotId) => (animal ? s === 'skin' || s === 'hair' || s === 'hairColour' : s === 'fur') || (!!me.look.outfit && COVERED.includes(s));
	const firstIn = (g: string) => SLOTS.find((s) => s.group === g && !hidden(s.id))!.id;
	$effect(() => { if (hidden(slot)) slot = firstIn(group); });
	const TITLES: Record<string, (n: string) => string> = {
		'outfit-hero': (n) => `Super ${n}`, 'outfit-chef': (n) => `Chef ${n}`, 'outfit-ninja': (n) => `Ninja ${n}`, 'outfit-robot': (n) => `Robo-${n}`,
		'outfit-astronaut': (n) => `Astro-${n}`, 'outfit-wizard': (n) => `${n} the Wizard`, 'outfit-knight': (n) => `Sir ${n}`, 'outfit-pirate': (n) => `Captain ${n}`,
		'outfit-princess': (n) => `Princess ${n}`, 'outfit-ballerina': (n) => `Prima ${n}`
	};
	const animal = $derived(me.look.head && me.look.head !== 'head-kid' ? itemById(me.look.head) : null);
	const heroName = $derived.by(() => {
		const base = animal ? `${animal.name}-${me.name}` : me.name;
		return (me.look.outfit && TITLES[me.look.outfit]?.(base)) || base;
	});
	// change your own name
	let naming = $state(false), newName = $state(''), nameErr = $state(''), nameBusy = $state(false);
	function startRename() { newName = me.name; nameErr = ''; naming = true; music.click(); }
	async function rename(e: SubmitEvent) {
		e.preventDefault();
		if (nameBusy) return;
		if (newName.trim() === me.name) { naming = false; return; }
		nameBusy = true;
		type Renamed = { ok: boolean; name?: string; reason?: string };
		const r: Renamed = await post<Renamed>('/api/avatar', { action: 'rename', playerId: me.id, name: newName }).catch(() => ({ ok: false, reason: 'Oops, try again!' }));
		nameBusy = false;
		if (!r.ok) { nameErr = r.reason ?? 'Hmm, try another name.'; music.wrong(); return; }
		me.name = r.name!; naming = false; music.crystal(); view?.play('cheer');
		say(`Hello, ${me.name}! ✨`);
	}
	function surprise() {
		const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
		me.look.head = pick(ITEMS.filter((i) => i.slot === 'head' && owned(i))).id;
		const outfits = ITEMS.filter((i) => i.slot === 'outfit' && owned(i));
		me.look.outfit = outfits.length && Math.random() < 0.7 ? pick(outfits).id : null;
		const furs = ITEMS.filter((i) => i.slot === 'fur' && owned(i));
		me.look.fur = me.look.head !== 'head-kid' && Math.random() < 0.5 ? pick(furs).id : null;
		music.click(); view?.play('cheer');
	}

	onMount(() => music.play('maze'));

	let toastT = 0;
	function say(t: string) { toast = t; clearTimeout(toastT); toastT = window.setTimeout(() => (toast = ''), 2600); }

	function wear(it: Item | null) {
		music.click();
		me.look[slot] = it ? it.id : null;
		if (slot === 'ride') ride = !!it; // hop on to try it out (or off, for none)
		if (it && !owned(it)) say(unlocked(it) ? `Trying on ${it.name} — buy it to keep it!` : `Just looking! ${it.name} unlocks at ${it.unlockAt} points.`);
	}

	async function buy(it: Item) {
		const r = await post<{ ok: boolean; reason?: string; wallet: typeof me.wallet }>('/api/avatar', { action: 'buy', playerId: me.id, itemId: it.id });
		if (!r.ok) { music.wrong(); say(r.reason ?? 'Not yet!'); return; }
		me.wallet = r.wallet;
		me.look[slot] = it.id;
		music.crystal();
		view?.play('cheer');
		confetti++;
		say(`🎉 You bought ${it.name}!`);
		await save(true);
	}

	async function save(quiet = false) {
		const r = await post<{ look: Look }>('/api/avatar', { action: 'save', playerId: me.id, look: me.look });
		me.saved = JSON.stringify(me.look);
		setTimeout(portrait, 900); // after the new look has rendered
		if (!quiet) { view?.play('wave'); say('Looking good! Saved. ✨'); }
		void r;
	}

	async function portrait() {
		const image = view?.snapshot();
		if (image) await post('/api/avatar', { action: 'thumb', playerId: me.id, image }).catch(() => {});
	}
	onMount(() => { if (!me.thumb) setTimeout(portrait, 2500); });

	function undo() { me.look = JSON.parse(me.saved); }

	// first visit, straight after signing up: build your character, press "I'm done!",
	// then (Year 6) the intro comic explains how SATs Cats works, then the hub
	const welcome = page.url.searchParams.has('welcome');
	let intro = $state(false);
	async function done() {
		if (notOwned.length) { music.wrong(); say('Take off the things you don’t own yet first!'); return; }
		if (dirty) await save(true);
		music.crystal(); view?.play('cheer');
		if (me.year === 6) setTimeout(() => (intro = true), 500);
		else setTimeout(() => goto('/', { invalidateAll: true }), 500);
	}
	function switchTo(id: string) { who = id; ride = false; }
</script>

<svelte:head><title>Style Studio · SATs Cats</title></svelte:head>

<div class="shop comic">
	<header>
		{#if welcome}
			<h1 class="c-title">Make your hero!</h1>
			<p class="welcome c-bubble">Pick a head, clothes and extras. Try <b>🎲 Surprise me</b>! You can change it any time.</p>
			<button class="c-btn done" style="--bg:var(--green)" onclick={done}>I'm done! ➜</button>
		{:else}
		<a class="c-btn small ghost home" href="/">← SATs Cats</a>
		<h1 class="c-title">Style Studio!</h1>
		<nav>
			{#each players as p}
				<button class="tab c-chip" class:on={p.id === who} style="--c:{p.colour}" onclick={() => switchTo(p.id)}>{p.name}</button>
			{/each}
		</nav>
		{/if}
	</header>

	<section class="stage c-panel" style="--c:{me.colour}">
		{#if naming}
			<form class="rename" onsubmit={rename}>
				<label for="newname">My name is…</label>
				<input id="newname" bind:value={newName} maxlength="14" autocomplete="off" spellcheck="false" />
				<button class="c-btn small" style="--bg:var(--green)" disabled={nameBusy}>Save</button>
				<button type="button" class="c-btn small ghost" onclick={() => (naming = false)}>Cancel</button>
				{#if nameErr}<p class="c-bubble err">{nameErr}</p>{/if}
			</form>
		{:else}
			<div class="hero c-title" data-testid="hero-name">{heroName}! <button class="pencil" onclick={startRename} title="Change my name" aria-label="Change my name">{@html ICONS.pencil}</button></div>
		{/if}
		<div class="inner">
			{#key me.id}
				<div class="holder"><AvatarView bind:this={view} look={me.look} anim={ride ? 'ride' : 'idle'} roam rim={me.colour} zoom={0.82} focus={0.58} {confetti} /></div>
			{/key}
		</div>
		<div class="wallet c-sticker">⭐ <b data-testid="balance">{me.wallet.balance}</b> points to spend</div>
		<small class="earned">{me.wallet.earned} earned in all games · play more to unlock more!</small>
		<div class="controls">
			<button class="c-btn small" style="--bg:var(--blue)" onclick={() => { ride = !ride; music.click(); }}>{ride ? '🧍 Stand' : '🛹 Ride!'}</button>
			<button class="c-btn small" style="--bg:var(--green)" onclick={() => view?.play('wave')}>👋 Wave</button>
			<button class="c-btn small" style="--bg:var(--purple)" onclick={() => view?.play('cheer')}>🙌 Cheer</button>
			<button class="c-btn small" style="--bg:var(--pink)" onclick={() => view?.play('dance')}>💃 Dance</button>
			<button class="c-btn small" style="--bg:var(--yellow); color:var(--ink)" onclick={surprise}>🎲 Surprise me</button>
		</div>
		<div class="savebar">
			{#if notOwned.length}
				<span class="c-bubble warn">Trying on {notOwned.length} thing{notOwned.length === 1 ? '' : 's'} you don't own yet!</span>
				<button class="c-btn small ghost" onclick={undo}>Take them off</button>
			{:else if dirty}
				<button class="c-btn" style="--bg:var(--green)" onclick={() => save()}>💾 Save my look</button>
				<button class="c-btn small ghost" onclick={undo}>Undo</button>
			{:else}
				<span class="c-sticker ok">✓ Saved</span>
			{/if}
		</div>
	</section>

	<section class="racks">
		<div class="groups">
			{#each GROUPS as [g, label]}
				<button class="grp c-btn small" class:on={group === g} style="--bg:{group === g ? 'var(--red)' : '#fff'}" onclick={() => { group = g; slot = firstIn(g); music.click(); }}>{label}</button>
			{/each}
		</div>
		<div class="slots">
			{#each SLOTS.filter((s) => s.group === group && !hidden(s.id)) as s}
				<button class="slot c-chip" class:on={s.id === slot} onclick={() => { slot = s.id; music.click(); }}>
					<span>{s.icon}</span>{s.name}
					{#if lockedCount(s.id)}<i>{lockedCount(s.id)}</i>{/if}
				</button>
			{/each}
		</div>
		{#if animal && slot === 'head'}
			<p class="note c-bubble">{animal.name}s have fur instead of skin and hair: dye it in <button class="linkish" onclick={() => (slot = 'fur')}>Fur colour</button>. Eyes and face paint still work! <button class="linkish" onclick={() => { me.look.head = 'head-kid'; }}>Be me again</button></p>
		{/if}
		{#if me.look.outfit && slot === 'outfit'}
			<p class="note c-bubble">Your costume covers your top and bottoms. <button class="linkish" onclick={() => { me.look.outfit = null; }}>Take the costume off</button> to choose them again.</p>
		{/if}
		<div class="grid">
			{#if slotInfo.optional}
				<button class="item" class:worn={!me.look[slot]} onclick={() => wear(null)}>
					<span class="ic">🚫</span><span class="nm">None</span>
				</button>
			{/if}
			{#each items as it, n (it.id)}
				{@const have = owned(it)}
				{@const open = unlocked(it)}
				<div class="item" class:worn={me.look[slot] === it.id} class:locked={!open} class:have role="button" tabindex="0" style="--t:{((n * 7) % 5) - 2}deg"
					onclick={() => wear(it)} onkeydown={(e) => e.key === 'Enter' && wear(it)} data-item={it.id}>
					{#if it.colour}<span class="sw" style="background:{it.colour}"></span>{:else}<span class="ic">{it.icon}</span>{/if}
					<span class="nm">{it.name}</span>
					{#if have}
						<span class="tag own">{me.look[slot] === it.id ? 'Wearing!' : 'Yours'}</span>
					{:else if !open}
						<span class="tag lock">🔒 {it.unlockAt} pts</span>
					{:else}
						<button class="tag buy" disabled={me.wallet.balance < it.price} onclick={(e) => { e.stopPropagation(); buy(it); }}>
							Buy ⭐{it.price}
						</button>
					{/if}
				</div>
			{/each}
		</div>
	</section>
</div>

{#if toast}<div class="toast c-bubble">{toast}</div>{/if}

{#if intro}<IntroComic name={me.name} look={me.look} colour={me.colour} ondone={() => goto('/', { invalidateAll: true })} />{/if}

<style>
	.shop { height: 100vh; display: grid; grid-template-columns: minmax(380px, 1fr) 1.25fr; grid-template-rows: auto 1fr; gap: 0 34px; padding: 0 34px 26px 100px; overflow: hidden; }
	.welcome { margin: 0; flex: 1; font-size: 22px; }
	.done { font-size: 34px; animation: throb 1.4s ease-in-out infinite; }
	@keyframes throb { 50% { scale: 1.06; } }
	header { grid-column: 1 / -1; display: flex; align-items: center; gap: 22px; padding: 26px 0 16px; }
	h1 { margin: 0; font-size: 58px; flex: 1; --c: var(--yellow); transform: rotate(-2deg); }
	nav { display: flex; gap: 10px; align-items: center; }
	.tab { font-family: 'Luckiest Guy'; font-size: 24px; padding: 4px 20px 0; }
	.tab.on { background: var(--c); color: #fff; -webkit-text-stroke: 1px var(--ink); }

	.stage { min-height: 0; transform: rotate(-0.6deg); background: color-mix(in srgb, var(--c) 16%, #fff); }
	.inner { position: absolute; inset: 0; border-radius: 14px; overflow: hidden;
		background: radial-gradient(circle at 50% 78%, color-mix(in srgb, var(--c) 35%, transparent) 0, transparent 50%),
			repeating-linear-gradient(45deg, transparent 0 14px, #0000000a 14px 16px); }
	.holder { position: absolute; inset: 0; }
	.wallet { position: absolute; top: -14px; left: 18px; font-size: 22px; padding: 2px 14px; z-index: 3; }
	.wallet b { font-family: 'Luckiest Guy'; font-size: 28px; }
	.pencil { pointer-events: auto; vertical-align: middle; display: inline-grid; place-items: center; background: #fff; border: 3px solid #111; border-radius: 50%; width: 40px; height: 40px; padding: 0; cursor: pointer; box-shadow: 2px 2px 0 #111; transform: rotate(6deg); }
	.pencil :global(.cico) { width: 26px; height: 26px; vertical-align: 0; }
	.pencil:hover { transform: rotate(-6deg) scale(1.1); }
	.rename { position: absolute; top: 58px; left: 20px; right: 150px; z-index: 4; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; background: #fff; border: 4px solid #111; border-radius: 14px; padding: 10px 12px; box-shadow: 4px 4px 0 #111; }
	.rename label { font-family: 'Luckiest Guy', cursive; font-size: 18px; width: 100%; }
	.rename input { flex: 1; min-width: 0; font: inherit; font-size: 22px; padding: 4px 10px; border: 3px solid #111; border-radius: 10px; }
	.rename .err { width: 100%; margin: 4px 0 0; color: #c00; }
	.hero { position: absolute; top: 64px; left: 24px; right: 150px; z-index: 3; font-size: 34px; --c: var(--yellow); transform: rotate(-2deg); pointer-events: none; }
	.earned { position: absolute; top: 34px; left: 24px; font-size: 18px; z-index: 3; }
	.controls { position: absolute; top: 18px; right: 18px; display: flex; flex-direction: column; gap: 10px; z-index: 3; }
	.savebar { position: absolute; bottom: 18px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; white-space: nowrap; z-index: 3; }
	.warn { font-size: 19px; } .ok { font-size: 20px; }

	.racks { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
	.groups { display: flex; gap: 10px; }
	.grp:not(.on) { color: var(--ink); }
	.grp.on { transform: rotate(-2deg); }
	.note { margin: 0; font-size: 19px; }
	.linkish { background: none; border: 0; color: var(--red); text-decoration: underline; cursor: pointer; font: inherit; }
	.slots { display: flex; flex-wrap: wrap; gap: 10px; }
	.slot { position: relative; display: flex; align-items: center; gap: 6px; font-size: 19px; }
	.slot span { font-size: 20px; }
	.slot i { position: absolute; top: -10px; right: -8px; font-style: normal; font-family: 'Luckiest Guy'; font-size: 13px; background: var(--red); color: #fff; border: 2px solid var(--ink); padding: 1px 6px 0; border-radius: 99px; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 18px; overflow: auto; padding: 10px 12px 16px 6px; align-content: start; }
	.item { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px 10px; border-radius: 14px; cursor: pointer; color: var(--ink); font: inherit;
		background: #fff; border: 4px solid var(--ink); box-shadow: 4px 5px 0 var(--ink); transform: rotate(var(--t, 0deg)); transition: transform .12s; }
	.item:hover { transform: rotate(0deg) scale(1.05); }
	.item.worn { background: #fff6c2; box-shadow: 4px 5px 0 var(--ink), 0 0 0 5px var(--yellow); }
	.item.locked { background: #f1ede4; }
	.item.locked .ic, .item.locked .sw { filter: grayscale(1) opacity(.55); }
	.ic { font-size: 44px; line-height: 1; }
	.sw { width: 46px; height: 46px; border-radius: 50%; border: 3px solid var(--ink); box-shadow: inset 0 -6px 10px #0003; }
	.nm { font-size: 19px; text-align: center; line-height: 1.05; }
	.tag { font-family: 'Luckiest Guy'; font-size: 15px; padding: 2px 10px 0; border-radius: 99px; border: 2px solid var(--ink); }
	.own { background: var(--green); color: #fff; }
	.lock { background: #fff; color: #555; }
	.buy { background: var(--yellow); color: var(--ink); cursor: pointer; box-shadow: 2px 2px 0 var(--ink); }
	.buy:disabled { opacity: .45; cursor: not-allowed; }
	/* landscape tablets: still side by side, just tighter */
	@media (max-width: 1100px) {
		.shop { grid-template-columns: minmax(320px, 1fr) 1.15fr; gap: 0 22px; padding: 0 20px 20px 60px; }
		header { flex-wrap: wrap; gap: 10px 16px; padding: 18px 0 12px; }
		h1 { font-size: 46px; }
		.welcome { font-size: 19px; }
		.groups { flex-wrap: wrap; }
		/* the action buttons go in a row under the character instead of over it */
		.holder { top: 70px; bottom: 150px; }
		.hero { top: 58px; right: 12px; font-size: 28px; }
		.earned { top: 32px; right: 12px; font-size: 14px; }
		.controls { top: auto; bottom: 66px; left: 8px; right: 8px; flex-direction: row; flex-wrap: wrap; justify-content: center; gap: 6px; }
		.controls :global(.c-btn) { font-size: 15px; padding: 4px 10px 1px; }
		.savebar { bottom: 12px; }
	}
	/* portrait tablets and phones: the stage on top, the clothes rail underneath, and the page scrolls.
	   "I'm done!" floats at the bottom so it's always in reach */
	@media (max-width: 900px) {
		.rename { right: 12px; }
		.shop { overflow: hidden auto; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto; gap: 22px; padding: 0 20px 100px; }
		.welcome { order: 3; flex-basis: 100%; }
		.stage { height: min(520px, 56vh); }
		.grid { overflow: visible; }
		.done { position: fixed; z-index: 30; bottom: 12px; left: 50%; translate: -50% 0; }
	}
	@media (max-width: 700px) {
		.shop { padding: 0 12px 100px; gap: 18px; }
		h1 { font-size: 34px; flex-basis: 100%; }
		.done { font-size: 24px; padding: 6px 16px 2px; white-space: nowrap; }
		.welcome { font-size: 17px; }
		nav { flex-wrap: wrap; }
		.tab { font-size: 19px; padding: 3px 14px 0; }
		.stage { height: 470px; }
		.hero { font-size: 26px; }
		.wallet { font-size: 18px; } .wallet b { font-size: 22px; }
		.grp { font-size: 17px; }
		.slot { font-size: 16px; } .slot span { font-size: 17px; }
		.grid { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 12px; padding: 8px 4px 12px; }
		.item { padding: 10px 6px 8px; }
		.ic { font-size: 34px; } .sw { width: 38px; height: 38px; }
		.nm { font-size: 16px; }
		.toast { left: 12px; right: 12px; bottom: 76px; font-size: 18px; }
	}
	.toast { position: fixed; bottom: 30px; right: 80px; font-size: 22px; z-index: 20; animation: pop .3s; color: #111; font-family: 'Gochi Hand', cursive; --ink: #111; }
</style>
