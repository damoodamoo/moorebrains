<script lang="ts">
	import { onMount } from 'svelte';
	import AvatarView from '#lib/components/AvatarView.svelte';
	import { ITEMS, SLOTS, itemById, type Item, type Look, type SlotId } from '#lib/avatar/catalog.ts';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();

	// local, editable copies of each player's wallet + look
	// svelte-ignore state_referenced_locally
	let players = $state(data.players.map((p) => ({ ...p, look: { ...p.look }, saved: JSON.stringify(p.look) })));
	// svelte-ignore state_referenced_locally
	let who = $state(data.who);
	let slot = $state<SlotId>('hair');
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

	onMount(() => music.play('maze'));

	let toastT = 0;
	function say(t: string) { toast = t; clearTimeout(toastT); toastT = window.setTimeout(() => (toast = ''), 2600); }

	function wear(it: Item | null) {
		music.click();
		me.look[slot] = it ? it.id : null;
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
		if (!quiet) { view?.play('wave'); say('Looking good! Saved. ✨'); }
		void r;
	}

	function undo() { me.look = JSON.parse(me.saved); }
	function switchTo(id: string) { who = id; ride = false; }
</script>

<svelte:head><title>Style Studio · The Spelling Maze</title></svelte:head>

<div class="shop">
	<header>
		<a class="title home" href="/">The Spelling Maze</a>
		<h1>✨ Style Studio</h1>
		<nav>
			{#each players as p}
				<button class="tab" class:on={p.id === who} style="--c:{p.colour}" onclick={() => switchTo(p.id)}>{p.name}</button>
			{/each}
			<a class="back" href="/">🏠 Home</a>
		</nav>
	</header>

	<section class="stage" style="--c:{me.colour}">
		{#key me.id}
			<div class="holder"><AvatarView bind:this={view} look={me.look} anim={ride ? 'ride' : 'idle'} spin rim={me.colour} zoom={0.95} {confetti} /></div>
		{/key}
		<div class="wallet">
			<div><span class="coin">⭐</span><b data-testid="balance">{me.wallet.balance}</b> points to spend</div>
			<small>{me.wallet.earned} earned in total · spell more words to unlock more gear!</small>
		</div>
		<div class="controls">
			<button class="btn ghost" onclick={() => { ride = !ride; music.click(); }}>{ride ? '🧍 Stand' : '🛹 Ride!'}</button>
			<button class="btn ghost" onclick={() => view?.play('wave')}>👋 Wave</button>
			<button class="btn ghost" onclick={() => view?.play('cheer')}>🙌 Cheer</button>
			<button class="btn ghost" onclick={() => view?.play('dance')}>💃 Dance</button>
		</div>
		<div class="savebar">
			{#if notOwned.length}
				<span class="warn">You're trying on {notOwned.length} thing{notOwned.length === 1 ? '' : 's'} you don't own yet</span>
				<button class="btn ghost" onclick={undo}>Take them off</button>
			{:else if dirty}
				<button class="btn" onclick={() => save()}>💾 Save my look</button>
				<button class="btn ghost" onclick={undo}>Undo</button>
			{:else}
				<span class="ok">✓ Saved</span>
			{/if}
		</div>
		<small class="drag">drag to spin</small>
	</section>

	<section class="racks">
		<div class="groups">
			{#each GROUPS as [g, label]}
				<button class="grp" class:on={group === g} onclick={() => { group = g; slot = SLOTS.find((s) => s.group === g)!.id; music.click(); }}>{label}</button>
			{/each}
		</div>
		<div class="slots">
			{#each SLOTS.filter((s) => s.group === group) as s}
				<button class="slot" class:on={s.id === slot} onclick={() => { slot = s.id; music.click(); }}>
					<span>{s.icon}</span>{s.name}
					{#if lockedCount(s.id)}<i>{lockedCount(s.id)}</i>{/if}
				</button>
			{/each}
		</div>
		{#if me.look.outfit && ['top', 'topColour', 'bottom', 'bottomColour'].includes(slot)}
			<p class="note">You're wearing a costume, so it covers your top and bottoms. <button class="linkish" onclick={() => { me.look.outfit = null; }}>Take the costume off</button></p>
		{/if}
		<div class="grid">
			{#if slotInfo.optional}
				<button class="item" class:worn={!me.look[slot]} onclick={() => wear(null)}>
					<span class="ic">🚫</span><span class="nm">None</span>
				</button>
			{/if}
			{#each items as it (it.id)}
				{@const have = owned(it)}
				{@const open = unlocked(it)}
				<div class="item" class:worn={me.look[slot] === it.id} class:locked={!open} class:have role="button" tabindex="0"
					onclick={() => wear(it)} onkeydown={(e) => e.key === 'Enter' && wear(it)} data-item={it.id}>
					{#if it.colour}<span class="sw" style="background:{it.colour}"></span>{:else}<span class="ic">{it.icon}</span>{/if}
					<span class="nm">{it.name}</span>
					{#if have}
						<span class="tag own">{me.look[slot] === it.id ? 'Wearing' : 'Yours'}</span>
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

{#if toast}<div class="toast">{toast}</div>{/if}

<style>
	.shop { min-height: 100vh; display: grid; grid-template-columns: minmax(380px, 1fr) 1.2fr; grid-template-rows: auto 1fr; gap: 0 24px; padding: 0 28px 24px;
		background: radial-gradient(ellipse at 25% 60%, #2a2350 0%, #0d1126 70%); }
	header { grid-column: 1 / -1; display: flex; align-items: center; gap: 24px; padding: 16px 0; }
	.home { font-size: 24px; color: var(--crystal); text-decoration: none; text-shadow: 0 0 14px #7ef9ff88; }
	h1 { margin: 0; font-size: 30px; flex: 1; }
	nav { display: flex; gap: 10px; align-items: center; }
	.tab { font-size: 20px; font-weight: 700; padding: 8px 20px; border-radius: 99px; color: #fff; cursor: pointer; background: #ffffff14; border: 2px solid var(--c); }
	.tab.on { background: var(--c); }
	.back { color: #fff; margin-left: 12px; text-decoration: none; background: #ffffff1a; padding: 8px 14px; border-radius: 99px; }

	.stage { position: relative; border-radius: 28px; overflow: hidden; min-height: 560px;
		background: radial-gradient(circle at 50% 75%, color-mix(in srgb, var(--c) 35%, transparent) 0%, transparent 55%),
			repeating-linear-gradient(90deg, #ffffff06 0 2px, transparent 2px 60px), linear-gradient(180deg, #1c1940, #121633);
		box-shadow: inset 0 0 0 2px #ffffff18; }
	.holder { position: absolute; inset: 0; }
	.wallet { position: absolute; top: 16px; left: 18px; max-width: calc(100% - 190px); background: #000a; padding: 10px 16px; border-radius: 16px; }
	.wallet div { font-size: 20px; display: flex; align-items: center; gap: 8px; }
	.wallet b { font-size: 30px; color: var(--gold); font-variant-numeric: tabular-nums; }
	.wallet small { opacity: .75; }
	.controls { position: absolute; top: 16px; right: 16px; display: flex; flex-direction: column; gap: 8px; }
	.savebar { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; background: #000b; padding: 8px 14px; border-radius: 99px; white-space: nowrap; }
	.warn { color: #ffd479; } .ok { color: #8f8; padding: 4px 10px; }
	.drag { position: absolute; bottom: 70px; left: 50%; transform: translateX(-50%); opacity: .5; }

	.racks { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
	.groups { display: flex; gap: 8px; }
	.grp { font-size: 18px; font-weight: 700; padding: 8px 18px; border-radius: 99px; color: #fff; cursor: pointer; background: #ffffff10; border: 2px solid #ffffff22; }
	.grp.on { background: var(--crystal); color: var(--ink); border-color: var(--crystal); }
	.note { margin: 0; background: #ffd24722; border: 1px solid #ffd24766; padding: 8px 12px; border-radius: 12px; }
	.linkish { background: none; border: 0; color: var(--gold); text-decoration: underline; cursor: pointer; font: inherit; }
	.slots { display: flex; flex-wrap: wrap; gap: 8px; }
	.slot { position: relative; display: flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 14px; font-size: 16px; color: #fff; cursor: pointer; background: #ffffff10; border: 2px solid transparent; }
	.slot span { font-size: 20px; }
	.slot.on { background: #ffffff26; border-color: var(--crystal); }
	.slot i { position: absolute; top: -7px; right: -6px; font-style: normal; font-size: 11px; background: #555a; padding: 1px 6px; border-radius: 99px; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; overflow: auto; padding: 4px; align-content: start; }
	.item { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px 10px; border-radius: 18px; cursor: pointer; color: #fff;
		background: #ffffff0f; border: 2px solid #ffffff1a; transition: transform .12s, background .12s; font: inherit; }
	.item:hover { transform: translateY(-3px); background: #ffffff1c; }
	.item.worn { border-color: var(--gold); background: #ffd2471f; box-shadow: 0 0 18px #ffd24744; }
	.item.locked .ic, .item.locked .sw { filter: grayscale(1) brightness(.6); }
	.ic { font-size: 44px; line-height: 1; }
	.sw { width: 44px; height: 44px; border-radius: 50%; box-shadow: inset 0 -6px 10px #0005, 0 0 0 3px #fff3; }
	.nm { font-size: 15px; font-weight: 700; text-align: center; }
	.tag { font-size: 13px; padding: 3px 10px; border-radius: 99px; border: 0; font-weight: 700; }
	.own { background: #2e7d32; color: #fff; }
	.lock { background: #0007; color: #ccc; }
	.buy { background: var(--gold); color: var(--ink); cursor: pointer; }
	.buy:disabled { opacity: .45; cursor: not-allowed; }
	.toast { position: fixed; bottom: 30px; right: 30px; background: #000d; border: 2px solid var(--gold); padding: 12px 20px; border-radius: 16px; font-size: 18px; z-index: 20; animation: pop .3s; }
</style>
