<script lang="ts" module>
	import type { Position } from '../game/types';

	/** what one way pays and the cell of the way it is shown on (the handler's wayLabelCells keeps the amounts off each other); `mult` = the multiplier reel's value in it */
	export type WinMarkLabel = Position & { amount: number; mult?: number; /** how many steps (WIN_LABEL_STACK) under its cell's centre it stands: it had no clear cell */ stack?: number };
	/** one step of a win: its cells get their frames together, its amount comes with them */
	export type WinMarkGroup = { cells: Position[]; label?: WinMarkLabel };

	export type EmitterEventWinMarks =
		/**
		 * a win is shown: the board dims, each group's cells get their win frames (reel by reel, left to
		 * right) and its amount is written on; groups come one after another and each arrival shakes the
		 * board unless `shake` is false. `from`: the first group's number when the caller shows a win's
		 * ways one call at a time (winMarksMultiply's index, the order they leave in).
		 * broadcastAsync resolves once the last group is on.
		 */
		| { type: 'winMarksShow'; groups: WinMarkGroup[]; shake?: boolean; from?: number }
		/**
		 * an amount that carries a multiplier takes it in (broadcastAsync): the one of group `index`
		 * (winMarksShow's order), or every one in turn when no index is given
		 */
		| { type: 'winMarksMultiply'; index?: number }
		/**
		 * every amount that is up flies to `to` (board-local: a counter's figure), one after another in the order
		 * the ways came; `onland(amount)` as each arrives (book units). broadcastAsync resolves when the last has
		 * landed. The frames stay: winMarksHide takes them off afterwards.
		 */
		| { type: 'winMarksFly'; to: { x: number; y: number }; onland?: (amount: number) => void }
		| { type: 'winMarksHide' };
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { backOut, cubicIn, cubicOut } from 'svelte/easing';

	import { Container, Rectangle } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';
	import { bookEventAmountToWinCurrencyString } from 'utils-shared/amount';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { BOARD_SIZES, EXPAND_HEIGHT, FRAME_COVER, MULTIPLIED_RATE, SYMBOL_SIZE, SYMBOL_WIDTH, WIN_LABEL_STACK } from '../game/constants';
	import { stageProgress, winFramed } from '../game/stateGame.svelte';
	import { cellCentre, getCellKey } from '../game/utils';
	import { drawnOrder } from '../i18n/format';
	import Lettering from './Lettering.svelte';
	import WinFrame from './WinFrame.svelte';

	/**
	 * What marks a win on the board, after Harbour of Hell's win (Evtim's reference video of
	 * 2026-12-01, studied in the doc "Line Demo: How the Game Behaves on a Win"):
	 *   - the board dims to about half its brightness (52% of it is left) in 0.2 s, never the background;
	 *   - every winning cell gets an animated win frame (WinFrame.svelte; Evtim: "instead of this line
	 *     thing which is going through symbols on win I want some winframes animation around every
	 *     winning symbol"), one way after another, 0.18 s apart, each arrival a light shake;
	 *   - what a way pays is written on over one of its cells (its first reel's, or further along the way when an
	 *     earlier amount is there: the handler's wayLabelCells), oversized, and settles; it stays until the win
	 *     is cleared and is never still while it is up (it bobs, breathes and tilts a little, each amount
	 *     on its own beat; Evtim, 2026-12-01: "I want the wins on the ways wins moving slightly and be
	 *     kind of animated, right now they just stay static"; the reference's amounts drift upward the
	 *     whole time they show); with a multiplier it reads "0.10 x4" first, then the x4 slides into the
	 *     figure, which punches up, counts to its new value and shakes the board (winMarksMultiply);
	 *   - the ways come ONE BY ONE and leave one by one, in the same order (the reference: each line with
	 *     its own symbols and amount, the first gone 0.18 s before the second). The handler shows one way
	 *     a call, so each way's symbols start acting with their own frames.
	 * Two layers, mounted by Board.svelte: `under` (the shade and, over it, the win frames: between the
	 * resting board and the acting winners, so a winner acts IN FRONT of its frame; Evtim, 2026-12-01:
	 * "the winframes ... should be on a layer behind the symbol animations, not on top of them") and
	 * `over` (the amounts, on top of everything). Both instances keep the same state; only `over` shakes.
	 * The line through each way that this replaced: art-review/3-pots-heist/app/alt/winmarks_line_2026-12-01/restore.sh
	 */
	type Props = { layer: 'under' | 'over' };
	const props: Props = $props();
	const context = getContext();

	// near-black at 0.48 leaves 52% of the board's brightness, as in the reference
	const SHADE = 0.48;
	const SHADE_IN_MS = 200;
	const OUT_MS = 220;
	// one way after another, as the reference draws its lines
	const STAGGER_MS = 180;
	// the frame's snap lands this long after it is put on (the rig's `in` at 0.16 s): the shake goes with it
	const LAND_MS = 140;
	// a group's frames: this long between two reels
	const SWEEP_MS = 45;
	// leaving: this long between two ways, and no longer than this for all of them
	const LEAVE_STEP_MS = 180;
	const LEAVE_MAX_MS = 700;
	// an amount's flight to a counter (winMarksFly): how long it takes, the time between two, and no longer than
	// this before the last one starts
	const FLY_MS = 400;
	const FLY_STEP_MS = 150;
	const FLY_MAX_MS = 750;
	const LABEL_SIZE = SYMBOL_SIZE * 0.4;
	const TAG_SIZE = SYMBOL_SIZE * 0.27;
	// the gap between the figure and its multiplier tag ("0.10 x4")
	const TAG_GAP = SYMBOL_SIZE * 0.05;
	// an amount (figure and tag) is kept this far inside the reels' outer edges (the frame's steel lies beyond them)
	const EDGE = SYMBOL_SIZE * 0.04;
	const speed = () => stateBetDerived.timeScale();

	type Frame = { id: number; group: number; key: string; cell: Position; leaving: boolean };
	type Label = {
		id: number;
		/** its group's place in winMarksShow's list */
		group: number;
		cell: Position;
		stack: number;
		amount: number;
		mult?: number;
		merged: boolean;
		leaving: boolean;
		pop: Tween<number>;
		slide: Tween<number>;
		punch: Tween<number>;
		value: Tween<number>;
		gone: Tween<number>;
		/** its flight to a counter (winMarksFly): 0 on its cell, 1 there */
		fly: Tween<number>;
		to?: { x: number; y: number };
		/** the figure's drawn width now, and when it was first drawn (its count starts from nothing: the narrowest) */
		width: number;
		base: number;
		/** the tag's drawn width, and the widest the whole line (figure + tag) has been: what must fit inside the reels */
		tag: number;
		span: number;
	};

	let frames = $state<Frame[]>([]);
	let labels = $state<Label[]>([]);
	const shade = new Tween(0);
	let nextId = 0;
	let run = 0;

	// the two layers run the same events: one of them shakes
	const shake = () => {
		if (props.layer === 'over') context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'hit' });
	};

	context.eventEmitter.subscribeOnMount({
		winMarksShow: async ({ groups, shake: shakes = true, from = 0 }) => {
			// (only a hide ends a run: the ways of one win arrive in separate calls)
			const mine = run;
			// the symbols at rest that do not win go under the shade (ReelSymbol)
			if (props.layer === 'over') context.stateGame.winShade = true;
			shade.set(SHADE, { duration: SHADE_IN_MS / speed(), easing: cubicOut });
			// one frame per cell, whatever number of ways runs through it (a Wild)
			const framed = new Set(frames.filter((frame) => !frame.leaving).map((frame) => frame.key));
			for (const [index, group] of groups.entries()) {
				if (index) await waitForTimeout(STAGGER_MS / speed());
				if (mine !== run) return;
				// its frames go on reel by reel, left to right, as the reference's line runs through its cells
				const fresh = group.cells.filter((cell) => !framed.has(getCellKey(cell)) && !!framed.add(getCellKey(cell)));
				const reels = [...new Set(fresh.map((cell) => cell.reel))].sort((a, b) => a - b);
				for (const cell of fresh) {
					// what stands in a framed cell is drawn over its frame (ReelSymbol)
					if (props.layer === 'over') winFramed[getCellKey(cell)] = true;
					const frame = { id: nextId++, group: from + index, key: getCellKey(cell), cell: { reel: cell.reel, row: cell.row }, leaving: false };
					void waitForTimeout((reels.indexOf(cell.reel) * SWEEP_MS) / speed()).then(() => mine === run && frames.push(frame));
				}
				if (group.label) {
					const { amount, mult } = group.label;
					const cell = { reel: group.label.reel, row: group.label.row };
					const stack = group.label.stack ?? labels.filter((other) => !other.leaving && getCellKey(other.cell) === getCellKey(cell)).length;
					labels.push({
						id: nextId++,
						group: from + index,
						cell,
						stack,
						amount,
						mult: mult && mult > 1 ? mult : undefined,
						merged: false,
						leaving: false,
						pop: new Tween(0),
						slide: new Tween(0),
						punch: new Tween(1),
						value: new Tween(0),
						gone: new Tween(0),
						fly: new Tween(0),
						width: 0,
						base: 0,
						tag: 0,
						span: 0,
					});
					const label = labels[labels.length - 1];
					label.pop.set(1, { duration: 420 / speed(), easing: cubicOut });
					// the figure counts up to what the way pays (before its multiplier, when it carries one)
					label.value.set(mult && mult > 1 ? amount / mult : amount, { duration: 260 / speed(), easing: cubicOut });
				}
				if (shakes && fresh.length) void waitForTimeout(LAND_MS / speed()).then(() => mine === run && shake());
			}
		},
		winMarksMultiply: async ({ index: only }) => {
			const mine = run;
			const tagged = labels.filter((label) => label.mult && !label.merged && !label.leaving && (only === undefined || label.group === only));
			for (const [index, label] of tagged.entries()) {
				if (index) await waitForTimeout(STAGGER_MS / speed());
				if (mine !== run) return;
				// the tag slides into the figure ...
				await label.slide.set(1, { duration: 170 / speed(), easing: cubicIn });
				if (mine !== run) return;
				// ... which punches up, counts to what the way pays now and shakes the board
				label.merged = true;
				// the amount is multiplied: the multiplier reel's own bell, higher (the two layers hear the same event: one plays it)
				if (props.layer === 'over') context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_mult_stop', forcePlay: true, rate: MULTIPLIED_RATE });
				label.value.set(label.amount, { duration: 160 / speed(), easing: cubicOut });
				label.punch.set(1.32, { duration: 0 });
				label.punch.set(1, { duration: 320 / speed(), easing: backOut });
				shake();
			}
			if (tagged.length) await waitForTimeout(320 / speed());
		},
		// In free spins what the ways pay goes to TOTAL WIN as the collected coins' values do (Evtim, 2026-12-03:
		// "ways wins are not flying toward total win during free spins similar to what collected coins are
		// doing"): each amount lifts off its cell and flies to the counter's figure, which takes it as it lands.
		winMarksFly: async ({ to, onland }) => {
			// (the two layers hear the same events: the amounts are the top one's)
			if (props.layer !== 'over') return;
			const mine = run;
			const going = labels.filter((label) => !label.leaving && !label.to);
			// one after another; a long list leaves faster
			const step = Math.min(FLY_STEP_MS, FLY_MAX_MS / Math.max(1, going.length - 1));
			await Promise.all(
				going.map(async (label, order) => {
					await waitForTimeout((order * step) / speed());
					if (mine !== run || label.leaving) return;
					label.to = to;
					await label.fly.set(1, { duration: FLY_MS / speed(), easing: cubicIn });
					onland?.(label.amount);
				}),
			);
		},
		winMarksHide: async () => {
			run += 1;
			// one way after another, in the order they came; a long list leaves faster
			const groups = [...new Set([...frames, ...labels].filter((item) => !item.leaving).map((item) => item.group))].sort((a, b) => a - b);
			const step = Math.min(LEAVE_STEP_MS, LEAVE_MAX_MS / Math.max(1, groups.length - 1));
			for (const [order, group] of groups.entries()) {
				if (order) await waitForTimeout(step / speed());
				for (const frame of frames) if (frame.group === group) frame.leaving = true;
				for (const label of labels) {
					if (label.group !== group || label.leaving) continue;
					label.leaving = true;
					label.gone.set(1, { duration: 200 / speed(), easing: cubicIn });
				}
			}
			shade.set(0, { duration: OUT_MS / speed() });
			await waitForTimeout(OUT_MS / speed());
			// a win shown meanwhile keeps its own
			frames = frames.filter((frame) => !frame.leaving);
			labels = labels.filter((label) => !label.leaving);
			if (props.layer === 'over' && !frames.length && !labels.length) context.stateGame.winShade = false;
			if (props.layer === 'over') {
				const up = new Set(frames.map((frame) => frame.key));
				for (const key of Object.keys(winFramed)) if (!up.has(key)) delete winFramed[key];
			}
		},
	});

	// ---- an amount is never still while it is up: it bobs, breathes and tilts a little, each on its own beat ----
	let clock = $state(0);
	onMount(() => {
		if (props.layer !== 'over' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let frame = 0;
		const tick = (now: number) => {
			if (labels.length) clock = now / 1000;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});
	const BOB = SYMBOL_SIZE * 0.04;
	const alive = (label: Label) => {
		const phase = label.id * 1.7;
		const t = clock * speed();
		return {
			y: -BOB * Math.sin(t * 3.7 + phase),
			scale: 1 + 0.04 * Math.sin(t * 5.3 + phase * 1.3),
			rotation: 0.035 * Math.sin(t * 2.9 + phase * 0.7),
		};
	};
	// the entrance (pop 0 -> 1): it arrives oversized and settles, while its figure counts up from nothing
	// (the reference writes its figure on character by character, as large again as it ends)
	const entrance = (pop: number) => ({ alpha: Math.min(1, pop * 5), scale: 1 + 1.1 * (1 - pop) ** 2 });

	// the expanded board's two rows are above y 0
	const grown = $derived(EXPAND_HEIGHT * stageProgress.expand.current);
	const money = (amount: number) => drawnOrder(bookEventAmountToWinCurrencyString(amount));
	/**
	 * An amount's LEFT EDGE, from its cell's centre `x` (board-local). Every amount, tagged or not, starts CENTRED on its
	 * cell at the width it has as its count starts (its narrowest) and grows to the right from there, the tag after the
	 * figure (Evtim, 2026-12-07: "if they grow, they simply grow to the right"). It is then kept inside the reels: it
	 * never starts left of reel 1's edge, and where it would run past reel 6's edge it stands further left by as much.
	 * Its widest line so far counts (`span`), so it only ever moves left, never back.
	 * (Until 2026-12-08 a tagged figure ENDED just right of its cell's centre, so on reel 1 most of it stood past the
	 * frame and, on an upright phone, off the screen; and it jumped right when the tag merged into it.
	 * Evtim: "in portrait the win symbols ways wins are cut off before they are multiplied, they stay too far to the left".)
	 */
	const leftEdge = (label: Label, x: number) => {
		const centred = x - label.base / 2;
		const most = BOARD_SIZES.width - EDGE - label.span;
		return Math.max(EDGE, Math.min(centred, most)) - x;
	};
	const tagged = (label: Label) => !!label.mult && !label.merged;
	const reach = (label: Label) => {
		label.span = Math.max(label.span, label.width + (tagged(label) && label.tag ? TAG_GAP + label.tag : 0));
	};
	const measure = (label: Label) => (width: number) => {
		label.width = width;
		if (!label.base) label.base = width;
		reach(label);
	};
	// the tag's width as drawn at rest (it shrinks as it slides into the figure)
	const measureTag = (label: Label) => (width: number) => {
		if (label.slide.current > 0) return;
		label.tag = width;
		reach(label);
	};
</script>

{#if props.layer === 'under'}
	{#if shade.current > 0.001}
		<Rectangle
			x={0}
			y={-FRAME_COVER - grown}
			width={BOARD_SIZES.width}
			height={BOARD_SIZES.height + FRAME_COVER * 2 + grown}
			backgroundColor={0x05060c}
			alpha={shade.current}
		/>
	{/if}
	{#each frames as frame (frame.id)}
		{@const at = cellCentre(frame.cell)}
		<WinFrame x={at.x} y={at.y} leaving={frame.leaving} />
	{/each}
{:else}
	{#each labels as label (label.id)}
		{@const at = cellCentre(label.cell)}
		{@const enter = entrance(label.pop.current)}
		{@const move = alive(label)}
		{@const flight = label.fly.current}
		{@const left = leftEdge(label, at.x)}
		{@const from = { x: at.x + left, y: at.y + label.stack * WIN_LABEL_STACK + move.y * (1 - flight) - SYMBOL_SIZE * 0.12 * label.gone.current }}
		<!-- on its way to a counter it rises a little first, shrinks as it goes and is gone as it lands -->
		<Container
			x={label.to ? from.x + (label.to.x + left - from.x) * flight : from.x}
			y={label.to ? from.y + (label.to.y - from.y) * flight - SYMBOL_SIZE * 0.5 * 4 * flight * (1 - flight) ** 2 : from.y}
			alpha={flight >= 1 ? 0 : enter.alpha * (1 - label.gone.current)}
			scale={enter.scale * move.scale * label.punch.current * (1 - 0.3 * flight)}
			rotation={move.rotation * (1 - flight)}
		>

			{#if label.mult && !label.merged}
				<!-- "0.10 x4": the figure from the left edge (the container's origin), the tag right after it, sliding into it -->
				<Lettering
					text={money(label.value.current)}
					look="gold"
					size={LABEL_SIZE}
					anchor={{ x: 0, y: 0.5 }}
					maxWidth={SYMBOL_WIDTH * 1.3}
					onwidth={measure(label)}
				/>
				<Lettering
					text={`x${label.mult}`}
					look="gold"
					size={TAG_SIZE}
					x={label.width + TAG_GAP - SYMBOL_WIDTH * 0.35 * label.slide.current}
					anchor={{ x: 0, y: 0.5 }}
					alpha={1 - label.slide.current}
					scale={1 - 0.4 * label.slide.current}
					onwidth={measureTag(label)}
				/>
			{:else}
				<Lettering text={money(label.value.current)} look="gold" size={LABEL_SIZE} anchor={{ x: 0, y: 0.5 }} maxWidth={SYMBOL_WIDTH * 1.8} onwidth={measure(label)} />
			{/if}
		</Container>
	{/each}
{/if}
