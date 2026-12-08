<script lang="ts" module>
	// one clock for every Lettering on screen: each checks how large it is drawn now (sharpness, below)
	const watchers = new Set<() => void>();
	let clock: ReturnType<typeof setInterval> | undefined;
	const watch = (check: () => void) => {
		watchers.add(check);
		clock ??= setInterval(() => watchers.forEach((each) => each()), 250);
		return () => {
			watchers.delete(check);
			if (!watchers.size && clock) {
				clearInterval(clock);
				clock = undefined;
			}
		};
	};
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import type { Container as PixiContainer } from 'pixi.js';
	import { Container, Text, getContextApp } from 'pixi-svelte';

	import { letteringText, type LetteringLook } from '../game/textStyles';
	import ParentRef from './ParentRef.svelte';

	/**
	 * A line (or a few lines) of the game's lettering: Poppins Black Italic with the art's
	 * dark outline, the nearest free face to the lettering Evtim's intro and popup art
	 * are drawn with. Sizes are in the parent's units.
	 * The text is set at RASTER times its size in the parent's units and scaled back down; it shrinks to stay
	 * inside `maxWidth` / `maxHeight`.
	 *
	 * SHARPNESS AND MEMORY (2026-12-04). Pixi rasterises a Text into a canvas of its own size times its
	 * `resolution`, rounded UP to a power of two, and uploads it as a texture. Left to itself the resolution is
	 * the screen's (3 on an iPhone), whatever size the text is actually drawn: inside the free spins popup's rig,
	 * whose units are far larger than screen pixels, "HAS GANADO" and "10 GIROS GRATIS" became canvases of
	 * 16384 x 2048 and 16384 x 4096, 400 MB of textures (and as much again in canvases) in one frame, and iOS
	 * killed the page every time free spins began in any language but English (Evtim, 2026-12-04: "the iphone
	 * restarted two times and was not able to enter free spins"; English shows his title art, not text).
	 * Now the raster follows the size the text is DRAWN at on screen (the scales of every parent up to the
	 * stage, checked four times a second, with a little room for the punches the rigs give it), and a canvas
	 * never exceeds MAX_SIDE on its longer side.
	 * The raster's density (canvas px per unit of the parent) is `density`, made of two parts: the font size (up
	 * to RASTER times the size asked for) and Pixi's `resolution`, which NEVER goes below 1: below 1, Pixi 8.8.1
	 * draws its drop-shadow trick's black copy of the text inside the canvas (dark ghost strips over and under the
	 * words) and clears a pooled canvas under the old scale, so pieces of other texts stay in it (seen on the
	 * first try of this fix). Less detail = a smaller font size at resolution 1.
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
		/** the text's drawn width in the parent's units, each time it changes (fit and `scale` included) */
		onwidth?: (width: number) => void;
	};

	const props: Props = $props();
	// the font size is at most this many times the size asked for
	const RASTER = 2;
	// px: the canvas's longer side at most (Pixi rounds it up to a power of two: 2048)
	const MAX_SIDE = 1900;
	// canvas px per unit of the parent at least (a tiny text keeps a usable font size)
	const MIN_DENSITY = 0.25;
	// the raster is this much finer than the size drawn now: a punch or a pulse up to that size stays sharp
	const HEADROOM = 1.3;

	const app = getContextApp();
	const screenResolution = () => app.stateApp.pixiApplication?.renderer.resolution ?? 2;
	let node: PixiContainer | undefined;
	// canvas px per unit of the parent for the size the text is drawn at; undefined until first measured
	let drawn = $state<number | undefined>();
	const check = () => {
		if (!node || node.destroyed) return;
		// the text's scale on the stage: every parent's, its own (fit / font factor) included
		let scale = 1;
		for (let at: PixiContainer | null = node; at; at = at.parent) scale *= Math.max(Math.abs(at.scale.x), Math.abs(at.scale.y));
		// not laid out yet, or scaled to nothing mid-animation
		if (!(scale > 0.002)) return;
		// x factor: back from the text's own units to the parent's
		const want = scale * factor * screenResolution() * HEADROOM;
		// a new raster only when the size has changed enough (steps of a quarter octave)
		if (drawn === undefined || want > drawn * 1.12 || want < drawn / 1.6) drawn = 2 ** (Math.ceil(Math.log2(want) * 4) / 4);
	};
	$effect(() => {
		// first once every parent of this mount is in place, then on the clock
		queueMicrotask(check);
		return watch(check);
	});

	// the text's size in the parent's units, whatever font factor Pixi measured it at. Kept unless it changes by
	// more than 1%: a new factor measures a hair differently, and that must not feed back into the factor
	let measured = $state({ width: 0, height: 0 });
	const onresize = (sizes: { width: number; height: number }) =>
		untrack(() => {
			const width = sizes.width / factor;
			const height = sizes.height / factor;
			if (Math.abs(width - measured.width) > measured.width * 0.01 || Math.abs(height - measured.height) > measured.height * 0.01) {
				measured = { width, height };
			}
		});
	const fit = $derived(
		Math.min(
			1,
			props.maxWidth && measured.width ? props.maxWidth / measured.width : 1,
			props.maxHeight && measured.height ? props.maxHeight / measured.height : 1,
		),
	);
	$effect(() => {
		if (measured.width) props.onwidth?.(measured.width * fit * (props.scale ?? 1));
	});
	// canvas px per unit of the parent: as drawn, never a canvas side over MAX_SIDE (before the first measure: the
	// old fixed raster, still under the cap)
	const density = $derived.by(() => {
		const side = Math.max(measured.width, measured.height);
		return Math.max(MIN_DENSITY, Math.min(side ? MAX_SIDE / side : Infinity, drawn ?? RASTER * screenResolution()));
	});
	// font size factor, and Pixi's resolution (>= 1, see above)
	const factor = $derived(Math.min(RASTER, density));
	const resolution = $derived(density / factor);
	const style = $derived(
		letteringText(props.size * factor, props.look, props.wrapWidth ? props.wrapWidth * factor : undefined),
	);

	/**
	 * Pixi wraps a line at its spaces only. Translated lettering has words with none (2026-12-03, the first
	 * translations: German "MULTIPLIKATOR-WALZE" and Japanese "マルチプライヤーリール" stayed on one line and
	 * were shrunk to a third of the others' size to fit their plate). So, where a line may wrap:
	 *   - a word too long for the line breaks after its hyphens ("MULTIPLIKATOR-" / "WALZE");
	 *   - Chinese, Japanese and Korean text, which is written without spaces, is broken between its WORDS
	 *     (Intl.Segmenter knows them), as many to a line as fit.
	 * A word with neither still shrinks. Widths are estimates (a capital is about 0.66 of the size wide, a
	 * full-width character about 1): the text is measured and fitted afterwards as before.
	 */
	const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/;
	const breakable = (text: string, wrapWidth: number, size: number) => {
		const latinFit = wrapWidth / (size * 0.66);
		const wideFit = Math.max(2, Math.floor(wrapWidth / (size * 1.02)));
		return text
			.split(' ')
			.map((word) => {
				if (CJK.test(word)) {
					if ([...word].length <= wideFit) return word;
					const pieces = [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(word)].map((piece) => piece.segment);
					const lines: string[] = [''];
					for (const piece of pieces) {
						// (a closing bracket or a mark never starts a line)
						const starts = !/^[）)」』、。]/.test(piece);
						if (starts && lines[lines.length - 1] && [...(lines[lines.length - 1] + piece)].length > wideFit) lines.push(piece);
						else lines[lines.length - 1] += piece;
					}
					return lines.join('\n');
				}
				// (a space, not a line break: Pixi then wraps there itself; a break of our own after a part that is
				// still wider than the line gave an empty line between the two)
				return word.length > latinFit ? word.replace(/(\p{L})-(?=\p{L})/gu, '$1- ') : word;
			})
			.join(' ');
	};
	const text = $derived(props.wrapWidth ? breakable(props.text, props.wrapWidth, props.size) : props.text);
</script>

<Container x={props.x ?? 0} y={props.y ?? 0} scale={(fit / factor) * (props.scale ?? 1)} alpha={props.alpha ?? 1}>
	<ParentRef onparent={(container) => (node = container)} />
	<Text anchor={props.anchor ?? 0.5} {text} {style} {resolution} {onresize} />
</Container>
