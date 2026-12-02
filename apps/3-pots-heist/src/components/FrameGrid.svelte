<script lang="ts">
	import { Container, Rectangle, Sprite } from 'pixi-svelte';

	import { BOARD_DIMENSIONS, EXPAND_HEIGHT, FRAME_BOX, FRAME6_BOX, FRAME_CAP, SYMBOL_SIZE } from '../game/constants';
	import { GRID_Z_INDEX } from '../game/utils';
	import { stageProgress, stateGame } from '../game/stateGame.svelte';

	/**
	 * The frame's grid lines alone (frame/grid.webp, grid6.webp: cut off his frame art by
	 * build_app_assets.py, the same pixels the panel under the reels has). Mounted INSIDE the
	 * masked board's sorted container (BoardBase) at GRID_Z_INDEX: a turning reel's symbols sort
	 * under it and pass behind the frame's rectangles, symbols at rest sort over it, so a thief's
	 * head still stands over the line above his cell (Evtim, 2026-12-01: "during spin I want the
	 * symbols to be BEHIND the reels frame rectangles").
	 * While the Expand pot grows the frame, the 6x6 lines show below the rising top as in BoardFrame.
	 */
	const grown = $derived(EXPAND_HEIGHT * stageProgress.expand.current);
	const revealFrom = $derived(FRAME_BOX.y - grown + FRAME_CAP.solid / 2);
</script>

<!-- BoardBase draws its container (rows - 4) cells higher: undone here, the lines are in the frame's place -->
<Container zIndex={GRID_Z_INDEX} y={(stateGame.rows - BOARD_DIMENSIONS.y) * SYMBOL_SIZE}>
	{#if grown === 0}
		<Sprite key="phFrameGrid" {...FRAME_BOX} />
	{:else}
		<Container>
			<Rectangle
				isMask
				x={FRAME6_BOX.x}
				y={revealFrom}
				width={FRAME6_BOX.width}
				height={FRAME6_BOX.y + FRAME6_BOX.height - revealFrom}
			/>
			<Sprite key="phFrameGrid6" {...FRAME6_BOX} />
		</Container>
	{/if}
</Container>
