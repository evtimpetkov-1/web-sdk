<script lang="ts" module>
	/**
	 * The largest font size the plain-text version is rastered at; past it the
	 * text is scaled up. Pixi rasters a Text at its own font size times the
	 * screen's density, rounded up to a power of two: a big-win amount at its
	 * rig size (hundreds of units) would be a canvas of up to 16384 px, which
	 * iOS does not survive (3 Pot Heist, 2026-12-04).
	 */
	const RASTER_MAX = 192;
</script>

<script lang="ts">
	import type { TextStyleOptions } from 'pixi.js';
	import { Container, Text, type BitmapTextProps } from 'pixi-svelte';

	import ResponsiveBitmapText from './ResponsiveBitmapText.svelte';
	import { bitmapFontCanDraw } from '../bitmapFontCanDraw';

	/**
	 * An amount in a painted bitmap face (ResponsiveBitmapText) that falls back
	 * to plain text when the face lacks one of its characters, a currency sign
	 * it was not packed with (₪ ₨ ₴ ₾ in our win faces): Engine's currency table
	 * asks for each currency's own sign. The text version takes the bitmap
	 * style's size and `fallbackStyle`'s look (the game's amount text).
	 */
	type Props = Omit<BitmapTextProps, 'scale' | 'onresize'> & {
		maxWidth: number;
		fallbackStyle: TextStyleOptions;
	};

	const { maxWidth, fallbackStyle, ...props }: Props = $props();
	const bitmapStyle = $derived((props.style ?? {}) as TextStyleOptions);
	const drawable = $derived(bitmapFontCanDraw(String(bitmapStyle.fontFamily ?? ''), String(props.text ?? '')));

	const fontSize = $derived(Number(bitmapStyle.fontSize ?? 100));
	const raster = $derived(Math.min(fontSize, RASTER_MAX));
	const textStyle = $derived({ align: 'center' as const, ...fallbackStyle, fontSize: raster });
	let measured = $state({ width: 0, height: 0 });
	const scale = $derived((fontSize / raster) * Math.min(1, maxWidth / (((measured.width || 1) * fontSize) / raster)));
</script>

{#if drawable}
	<ResponsiveBitmapText {maxWidth} {...props} />
{:else}
	<Container visible={false}>
		<Text text={props.text} anchor={props.anchor} style={textStyle} onresize={(sizes) => (measured = sizes)} />
	</Container>
	<!-- in its own Container, as ResponsiveBitmapText: a Spine slot keeps its own
	     container at scale 0 and only places what is inside it -->
	<Container>
		<Text x={props.x} y={props.y} alpha={props.alpha} text={props.text} anchor={props.anchor} style={textStyle} {scale} />
	</Container>
{/if}
