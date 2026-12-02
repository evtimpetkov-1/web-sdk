<script lang="ts">
	import { Container, Text } from 'pixi-svelte';

	import { letteringText, type LetteringLook } from '../game/textStyles';

	/**
	 * A line (or a few lines) of the game's lettering: Poppins Black Italic with the art's
	 * dark outline, the nearest free face to the lettering Evtim's intro and popup art
	 * are drawn with. Sizes are in the parent's units.
	 * Pixi rasterises a Text once, at its own font size, and a parent's scale then
	 * stretches that raster: so the text is rastered RASTER times its drawn size and
	 * scaled DOWN, which stays sharp whatever the layout's scale is. It shrinks to stay
	 * inside `maxWidth` / `maxHeight`.
	 */
	type Props = {
		text: string;
		size: number;
		look: LetteringLook;
		x?: number;
		y?: number;
		anchor?: number | { x: number; y: number };
		maxWidth?: number;
		maxHeight?: number;
		/** wrap at this width (in the parent's units) instead of shrinking first */
		wrapWidth?: number;
		alpha?: number;
		scale?: number;
	};

	const props: Props = $props();
	const RASTER = 2;

	let raster = $state({ width: 0, height: 0 });
	const fit = $derived(
		Math.min(
			1,
			props.maxWidth && raster.width ? (props.maxWidth * RASTER) / raster.width : 1,
			props.maxHeight && raster.height ? (props.maxHeight * RASTER) / raster.height : 1,
		),
	);
	const style = $derived(
		letteringText(props.size * RASTER, props.look, props.wrapWidth ? props.wrapWidth * RASTER : undefined),
	);
</script>

<Container x={props.x ?? 0} y={props.y ?? 0} scale={(fit / RASTER) * (props.scale ?? 1)} alpha={props.alpha ?? 1}>
	<Text anchor={props.anchor ?? 0.5} text={props.text} {style} onresize={(sizes) => (raster = sizes)} />
</Container>
