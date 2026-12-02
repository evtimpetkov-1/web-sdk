<script lang="ts">
	import { Container } from 'pixi-svelte';

	import ReelSymbol from './ReelSymbol.svelte';
	import FrameGrid from './FrameGrid.svelte';
	import { getContext } from '../game/context';
	import { BOARD_DIMENSIONS, SYMBOL_SIZE } from '../game/constants';

	/** `grid`: the frame's grid lines sort among the symbols here (the masked layer only, FrameGrid) */
	type Props = { grid?: boolean };

	const props: Props = $props();
	const context = getContext();
</script>

<!-- the 6x6 board's two extra rows are ABOVE the base cells: it is drawn that much higher -->
<Container y={-(context.stateGame.rows - BOARD_DIMENSIONS.y) * SYMBOL_SIZE}>
	{#if props.grid}
		<FrameGrid />
	{/if}
	{#each context.stateGame.board as reel, reelIndex (reelIndex)}
		{#each reel.reelState.symbols as reelSymbol}
			<ReelSymbol {reelIndex} {reelSymbol} />
		{/each}
	{/each}
</Container>
