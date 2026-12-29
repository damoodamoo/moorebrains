<script lang="ts">
	import { goto } from '$app/navigation';
	import { onDestroy, onMount } from 'svelte';
	import Room3D, { type Prop } from '#lib/components/Room3D.svelte';
	import Puzzle, { type PuzzleResult } from '#lib/components/Puzzle.svelte';
	import Exercise from '#lib/components/Exercise.svelte';
	import { music } from '#lib/audio/music.ts';
	import { say, stopSpeaking } from '#lib/audio/speech.ts';
	import { roomScore, seeded, shuffle } from '#lib/game/engine.ts';
	import { post } from '#lib/api.ts';
	import { ROOM_SECONDS, SLOTS } from '#lib/game/rooms.ts';
	import { preloadZone } from '#lib/three/room.ts';
	import manifest from '#lib/three/manifest.json';
	import type { Challenge, Outcome } from '#lib/server/spelling.ts';

	let { data } = $props();
	const { room, zone, player } = data;

	type Phase = 'intro' | 'play' | 'result' | 'exercise';
	let phase = $state<Phase>('intro');
	let runId = 0;
	let challenges = $state<Challenge[]>([]);
	let roomProps = $state<Prop[]>([]);
	let results = $state<(PuzzleResult | null)[]>([]);
	let active = $state<number | null>(null);
	let secs = $state(ROOM_SECONDS);
	let lit = $state(false);
	let outcome = $state<Outcome | null>(null);
	let toast = $state('');
	let scene: Room3D | undefined = $state();
	let timer: ReturnType<typeof setInterval> | undefined;

	const solved = $derived(results.filter((r) => r?.solved).length);
	const score = $derived(roomScore(results));
	const pinnedCount = $derived(data.pinned);
	const resolved = $derived(results.filter(Boolean).length);
	const exitOpen = $derived(phase === 'play' && challenges.length > 0 && resolved === challenges.length);
	const lastRoom = $derived(data.roomsLeft <= 1);
	const clock = $derived(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);

	onMount(() => {
		music.play('maze');
		preloadZone(zone.id); // fetch the 3D models while the intro is showing
		setTimeout(() => say(`${player.name}, welcome to ${room.name}. You have five minutes to find and solve ten spellings. Are you ready?`), 400);
	});
	onDestroy(() => { clearInterval(timer); stopSpeaking(); });

	async function enter() {
		music.unlock(); music.doorOpen(); stopSpeaking();
		let r: { runId: number; challenges: Challenge[] };
		try { r = await post('/api/maze/run', { action: 'start', roomId: room.id, playerId: player.id }); }
		catch { toast = "Couldn't reach the game. Is it still running? Try again."; return; }
		runId = r.runId;
		challenges = r.challenges;
		results = challenges.map(() => null);
		// place the 10 challenges in 10 of the room's 14 hiding spots (stable per room)
		const rand = seeded(room.seed);
		const slots = shuffle(SLOTS.map((_, i) => i), rand).slice(0, challenges.length);
		const kinds = Object.entries((manifest.props as Record<string, Record<string, string>>)[zone.id]);
		const picks = shuffle(kinds, rand);
		roomProps = slots.map((slot, i) => ({
			slot, state: 'open', model: picks[i % picks.length][0], icon: picks[i % picks.length][1],
			faint: !!SLOTS[slot].faint
		}));
		phase = 'play';
	}
	// the clock starts once the room has finished loading
	function roomReady() {
		music.play('room');
		flash('Look around! Find the 10 glowing treasures.');
		timer = setInterval(tickClock, 1000);
	}

	function tickClock() {
		if (document.hidden || phase !== 'play') return;
		secs = Math.max(0, secs - 1);
		music.setTempo(secs < 30 ? 1.3 : secs < 60 ? 1.15 : 1);
		if (secs === 60) say('One minute left!');
		if (secs === 0) finish(false);
	}
	function cost(n: number) { secs = Math.max(1, secs - n); }
	function flash(t: string) { toast = t; setTimeout(() => toast === t && (toast = ''), 3000); }

	function open(i: number) {
		music.click();
		scene?.lookAtSlot(roomProps[i].slot);
		setTimeout(() => phase === 'play' && (active = i), 550);
	}
	function close() { active = null; scene?.back(); stopSpeaking(); }

	async function done(r: PuzzleResult) {
		const i = active!;
		results[i] = r;
		roomProps[i].state = r.solved ? 'solved' : 'locked';
		close();
		post('/api/maze/attempt', { runId, playerId: player.id, wordId: challenges[i].wordId, ...r }).catch(() => (saveError = true));
		if (results.every(Boolean)) {
			music.doorOpen();
			say('The exit is open! Get out, quick!');
			scene?.lookAt(180, 0, 0);
		} else {
			const left = results.filter((x) => !x).length;
			flash(`${left} to go!`);
		}
	}

	function torch() {
		cost(10); lit = true; music.whoosh();
		setTimeout(() => (lit = false), 4000);
	}

	let escapedFlag = false;
	let saveError = $state(false);
	async function finish(escaped: boolean) {
		if (phase !== 'play') return;
		clearInterval(timer);
		active = null;
		phase = 'result';
		escapedFlag = escaped;
		await saveFinish();
	}
	async function saveFinish() {
		saveError = false;
		let r: { outcome: Outcome };
		try { r = await post('/api/maze/run', { action: 'finish', runId, solved, escaped: escapedFlag }); }
		catch { saveError = true; return; }
		outcome = r.outcome;
		music.stop();
		if (outcome === 'crystal') { music.crystal(); say(`Fantastic! ${player.name} has won a crystal!`); }
		else if (outcome === 'escaped') { music.correct(); say(`You escaped! You needed ${player.crystal_at} right for a crystal. So close!`); }
		else { music.lockedIn(); say(`Oh no! ${player.name} is locked in! Never mind. Your words will come back again.`); }
	}

	function afterExercise() { goto('/maze/map', { refreshAll: true }); }
</script>

{#if phase !== 'intro'}
	<Room3D bind:this={scene} zone={zone.id} props={roomProps} {exitOpen} {lit} disabled={active !== null || phase !== 'play'}
		onpick={open} onexit={() => finish(true)} onready={roomReady} />
{/if}

{#if phase === 'play'}
	<div class="hud tl"><small>{zone.name.toUpperCase()}</small><b>{room.name}</b></div>
	<div class="hud clock" class:warn={secs < 60}>{clock}</div>
	<div class="hud tr" style="--c:{player.colour}">
		<span class="av">{player.avatar}</span>
		<div>
			<div class="nameline"><b>{player.name}</b>{#key score}<span class="pts" title="Points to spend in the Style Studio">⭐ {player.points + score} pts</span>{/key}</div>
			<div class="dots">{#each results as r}<i class:ok={r?.solved} class:bad={r && !r.solved}></i>{/each}</div>
		</div>
	</div>
	<div class="hud bl">Solved <b>{solved}</b> / {challenges.length} <small>({player.crystal_at} for a crystal)</small></div>
	<div class="hud br">
		<button class="tool" onclick={torch}><small>−10s</small>🔦 Light the torches</button>
	</div>
	{#if toast}<div class="toast">{toast}</div>{/if}
	{#if exitOpen}<div class="toast exit">🚪 The exit is open! Click the door behind you to escape!</div>{/if}
{/if}

{#if phase === 'play' && active !== null}
	<Puzzle c={challenges[active]} input={player.input} icon={roomProps[active].icon}
		onreveal={() => cost(15)} ondone={done} onclose={close} />
{/if}

{#if phase === 'intro'}
	<div class="overlay intro z-{zone.id}">
		<div class="card">
			<div class="zone" style="color:{zone.colour}">{zone.name}</div>
			<h1>{room.name}</h1>
			<div class="who" style="--c:{player.colour}"><span>{player.avatar}</span> {player.name}</div>
			<ul>
				<li>⏱️ <b>5 minutes</b> on the clock</li>
				<li>🔍 <b>10 spellings</b> hidden around the room. Drag to look around, and look up and down too!</li>
				<li>💎 Get <b>{player.crystal_at}</b> right and escape through the exit to win a crystal</li>
				{#if pinnedCount}<li>⭐ <b>{pinnedCount} of this week's spellings</b> are hidden in here!</li>{/if}
			</ul>
			<button class="btn big" onclick={enter}>🚪 Enter the room!</button>
			<div><a href="/maze/map" class="back">← Back to the Maze</a></div>
		</div>
	</div>
{/if}

{#if phase === 'result'}
	<div class="overlay">
		<div class="card result out-{outcome}">
			{#if saveError && outcome === null}
				<h1>Hmm…</h1>
				<p class="lead">Couldn't save the result. Is the game still running on the computer?</p>
				<button class="btn big" onclick={saveFinish}>🔁 Try again</button>
			{:else if outcome === null}
				<h1>Saving…</h1>
			{:else}
				<span class="crystal big" class:empty={outcome !== 'crystal'} style="--s:90px"></span>
				<h1>{outcome === 'crystal' ? 'Crystal won!' : outcome === 'escaped' ? 'You escaped!' : 'LOCKED IN!'}</h1>
				<p class="lead">
					{#if outcome === 'crystal'}{player.name} solved {solved} of 10 with {clock} to spare.
					{:else if outcome === 'escaped'}{solved} of 10 solved. You needed {player.crystal_at} for a crystal.
					{:else}The clock beat you this time. {solved} of 10 solved.{/if}
				</p>
				<div class="score">Room score <b>{score}</b> <small>/ 100 · 10 for each word right first time, 5 if you got there in the end</small></div>
				<div class="words">
					{#each challenges as c, i}
						{@const r = results[i]}
						<div class="w" class:ok={r?.solved} class:bad={r && !r.solved} class:none={!r}>
							{c.word}
							{#if r && !r.solved}<small>{r.typed}</small>{/if}
							{#if r?.solved && r.tries > 1}<small class="t">{r.tries} tries</small>{/if}
						</div>
					{/each}
				</div>
				<button class="btn big" onclick={() => (phase = 'exercise')}>Onwards ▸</button>
			{/if}
		</div>
	</div>
{/if}

{#if phase === 'exercise'}
	<Exercise next={lastRoom ? 'the Dome' : 'the next room'} ondone={afterExercise} />
{/if}

<style>
	.hud { position: fixed; z-index: 10; text-shadow: 0 2px 6px #000; }
	.tl { top: 16px; left: 22px; font-family: 'Cinzel', serif; }
	.tl small { display: block; color: var(--gold); letter-spacing: 4px; font-size: 13px; }
	.tl b { font-size: 28px; }
	.clock { top: 14px; left: 50%; transform: translateX(-50%); font-family: 'JetBrains Mono', monospace; font-size: 46px; padding: 4px 22px; border-radius: 14px; background: #000c; color: var(--gold); box-shadow: inset 0 0 0 3px #ffcc4d55; }
	.clock.warn { color: var(--danger); animation: throb 1s infinite; }
	@keyframes throb { 50% { transform: translateX(-50%) scale(1.06); } }
	.tr { top: 16px; right: 22px; display: flex; gap: 10px; align-items: center; background: #000b; padding: 8px 16px 8px 10px; border-radius: 18px; box-shadow: inset 0 0 0 2px var(--c); }
	.av { font-size: 36px; }
	.dots { display: flex; gap: 4px; margin-top: 4px; }
	.dots i { width: 14px; height: 14px; border-radius: 50%; background: #ffffff22; }
	.dots i.ok { background: var(--ok); } .dots i.bad { background: var(--danger); }
	.bl { bottom: 22px; left: 22px; background: #000b; border-radius: 16px; padding: 12px 18px; font-size: 18px; }
	.bl b { color: var(--gold); font-size: 26px; } .bl small { opacity: .6; }
	.br { bottom: 22px; right: 76px; }
	.nameline { display: flex; align-items: center; gap: 10px; }
	.pts { font-size: 15px; font-weight: 700; color: var(--ink); background: var(--gold); padding: 1px 9px; border-radius: 99px; font-variant-numeric: tabular-nums; animation: pop .35s; }
	.tool { background: #000b; border: 2px solid #ffcc4d55; color: #ffe7c2; border-radius: 14px; padding: 8px 14px; font-size: 16px; cursor: pointer; }
	.tool small { display: block; color: var(--gold); font-size: 12px; }
	.toast { position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%); background: #000c; padding: 12px 24px; border-radius: 99px; font-size: 20px; z-index: 10; animation: pop .4s; white-space: nowrap; }
	.toast.exit { bottom: 140px; background: #0b3a4a; box-shadow: 0 0 30px var(--crystal); }

	.intro { background: radial-gradient(circle, #0d1126cc, #000); }
	.zone { font-family: 'Cinzel', serif; letter-spacing: 4px; text-transform: uppercase; }
	.who { display: inline-flex; align-items: center; gap: 10px; font-size: 26px; font-weight: 700; padding: 6px 18px; border-radius: 99px; background: color-mix(in srgb, var(--c) 25%, transparent); border: 2px solid var(--c); }
	.who span { font-size: 36px; }
	ul { text-align: left; font-size: 20px; line-height: 1.6; list-style: none; padding: 0; margin: 20px auto 26px; max-width: 520px; }
	.back { color: #fff8; display: inline-block; margin-top: 16px; }

	.result .big { animation: float 3s ease-in-out infinite; margin-bottom: 6px; }
	@keyframes float { 50% { transform: translateY(-12px) rotate(4deg); } }
	.result.out-locked_in h1 { color: var(--danger); text-shadow: 0 0 20px #ff4d6d99; }
	.result.out-escaped h1 { color: var(--gold); text-shadow: 0 0 20px #ffcc4d88; }
	.lead { font-size: 20px; opacity: .85; }
	.score { font-size: 20px; margin-top: 6px; } .score b { color: var(--gold); font-size: 34px; } .score small { opacity: .6; font-size: 14px; }
	.words { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 18px 0 24px; }
	.w { background: #ffffff10; border-radius: 10px; padding: 8px; font-size: 16px; font-weight: 600; }
	.w.ok { background: #5cf08a22; outline: 1px solid #5cf08a66; }
	.w.bad { background: #ff4d6d22; outline: 1px solid #ff4d6d77; }
	.w.none { opacity: .5; }
	.w small { display: block; font-size: 12px; opacity: .7; text-decoration: line-through; }
	.w small.t { text-decoration: none; }

	/* ---- tablets and phones ---- */
	@media (max-width: 1100px) {
		.tl { left: 60px; }
		.tl b { font-size: 22px; }
		.clock { font-size: 38px; }
	}
	@media (max-width: 700px) {
		/* clock on top; room name and player underneath; counters above the corner buttons */
		.clock { top: 8px; font-size: 28px; padding: 2px 14px; }
		.tl { top: 58px; left: 10px; max-width: 44%; }
		.tl small { letter-spacing: 2px; font-size: 10px; }
		.tl b { font-size: 16px; line-height: 1.1; display: block; }
		.tr { top: 56px; right: 10px; padding: 6px 10px 6px 8px; gap: 6px; border-radius: 14px; }
		.av { font-size: 24px; }
		.nameline { flex-wrap: wrap; gap: 4px; }
		.nameline b { font-size: 15px; }
		.pts { font-size: 12px; }
		.dots i { width: 10px; height: 10px; }
		.bl { bottom: 74px; left: 10px; padding: 8px 12px; font-size: 15px; }
		.bl b { font-size: 20px; } .bl small { display: block; font-size: 12px; }
		.br { bottom: 74px; right: 10px; }
		.tool { padding: 8px 10px; font-size: 14px; min-height: 44px; }
		.toast { white-space: normal; width: calc(100% - 24px); text-align: center; font-size: 17px; border-radius: 16px; bottom: 140px; }
		.toast.exit { bottom: 190px; }
		ul { font-size: 17px; margin: 14px auto 18px; }
		.who { font-size: 21px; }
		.words { grid-template-columns: repeat(2, 1fr); gap: 6px; margin: 12px 0 16px; }
		.score small { display: block; }
	}
</style>
