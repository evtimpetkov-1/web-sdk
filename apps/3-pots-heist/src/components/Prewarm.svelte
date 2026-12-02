<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';

	/**
	 * Draws every texture that first appears INSIDE an animation (the 6x6 frame, the
	 * multiplier reel, the popups) once, as a 2 px sprite behind the
	 * background. A texture is uploaded to the GPU, with its mipmaps, on its first draw:
	 * for a 1290 x 1330 frame that is a stall of several frames, and it fell on the
	 * first frame of the animation that showed it, so the frame snapped to its grown size
	 * instead of growing (seen 2026-11-30). Here that cost is paid while the curtains
	 * open on the game. Sheets (`key` = a frame name) need one frame each.
	 */
	const KEYS = [
		'phFramePanel6',
		'phFrameBorder6',
		'phFrameCap',
		'phFrameGrid6',
		'phMultPanel',
		'phMultBorder',
		'phMultPanel6',
		'phMultBorder6',
		'mult_cell.png',
		'phBgFree',
	];
</script>

<Container zIndex={-4}>
	{#each KEYS as key (key)}
		<Sprite {key} width={2} height={2} />
	{/each}
</Container>
