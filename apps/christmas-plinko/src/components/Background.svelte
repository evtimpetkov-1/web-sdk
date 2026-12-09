<script lang="ts">
	/**
	 * The scene behind the board, drawn to cover the canvas: the snowy village at night (Evtim, 2026-12-08), its
	 * wide painting on wide screens and its upright painting when the canvas stands upright.
	 * Over the village painting: its life (VillageLife: snow, smoke, lights), by code.
	 */
	import { Container, Rectangle, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { VILLAGE } from '../game/constants';
	import VillageLife from './VillageLife.svelte';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const upright = $derived(canvas.height > canvas.width);
	const picture = $derived(upright ? { key: 'pkVillageUpright', ...VILLAGE.upright } : { key: 'pkVillageWide', ...VILLAGE.wide });
	const scale = $derived(Math.max(canvas.width / picture.width, canvas.height / picture.height));
	// how the painting lies on the canvas, for what is drawn over it (read on the Pixi ticker)
	const lifeView = () => ({ plate: upright ? ('upright' as const) : ('wide' as const), scale, width: canvas.width, height: canvas.height });
</script>

<Rectangle {...canvas} backgroundColor={0x000000} zIndex={-3} />
{#if context.stateApp.loaded}
	<!-- one Sprite: its texture follows `key` (a remount would land at the end of the draw order) -->
	<Sprite
		key={picture.key}
		anchor={0.5}
		x={canvas.width / 2}
		y={canvas.height / 2}
		width={picture.width * scale}
		height={picture.height * scale}
		zIndex={-2}
	/>
	<Container zIndex={-1}>
		<VillageLife view={lifeView} />
	</Container>
{/if}
