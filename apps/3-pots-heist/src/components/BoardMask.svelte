<script lang="ts">
	import { Rectangle } from 'pixi-svelte';

	import { BOARD_SIZES, EXPAND_HEIGHT, FRAME_COVER, SYMBOL_SIZE } from '../game/constants';
	import { stageProgress } from '../game/stateGame.svelte';

	// how far the frame has grown upwards (the Expand pot): the window follows its top
	const grown = $derived(EXPAND_HEIGHT * stageProgress.expand.current);
</script>

<!--
	The reel window, reaching FRAME_COVER past the cells top and bottom: that strip is
	under the frame's steel border (drawn over the reels), so a spinning symbol slides
	away under the steel instead of being cut flat at the cells' edge.
-->
<Rectangle
	isMask
	x={-SYMBOL_SIZE}
	y={-FRAME_COVER - grown}
	width={BOARD_SIZES.width + SYMBOL_SIZE * 2}
	height={BOARD_SIZES.height + FRAME_COVER * 2 + grown}
/>
