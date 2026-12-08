<script lang="ts">
	/**
	 * Evtim's snowy night (v2: pp_bg_3, v1: pp_bg), drawn to cover the canvas. Both are about 5:4, so a
	 * 16:9 window crops their top and bottom; a wider painting is a later step.
	 */
	import { Rectangle, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { ART } from '../game/constants';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const BG = ART.bg;
	const scale = $derived(Math.max(canvas.width / BG.width, canvas.height / BG.height));
</script>

<Rectangle {...canvas} backgroundColor={0x000000} zIndex={-3} />
{#if context.stateApp.loaded}
<Sprite
	key="pkBg"
	anchor={0.5}
	x={canvas.width / 2}
	y={canvas.height / 2}
	width={BG.width * scale}
	height={BG.height * scale}
	zIndex={-2}
/>
{/if}
