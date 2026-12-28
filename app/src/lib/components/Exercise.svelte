<script lang="ts">
	import { onMount } from 'svelte';
	import { pickExercise } from '#lib/game/exercises.ts';
	import { say } from '#lib/audio/speech.ts';
	import { music } from '#lib/audio/music.ts';

	let { next, ondone }: { next: string; ondone: () => void } = $props();
	const ex = pickExercise(typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('lastExercise') ?? undefined : undefined);
	let left = $state(ex.seconds);

	onMount(() => {
		sessionStorage.setItem('lastExercise', ex.say);
		music.gong();
		setTimeout(() => say(['On your way to the next room…', ex.say]), 700);
		const t = setInterval(() => {
			left = Math.max(0, left - 1);
			if (left === 0) { clearInterval(t); music.correct(); say('Great! Off you go.'); }
		}, 1000);
		return () => clearInterval(t);
	});
</script>

<div class="overlay">
	<div class="card">
		<div class="kicker">On your way to {next}…</div>
		<div class="emoji">{ex.emoji}</div>
		<h2>{ex.say}</h2>
		<div class="ring" style="--p:{1 - left / ex.seconds}">{left || '✓'}</div>
		<button class="btn big" onclick={ondone} disabled={left > 0}>{left > 0 ? 'Go go go!' : 'Done! Onwards ▸'}</button>
		<p class="safe">Grown-ups: make sure there's space and nothing to bump into.</p>
	</div>
</div>

<style>
	.kicker { font-family: 'Cinzel', serif; letter-spacing: 4px; text-transform: uppercase; color: var(--gold); }
	.emoji { font-size: 120px; animation: bounce .8s ease-in-out infinite; margin: 10px 0; }
	@keyframes bounce { 50% { transform: translateY(-20px) rotate(-6deg); } }
	h2 { font-size: 36px; margin: 0 0 20px; }
	.ring {
		width: 110px; height: 110px; margin: 0 auto 22px; border-radius: 50%; display: grid; place-items: center;
		font-family: 'JetBrains Mono', monospace; font-size: 40px; color: var(--gold);
		background: radial-gradient(circle, #0d1126 60%, transparent 61%), conic-gradient(var(--gold) calc(var(--p) * 360deg), #ffffff22 0);
	}
	.safe { opacity: .5; font-size: 13px; margin: 18px 0 0; }
</style>
