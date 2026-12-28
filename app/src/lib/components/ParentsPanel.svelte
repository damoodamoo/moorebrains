<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { tick } from 'svelte';
	import { post } from '#lib/api.ts';
	import { ROOMS, ZONES } from '#lib/game/rooms.ts';
	import { currentVoice, englishVoices, say, setVoice } from '#lib/audio/speech.ts';

	type Pin = { playerId: string; roomId: string; words: string[] };
	type P = { id: string; name: string; avatar: string };

	let open = $state(false), unlocked = $state(false);
	let qa = $state(7), qb = $state(8), answer = $state(''), gateEl: HTMLInputElement | undefined = $state();
	let pins = $state<Pin[]>([]), players = $state<P[]>([]);
	let playerId = $state('pip'), roomId = $state(ROOMS[0].id), text = $state('');
	let result = $state(''), busy = $state(false);
	let voices = $state<SpeechSynthesisVoice[]>([]), voiceName = $state(''), rate = $state(1);

	async function load() {
		const r = await fetch('/api/maze/parents').then((r) => r.json());
		pins = r.pins; players = r.players;
	}
	async function toggle() {
		open = !open;
		if (!open) return;
		if (!unlocked) {
			qa = 6 + Math.floor(Math.random() * 7); qb = 6 + Math.floor(Math.random() * 7); answer = '';
			await tick(); gateEl?.focus();
		} else await load();
	}
	async function tryGate() {
		if (Number(answer) === qa * qb) {
			unlocked = true; await load();
			voices = englishVoices(); ({ name: voiceName, rate } = currentVoice());
		} else answer = '';
	}

	// prefill the box with what's already pinned for this child + room
	$effect(() => {
		const p = pins.find((x) => x.playerId === playerId && x.roomId === roomId);
		text = p ? p.words.join('\n') : '';
		result = '';
	});

	async function save() {
		busy = true;
		try {
			const r = await post<{ words: string[]; added: string[]; dropped: string[] }>('/api/maze/parents', { action: 'pin', playerId, roomId, text });
			const room = ROOMS.find((x) => x.id === roomId)?.name;
			result = r.words.length
				? `✓ ${r.words.length} word${r.words.length === 1 ? '' : 's'} will appear in ${room}.` +
					(r.added.length ? ` New words added: ${r.added.join(', ')}.` : '') +
					(r.dropped.length ? ` A room holds 10, so these were left out: ${r.dropped.join(', ')}. Put them in another room.` : '')
				: '✓ Cleared.';
			await load(); await refreshAll();
		} catch { result = "Couldn't save. Is the game still running?"; }
		busy = false;
	}
	async function clear(p: Pin) {
		await post('/api/maze/parents', { action: 'clear', playerId: p.playerId, roomId: p.roomId });
		await load(); await refreshAll();
	}
	function pickVoice() { setVoice(voiceName, rate); say('Welcome to the Spelling Maze! Can you spell necessary?'); }

	const roomName = (id: string) => ROOMS.find((r) => r.id === id)?.name ?? id;
	const who = (id: string) => players.find((p) => p.id === id);
</script>

<button class="tab" class:open onclick={toggle} title="Parents">👪<span>Parents</span></button>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<aside class="panel" onkeydown={(e) => e.stopPropagation()} onpointerdown={(e) => e.stopPropagation()} onpointerup={(e) => e.stopPropagation()}>
		<header>
			<h2>Parents</h2>
			<button class="x" onclick={() => (open = false)}>✕</button>
		</header>

		{#if !unlocked}
			<form class="gate" onsubmit={(e) => { e.preventDefault(); tryGate(); }}>
				<p>Grown-ups only! What is <b>{qa} × {qb}</b>?</p>
				<input bind:this={gateEl} bind:value={answer} inputmode="numeric" autocomplete="off" />
				<button class="btn">Open</button>
			</form>
		{:else}
			<section>
				<h3>⭐ This week's spellings</h3>
				<p class="hint">Paste the list from school. One per line, or separated by commas. Add a sentence with <code>word | sentence</code>. They'll all be used in the room you choose (up to 10).</p>
				<div class="row">
					<label>Child
						<select bind:value={playerId}>
							{#each players as p}<option value={p.id}>{p.avatar} {p.name}</option>{/each}
						</select>
					</label>
					<label>Room
						<select bind:value={roomId}>
							{#each Object.values(ZONES) as z}
								<optgroup label={z.name}>
									{#each ROOMS.filter((r) => r.zone === z.id) as r}<option value={r.id}>{r.name}</option>{/each}
								</optgroup>
							{/each}
						</select>
					</label>
				</div>
				<textarea bind:value={text} rows="7" placeholder={'necessary\nexaggerate | Don\'t exaggerate, it wasn\'t that big!\nqueue, yacht, rhythm'}></textarea>
				<div class="row">
					<button class="btn" onclick={save} disabled={busy}>Save for {who(playerId)?.name ?? ''}</button>
					{#if result}<span class="result">{result}</span>{/if}
				</div>

				{#if pins.length}
					<h4>Currently set</h4>
					<ul class="pins">
						{#each pins as p}
							<li>
								<div><b>{who(p.playerId)?.avatar} {who(p.playerId)?.name} · {roomName(p.roomId)}</b><span>{p.words.join(', ')}</span></div>
								<button onclick={() => { playerId = p.playerId; roomId = p.roomId; }}>Edit</button>
								<button onclick={() => clear(p)}>Clear</button>
							</li>
						{/each}
					</ul>
				{/if}
			</section>

			<section>
				<h3>🗣️ Voice</h3>
				<div class="row">
					<select bind:value={voiceName} onchange={pickVoice} class="grow">
						{#each voices as v}<option value={v.name}>{v.name} ({v.lang}){v.localService ? '' : ' · online'}</option>{/each}
					</select>
					<button class="btn ghost" onclick={pickVoice}>▶ Test</button>
				</div>
				<label class="rate">Speed <input type="range" min="0.7" max="1.2" step="0.05" bind:value={rate} onchange={pickVoice} /> {rate.toFixed(2)}×</label>
				<p class="hint">For a far more natural voice on a Mac: <b>System Settings › Accessibility › Spoken Content › System voice › Manage Voices…</b> › English (UK), and download a <b>Premium</b> or <b>Enhanced</b> voice. Then restart the browser and pick it here.</p>
			</section>

			<section class="links">
				<a href="/maze/progress" onclick={() => (open = false)}>📋 Progress &amp; tricky words</a>
				<a href="/maze/scores" onclick={() => (open = false)}>📈 Scores over time</a>
			</section>
		{/if}
	</aside>
{/if}

<style>
	.tab {
		position: fixed; left: 0; top: 50%; transform: translateY(-50%); z-index: 90; border: none; cursor: pointer;
		background: #1b2140; color: #fff; border-radius: 0 12px 12px 0; padding: 12px 8px; font-size: 20px;
		box-shadow: 0 0 0 1px #ffffff22, 4px 0 14px #0008; display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: .6;
	}
	.tab:hover, .tab.open { opacity: 1; }
	.tab span { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 13px; letter-spacing: 2px; text-transform: uppercase; font-weight: 700; }
	.panel {
		position: fixed; left: 0; top: 0; bottom: 0; width: min(460px, 92vw); z-index: 95; overflow: auto; user-select: text;
		background: #0f1430f5; border-right: 1px solid #ffffff22; box-shadow: 10px 0 40px #000c; padding: 18px 22px 40px;
		animation: slide .28s cubic-bezier(.2, .9, .3, 1);
	}
	@keyframes slide { from { transform: translateX(-105%); } }
	header { display: flex; align-items: center; justify-content: space-between; }
	h2 { margin: 0; font-family: 'Cinzel', serif; color: var(--gold); }
	.x { border: none; background: #ffffff14; color: #fff; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; font-size: 18px; }
	.gate { margin-top: 30px; text-align: center; font-size: 20px; }
	.gate input { font-size: 28px; width: 120px; text-align: center; padding: 8px; border-radius: 12px; border: 2px solid #ffffff44; background: #fff; color: #000; margin-right: 10px; }
	section { background: #ffffff0a; border-radius: 14px; padding: 14px 16px; margin-top: 16px; }
	h3 { margin: 0 0 6px; font-size: 18px; } h4 { margin: 16px 0 6px; font-size: 14px; color: #9c9c9c; text-transform: uppercase; letter-spacing: 1px; }
	.hint { font-size: 13px; color: #b8bdd6; margin: 4px 0 10px; line-height: 1.45; }
	code { background: #ffffff1a; padding: 1px 5px; border-radius: 4px; }
	.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
	label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #9c9c9c; flex: 1; }
	select, textarea { font-family: inherit; font-size: 16px; border-radius: 10px; border: 1px solid #ffffff33; background: #0b0f1e; color: #fff; padding: 8px 10px; }
	.grow { flex: 1; min-width: 0; }
	textarea { width: 100%; resize: vertical; margin-bottom: 10px; line-height: 1.5; }
	.btn { font-size: 16px; padding: 9px 16px; }
	.result { font-size: 14px; color: #b6f5c9; flex: 1; }
	.pins { list-style: none; margin: 0; padding: 0; }
	.pins li { display: flex; gap: 8px; align-items: center; padding: 8px 0; border-top: 1px solid #ffffff14; }
	.pins li div { flex: 1; display: flex; flex-direction: column; font-size: 14px; }
	.pins li span { color: #b8bdd6; font-size: 13px; }
	.pins button { background: #ffffff14; border: 1px solid #ffffff2a; color: #fff; border-radius: 8px; padding: 4px 10px; cursor: pointer; }
	.rate { flex-direction: row; align-items: center; gap: 10px; color: #fff; font-size: 14px; }
	.links { display: flex; flex-direction: column; gap: 8px; }
	.links a { color: #fff; }
</style>
