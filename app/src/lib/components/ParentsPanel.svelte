<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { tick } from 'svelte';
	import { post } from '#lib/api.ts';
	import { ROOMS, ZONES } from '#lib/game/rooms.ts';
	import { currentVoice, englishVoices, say, setVoice } from '#lib/audio/speech.ts';
	import PicturePad from '#lib/components/PicturePad.svelte';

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
			unlocked = true; await load(); await loadAccts();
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

	// ---- players (every account; needs the grown-up password in production) ----
	type Acct = { id: string; name: string; year: number; household: string; hasPin: boolean; colour: string; points: number };
	let accts = $state<Acct[] | null>(null), needsPw = $state(false), gpw = $state(''), pics = $state<string[]>([]);
	let resetting = $state<string | null>(null), newPin = $state<number[]>([]), acctMsg = $state('');
	async function loadAccts() {
		const r = await fetch('/api/grownup').then((r) => r.json());
		if (r.grownup) { accts = r.players; pics = r.pics; needsPw = false; } else { accts = null; needsPw = r.needsPassword; }
	}
	async function grownLogin() {
		const r = await post<{ ok: boolean }>('/api/grownup', { action: 'login', password: gpw });
		gpw = ''; if (r.ok) await loadAccts(); else acctMsg = 'Wrong password';
	}
	async function savePin(id: string) {
		await post('/api/grownup', { action: 'setPin', id, pin: newPin });
		acctMsg = `✓ New picture password set for ${accts?.find((a) => a.id === id)?.name}.`;
		resetting = null; newPin = []; await loadAccts();
	}
	async function removeAcct(a: Acct) {
		if (!confirm(`Remove ${a.name} and all their progress, points and avatar? This can't be undone.`)) return;
		await post('/api/grownup', { action: 'remove', id: a.id });
		acctMsg = `Removed ${a.name}.`; await loadAccts();
	}

	const roomName = (id: string) => ROOMS.find((r) => r.id === id)?.name ?? id;
	const who = (id: string) => players.find((p) => p.id === id);
</script>

<button class="tab" class:open onclick={toggle} title="Grown-ups">👪<span>Grown-ups</span></button>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<aside class="panel comic" onkeydown={(e) => e.stopPropagation()} onpointerdown={(e) => e.stopPropagation()} onpointerup={(e) => e.stopPropagation()}>
		<header>
			<h2 class="c-title">Grown-ups</h2>
			<button class="x" onclick={() => (open = false)}>✕</button>
		</header>

		{#if !unlocked}
			<form class="gate" onsubmit={(e) => { e.preventDefault(); tryGate(); }}>
				<p>Grown-ups only! What is <b>{qa} × {qb}</b>?</p>
				<input bind:this={gateEl} bind:value={answer} inputmode="numeric" autocomplete="off" />
				<button class="c-btn">Open</button>
			</form>
		{:else}
			<section>
				<h3>⭐ Spelling Maze: this week's words</h3>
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
					<button class="c-btn small" style="--bg:var(--green)" onclick={save} disabled={busy}>Save for {who(playerId)?.name ?? ''}</button>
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
				<h3>🗣️ Reading-out-loud voice</h3>
				<div class="row">
					<select bind:value={voiceName} onchange={pickVoice} class="grow">
						{#each voices as v}<option value={v.name}>{v.name} ({v.lang}){v.localService ? '' : ' · online'}</option>{/each}
					</select>
					<button class="c-btn small ghost" onclick={pickVoice}>▶ Test</button>
				</div>
				<label class="rate">Speed <input type="range" min="0.7" max="1.2" step="0.05" bind:value={rate} onchange={pickVoice} /> {rate.toFixed(2)}×</label>
				<p class="hint">For a far more natural voice on a Mac: <b>System Settings › Accessibility › Spoken Content › System voice › Manage Voices…</b> › English (UK), and download a <b>Premium</b> or <b>Enhanced</b> voice. Then restart the browser and pick it here.</p>
			</section>

			<section>
				<h3>👥 Players</h3>
				{#if needsPw}
					<form class="row" onsubmit={(e) => { e.preventDefault(); grownLogin(); }}>
						<input type="password" bind:value={gpw} placeholder="Grown-up password" class="grow pw" />
						<button class="c-btn small">Unlock</button>
					</form>
				{:else if accts}
					<p class="hint">Everyone who's signed up. Reset a forgotten picture password, or remove an account and all its data.</p>
					<ul class="pins">
						{#each accts as a}
							<li>
								<div><b style="color:{a.colour}">● {a.name}</b><span>Year {a.year} · ⭐ {a.points}{a.household === 'moore' ? ' · family' : ''}{a.hasPin ? '' : ' · no picture password yet'}</span></div>
								<button onclick={() => { resetting = resetting === a.id ? null : a.id; newPin = []; }}>{a.hasPin ? 'Reset' : 'Set'} pictures</button>
								<button onclick={() => removeAcct(a)}>Remove</button>
							</li>
							{#if resetting === a.id}
								<li class="reset"><PicturePad {pics} bind:value={newPin} /><button class="c-btn small" disabled={newPin.length < 4} onclick={() => savePin(a.id)}>Save</button></li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if acctMsg}<p class="result">{acctMsg}</p>{/if}
			</section>

			<section class="links">
				<h3>📊 Progress</h3>
				<a href="/grownups/progress" onclick={() => (open = false)}>📋 Progress report: SATs Dash and spelling</a>
			</section>
		{/if}
	</aside>
{/if}

<style>
	.tab {
		position: fixed; left: 0; top: 50%; transform: translateY(-50%); z-index: 90; cursor: pointer;
		background: #fff; color: #111; border: 3px solid #111; border-left: 0; border-radius: 0 14px 14px 0; padding: 12px 8px; font-size: 20px;
		box-shadow: 4px 4px 0 #111; display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: .75;
	}
	.tab:hover, .tab.open { opacity: 1; }
	/* phones: a small round button in the bottom-left corner (the mute button is bottom-right) */
	@media (max-width: 700px) {
		.tab { top: auto; bottom: 14px; left: 14px; transform: none; width: 48px; height: 48px; padding: 0; justify-content: center; border: 3px solid #111; border-radius: 50%; }
		.tab span { display: none; }
		.tab:not(.open) { opacity: .55; }
	}
	.tab span { writing-mode: vertical-rl; transform: rotate(180deg); font-family: 'Luckiest Guy', cursive; font-size: 15px; letter-spacing: 1px; }
	.panel {
		position: fixed; left: 0; top: 0; bottom: 0; width: min(480px, 92vw); z-index: 95; overflow: auto; user-select: text;
		border-right: 5px solid #111; box-shadow: 10px 0 0 #0003; padding: 18px 22px 40px;
		font-family: 'Comic Neue', 'Gochi Hand', cursive; font-weight: 700;
		animation: slide .28s cubic-bezier(.2, .9, .3, 1);
	}
	@keyframes slide { from { transform: translateX(-105%); } }
	header { display: flex; align-items: center; justify-content: space-between; }
	h2 { margin: 0; font-size: 44px; --c: var(--yellow); transform: rotate(-2deg); }
	.x { border: 3px solid #111; background: #fff; color: #111; width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 18px; box-shadow: 2px 3px 0 #111; }
	.gate { margin-top: 30px; text-align: center; font-size: 22px; }
	.gate input { font-family: 'Luckiest Guy'; font-size: 30px; width: 120px; text-align: center; padding: 6px; border-radius: 12px; border: 4px solid #111; background: #fff; color: #111; margin-right: 10px; }
	section { background: #fff; border: 4px solid #111; border-radius: 14px 10px 16px 12px; box-shadow: 5px 6px 0 #111; padding: 14px 16px; margin-top: 20px; }
	h3 { margin: 0 0 6px; font-family: 'Luckiest Guy', cursive; font-weight: 400; font-size: 21px; letter-spacing: .5px; }
	h4 { margin: 16px 0 6px; font-family: 'Permanent Marker', cursive; font-weight: 400; font-size: 15px; }
	.hint { font-size: 14px; color: #444; margin: 4px 0 10px; line-height: 1.45; font-weight: 400; }
	code { background: #fff3c4; border: 1px solid #111; padding: 0 5px; border-radius: 4px; }
	.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
	label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; flex: 1; }
	select, textarea { font-family: inherit; font-weight: 700; font-size: 16px; border-radius: 10px; border: 3px solid #111; background: #fffdf3; color: #111; padding: 7px 10px; }
	.grow { flex: 1; min-width: 0; }
	textarea { width: 100%; resize: vertical; margin-bottom: 10px; line-height: 1.5; }
	.result { font-size: 14px; color: #157a3a; flex: 1; }
	.pins { list-style: none; margin: 0; padding: 0; }
	.pins li { display: flex; gap: 8px; align-items: center; padding: 8px 0; border-top: 2px dashed #1113; }
	.pins li div { flex: 1; display: flex; flex-direction: column; font-size: 15px; }
	.pins li span { color: #555; font-size: 14px; font-weight: 400; }
	.pins button { background: #fff; border: 2px solid #111; color: #111; border-radius: 8px; padding: 2px 10px; cursor: pointer; font: inherit; box-shadow: 2px 2px 0 #111; }
	.rate { flex-direction: row; align-items: center; gap: 10px; font-size: 15px; }
	.reset { flex-direction: column; }
	.pw { font-family: inherit; font-size: 16px; border: 3px solid #111; border-radius: 10px; padding: 6px 10px; }
	.links { display: flex; flex-direction: column; gap: 8px; }
	.links a { color: #111; font-size: 17px; }
</style>
