<script lang="ts">
	// The Spelling Maze section (the grown-ups panel is global, in the root layout).
	let { children } = $props();
</script>

<svelte:head><title>The Spelling Maze · Moorebrains</title></svelte:head>

{@render children()}

