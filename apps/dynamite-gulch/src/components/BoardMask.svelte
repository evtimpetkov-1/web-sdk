<script lang="ts">
	import { Rectangle } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { SYMBOL_SIZE } from '../game/constants';

	type Props = { debug?: boolean };

	const props: Props = $props();
	const context = getContext();
</script>

{#if props.debug}
	<Rectangle
		alpha={0.5}
		backgroundColor={0xffffff}
		width={context.stateGameDerived.boardLayout().width}
		height={context.stateGameDerived.boardLayout().height}
	/>
{/if}

<!-- The reel window exactly, top and bottom: the boards lie OVER the frame since
     2026-11-27, so anything the mask lets through above the window would show on the top
     beam (it used to leave 10 % of a cell of headroom, which the frame then covered).
     Only symbols in motion are drawn through it. Sideways it stays a cell wider: nothing
     moves sideways, and a falling Scatter keeps the coins that spill over its tile. -->
<Rectangle
	isMask
	x={-SYMBOL_SIZE}
	y={0}
	width={context.stateGameDerived.boardLayout().width + SYMBOL_SIZE * 2}
	height={context.stateGameDerived.boardLayout().height}
/>
