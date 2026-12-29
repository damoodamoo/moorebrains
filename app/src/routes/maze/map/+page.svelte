<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import Map3D, { type RoomState } from '#lib/components/Map3D.svelte';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { music } from '#lib/audio/music.ts';
	import { roomById, ZONES } from '#lib/game/rooms.ts';

	let { data } = $props();
	const game = $derived(data.game);
	const done = $derived(game.runs.length);
	const finished = $derived(done >= game.rooms_target);
	const states = $derived(Object.fromEntries(game.runs.map((r) => [r.room_id, {
		outcome: r.outcome!, score: r.score, avatar: data.players.find((p) => p.id === r.player_id)?.avatar ?? ''
	}])) as Record<string, RoomState>);
	// rooms holding this week's words → "⭐ for Pip"
	const starred = $derived(Object.fromEntries(Object.entries(Object.groupBy(data.pins, (p) => p.roomId)).map(([room, ps]) => [room,
		'this week: ' + (ps ?? []).map((p) => data.players.find((x) => x.id === p.playerId)?.name).join(' & ')])));
	const pinsFor = (roomId: string, pid: string) => data.pins.find((p) => p.roomId === roomId && p.playerId === pid);

	let choosing = $state<string | null>(null);
	let domeEarly = $state(false);
	const room = $derived(choosing ? roomById(choosing) : null);

	onMount(() => music.play('maze'));

	const views: Record<string, AvatarView> = $state({});
	let going = $state<string | null>(null);
	function enter(playerId: string) {
		if (going) return;
		going = playerId;
		music.whoosh();
		views[playerId]?.play('cheer');
		setTimeout(() => goto(`/maze/room/${choosing}?player=${playerId}`).finally(() => (going = null)), 750);
	}
	function dome() {
		if (finished) { music.whoosh(); goto('/maze/dome'); }
		else domeEarly = true;
	}
	const count = (pid: string) => game.runs.filter((r) => r.player_id === pid).length;
</script>

<Map3D {states} {starred} crystals={game.crystals} onroom={(id) => { music.click(); choosing = id; }} ondome={dome} />

<header>
	<a class="title home" href="/maze">The Spelling Maze</a>
	<div class="progress">
		{#each Array(game.rooms_target) as _, i}
			{@const r = game.runs[i]}
			<span class="dot" class:on={!!r}>{r ? (r.outcome === 'crystal' ? '💎' : r.outcome === 'escaped' ? '🏃' : '🔒') : i + 1}</span>
		{/each}
	</div>
	<div class="crys"><a class="hof" href="/avatar">✨ Style Studio</a><a class="hof" href="/maze/scores">📈 Scores</a><span class="crystal" style="--s:20px"></span> × {game.crystals}</div>
</header>

{#if game.runs.length}
	<aside class="played">
		<h3>Rooms played</h3>
		{#each game.runs as r}
			{@const p = data.players.find((x) => x.id === r.player_id)}
			<div class="row out-{r.outcome}">
				<span>{r.outcome === 'crystal' ? '💎' : r.outcome === 'escaped' ? '🏃' : '🔒'}</span>
				<span class="nm">{p?.avatar} {roomById(r.room_id)?.name}</span>
				<b>{r.score}</b>
			</div>
		{/each}
	</aside>
{/if}

{#if finished}
	<div class="banner">
		<b>All {game.rooms_target} rooms done!</b>
		<button class="btn big" onclick={dome}>✨ To the Dome! ({game.crystals} 💎)</button>
	</div>
{:else}
	<div class="hint">Pick a glowing room · drag to spin the Maze · {game.rooms_target - done} rooms to go</div>
{/if}

{#if room}
	<div class="overlay" onclick={() => (choosing = null)} role="presentation">
		<div class="card" onclick={(e) => e.stopPropagation()} role="presentation">
			<div class="zone" style="color:{ZONES[room.zone].colour}">{ZONES[room.zone].name}</div>
			<h1>{room.name}</h1>
			<p>Who's going in? <a class="shoplink" href="/avatar">✨ Style Studio</a></p>
			<div class="who">
				{#each data.players as p}
					<button class="pick" class:going={going === p.id} style="--c:{p.colour}" onclick={() => enter(p.id)}
						onpointerenter={() => !going && views[p.id]?.play('wave')}>
						<span class="av"><AvatarView bind:this={views[p.id]} look={p.look} anim="ride" rim={p.colour} zoom={1.35} focus={0.68} /></span>{p.name}
						<small>{count(p.id)} room{count(p.id) === 1 ? '' : 's'} so far</small>
						{#if pinsFor(room.id, p.id)}<small class="wk">⭐ this week's words</small>{/if}
					</button>
				{/each}
			</div>
			<button class="btn ghost" onclick={() => (choosing = null)}>Not yet</button>
		</div>
	</div>
{/if}

{#if domeEarly}
	<div class="overlay">
		<div class="card">
			<h1>The Dome</h1>
			<p>You've done {done} of {game.rooms_target} rooms. Go to the Dome now with {game.crystals} 💎?</p>
			<button class="btn" onclick={() => goto('/maze/dome')}>Yes, go now</button>
			<button class="btn ghost" onclick={() => (domeEarly = false)}>Keep playing</button>
		</div>
	</div>
{/if}

<style>
	header { position: fixed; top: 0; left: 0; right: 0; display: flex; justify-content: space-between; align-items: center; padding: 16px 28px; background: linear-gradient(180deg, #000c, transparent); z-index: 5; }
	.home { font-size: 28px; color: var(--crystal); text-decoration: none; text-shadow: 0 0 14px #7ef9ff88; }
	.progress { display: flex; gap: 8px; }
	.dot { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: #0008; box-shadow: inset 0 0 0 2px #ffffff33; font-weight: 700; }
	.dot.on { background: #ffffff22; font-size: 22px; }
	.crys { font-size: 22px; display: flex; align-items: center; gap: 8px; margin-right: 60px; }
	.hof { font-size: 16px; color: #fff; text-decoration: none; background: #ffffff1a; padding: 6px 12px; border-radius: 99px; margin-right: 10px; }
	.hint { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); background: #000b; padding: 10px 20px; border-radius: 99px; z-index: 5; }
	.banner { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); display: flex; gap: 18px; align-items: center; background: #000c; padding: 14px 20px; border-radius: 22px; z-index: 5; font-size: 22px; animation: pop .5s; }
	.zone { font-family: 'Cinzel', serif; letter-spacing: 4px; text-transform: uppercase; }
	.who { display: flex; gap: 20px; justify-content: center; margin: 10px 0 24px; }
	.pick { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 200px; padding: 18px; border-radius: 22px; cursor: pointer; color: #fff; font-size: 26px; font-weight: 700; background: color-mix(in srgb, var(--c) 25%, #0d1126); border: 3px solid var(--c); transition: transform .15s; }
	.pick:hover { transform: translateY(-6px) scale(1.04); }
	.av { width: 200px; height: 230px; margin: -10px 0 -6px; pointer-events: none; }
	.pick { width: 240px; padding: 10px 18px 16px; }
	.pick.going { transform: scale(1.08); box-shadow: 0 0 40px var(--c); }
	.shoplink { margin-left: 10px; font-size: 15px; color: #fff; background: #ffffff1a; padding: 4px 10px; border-radius: 99px; text-decoration: none; }
	.pick small { font-size: 14px; font-weight: 400; opacity: .8; }
	.pick .wk { background: var(--gold); color: var(--ink); padding: 2px 8px; border-radius: 99px; font-weight: 700; opacity: 1; }
	.played { position: fixed; left: 18px; top: 84px; z-index: 5; background: #0b0f1ed9; border: 1px solid #ffffff22; border-radius: 16px; padding: 10px 14px; min-width: 250px; }
	.played h3 { margin: 0 0 6px; font-size: 14px; letter-spacing: 2px; text-transform: uppercase; opacity: .7; }
	.played .row { display: flex; gap: 8px; align-items: center; padding: 4px 0; font-size: 16px; }
	.played .nm { flex: 1; }
	.played b { color: var(--gold); font-variant-numeric: tabular-nums; }

	/* ---- tablets and phones ---- */
	@media (max-width: 1100px) {
		header { padding: 12px 18px 12px 60px; gap: 12px; }
		.home { font-size: 24px; }
		.crys { margin-right: 0; }
	}
	.home, .hof { white-space: nowrap; }
	@media (max-width: 900px) {
		header { flex-wrap: wrap; justify-content: center; row-gap: 8px; }
		.home { width: 100%; text-align: center; }
		.played { top: 124px; }
	}
	@media (max-width: 700px) {
		header { flex-wrap: wrap; justify-content: center; padding: 10px 12px; gap: 8px; }
		.home { font-size: 22px; width: 100%; text-align: center; }
		.dot { width: 34px; height: 34px; font-size: 15px; }
		.dot.on { font-size: 18px; }
		.crys { font-size: 18px; gap: 6px; }
		.hof { font-size: 14px; padding: 8px 10px; margin-right: 2px; }
		.played { top: auto; bottom: 74px; left: 10px; right: 10px; min-width: 0; padding: 6px 12px; max-height: 26vh; overflow: auto; }
		.played .row { font-size: 14px; padding: 2px 0; }
		.hint { bottom: 14px; width: calc(100% - 140px); text-align: center; font-size: 14px; padding: 8px 12px; border-radius: 16px; }
		.banner { bottom: 74px; flex-direction: column; gap: 10px; width: calc(100% - 24px); font-size: 19px; text-align: center; }
		.who { flex-wrap: wrap; gap: 10px; margin: 8px 0 16px; }
		.pick, .pick:hover { width: calc(50% - 5px); min-width: 140px; padding: 8px 8px 12px; font-size: 21px; transform: none; }
		.av { width: 120px; height: 140px; margin: -6px 0 -4px; }
		.shoplink { display: inline-block; margin: 6px 0 0; padding: 8px 12px; }
	}
</style>
