<script lang="ts">
	import { Container, Rectangle, Sprite } from 'pixi-svelte';

	import { BOARD_SIZES, EXPAND_HEIGHT, FRAME_BOX, FRAME6_BOX, FRAME_CAP } from '../game/constants';
	import { frameKick, stageProgress } from '../game/stateGame.svelte';

	/**
	 * Evtim's reel frame in two layers, cut by art-review/3-pots-heist/app/build_app_assets.py:
	 * - `panel`: the whole art, under the reels (the dark cells and the grid between them);
	 * - `border`: its steel border alone, over the reels.
	 * Board-local units; the art's cells are the board's cells.
	 *
	 * The Expand pot grows it by two rows, UPWARDS. His 6x6 frame (reels/big_grid) is the
	 * 6x4 one with two more rows: the same top and the same bottom to the pixel. So while
	 * it grows (stageProgress.expand, 0 to 1) the frame is the 6x6 art, shown only below
	 * a line that rises with the top steel, and that steel (the `cap`: the bar and its
	 * two corner plates, cut off the same art) rides up on it. At 1 the cap lies exactly
	 * on the 6x6 art's own top; at 0 the whole is the 6x4 frame again.
	 */
	type Props = { layer: 'panel' | 'border' };

	const props: Props = $props();
	const grown = $derived(EXPAND_HEIGHT * stageProgress.expand.current);
	const capTop = $derived(FRAME_BOX.y - grown);
	// the 6x6 art shows from the middle of the cap's opaque part down: under the cap there
	// is never a gap, above it never a second top bar
	const revealFrom = $derived(capTop + FRAME_CAP.solid / 2);
	// the steel takes a small kick when the round does something (FrameFx): it swells about the board's
	// middle and rings back. Only the border layer: the panel's grid stays under its symbols.
	const KICK = 0.012;
	const kick = $derived.by(() => {
		const k = props.layer === 'border' ? 1 + KICK * frameKick.current : 1;
		const centre = { x: BOARD_SIZES.width / 2, y: (BOARD_SIZES.height - grown) / 2 };
		return { pivot: centre, x: centre.x, y: centre.y, scale: k };
	});
</script>

<!-- one container that stays: a remounted child is appended at the END of its parent,
     and the frame must stay under the bags that stand on it -->
<Container {...kick}>
{#if grown === 0}
	<Sprite key={props.layer === 'panel' ? 'phFramePanel' : 'phFrameBorder'} {...FRAME_BOX} />
{:else}
	<Container>
		<Rectangle
			isMask
			x={FRAME6_BOX.x}
			y={revealFrom}
			width={FRAME6_BOX.width}
			height={FRAME6_BOX.y + FRAME6_BOX.height - revealFrom}
		/>
		<Sprite key={props.layer === 'panel' ? 'phFramePanel6' : 'phFrameBorder6'} {...FRAME6_BOX} />
	</Container>
	{#if props.layer === 'border'}
		<Sprite key="phFrameCap" x={FRAME_BOX.x} y={capTop} width={FRAME_BOX.width} height={FRAME_CAP.height} />
	{/if}
{/if}
</Container>
