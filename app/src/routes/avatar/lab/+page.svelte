<script lang="ts">
	// DEV preview: /avatar/lab?look={json}&anim=idle&yaw=0&zoom=1&focus=0.62
	import { page } from '$app/state';
	import AvatarView from '#lib/components/AvatarView2D.svelte';
	import { normaliseLook, type Look } from '#lib/avatar/catalog.ts';
	import type { Anim } from '#lib/avatar2d/index.ts';
	const q = page.url.searchParams;
	const look: Look = normaliseLook(JSON.parse(q.get('look') ?? '{}'), q.get('player') ?? 'pip');
	const anim = (q.get('anim') ?? 'idle') as Anim;
</script>

<div class="lab"><AvatarView {look} {anim} spin yaw0={Number(q.get('yaw') ?? 0)} zoom={Number(q.get('zoom') ?? 1)} focus={Number(q.get('focus') ?? 0.62)} /></div>

<style>
	.lab { position: fixed; inset: 0; background: radial-gradient(circle at 50% 70%, #3a3570, #14162e); }
</style>
