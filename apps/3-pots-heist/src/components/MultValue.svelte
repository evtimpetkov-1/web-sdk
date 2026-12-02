<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';

	import { MULT_ART, UI_ART } from '../game/heistArt';
	import { MULT_LAYOUT } from '../game/constants';

	/**
	 * A multiplier value, "x3": gold digits from the ui sheet (mult_x, mult_0..9, drawn
	 * by build_app_assets.py from Alfa Slab One after Evtim's preview), laid side by side
	 * and centred on (0, 0). `scale` 1 = the size the reel's cells show them at;
	 * `maxWidth` (the parent's units): a long value (x100) shrinks to stay inside it.
	 */
	type Props = { value: number; scale?: number; alpha?: number; maxWidth?: number };

	const props: Props = $props();
	type Glyph = keyof typeof MULT_ART.digit.advances;
	const UNIT = MULT_LAYOUT.unit;
	const { pad, advances } = MULT_ART.digit;

	const glyphs = $derived.by(() => {
		const chars = ['x', ...String(Math.round(props.value))] as Glyph[];
		const total = chars.reduce((sum, char) => sum + advances[char], 0);
		let x = -total / 2;
		const list = chars.map((char) => {
			const size = UI_ART[`mult_${char}` as keyof typeof UI_ART];
			const glyph = { key: `mult_${char}.png`, x: (x - pad) * UNIT, width: size[0] * UNIT, height: size[1] * UNIT };
			x += advances[char];
			return glyph;
		});
		return { list, width: total * UNIT };
	});
	const scale = $derived(Math.min(props.scale ?? 1, props.maxWidth ? props.maxWidth / glyphs.width : Infinity));
</script>

<Container {scale} alpha={props.alpha ?? 1}>
	{#each glyphs.list as glyph, index (index)}
		<Sprite key={glyph.key} x={glyph.x} y={-glyph.height / 2} width={glyph.width} height={glyph.height} />
	{/each}
</Container>
