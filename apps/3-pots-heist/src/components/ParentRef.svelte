<script lang="ts">
	import type { Container } from 'pixi.js';
	import { getContextParent } from 'pixi-svelte';

	/** Hands the pixi Container this component is mounted in to `onparent` (pixi-svelte offers no ref of its own). */
	const props: { onparent: (node: Container) => void } = $props();
	props.onparent(getContextParent().parent);
</script>
