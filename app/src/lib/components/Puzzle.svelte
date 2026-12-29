<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { say } from '#lib/audio/speech.ts';
	import { music } from '#lib/audio/music.ts';
	import { shuffle, splitSentence } from '#lib/game/engine.ts';
	import type { Challenge } from '#lib/server/spelling.ts';

	export type PuzzleResult = { solved: boolean; tries: number; clues: number; typed: string };

	let { c, input, icon, onreveal, ondone, onclose }: {
		c: Challenge; input: 'type' | 'tiles'; icon: string;
		onreveal: () => void; ondone: (r: PuzzleResult) => void; onclose: () => void;
	} = $props();

	// How this puzzle is answered
	const kind: 'boxes' | 'free' | 'tiles' | 'choose' =
		c.mode === 'choose' ? 'choose'
		: c.mode === 'scramble' || input === 'tiles' ? 'tiles'
		: c.mode === 'full' ? 'free' // Pip spells the whole word in one box, SATs-style (no length hint)
		: 'boxes';
	const maxTries = c.mode === 'choose' ? 2 : 3;
	const TITLES = { gaps: 'Fill in the missing letters', full: 'Spell the whole word', choose: 'Which one is spelt correctly?', scramble: 'Unscramble the letters' };

	const letters = [...c.word];
	const gaps = c.gaps;
	let vals = $state<string[]>(letters.map((l, i) => (gaps.includes(i) ? '' : l)));
	let free = $state('');
	let tries = $state(0), clues = $state(0);
	let status = $state<'play' | 'right' | 'locked'>('play');
	let shake = $state(false), msg = $state('');
	let inputs: HTMLInputElement[] = $state([]);
	let freeEl: HTMLInputElement | undefined = $state();
	let wrongOpts = $state<string[]>([]);

	// tiles: scramble = exactly the word's letters; otherwise gap letters + a couple of decoys
	const DECOYS = 'zkxqjvwbp';
	const bankLetters = c.mode === 'scramble' && c.letters ? c.letters
		: shuffle([...gaps.map((i) => letters[i]), ...shuffle([...DECOYS].filter((d) => !c.word.includes(d))).slice(0, gaps.length > 4 ? 3 : 2)]);
	let used = $state<boolean[]>(bankLetters.map(() => false));
	let picks = $state<number[]>([]);

	const parts = splitSentence(c.sentence, c.word) ?? [c.sentence, ''];

	function hear() { say([c.word, c.sentence, c.word]); }
	onMount(async () => {
		hear();
		await tick();
		(freeEl ?? inputs.find(Boolean))?.focus();
	});

	const attempt = () => (kind === 'free' ? free.trim().toLowerCase() : vals.join('').toLowerCase());
	const full = () => (kind === 'free' ? free.trim().length > 0 : gaps.every((i) => vals[i]));

	function right() {
		status = 'right'; music.correct();
		if (kind === 'free') vals = [...letters];
		say(tries === 1 ? 'Brilliant!' : 'Well done!');
		setTimeout(() => ondone({ solved: true, tries, clues, typed: c.word }), 1100);
	}
	function wrongOnce(typed: string): boolean {
		music.wrong();
		shake = false; requestAnimationFrame(() => (shake = true));
		if (tries < maxTries) return false;
		status = 'locked';
		vals = [...letters];
		msg = `Locked! It's spelt “${c.word}”. It'll come back another time.`;
		say([`It's spelt`, letters.join(', '), c.word], 0.8);
		setTimeout(() => ondone({ solved: false, tries, clues, typed }), 3800);
		return true;
	}

	function check() {
		if (status !== 'play' || !full()) return;
		tries++;
		const typed = attempt();
		if (typed === c.word.toLowerCase()) return right();
		if (wrongOnce(typed)) return;
		msg = input === 'tiles' ? 'Nearly! Have another go.' : 'Not quite. Listen again?';
		if (kind === 'tiles') setTimeout(clearTiles, 600);
		else if (kind === 'free') tick().then(() => freeEl?.select());
		else {
			gaps.forEach((i) => { if (vals[i].toLowerCase() !== letters[i].toLowerCase()) vals[i] = ''; });
			tick().then(() => inputs[gaps.find((i) => !vals[i]) ?? gaps[0]]?.focus());
		}
	}

	function choose(o: string) {
		if (status !== 'play' || wrongOpts.includes(o)) return;
		tries++;
		if (o === c.word) return right();
		wrongOpts = [...wrongOpts, o];
		if (!wrongOnce(o)) msg = 'Not that one. Look carefully!';
	}

	function reveal() {
		if (status !== 'play') return;
		if (kind === 'choose') {
			// remove a wrong option
			const o = (c.options ?? []).find((x) => x !== c.word && !wrongOpts.includes(x));
			if (!o) return;
			wrongOpts = [...wrongOpts, o];
		} else if (kind === 'free') {
			// show the next correct letter
			const cur = free.trim().toLowerCase();
			let k = 0;
			while (k < cur.length && cur[k] === c.word[k]) k++;
			free = c.word.slice(0, k + 1);
			tick().then(() => freeEl?.focus());
		} else {
			const i = gaps.find((g) => vals[g].toLowerCase() !== letters[g].toLowerCase());
			if (i === undefined) return;
			if (kind === 'tiles') {
				clearTiles();
				for (const g of gaps) {
					const j = bankLetters.findIndex((l, k) => !used[k] && l === letters[g]);
					used[j] = true; picks.push(j); vals[g] = letters[g];
					if (g === i) break;
				}
			} else vals[i] = letters[i];
		}
		clues++; onreveal();
		if (kind !== 'choose' && kind !== 'free' && full()) check();
		else if (kind === 'boxes') tick().then(() => inputs[gaps.find((g) => !vals[g]) ?? gaps[0]]?.focus());
	}

	// ---- letter boxes ----
	function onInput(i: number, e: Event) {
		const el = e.target as HTMLInputElement;
		const ch = el.value.slice(-1).toLowerCase().replace(/[^a-z'-]/g, '');
		vals[i] = ch; el.value = ch;
		if (ch) {
			music.tile();
			const next = gaps.find((g) => g > i && !vals[g]) ?? gaps.find((g) => !vals[g]);
			if (next !== undefined) inputs[next]?.focus();
		}
	}
	function onKey(i: number, e: KeyboardEvent) {
		e.stopPropagation();
		if (e.key === 'Enter') check();
		else if (e.key === 'Backspace' && !vals[i]) {
			const prev = [...gaps].reverse().find((g) => g < i);
			if (prev !== undefined) { vals[prev] = ''; inputs[prev]?.focus(); e.preventDefault(); }
		} else if (e.key === 'ArrowLeft') { const p = [...gaps].reverse().find((g) => g < i); if (p !== undefined) inputs[p]?.focus(); }
		else if (e.key === 'ArrowRight') { const n = gaps.find((g) => g > i); if (n !== undefined) inputs[n]?.focus(); }
		else if (e.key === 'Escape') onclose();
	}
	function freeKey(e: KeyboardEvent) {
		e.stopPropagation();
		if (e.key === 'Enter') check();
		else if (e.key === 'Escape') onclose();
	}

	// ---- tiles ----
	function tap(k: number) {
		if (status !== 'play' || used[k]) return;
		const g = gaps[picks.length];
		if (g === undefined) return;
		used[k] = true; picks.push(k); vals[g] = bankLetters[k];
		music.tile(); if (input === 'tiles') say(bankLetters[k], 1);
		if (full()) setTimeout(check, 350);
	}
	function undo() {
		const k = picks.pop(); if (k === undefined) return;
		used[k] = false; vals[gaps[picks.length]] = '';
	}
	function clearTiles() { while (picks.length) undo(); }
	function winKey(e: KeyboardEvent) {
		if (status !== 'play') return;
		if (e.key === 'Escape') return onclose();
		if (kind === 'tiles') {
			if (e.key === 'Backspace') undo();
			else if (/^[a-z]$/i.test(e.key)) {
				const k = bankLetters.findIndex((l, j) => !used[j] && l.toLowerCase() === e.key.toLowerCase());
				if (k >= 0) tap(k);
			}
		} else if (kind === 'choose' && /^[1-5]$/.test(e.key)) {
			const o = c.options?.[Number(e.key) - 1];
			if (o) choose(o);
		}
	}
</script>

<svelte:window onkeydown={winKey} />

<div class="overlay">
	<div class="tablet" class:light={input === 'tiles'}>
		<div class="top">
			<span class="icon">{icon}</span>
			<span class="q">{TITLES[c.mode]}{#if c.pinned}<b class="week">⭐ This week's word</b>{/if}</span>
			<button class="x" onclick={onclose} title="Look around (Esc)">✕</button>
		</div>
		<div class="listen">
			<button class="big" onclick={hear}>🔊 Hear it</button>
			<button onclick={() => say(c.word, 0.5)}>🐢 Slowly</button>
			<button onclick={() => say(c.sentence)}>📜 Sentence</button>
		</div>
		<p class="sentence">“{parts[0]}<span class="blank"></span>{parts[1]}”</p>

		{#if kind === 'choose'}
			<div class="options" class:shake onanimationend={() => (shake = false)}>
				{#each c.options ?? [] as o, k}
					<button class="opt" class:wrong={wrongOpts.includes(o)} class:right={status !== 'play' && o === c.word}
						disabled={status !== 'play' || wrongOpts.includes(o)} onclick={() => choose(o)}>
						<small>{k + 1}</small>{o}
					</button>
				{/each}
			</div>
		{:else if kind === 'free' && status === 'play'}
			<div class="freewrap" class:shake onanimationend={() => (shake = false)}>
				<input class="free" bind:this={freeEl} bind:value={free} onkeydown={freeKey}
					autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type the word…" />
			</div>
		{:else}
			<div class="word" class:shake class:right={status === 'right'} class:locked={status === 'locked'} onanimationend={() => (shake = false)}>
				{#each letters as l, i}
					{#if !gaps.includes(i)}
						<span class="l">{l}</span>
					{:else if kind === 'boxes' && status === 'play'}
						<input bind:this={inputs[i]} value={vals[i]} oninput={(e) => onInput(i, e)} onkeydown={(e) => onKey(i, e)}
							maxlength="2" autocomplete="off" autocapitalize="off" spellcheck="false" />
					{:else}
						<span class="l gap" class:filled={vals[i]}>{vals[i]}</span>
					{/if}
				{/each}
			</div>
		{/if}

		{#if kind === 'tiles' && status === 'play'}
			<div class="bank">
				{#each bankLetters as l, k}
					<button class="tile" data-quiet class:used={used[k]} onclick={() => tap(k)}>{l}</button>
				{/each}
			</div>
		{/if}

		<div class="actions">
			<span class="tries">Tries: {#each Array(maxTries) as _, t}<i class:on={t < tries}>●</i>{/each}</span>
			{#if kind === 'tiles'}
				<button class="btn ghost" onclick={undo} disabled={status !== 'play'}>↩ Oops</button>
			{:else if kind !== 'choose'}
				<button class="btn" onclick={check} disabled={status !== 'play'}>Unlock ▸</button>
			{/if}
			<button class="btn ghost" onclick={reveal} disabled={status !== 'play'}>
				{kind === 'choose' ? '✂️ Remove one' : '🔍 Reveal a letter'} <small>−15s</small>
			</button>
		</div>
		<div class="msg">{msg}</div>
	</div>
</div>

<style>
	.overlay { background: #0008; }
	.tablet {
		width: min(880px, 94vw); padding: 22px 34px 20px; border-radius: 26px; text-align: center; color: #3b2208;
		background: radial-gradient(circle at 50% 0, #fff3, transparent 60%), linear-gradient(180deg, #e3c48f, #b48a4e);
		box-shadow: inset 0 -10px 0 #8a6232, inset 0 4px 0 #f3d9a8, 0 24px 60px #000c; border: 6px solid #6b4518;
		animation: rise .35s cubic-bezier(.2, 1.4, .4, 1);
	}
	.tablet.light { background: linear-gradient(180deg, #fff6df, #f3e1b5); border-color: #c79a4c; color: #3a2a12; }
	@keyframes rise { from { transform: scale(.6) translateY(80px); } }
	.top { display: flex; align-items: center; gap: 12px; }
	.icon { font-size: 40px; }
	.q { flex: 1; text-align: left; font-size: 15px; letter-spacing: 3px; text-transform: uppercase; font-weight: 700; opacity: .8; }
	.week { margin-left: 12px; letter-spacing: 1px; background: #ffcc4d; color: #3a2a12; padding: 3px 10px; border-radius: 99px; font-size: 13px; }
	.x { border: none; background: #0002; border-radius: 50%; width: 40px; height: 40px; font-size: 20px; cursor: pointer; color: inherit; }
	.listen { display: flex; gap: 10px; justify-content: center; margin: 10px 0 4px; }
	.listen button { font-size: 17px; font-weight: 600; border: none; cursor: pointer; background: #3b2208; color: #ffe7c2; padding: 10px 18px; border-radius: 99px; box-shadow: 0 4px 0 #1d1004; }
	.listen .big { font-size: 22px; background: #1d6b52; box-shadow: 0 4px 0 #0e3a2b; }
	.light .listen .big { background: #c13a96; box-shadow: 0 4px 0 #7d1f5f; }
	.sentence { font-size: 24px; margin: 12px 0 18px; font-style: italic; }
	.blank { display: inline-block; width: 110px; border-bottom: 3px solid currentColor; margin: 0 4px; }
	.word { display: flex; gap: 7px; justify-content: center; flex-wrap: wrap; margin-bottom: 18px; }
	.l, .word input { width: 56px; height: 70px; border-radius: 12px; font-size: 40px; font-weight: 700; text-align: center; font-family: 'Fredoka'; display: grid; place-items: center; }
	.l { background: #f3dcb0; box-shadow: inset 0 -4px 0 #c9a46a; }
	.word input { background: #fff; color: #1d6b52; border: 3px dashed #1d6b52; outline: none; padding: 0; }
	.word input:focus { border-style: solid; box-shadow: 0 0 0 5px #1d6b5244; }
	.gap { background: #fff; border: 3px dashed #c79a4c; color: #7d1f5f; box-shadow: none; }
	.gap.filled { border-style: solid; border-color: #c13a96; animation: pop .2s; }
	.shake { animation: shake .4s; }
	@keyframes shake { 20%, 60% { transform: translateX(-10px); } 40%, 80% { transform: translateX(10px); } }
	.word.right .l, .word.right input { background: #5cf08a; border-color: #2f8f4e; color: #0e3a2b; }
	.word.locked .l { background: #ffc2cc; }
	.freewrap { margin-bottom: 18px; }
	.free { width: min(520px, 90%); height: 76px; border-radius: 16px; border: 3px solid #1d6b52; background: #fff; color: #1d6b52; font-family: 'Fredoka'; font-size: 42px; font-weight: 700; text-align: center; outline: none; letter-spacing: 2px; }
	.free:focus { box-shadow: 0 0 0 6px #1d6b5244; }
	.free::placeholder { color: #1d6b5255; font-size: 28px; letter-spacing: 0; font-weight: 600; }
	.options { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-bottom: 18px; }
	.opt { position: relative; min-width: 150px; padding: 14px 22px; border-radius: 16px; border: 3px solid #6b4518; background: #fff8e6; color: #3b2208; font-family: 'Fredoka'; font-size: 30px; font-weight: 700; cursor: pointer; box-shadow: 0 5px 0 #8a6232; }
	.opt small { position: absolute; top: 4px; left: 8px; font-size: 12px; opacity: .5; }
	.opt:hover:not(:disabled) { transform: translateY(-3px); }
	.opt.wrong { opacity: .35; text-decoration: line-through; background: #ffc2cc; cursor: default; }
	.opt.right { background: #5cf08a; border-color: #2f8f4e; }
	.bank { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px; }
	.tile { width: 64px; height: 64px; border-radius: 14px; font-size: 36px; font-weight: 700; border: none; cursor: pointer; color: #3a2a12; background: linear-gradient(180deg, #ffe9a6, #ffcc4d); box-shadow: 0 5px 0 #c98a12; }
	.tile:active { transform: translateY(3px); box-shadow: 0 2px 0 #c98a12; }
	.tile.used { visibility: hidden; }
	.actions { display: flex; justify-content: center; gap: 12px; align-items: center; flex-wrap: wrap; }
	.actions .ghost { color: inherit; box-shadow: inset 0 0 0 2px currentColor; background: #fff3; }
	.actions small { font-size: 13px; opacity: .7; }
	.tries { font-weight: 700; }
	.tries i { font-style: normal; opacity: .25; margin-left: 2px; }
	.tries i.on { opacity: 1; color: #b0233f; }
	.msg { min-height: 28px; margin-top: 10px; font-weight: 700; font-size: 19px; }

	/* small screens: the tablet scrolls if the on-screen keyboard squeezes it */
	.overlay { overflow-y: auto; }
	@media (max-width: 700px) {
		.tablet { padding: 14px 14px 14px; border-width: 4px; border-radius: 20px; margin: 10px 0; }
		.icon { font-size: 30px; }
		.q { font-size: 12px; letter-spacing: 2px; }
		.week { display: inline-block; margin: 4px 0 0; }
		.listen { flex-wrap: wrap; }
		.listen button { font-size: 15px; padding: 10px 14px; min-height: 44px; }
		.listen .big { font-size: 18px; }
		.sentence { font-size: 19px; margin: 8px 0 12px; }
		.blank { width: 70px; }
		.word { gap: 4px; margin-bottom: 12px; }
		.l, .word input { width: 34px; height: 48px; font-size: 27px; border-radius: 9px; }
		.free { height: 60px; font-size: 30px; width: 100%; }
		.free::placeholder { font-size: 20px; }
		.opt { min-width: 0; flex: 1 1 40%; padding: 12px 10px; font-size: 22px; }
		.tile { width: 46px; height: 50px; font-size: 27px; }
		.bank { gap: 7px; }
		.actions { gap: 8px; }
		.actions .btn { padding: 10px 14px; font-size: 16px; min-height: 44px; }
		.msg { font-size: 16px; }
	}
</style>
