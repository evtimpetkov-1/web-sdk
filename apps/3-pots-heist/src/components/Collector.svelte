<script lang="ts" module>
	import type { Position } from '../game/types';

	export type EmitterEventCollector =
		/**
		 * the roaming Collect comes into play. With no `position` (the feature's start: its cell is only known
		 * from the first free spin's response) it comes down from over the frame and WAITS over the middle of the
		 * board, large and pulsing; the first collectorMove sends it to its cell. `instant` + `position`: in
		 * place with no entrance (a resumed round)
		 */
		| { type: 'collectorShow'; position?: Position; instant?: boolean }
		| { type: 'collectorHide' }
		/** a new spin: it goes to the cell it holds this spin, while the reels turn */
		| { type: 'collectorMove'; position: Position };
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { backOut, cubicIn, cubicOut, sineInOut } from 'svelte/easing';

	import { Container, Rectangle, Sprite } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { cellCentre, getCellKey } from '../game/utils';
	import { BOARD_SIZES, EXPAND_HEIGHT, SYMBOL_INFO_MAP, SYMBOL_SIZE, SYMBOL_WIDTH } from '../game/constants';
	import { stageProgress } from '../game/stateGame.svelte';
	import { UI_ART } from '../game/heistArt';
	import { i18nDerived } from '../i18n/i18nDerived';
	import Lettering from './Lettering.svelte';

	/**
	 * Pot 2's feature: the ROAMING COLLECT (Evtim, 2026-11-30: "a persistent Collect that
	 * is also Wild and moves every spin while the reels spin"). One Collect that stays on
	 * the board for the whole free spins: on every spin it lifts off its cell and crosses
	 * to the cell it holds this spin while the reels turn behind it, lands, takes every
	 * Coin in view and counts as a Wild in the ways wins.
	 * It is drawn OVER the board (board-local units): his Collect symbol on a dark cell of
	 * its own, so the reel symbol under it never shows, with a gold light round it and the
	 * word WILD, which is what sets it apart from a Collect that merely landed.
	 * Nothing is generated: the art is symbols/X.png and the multiplier reel's glow.
	 */
	const context = getContext();
	// while it waits for its first cell: this much larger, beating
	const WAIT_SCALE = 1.9;
	const art = SYMBOL_INFO_MAP.X.static;
	const CELL = { width: SYMBOL_WIDTH * 0.95, height: SYMBOL_SIZE * 0.95 };
	const GLOW_RATIO = UI_ART.mult_glow[1] / UI_ART.mult_glow[0];

	let shown = $state(false);
	let cell = $state<Position>({ reel: 0, row: 1 });
	// where it is drawn: its cell's centre, or on the way between two
	const x = new Tween(0);
	const y = new Tween(0);
	// 0 on its cell, 1 at the top of a hop (larger, a shadow under it)
	const lift = new Tween(0);
	const punch = new Tween(1);
	const fade = new Tween(0);
	// 1 while it waits over the middle of the board for its first cell (Evtim, 2026-12-02: "it should stay in
	// the middle of the screen bigger and pulsing while it waits for the first free spin response where we
	// know its coordinates and then fly towards its place")
	const waiting = new Tween(0);
	let waits = $state(false);
	// the middle of the board as it stands now (the grown frame's middle is higher)
	const middle = () => ({ x: BOARD_SIZES.width / 2, y: (BOARD_SIZES.height - EXPAND_HEIGHT * stageProgress.expand.current) / 2 });

	const speed = () => stateBetDerived.timeScale();
	const place = (position: Position, duration = 0) => {
		cell = position;
		const to = cellCentre(position);
		return Promise.all([
			x.set(to.x, { duration, easing: sineInOut }),
			y.set(to.y, { duration, easing: sineInOut }),
		]);
	};
	const hop = async (position: Position, travel: number) => {
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_fly' });
		lift.set(1, { duration: travel * 0.45, easing: cubicOut }).then(() =>
			lift.set(0, { duration: travel * 0.55, easing: cubicIn }),
		);
		await place(position, travel);
		// it lands: a short squash and the cell takes the hit
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_collect_land', forcePlay: true });
		punch.set(0.86, { duration: 0 });
		await punch.set(1, { duration: 260 / speed(), easing: backOut });
	};

	context.eventEmitter.subscribeOnMount({
		collectorShow: async ({ position, instant }) => {
			shown = true;
			waits = false;
			waiting.set(0, { duration: 0 });
			if (instant && position) {
				fade.set(1, { duration: 0 });
				await place(position);
				return;
			}
			// (the bags are not on screen in free spins: it comes in from over the frame's top, in the middle)
			const to = middle();
			x.set(to.x, { duration: 0 });
			y.set(BOARD_SIZES.height * -0.35 - EXPAND_HEIGHT * stageProgress.expand.current, { duration: 0 });
			fade.set(1, { duration: 160 });
			if (position) {
				// ... down onto its cell
				await hop(position, 640 / speed());
				return;
			}
			// ... down to the middle of the board, where it grows and waits for the first spin
			waits = true;
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_fly' });
			const travel = 620 / speed();
			waiting.set(1, { duration: travel, easing: backOut });
			await y.set(to.y, { duration: travel, easing: cubicOut });
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_collect_land', forcePlay: true });
			context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
		},
		collectorHide: () => {
			shown = false;
			waits = false;
			waiting.set(0, { duration: 0 });
			fade.set(0, { duration: 0 });
		},
		collectorMove: async ({ position }) => {
			if (!shown) return;
			if (waits) {
				// its first cell is known: it shrinks to a cell's size on the way down to it
				waits = false;
				const travel = 620 / speed();
				waiting.set(0, { duration: travel, easing: cubicIn });
				await hop(position, travel);
				context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'hit' });
				return;
			}
			if (getCellKey(position) === getCellKey(cell)) return;
			await hop(position, 520 / speed());
		},
		collectorPunch: ({ position }) => {
			if (!shown || getCellKey(position) !== getCellKey(cell)) return;
			punch.set(1.16, { duration: 0 });
			punch.set(1, { duration: 220 / speed(), easing: cubicOut });
		},
		// a ways win that runs through its cell: it counts as a Wild there and shows it
		boardWithAnimateSymbols: async ({ symbolPositions }) => {
			if (!shown || !symbolPositions.some((position) => getCellKey(position) === getCellKey(cell))) return;
			for (let beat = 0; beat < 2; beat++) {
				await punch.set(1.16, { duration: 240 / speed(), easing: cubicOut });
				await punch.set(1, { duration: 240 / speed(), easing: sineInOut });
			}
		},
	});

	// the light round it breathes for as long as it is in play
	let breath = $state(0);
	let clock = $state(0);
	onMount(() => {
		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let frame = 0;
		const tick = (now: number) => {
			breath = shown ? 0.5 + 0.5 * Math.sin(now / 420) : 0;
			clock = now / 1000;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	// waiting: large, and beating like a heart (two quick swells, a rest)
	const beat = $derived.by(() => {
		if (!waits) return 0;
		const phase = clock % 1.1;
		const swell = (at: number) => Math.max(0, 1 - Math.abs(phase - at) / 0.13);
		return 0.1 * swell(0.14) + 0.07 * swell(0.4);
	});
	const scale = $derived((1 + 0.22 * lift.current) * punch.current * (1 + (WAIT_SCALE - 1) * waiting.current) * (1 + beat * waiting.current));
</script>

{#if shown}
	<Container x={x.current} y={y.current} alpha={fade.current}>
		<!-- its shadow stays on the board while it is in the air -->
		<Rectangle
			anchor={0.5}
			y={SYMBOL_SIZE * 0.1 * lift.current}
			width={CELL.width}
			height={CELL.height}
			borderRadius={8}
			backgroundColor={0x000000}
			backgroundAlpha={0.35 * lift.current}
		/>
		<Container {scale} y={-SYMBOL_SIZE * 0.16 * lift.current}>
			<Sprite
				key="mult_glow.png"
				anchor={0.5}
				width={SYMBOL_WIDTH * 1.5}
				height={SYMBOL_WIDTH * 1.5 * GLOW_RATIO}
				alpha={Math.min(1, 0.55 + 0.35 * breath + 0.3 * waiting.current)}
				blendMode="add"
			/>
			<Rectangle
				anchor={0.5}
				width={CELL.width}
				height={CELL.height}
				borderRadius={8}
				backgroundColor={0x17130f}
				borderColor={0xf5b01e}
				borderWidth={2.5}
			/>
			<Sprite
				key={art.assetKey}
				anchor={0.5}
				x={art.offset.x}
				y={art.offset.y - SYMBOL_SIZE * 0.07}
				width={SYMBOL_SIZE * art.sizeRatios.width * 0.86}
				height={SYMBOL_SIZE * art.sizeRatios.height * 0.86}
			/>
			<Lettering
				text={i18nDerived.wild()}
				look="gold"
				size={SYMBOL_SIZE * 0.2}
				y={SYMBOL_SIZE * 0.34}
				maxWidth={CELL.width * 0.9}
			/>
		</Container>
	</Container>
{/if}
