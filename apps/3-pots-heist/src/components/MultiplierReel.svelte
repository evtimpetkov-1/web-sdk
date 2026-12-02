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
	import { MULT_LAYOUT, MULT_LAYOUTS, type MultSize } from '../game/constants';
	import { stageProgress, stateGame } from '../game/stateGame.svelte';
	import { UI_ART } from '../game/heistArt';
	import MultValue from './MultValue.svelte';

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

	const speed = () => stateBetDerived.timeScale();
	let run = 0;

	const spinTo = async (value: number, until: Promise<unknown>, around: { step: number; value: number }[] = [], anticipation = false) => {
		const mine = ++run;
		hot.set(0);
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
		const slow = anticipation && !stateBet.isTurbo;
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
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_anticipation_start', forcePlay: true });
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
			// at speed to the value
			const cruise = Math.max(velocity, SPEED) * (stateBet.isTurbo ? 1.8 : 1.25);
			let before = performance.now();
			while (mine === run && offset < target) {
				await new Promise((resolve) => requestAnimationFrame(resolve));
				const now = performance.now();
				offset = Math.min(target, offset + cruise * Math.min(0.05, (now - before) / 1000));
				before = now;
			}
			velocity = cruise;
		}
		if (mine !== run) return;
		// ... the hit: past the value, braking (a parabola from the speed it came in with) ...
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_mult_land', forcePlay: true });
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
			if (instant) {
				slide.set(1, { duration: 0 });
				return;
			}
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_mult_activate' });
			await slide.set(1, { duration: 620 / speed(), easing: cubicOut });
			context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
		},
		multiplierReelHide: () => {
			run += 1;
			shown = false;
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
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_bs_mult_apply', forcePlay: true });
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
			<Rectangle isMask x={window.x} y={window.y} width={window.width} height={window.height} />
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
