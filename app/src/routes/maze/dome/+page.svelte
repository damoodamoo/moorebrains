<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { music } from '#lib/audio/music.ts';
	import { post } from '#lib/api.ts';
	import { say } from '#lib/audio/speech.ts';

	let { data } = $props();
	const { seconds, words, best, game, players } = data;

	type Falling = { id: number; text: string; right: string; ok: boolean; who: string; x: number; y: number; v: number; sway: number; hit?: 'good' | 'bad' };
	let phase = $state<'start' | 'play' | 'end'>('start');
	let score = $state(0);
	let left = $state(seconds);
	let live = $state<Falling[]>([]);
	let pops = $state<{ id: number; x: number; y: number; text: string; sub?: string; good: boolean }[]>([]);
	const fooled = new Map<string, string>();
	let fooledList = $state<[string, string][]>([]);
	let caught = $state(0), missedRight = $state(0);
	let uid = 0, raf = 0, last = 0, spawnIn = 0, startedAt = 0;
	let saved = $state(false);

	onMount(() => {
		music.play('maze');
		setTimeout(() => say(`Welcome to the Dome! You have ${seconds} seconds. Click the words that are spelt correctly. Watch out for the wrong ones!`), 500);
		return () => cancelAnimationFrame(raf);
	});

	function go() {
		music.unlock(); music.gong();
		phase = 'play';
		music.play('dome');
		last = 0; startedAt = 0;
		raf = requestAnimationFrame(tick);
	}

	function spawn() {
		const w = words[Math.floor(Math.random() * words.length)];
		const ok = Math.random() < 0.55;
		const text = ok ? w.word : w.wrong[Math.floor(Math.random() * w.wrong.length)];
		const width = 30 + text.length * 17;
		live.push({ id: uid++, text, right: w.word, ok, who: w.who, x: 40 + Math.random() * (innerWidth - width - 80), y: -70, v: 70 + Math.random() * 60, sway: Math.random() * 6.28 });
	}

	function tick(t: number) {
		// the countdown follows the real clock; only the falling motion is clamped (so slow frames don't jump)
		if (!startedAt) startedAt = t;
		const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
		last = t;
		left = Math.max(0, seconds - (t - startedAt) / 1000);
		spawnIn -= dt;
		const speedUp = 1 + (1 - left / seconds) * 0.6;
		if (spawnIn <= 0) { spawn(); spawnIn = (0.55 + Math.random() * 0.45) / speedUp; }
		for (const f of live) if (!f.hit) { f.y += f.v * speedUp * dt; f.sway += dt * 2; }
		const before = live.length;
		live = live.filter((f) => {
			if (f.y > innerHeight + 40) { if (f.ok && !f.hit) missedRight++; return false; }
			return true;
		});
		void before;
		if (left <= 0) return end();
		raf = requestAnimationFrame(tick);
	}

	function hit(f: Falling, e: PointerEvent) {
		if (f.hit || phase !== 'play') return;
		if (f.ok) {
			f.hit = 'good'; score += 10; caught++; music.correct();
			pops.push({ id: uid++, x: e.clientX, y: e.clientY, text: '+10', good: true });
		} else {
			f.hit = 'bad'; score = Math.max(0, score - 5); music.wrong();
			pops.push({ id: uid++, x: e.clientX, y: e.clientY, text: '−5', sub: `it's “${f.right}”`, good: false });
			fooled.set(f.text, f.right);
		}
		setTimeout(() => (live = live.filter((x) => x.id !== f.id)), 450);
		const id = pops[pops.length - 1].id;
		setTimeout(() => (pops = pops.filter((p) => p.id !== id)), 900);
	}

	async function end() {
		phase = 'end';
		live = [];
		fooledList = [...fooled];
		music.stop();
		const record = score > best;
		if (record) { music.crystal(); say(`Time's up! ${score} points. That's a new team record!`); }
		else { music.gong(); say(`Time's up! You scored ${score} points. Well played!`); }
		await post('/api/maze/dome', { seconds, score }).catch(() => {});
		saved = true;
	}

	const byPlayer = players.map((p) => ({ ...p, runs: game.runs.filter((r) => r.player_id === p.id) }));
</script>

<div class="dome-bg">
	<svg viewBox="0 0 1000 520" fill="none" stroke="#7ef9ff" stroke-width="3">
		<path d="M20 520 A480 480 0 0 1 980 520" stroke-width="6" />
		<path d="M120 520 A380 480 0 0 1 880 520" /><path d="M260 520 A240 480 0 0 1 740 520" /><path d="M420 520 A80 480 0 0 1 580 520" />
		<path d="M85 340 Q500 260 915 340" /><path d="M190 180 Q500 120 810 180" /><path d="M330 80 Q500 50 670 80" />
		<path d="M500 40 V520" stroke-opacity=".6" />
	</svg>
	<div class="fan"></div>
</div>

{#if phase === 'play'}
	<div class="hud time">{left.toFixed(1)}<small>seconds left</small></div>
	<div class="hud name title">The Dome</div>
	<div class="hud score">{score}<small>team points</small></div>
	<div class="arena">
		{#each live as f (f.id)}
			<button class="w {f.hit ?? ''}" style="transform: translate({f.x + Math.sin(f.sway) * 18}px, {f.y}px) rotate({Math.sin(f.sway) * 4}deg)"
				onpointerdown={(e) => hit(f, e)}>{f.text}</button>
		{/each}
		{#each pops as p (p.id)}
			<div class="pop" class:good={p.good} style="left:{p.x}px;top:{p.y}px">{p.text}{#if p.sub}<small>{p.sub}</small>{/if}</div>
		{/each}
	</div>
{/if}

{#if phase === 'start'}
	<div class="overlay">
		<div class="card">
			<h1>The Dome</h1>
			<div class="team">
				{#each byPlayer as p}
					<span>{p.avatar} {p.name}: {p.runs.filter((r) => r.outcome === 'crystal').length} 💎</span>
				{/each}
			</div>
			<div class="crystals">
				{#each Array(game.crystals) as _}<span class="crystal" style="--s:28px"></span>{/each}
				{#if !game.crystals}<span class="crystal empty" style="--s:28px"></span>{/if}
			</div>
			<p><b>{game.crystals} crystal{game.crystals === 1 ? '' : 's'}</b> = <b style="color:var(--crystal)">{seconds} seconds</b> in the Dome{#if !game.crystals} (the Maze Master's mercy!){/if}</p>
			<div class="rules">
				<div><b style="color:var(--ok)">+10</b>click a word that's spelt right</div>
				<div><b style="color:var(--danger)">−5</b>click a word that's spelt wrong</div>
				<div><b>0</b>let a word fall: no penalty, so think first!</div>
				<div><b style="color:var(--gold)">🏆 {best}</b>team best so far</div>
			</div>
			<button class="btn big" onclick={go}>✨ Start the fans!</button>
		</div>
	</div>
{/if}

{#if phase === 'end'}
	<div class="overlay">
		<div class="card">
			<h1>Time's up!</h1>
			<div class="big">{score}</div>
			<p>{score > best ? '🏆 New team record!' : `team points (best: ${best})`} · {caught} caught · {missedRight} correct ones got away</p>
			{#if fooledList.length}
				<p>These tricked you. Here's how they're really spelt:</p>
				<div class="review">{#each fooledList as [w, r]}<span><s>{w}</s> → <b>{r}</b></span>{/each}</div>
			{:else}
				<p>No misspellings fooled you! 🎉</p>
			{/if}
			<button class="btn big" disabled={!saved} onclick={() => goto('/maze', { refreshAll: true })}>🏠 Finish the game</button>
		</div>
	</div>
{/if}

<style>
	.dome-bg { position: fixed; inset: 0; overflow: hidden; background: radial-gradient(ellipse at 50% 100%, #2bb6d688, #0b1840 50%, #05070f 80%); }
	.dome-bg svg { position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); width: min(1500px, 140vh); opacity: .7; }
	.fan { position: absolute; bottom: -120px; left: 50%; width: 240px; height: 240px; margin-left: -120px; border-radius: 50%; background: repeating-conic-gradient(#7ef9ff33 0 20deg, transparent 20deg 60deg); animation: spin 1s linear infinite; }
	@keyframes spin { to { transform: rotate(360deg); } }
	.hud { position: fixed; top: 16px; z-index: 5; font-family: 'JetBrains Mono', monospace; }
	.hud small { display: block; font-family: 'Fredoka'; font-size: 14px; opacity: .7; color: #fff; }
	.time { left: 24px; font-size: 46px; color: var(--crystal); text-shadow: 0 0 14px var(--crystal); }
	.name { left: 50%; transform: translateX(-50%); font-size: 32px; text-shadow: 0 0 20px var(--crystal); }
	.score { right: 80px; text-align: right; font-size: 46px; color: var(--gold); text-shadow: 0 0 14px var(--gold); }
	.arena { position: fixed; inset: 0; overflow: hidden; }
	.w { position: absolute; left: 0; top: 0; padding: 10px 18px; border-radius: 14px; font-size: 28px; font-weight: 700; cursor: pointer; border: none; background: linear-gradient(180deg, #fff8d6, #ffd76a); color: #3a2a12; box-shadow: 0 0 18px #ffcc4daa, 0 4px 0 #c98a12; white-space: nowrap; }
	.w:hover { filter: brightness(1.1); }
	.w.good { background: #5cf08a; box-shadow: 0 0 30px #5cf08a; opacity: 0; transition: opacity .45s; }
	.w.bad { background: #ff4d6d; color: #fff; box-shadow: 0 0 30px #ff4d6d; }
	.pop { position: fixed; font-size: 32px; font-weight: 700; pointer-events: none; color: var(--danger); animation: up .9s forwards; text-shadow: 0 2px 8px #000; }
	.pop.good { color: var(--ok); }
	.pop small { display: block; font-size: 16px; color: #fff; }
	@keyframes up { to { transform: translateY(-70px); opacity: 0; } }
	.team { display: flex; gap: 20px; justify-content: center; font-size: 20px; margin-bottom: 8px; }
	.crystals { display: flex; justify-content: center; gap: 6px; margin: 12px 0; }
	.rules { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 20px 0; text-align: left; }
	.rules div { background: #0006; border-radius: 14px; padding: 12px 14px; }
	.rules b { font-size: 20px; display: block; }
	div.big { font-size: 72px; color: var(--gold); font-weight: 700; font-family: 'JetBrains Mono', monospace; }
	.review { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin: 10px 0 22px; }
	.review span { background: #ff4d6d22; outline: 1px solid #ff4d6d77; border-radius: 10px; padding: 6px 10px; }
	.review s { opacity: .6; } .review b { color: var(--ok); }
	@media (max-width: 1100px) { .time { left: 64px; } }
	@media (max-width: 700px) {
		.hud { top: 10px; }
		.time { left: 12px; font-size: 32px; }
		.score { right: 12px; font-size: 32px; }
		.name { top: 70px; font-size: 20px; opacity: .8; }
		.hud small { font-size: 12px; }
		.w { font-size: 22px; padding: 10px 14px; }
		.rules { gap: 8px; margin: 14px 0; }
		.rules div { padding: 10px; font-size: 15px; }
		.rules b { font-size: 18px; }
		.team { flex-wrap: wrap; gap: 6px 14px; font-size: 17px; }
		div.big { font-size: 56px; }
		.btn.big { font-size: 26px; min-height: 52px; }
		.card { padding: 20px 16px; }
	}
	.overlay { overflow-y: auto; }
</style>
