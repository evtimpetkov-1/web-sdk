<script lang="ts" module>
	export type EmitterEventMultiplierReel =
		/** pot 3's reel comes out beside the frame; `instant` + `value`: as it stood (a resumed round) */
		| { type: 'multiplierReelShow'; instant?: boolean; value?: number }
		| { type: 'multiplierReelHide' }
		/**
		 * a spin: it turns until `until` (the board's reels have landed), then stops on `value`.
		 * `around`: the book's values in view at the stop, by step from the centre (+ = above);
		 * `anticipation`: the book's flag (a big value stops next to the pointers): a longer, slower stop
		 */
		| {
				type: 'multiplierReelSpin';
				value: number;
				around?: { step: number; value: number }[];
				anticipation?: boolean;
				until: Promise<unknown>;
		  }
		/** its value multiplies a win: it shows which, and a copy flies to `to` (board-local) */
		| { type: 'multiplierReelApply'; to: { x: number; y: number } };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicInOut, cubicOut, quintOut } from 'svelte/easing';

	import { Container, Rectangle, Sprite } from 'pixi-svelte';
	import { stateBet, stateBetDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { MULT_LAYOUT, MULT_LAYOUTS, SLAM_RATES, SYMBOL_WIDTH, type MultSize } from '../game/constants';
	import { stageProgress, stateGame } from '../game/stateGame.svelte';
	import { UI_ART } from '../game/heistArt';
	import MultValue from './MultValue.svelte';
	import WinFrame from './WinFrame.svelte';

	/**
	 * Pot 3's feature: the MULTIPLIER REEL (Evtim, 2026-11-30: "every spin the multiplier
	 * reel spins and stops on a multiplier, and that multiplier is for all wins"). A
	 * one-column reel against the frame's right side, after his preview
	 * (multiplier_reel/multiplier_reel_preview.png): five cells in view, the middle one
	 * between the two gold pointers is the value in play.
	 * It slides out from behind the frame when the free spins start (stageProgress.mult
	 * makes room for it in the layout), turns with the board's reels on every spin and
	 * stops AFTER the last of them, so the eye is free for it: the cell under the pointers
	 * turns gold, the pointers bite, and a value of x5 or more shakes the board.
	 * TWO SIZES (his art, 2026-12-02): the small reel beside the 6x4 board (five cells in
	 * view, multiplier_reel_nt.png + its small plate) and the large one beside the 6x6 board
	 * when Expand is open too (seven cells, multiplier_reel_large.png + its large plate):
	 * the frame has grown before the reel comes out, so the size is chosen as it is shown.
	 * The frames, the cell plates and the pointers are his files as drawn; the gold cell
	 * under the pointers and the digits are made by build_app_assets.py (see its docstring).
	 * The pointers sit ON the rails (Evtim, 2026-12-02: "moved further inside, so they are
	 * on top of the frame"): their outer edge on the steel's outer edge, their tips just
	 * inside the window, and the value under them shrinks to stay between the tips.
	 * THE STOP IS MARKED (Evtim, 2026-12-03: "the multiplier reel stop should be highlighted somehow, maybe the
	 * winframe animation can be played for the selected multiplier"): the board's own win frame (WinFrame.svelte)
	 * is thrown round the cell under the pointers as the reel stops and its lights chase round it for as long as
	 * that value is in play; it leaves when the reel starts to turn again. Drawn over the rails, under the pointers.
	 * THE WINDOW'S EDGE is the frame art's, not a rectangle: the corner plates reach diagonally into the window and
	 * are part of the border layer drawn over the cells (build_app_assets.py, border_layer); the mask reaches
	 * MASK_COVER under that layer's ink so no hard cut shows.
	 * MEASURED (2026-12-01, the first real pot 3 round, rgs_books.js 106): the spec calls it the
	 * MULTIPLIER BAR (values x1 x2 x3 x5 x10 x25 x100). Each spin's `multiplierBar` event gives the
	 * multiplier and the seven values in view round it: those are put on the strip at the stop, so
	 * what stands still is the math's own picture. What passes while it turns is STRIP, the math's
	 * strip as far as that round showed it (its positions 1-39; the rest of it is not known).
	 */
	const context = getContext();
	const { artUnit } = MULT_LAYOUT;
	// prettier-ignore
	const STRIP = [25, 5, 10, 1, 2, 1, 2, 1, 5, 3, 10, 25, 3, 1, 3, 1, 2, 5, 2, 10, 100, 3, 1, 5, 1, 2, 1, 2, 3, 1, 2, 10, 2, 3, 1, 5, 3, 5, 25];
	let size = $state<MultSize>('small');
	const layout = $derived(MULT_LAYOUTS[size]);
	const box = $derived(layout.box);
	const window = $derived(layout.window);
	const pitch = $derived(layout.pitch);
	const art = (name: string) => {
		const [width, height] = UI_ART[name as keyof typeof UI_ART];
		return { width: width * artUnit, height: height * artUnit };
	};
	const CELL = $derived(art(`mult_cell${layout.suffix}`));
	const GLOW = $derived(art(`mult_glow${layout.suffix}`));
	// the pointers, in the frame art's px: their height, and how far their outer edge stands inside the steel's
	const POINTER_HEIGHT = 72 * artUnit;
	const POINTER_INSET = -2 * artUnit;
	const POINTER = {
		l: { width: (POINTER_HEIGHT * UI_ART.pointer_l[0]) / UI_ART.pointer_l[1], key: 'pointer_l.png' },
		r: { width: (POINTER_HEIGHT * UI_ART.pointer_r[0]) / UI_ART.pointer_r[1], key: 'pointer_r.png' },
	};
	const pointerX = $derived({ l: layout.steel.left + POINTER_INSET, r: layout.steel.right - POINTER_INSET });
	// the room between the two tips: the value in play stays inside it
	const between = $derived(pointerX.r - POINTER.r.width - (pointerX.l + POINTER.l.width) - 6 * artUnit);
	const centre = $derived({ x: window.x + window.width / 2, y: window.y + window.height / 2 });
	// cells / second at full speed, and how many cells it takes to stop
	const SPEED = 15;
	const STOP_CELLS = 6;
	// the book's anticipation: it runs out over this many cells, slowly, so the big value is seen coming
	const ANTICIPATION_CELLS = 9;
	const BIG_VALUE = 5;
	// the stop's bounce: how far past its value it runs (cells), how long the spring back takes, and the speed
	// (cells / second) the hit is given after an anticipation's slow run-out
	const BOUNCE_CELLS = 0.34;
	const BOUNCE_MS = 190;
	const SLOW_HIT_SPEED = 6;
	// The book flags some spins `anticipation` (a big value stops beside the pointers): the reel then ran out
	// slowly, over about three seconds, so the big value was seen coming. Evtim saw it as a reel that takes
	// suspiciously long to stop ("it looks rigged ... Just now I also saw it stop slowly on the last free spin"):
	// off, every stop is the same. true = the slow run-out on flagged spins again
	const SLOW_STOP = false;
	// the mask reaches this far under the border's ink line (7 px of ink in the frame art)
	const MASK_COVER = 4 * artUnit;
	// the win frame round the value in play: WinFrame's 1 is a board cell
	const FRAME_SIZE = $derived(CELL.width / SYMBOL_WIDTH);

	let shown = $state(false);
	// the strip's position, in cells: cell `i` is under the pointers when offset === i
	let offset = $state(0);
	// values the book put on the strip, by cell
	const fixed = new Map<number, number>();
	let fixedRun = $state(0);
	const valueAt = (cell: number) => {
		void fixedRun;
		return fixed.get(cell) ?? STRIP[((cell % STRIP.length) + STRIP.length) % STRIP.length];
	};
	// 1 = stopped: the middle cell is the gold one
	const hot = new Tween(1, { duration: 180 });
	const bite = new Tween(0);
	const pulse = new Tween(1);
	const slide = stageProgress.mult;
	// the win frame on the stopped value: a new one each stop, the old one fades as the reel starts
	let frames = $state<{ id: number; leaving: boolean }[]>([]);
	let frameId = 0;
	const frameOff = () => {
		for (const frame of frames) frame.leaving = true;
	};
	const frameOn = () => {
		frameOff();
		frames.push({ id: frameId++, leaving: false });
	};

	const speed = () => stateBetDerived.timeScale();
	let run = 0;

	const spinTo = async (value: number, until: Promise<unknown>, around: { step: number; value: number }[] = [], anticipation = false) => {
		const mine = ++run;
		hot.set(0);
		frameOff();
		let landed = false;
		until.then(
			() => (landed = true),
			() => (landed = true),
		);
		// turn until the board's reels are down
		let last = performance.now();
		let velocity = 0;
		while (!landed && mine === run) {
			await new Promise((resolve) => requestAnimationFrame(resolve));
			const now = performance.now();
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			velocity = Math.min(SPEED, velocity + SPEED * dt * 6);
			offset += velocity * dt;
		}
		if (mine !== run) return;
		// ... then run out on the book's value: a cubic ease-out whose first speed is the
		// speed it had, so the stop has no kink
		const from = offset;
		const slow = SLOW_STOP && anticipation && !stateBet.isTurbo;
		// far enough ahead that every cell the book names is still above the window when it is set
		// the fewest cells that still bring the book's neighbours in from outside the window (5 or 7 cells in view)
		const stopCells = Math.min(STOP_CELLS, Math.ceil(layout.cells / 2) + 2);
		const target = Math.ceil(from) + (slow ? ANTICIPATION_CELLS : stopCells);
		for (const cell of fixed.keys()) if (cell >= target - 3) fixed.delete(cell);
		for (const neighbour of around) fixed.set(target + neighbour.step, neighbour.value);
		// the centre is the spin's multiplier, whatever the list says
		fixed.set(target, value);
		fixedRun += 1;
		// The stop (Evtim, 2026-12-02: "it is not working as a bounce back and is way too slow it should be ending
		// slightly after the other reels being stopped"). It used to coast to a halt over 1.25 s and then creep
		// back. Now the strip keeps its speed all the way to its value (about 0.45 s after the last reel is down),
		// HITS it: runs `overshoot` of a cell past, braking hard, and springs back with one small rebound.
		// With the book's anticipation it still slows down on the way, so the big value is seen coming.
		const overshoot = stateBet.isTurbo ? BOUNCE_CELLS * 0.5 : BOUNCE_CELLS;
		if (slow) {
			// quintic ease-out whose first speed is the speed it had (5 x distance / duration), ending ON the value
			const distance = target - from;
			const duration = Math.max(0.25, (5 * distance) / Math.max(velocity, 4));
			const start = performance.now();
			while (mine === run) {
				await new Promise((resolve) => requestAnimationFrame(resolve));
				const t = Math.min(1, (performance.now() - start) / 1000 / duration);
				offset = from + distance * quintOut(t);
				if (t >= 1) break;
			}
			velocity = SLOW_HIT_SPEED;
		} else {
			// at speed to the value, BY THE CLOCK: the way there takes the same time whatever the frame rate is.
			// It used to be stepped frame by frame with each step capped at 50 ms, so a stretch of slow frames (the
			// first free spin, with the feature just set up) made the stop take several times as long (Evtim,
			// 2026-12-03: "the first time the multiplier reel is stopping is taking quite a lot of time it looks
			// rigged, it should stop like the rest of the times")
			const cruise = Math.max(velocity, SPEED) * (stateBet.isTurbo ? 1.8 : 1.25);
			const distance = target - from;
			const travelMs = (distance / cruise) * 1000;
			const started = performance.now();
			while (mine === run) {
				await new Promise((resolve) => requestAnimationFrame(resolve));
				const u = Math.min(1, (performance.now() - started) / travelMs);
				offset = from + distance * u;
				if (u >= 1) break;
			}
			velocity = cruise;
		}
		if (mine !== run) return;
		// ... the hit: past the value, braking (a parabola from the speed it came in with) ...
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_mult_stop', forcePlay: true });
		const hitMs = Math.min(110, Math.max(45, ((2 * overshoot) / velocity) * 1000));
		const hit = performance.now();
		while (mine === run) {
			await new Promise((resolve) => requestAnimationFrame(resolve));
			const u = Math.min(1, (performance.now() - hit) / hitMs);
			offset = target + overshoot * (1 - (1 - u) * (1 - u));
			if (u >= 1) break;
		}
		if (mine !== run) return;
		// ... and the spring back onto it, with one small rebound the other way
		const back = performance.now();
		const backMs = (stateBet.isTurbo ? 110 : BOUNCE_MS) / speed();
		while (mine === run) {
			await new Promise((resolve) => requestAnimationFrame(resolve));
			const u = Math.min(1, (performance.now() - back) / backMs);
			offset = target + overshoot * (1 - backOut(u));
			if (u >= 1) break;
		}
		if (mine !== run) return;
		offset = target;
		// it stands: the cell turns gold, the pointers bite
		if (value >= BIG_VALUE) context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
		hot.set(1);
		frameOn();
		bite.set(1, { duration: 90, easing: cubicOut }).then(() => bite.set(0, { duration: 260, easing: cubicInOut }));
		pulse.set(value >= BIG_VALUE ? 1.3 : 1.16, { duration: 0 });
		await pulse.set(1, { duration: 320 / speed(), easing: backOut });
		// forget the cells that have gone by
		for (const cell of fixed.keys()) if (cell < target - 4) fixed.delete(cell);
	};

	context.eventEmitter.subscribeOnMount({
		multiplierReelShow: async ({ instant, value }) => {
			// the frame has grown (or not) before the reel comes out: startFeatures
			size = stateGame.features.expand ? 'large' : 'small';
			shown = true;
			if (value !== undefined) {
				fixed.set(Math.round(offset), value);
				fixedRun += 1;
			}
			// no value is in play until the first spin has stopped it (a resumed round brings its value)
			hot.set(value !== undefined ? 1 : 0, { duration: 0 });
			frames = [];
			if (value !== undefined) frameOn();
			if (instant) {
				slide.set(1, { duration: 0 });
				return;
			}
			await slide.set(1, { duration: 620 / speed(), easing: cubicOut });
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_slam', forcePlay: true, rate: SLAM_RATES.light });
			context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
		},
		multiplierReelHide: () => {
			run += 1;
			shown = false;
			frames = [];
			slide.set(0, { duration: 0 });
		},
		multiplierReelSpin: async ({ value, around, anticipation, until }) => {
			if (!shown) return;
			await spinTo(value, until, around, anticipation);
		},
		multiplierReelApply: async ({ to }) => {
			if (!shown) return;
			const value = valueAt(Math.round(offset));
			if (value <= 1) return;
			// its value flies to an amount
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_fly', forcePlay: true });
			bite.set(1, { duration: 90, easing: cubicOut }).then(() => bite.set(0, { duration: 260, easing: cubicInOut }));
			pulse.set(1.3, { duration: 0 });
			pulse.set(1, { duration: 360 / speed(), easing: backOut });
			await waitForTimeout(140 / speed());
			// the copy flies over the symbols, so BoardFx draws it
			await context.eventEmitter.broadcastAsync({
				type: 'valueFly',
				value,
				from: { x: centre.x + x, y: centre.y },
				to,
			});
		},
	});

	// the cells in and around the window
	const cells = $derived.by(() => {
		const middle = Math.round(offset);
		const reach = (layout.cells + 1) / 2;
		return Array.from({ length: reach * 2 + 1 }, (_, index) => {
			const cell = middle + index - reach;
			// a later cell comes from above
			return { cell, y: centre.y - (cell - offset) * pitch, value: valueAt(cell) };
		});
	});
	const middleValue = $derived(valueAt(Math.round(offset)));
	// behind the frame until it is out
	const x = $derived(-(1 - slide.current) * (box.width + MULT_LAYOUT.reach * 0.2));
	const biteReach = $derived(bite.current * 9 * artUnit);
</script>

<!-- one container that stays: a remounted child would be appended OVER the frame's panel -->
<Container>
{#if shown}
	<Container {x}>
		<Sprite key="phMultPanel{layout.suffix}" {...box} />
		<Container>
			<Rectangle
				isMask
				x={window.x - MASK_COVER}
				y={window.y - MASK_COVER}
				width={window.width + MASK_COVER * 2}
				height={window.height + MASK_COVER * 2}
			/>
			{#each cells as cell (cell.cell)}
				<Sprite key="mult_cell{layout.suffix}.png" anchor={0.5} x={centre.x} y={cell.y} {...CELL} />
				<Container x={centre.x} y={cell.y}>
					<MultValue value={cell.value} scale={0.88} maxWidth={window.width * 0.88} />
				</Container>
			{/each}
		</Container>
		<!-- the value in play: the gold cell, lit, once the reel has stopped -->
		<Sprite
			key="mult_glow{layout.suffix}.png"
			anchor={0.5}
			x={centre.x}
			y={centre.y}
			width={GLOW.width * pulse.current}
			height={GLOW.height * pulse.current}
			alpha={hot.current * 0.9}
			blendMode="add"
		/>
		<Container x={centre.x} y={centre.y} scale={pulse.current} alpha={hot.current}>
			<Sprite key="mult_cell{layout.suffix}_hot.png" anchor={0.5} {...CELL} />
			<MultValue value={middleValue} scale={1.08} maxWidth={between} />
		</Container>
		<Sprite key="phMultBorder{layout.suffix}" {...box} />
		<!-- the stop's mark: the board's win frame round the value in play (a container that stays: see above) -->
		<Container>
			{#each frames as frame (frame.id)}
				<WinFrame
					x={centre.x}
					y={centre.y}
					size={FRAME_SIZE}
					leaving={frame.leaving}
					onleft={() => (frames = frames.filter((other) => other.id !== frame.id))}
				/>
			{/each}
		</Container>
		<!-- the pointers, on the rails -->
		<Sprite
			key={POINTER.l.key}
			anchor={{ x: 0, y: 0.5 }}
			x={pointerX.l + biteReach}
			y={centre.y}
			width={POINTER.l.width}
			height={POINTER_HEIGHT}
		/>
		<Sprite
			key={POINTER.r.key}
			anchor={{ x: 1, y: 0.5 }}
			x={pointerX.r - biteReach}
			y={centre.y}
			width={POINTER.r.width}
			height={POINTER_HEIGHT}
		/>
	</Container>
{/if}
</Container>
