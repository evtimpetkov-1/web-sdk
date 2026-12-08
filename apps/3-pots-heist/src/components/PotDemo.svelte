<script lang="ts" module>
	import { FRAME_ART, MULT_ART } from '../game/heistArt';
	import type { FeatureKey } from '../game/types';

	/** how long each demo acts, s; then it holds its last state (the intro plays them one after the other) */
	export const DEMO_ACT: Record<FeatureKey, number> = { expand: 2.0, collector: 3.0, multiplier: 3.4 };
	/** the panel's size for a cell size: 6 columns, 4 rows (6 while expand grows), the padding (the multiplier's
	 *  is wider by its reel: about 8 cells, the stone plate's own width) */
	export const demoPanel = (cell: number) => ({ width: 6.6 * cell, rows4: 4.6 * cell, rows6: 6.6 * cell });
	/** the multiplier demo's reel and the gap before it: his reel frame as tall as the game's frame is against 4 rows */
	const reelWidth = (cell: number) => (MULT_ART.small.width * 4 * cell) / FRAME_ART.cells.height + cell * 0.06;
	/** a demo's panel at its largest (the expand board grown to 6 rows, the multiplier board with its reel), and how
	 *  far under the panel its origin (the plate's top) is */
	export const demoSize = (kind: FeatureKey, cell: number) => ({
		width: 6.6 * cell + (kind === 'multiplier' ? reelWidth(cell) : 0),
		height: (kind === 'expand' ? 6.6 : 4.6) * cell,
		foot: 0.12 * cell,
	});
</script>

<script lang="ts">
	import { Container, Rectangle, Sprite } from 'pixi-svelte';

	import { SYMBOL_ART, UI_ART } from '../game/heistArt';
	import Lettering from './Lettering.svelte';

	/**
	 * One pot's feature, acted out small on the game intro IN PLACE OF its loot bag, standing on the stone plate
	 * whose words stay up (Evtim, 2026-12-02: "better to display the presentations instead of the bags and keep the
	 * clarifications texts displayed all the time"). A dark panel with a gold rim and a mini board of the game's
	 * own symbol pictures:
	 *   expand      the board grows upwards by two rows (4 -> 6), as the frame does in the game
	 *   collector   the Collect hops across the board, then the Coins on it fly into it
	 *   multiplier  the whole 6x4 board with the multiplier reel beside it at its real size (his frame, five cells in
	 *               view): it spins and stops on x10, a line of three A's wins X2, and the x10 flies onto the amount,
	 *               which becomes X20 (the game's multiplier merging into the win)
	 * `u` = s since its demo started: before 0 it stands in its first state, after DEMO_ACT it holds its last
	 * (the intro keeps a played demo on screen while the next one plays). `active` = its turn: the rim glows.
	 * Origin: the plate's top centre; the panel stands on it. Parts that come and go are drawn with alpha (or in a
	 * persistent Container): pixi-svelte appends a remounted child at the END of its parent.
	 */
	type Props = { kind: FeatureKey; u: number; cell: number; active?: boolean };
	const props: Props = $props();

	const U = $derived(Math.min(DEMO_ACT[props.kind], Math.max(0, props.u)));
	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const seg = (a: number, b: number) => clamp01((U - a) / (b - a));
	const outCubic = (x: number) => 1 - (1 - x) ** 3;
	const outBack = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);
	const outQuint = (x: number) => 1 - (1 - x) ** 5;
	const bump = (c: number, w: number) => (Math.abs(U - c) >= w ? 0 : Math.cos(((U - c) / w) * (Math.PI / 2)) ** 2);
	const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

	const C = $derived(props.cell);
	const PAD = $derived(C * 0.3);
	const COLS = 6;
	// the multiplier demo: the WHOLE 6x4 board with the reel beside it at its real size against the board
	// (Evtim, 2026-12-02: "the last presentation needs to display actual slot size not 4x5 reels. Also the
	// multiplier strip should be real size too (matching the slot height)"): his reel frame, as tall as the
	// game's frame is against its four rows, five cells in view, the pointers on its rails
	const REEL_ART = MULT_ART.small;
	const REEL_H = $derived(4 * C * (REEL_ART.height / FRAME_ART.cells.height));
	const REEL_K = $derived(REEL_H / REEL_ART.height); // panel units per px of the reel's art
	const REEL_W = $derived(REEL_ART.width * REEL_K);
	const REEL_GAP = $derived(C * 0.06);
	const withReel = $derived(props.kind === 'multiplier');
	// the board moves left to make room: board + reel are centred on the plate as one
	const shift = $derived(withReel ? -(REEL_W + REEL_GAP) / 2 : 0);
	const panelW = $derived(COLS * C + PAD * 2 + (withReel ? REEL_W + REEL_GAP : 0));
	const BOTTOM = $derived(-C * 0.12); // the panel's foot, just above the plate's top edge

	// ---- the mini board: rows top to bottom, the game's own symbol pictures ----
	const BOARD = [
		['A', 'H1', 'K', 'Q', 'H3', 'J'],
		['K', 'Q', 'A', 'H2', 'T', 'A'],
		['A', 'A', 'A', 'K', 'H4', 'H5'],
		['Q', 'A', 'H1', 'J', 'K', 'Q'],
	];
	const EXTRA = [
		['H2', 'K', 'J', 'A', 'Q', 'T'],
		['T', 'A', 'H5', 'Q', 'J', 'K'],
	];
	type Key = keyof typeof SYMBOL_ART;
	const fit = (key: Key, size: number) => {
		const [w, h] = SYMBOL_ART[key].canvas;
		const k = size / Math.max(w, h);
		return { width: w * k, height: h * k };
	};

	// expand: 4 rows -> 6, growing upwards (the panel's foot stays on the plate)
	const grow = $derived(props.kind === 'expand' ? outCubic(seg(0.4, 0.95)) : 0);
	const panelH = $derived((4 + 2 * grow) * C + PAD * 2);
	/** the cell (col, row) centre, row 0 = the top of the 4-row board */
	const cellAt = (col: number, row: number) => ({ x: shift + (col - (COLS - 1) / 2) * C, y: BOTTOM - PAD - (3.5 - row) * C });

	// collector: hops across the board, then takes the two Coins
	const HOPS = [
		[1, 1],
		[3, 2],
		[4, 0],
		[2, 3],
	] as const;
	const COINS = [
		[0, 3],
		[5, 1],
	] as const;
	const HOP_AT = 0.2;
	const HOP_S = 0.42;
	const HOP_GAP = 0.16;
	const collector = $derived.by(() => {
		if (U < HOP_AT) return { ...cellAt(...HOPS[0]), lift: 0, squash: 0 };
		for (let i = 0; i < HOPS.length - 1; i++) {
			const start = HOP_AT + i * (HOP_S + HOP_GAP);
			const end = start + HOP_S;
			const from = cellAt(...HOPS[i]);
			const to = cellAt(...HOPS[i + 1]);
			if (U < end) {
				const k = clamp01((U - start) / HOP_S);
				return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) - C * 0.9 * 4 * k * (1 - k), lift: k, squash: 0 };
			}
			if (U < end + HOP_GAP || i === HOPS.length - 2) return { ...to, lift: 0, squash: bump(end + 0.04, 0.08) };
		}
		return { ...cellAt(...HOPS[HOPS.length - 1]), lift: 0, squash: 0 };
	});
	const TAKE_AT = HOP_AT + (HOPS.length - 1) * (HOP_S + HOP_GAP) + 0.1;
	const take = $derived(props.kind === 'collector' ? seg(TAKE_AT, TAKE_AT + 0.4) : 0);

	// multiplier: the reel beside the board; the line of three A's (row 2) wins X2, the x10 flies onto it
	const STRIP = [2, 3, 5, 25, 2, 10, 3, 5, 100, 2, 3, 1, 5, 10, 2, 3];
	const STOP = 13; // x10, with x5 above it and x2 below
	// the cells in and just outside the window (the strip goes round)
	const REEL_STEPS = [-3, -2, -1, 0, 1, 2, 3];
	const REEL_X = $derived(shift + (COLS / 2) * C + REEL_GAP + REEL_W / 2);
	const REEL_Y = $derived(cellAt(0, 1.5).y);
	const REEL_WINDOW = $derived({
		x: REEL_X - REEL_W / 2 + REEL_ART.window.x * REEL_K,
		y: REEL_Y - REEL_H / 2 + REEL_ART.window.y * REEL_K,
		width: REEL_ART.window.width * REEL_K,
		height: REEL_ART.window.height * REEL_K,
	});
	const PITCH = $derived(REEL_WINDOW.height / REEL_ART.cells);
	const PLATE = $derived({ width: UI_ART.mult_cell[0] * REEL_K, height: UI_ART.mult_cell[1] * REEL_K });
	const POINTER_H = $derived(72 * REEL_K);
	const stopped = $derived(props.kind === 'multiplier' ? seg(1.6, 1.7) : 0);
	const reelPos = $derived(props.kind === 'multiplier' ? lerp(0, STOP, outQuint(seg(0.15, 1.6))) : 0);
	const digits = (value: number) => ['x', ...String(value).split('')].map((d) => `mult_${d}` as keyof typeof UI_ART);
	const WIN_ROW = 2;
	const WIN_AT = 1.7; // the line lights and shows X2
	const FLY = [2.2, 2.65] as const; // the x10 copy's flight onto the amount
	const winGlow = $derived(props.kind === 'multiplier' ? seg(WIN_AT, WIN_AT + 0.2) : 0);
	const amountAt = $derived({ x: cellAt(1, WIN_ROW).x, y: cellAt(1, WIN_ROW).y - C * 0.62 });
	const flyK = $derived(seg(FLY[0], FLY[1]));
	const merged = $derived(U >= FLY[1]);
	const flying = $derived(props.kind === 'multiplier' && props.u >= FLY[0] && props.u < FLY[1]);
</script>

<!-- the panel: dark (opaque: in the intro's spotlight it lies over the intro's text), a gold rim (brighter while it is
     its turn), standing on the plate -->
<Rectangle
	x={-panelW / 2}
	y={BOTTOM - panelH}
	width={panelW}
	height={panelH}
	borderRadius={C * 0.28}
	backgroundColor={0x120e0b}
	backgroundAlpha={1}
	borderColor={props.active ? 0xffe27a : 0xc8961a}
	borderWidth={Math.max(2, C * (props.active ? 0.11 : 0.08))}
/>

{#if props.kind === 'expand'}
	<!-- the two new rows come in at the top as the board grows -->
	{#each EXTRA as row, r (r)}
		{#each row as key, c (c)}
			{@const at = cellAt(c, r - 2)}
			<Sprite
				key={`${key}.png`}
				anchor={0.5}
				x={at.x}
				y={at.y + (1 - grow) * C * 1.2}
				alpha={clamp01((grow - 0.25 - 0.15 * (1 - r)) * 2.4)}
				{...fit(key as Key, C * 0.94)}
			/>
		{/each}
	{/each}
	<Rectangle
		x={-panelW / 2 + PAD * 0.5}
		y={BOTTOM - panelH + PAD * 0.35}
		width={panelW - PAD}
		height={Math.max(2, C * 0.07)}
		backgroundColor={0xfff2b0}
		backgroundAlpha={0.9 * bump(1.0, 0.25)}
	/>
{/if}

<!-- the board -->
{#each BOARD as row, r (r)}
	{#each row as key, c (c)}
		{@const at = cellAt(c, r)}
		{@const isCoin = props.kind === 'collector' && COINS.some(([cc, rr]) => cc === c && rr === r)}
		{@const lit = props.kind === 'multiplier' && r === WIN_ROW && c < 3 ? winGlow : 0}
		{@const dim = props.kind === 'multiplier' && r !== WIN_ROW ? 0.45 * winGlow : 0}
		<Container>
			{#if isCoin}
				<Sprite
					key="C.png"
					anchor={0.5}
					x={lerp(at.x, collector.x, take * take)}
					y={lerp(at.y, collector.y, take * take) - C * 0.6 * 4 * take * (1 - take)}
					alpha={1 - seg(TAKE_AT + 0.32, TAKE_AT + 0.42)}
					{...fit('C', C * 0.9 * (1 - 0.4 * take))}
				/>
			{:else}
				<Sprite key={`${key}.png`} anchor={0.5} x={at.x} y={at.y} alpha={1 - dim} {...fit(key as Key, C * 0.94 * (1 + 0.1 * lit))} />
			{/if}
			<Rectangle
				x={at.x - C * 0.49}
				y={at.y - C * 0.49}
				width={C * 0.98}
				height={C * 0.98}
				borderRadius={C * 0.12}
				backgroundAlpha={0}
				borderColor={0xffd84a}
				borderWidth={Math.max(2, C * 0.08)}
				borderAlpha={lit}
			/>
		</Container>
	{/each}
{/each}

{#if props.kind === 'collector'}
	<!-- the roaming Collect: hops cell to cell, squashes as it lands, swells as it takes the Coins -->
	<Sprite
		key="X.png"
		anchor={0.5}
		x={collector.x}
		y={collector.y}
		{...fit('X', C * 1.08 * (1 + 0.12 * collector.lift * (1 - collector.lift) * 4 - 0.14 * collector.squash + 0.2 * bump(TAKE_AT + 0.42, 0.18)))}
	/>
{/if}

{#if props.kind === 'multiplier'}
	<!-- the reel, as in the game: his frame's panel, the cells scrolling behind the window and stopping on x10,
	     the gold cell under the pointers, the steel over them, the pointers on the rails -->
	<Sprite key="phMultPanel" x={REEL_X - REEL_W / 2} y={REEL_Y - REEL_H / 2} width={REEL_W} height={REEL_H} />
	<Container>
		<Rectangle isMask {...REEL_WINDOW} />
		{#each REEL_STEPS as step (step)}
			{@const i = Math.round(reelPos) + step}
			{@const value = STRIP[((i % STRIP.length) + STRIP.length) % STRIP.length]}
			{@const dy = (i - reelPos) * PITCH}
			{@const keys = digits(value)}
			{@const dh = PITCH * 0.72}
			{@const widths = keys.map((key) => (UI_ART[key][0] / UI_ART[key][1]) * dh)}
			{@const total = widths.reduce((a, b) => a + b, 0)}
			{@const fitted = Math.min(1, (REEL_WINDOW.width * 0.9) / total)}
			<Container x={REEL_X} y={REEL_Y + dy}>
				<Sprite key="mult_cell.png" anchor={0.5} {...PLATE} />
				<Container scale={fitted}>
					{#each keys as key, d (d)}
						<Sprite
							key={`${key}.png`}
							anchor={{ x: 0, y: 0.5 }}
							x={-total / 2 + widths.slice(0, d).reduce((a, b) => a + b, 0)}
							width={widths[d]}
							height={dh}
						/>
					{/each}
				</Container>
			</Container>
		{/each}
	</Container>
	<!-- the stop: the cell under the pointers turns gold -->
	<Container x={REEL_X} y={REEL_Y} alpha={stopped} scale={1 + 0.16 * bump(1.72, 0.2)}>
		<Sprite key="mult_cell_hot.png" anchor={0.5} {...PLATE} />
		{#each digits(STRIP[STOP]) as key, d (d)}
			{@const dh = PITCH * 0.76}
			{@const keys = digits(STRIP[STOP])}
			{@const widths = keys.map((k) => (UI_ART[k][0] / UI_ART[k][1]) * dh)}
			{@const total = widths.reduce((a, b) => a + b, 0)}
			{@const fitted = Math.min(1, (REEL_WINDOW.width * 0.74) / total)}
			<Sprite
				key={`${key}.png`}
				anchor={{ x: 0, y: 0.5 }}
				x={(-total / 2 + widths.slice(0, d).reduce((a, b) => a + b, 0)) * fitted}
				width={widths[d] * fitted}
				height={dh * fitted}
			/>
		{/each}
	</Container>
	<Sprite key="phMultBorder" x={REEL_X - REEL_W / 2} y={REEL_Y - REEL_H / 2} width={REEL_W} height={REEL_H} />
	<Sprite
		key="pointer_l.png"
		anchor={{ x: 0, y: 0.5 }}
		x={REEL_X - REEL_W / 2 + (REEL_ART.steel[0] - 2) * REEL_K + 9 * REEL_K * bump(1.68, 0.14)}
		y={REEL_Y}
		width={(POINTER_H * UI_ART.pointer_l[0]) / UI_ART.pointer_l[1]}
		height={POINTER_H}
	/>
	<Sprite
		key="pointer_r.png"
		anchor={{ x: 1, y: 0.5 }}
		x={REEL_X - REEL_W / 2 + (REEL_ART.steel[1] + 2) * REEL_K - 9 * REEL_K * bump(1.68, 0.14)}
		y={REEL_Y}
		width={(POINTER_H * UI_ART.pointer_r[0]) / UI_ART.pointer_r[1]}
		height={POINTER_H}
	/>
	<!-- the line's amount: X2, then X20 once the x10 has landed on it -->
	<Container x={amountAt.x} y={amountAt.y} scale={outBack(seg(WIN_AT + 0.05, WIN_AT + 0.3)) * (1 + 0.35 * bump(FLY[1] + 0.05, 0.14))} alpha={winGlow}>
		<Lettering text={merged ? 'X20' : 'X2'} look="white" size={C * 0.62} x={0} y={0} maxWidth={C * 2.6} />
	</Container>
	<!-- the x10 copy flying from the reel onto the amount (gone as it lands) -->
	<Container
		x={lerp(REEL_X, amountAt.x, flyK)}
		y={lerp(REEL_Y, amountAt.y, flyK) - C * 1.2 * 4 * flyK * (1 - flyK)}
		scale={1 + 0.15 * Math.sin(Math.PI * flyK)}
		alpha={flying ? 1 : 0}
	>
		<Lettering text="x10" look="gold" size={C * 0.6} x={0} y={0} maxWidth={C * 2} />
	</Container>
{/if}
