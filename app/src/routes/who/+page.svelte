<script lang="ts">
	// "Who's playing?": tap someone on this device, sign in as someone who's played before, or join.
	import { goto, invalidateAll } from '$app/navigation';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import PicturePad from '#lib/components/PicturePad.svelte';
	import { post } from '#lib/api.ts';
	import { music } from '#lib/audio/music.ts';

	let { data } = $props();
	let mode = $state<'pick' | 'login'>('pick');
	let name = $state(''), pin = $state<number[]>([]), msg = $state(''), busy = $state(false);

	async function pick(id: string) {
		music.click();
		await post('/api/who', { action: 'switch', id });
		await goto('/', { invalidateAll: true });
	}
	async function login() {
		busy = true; msg = '';
		const r = await post<{ ok: boolean; reason?: string }>('/api/who', { action: 'login', name, pin });
		busy = false;
		if (r.ok) { music.crystal(); await goto('/', { invalidateAll: true }); }
		else { music.wrong(); msg = r.reason ?? 'Try again'; pin = []; }
	}
	async function leave(id: string) {
		await post('/api/who', { action: 'leave', id });
		await invalidateAll();
	}
</script>

<svelte:head><title>Who's playing? · Moorebrains</title></svelte:head>

<main class="comic">
	<h1 class="c-title">Who's playing?</h1>

	{#if mode === 'pick'}
		{#if data.players.length}
			<div class="kids">
				{#each data.players as p, i}
					<div class="kid c-panel" style="--c:{p.colour};--t:{i % 2 ? 2 : -2}deg">
						<button class="hit" onclick={() => pick(p.id)} aria-label="Play as {p.name}">
							<span class="av">
								{#if i < 4}<AvatarView look={p.look} rim={p.colour} zoom={1.15} focus={0.72} />{:else if p.thumb}<img src={p.thumb} alt="" />{/if}
							</span>
							<span class="nm c-title" style="--c:{p.colour}">{p.name}</span>
						</button>
						{#if p.id === data.current}<span class="c-sticker now">playing now</span>{/if}
						<button class="x" onclick={() => leave(p.id)} title="Take {p.name} off this computer">✕</button>
					</div>
				{/each}
			</div>
		{:else}
			<p class="c-bubble hello">Hello! Is this your first time? Join in, or sign in if you've played on another computer.</p>
		{/if}
		<div class="actions">
			<a class="c-btn" href="/join" style="--bg:var(--green)">🌟 I'm new!</a>
			<button class="c-btn" style="--bg:var(--blue)" onclick={() => { mode = 'login'; name = ''; pin = []; msg = ''; }}>🔑 I've played before</button>
		</div>
	{:else}
		<form class="login c-panel" onsubmit={(e) => { e.preventDefault(); login(); }}>
			<label>Your name <input bind:value={name} autocomplete="off" maxlength="14" required /></label>
			<p>Your picture password:</p>
			<PicturePad pics={data.pics} bind:value={pin} hidden />
			{#if msg}<p class="msg c-bubble">{msg}</p>{/if}
			<div class="row">
				<button type="button" class="c-btn small ghost" onclick={() => (mode = 'pick')}>← Back</button>
				<button class="c-btn" style="--bg:var(--green)" disabled={busy || !name || pin.length < 4}>Let me in!</button>
			</div>
		</form>
	{/if}
</main>

<style>
	main { height: 100vh; overflow-y: auto; display: flex; flex-direction: column; align-items: center; gap: 26px; padding: 40px 20px; }
	main > * { flex-shrink: 0; }
	h1 { margin: 0; font-size: 92px; --c: var(--yellow); transform: rotate(-2deg); }
	.kids { display: flex; gap: 30px; flex-wrap: wrap; justify-content: center; }
	.kid { width: 230px; padding: 10px 10px 14px; transform: rotate(var(--t)); background: color-mix(in srgb, var(--c) 20%, #fff); }
	.hit { display: flex; flex-direction: column; align-items: center; width: 100%; background: none; border: 0; cursor: pointer; font: inherit; }
	.hit:hover { transform: scale(1.03); }
	.av { display: block; width: 100%; height: 230px; }
	.av img { width: 100%; height: 100%; object-fit: contain; }
	.nm { font-size: 38px; }
	.now { position: absolute; top: -14px; right: 10px; z-index: 3; }
	.x { position: absolute; top: 8px; left: 8px; z-index: 3; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #111; background: #fff; cursor: pointer; opacity: .5; }
	.x:hover { opacity: 1; }
	.hello { font-size: 26px; max-width: 640px; text-align: center; }
	.actions { display: flex; gap: 20px; }
	.actions .c-btn { font-size: 32px; }
	.login { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 26px 30px; font-size: 26px; }
	.login label { display: flex; flex-direction: column; align-items: center; gap: 6px; }
	.login input { font-family: 'Luckiest Guy'; font-size: 30px; padding: 6px 12px 2px; border: 4px solid #111; border-radius: 12px; text-align: center; width: 300px; }
	.login p { margin: 4px 0 0; }
	.msg { font-size: 21px; }
	.row { display: flex; gap: 14px; align-items: center; margin-top: 6px; }
</style>
