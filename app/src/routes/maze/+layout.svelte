<script lang="ts">
	// The Spelling Maze section: grown-ups get the Parents panel for pinning the week's words.
	import ParentsPanel from '#lib/components/ParentsPanel.svelte';
	let { children } = $props();
</script>

<svelte:head><title>The Spelling Maze · Moorebrains</title></svelte:head>

{@render children()}

<ParentsPanel />
