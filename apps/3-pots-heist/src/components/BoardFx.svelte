<script lang="ts" module>
	import type { Position, PotSymbol } from '../game/types';

	export type EmitterEventBoardFx =
		/** each pot symbol flies into its loot bag, which takes it and fills one level */
		| { type: 'potFly'; pots: (Position & { pot: PotSymbol })[] }
		/** a pot symbol's rig has reached its `launch`: its picture is the flyer's from here (ReelSymbol) */
		| { type: 'potLaunched'; position: Position }
		/**
		 * every Collect takes the value of every Coin and shows ITS OWN count; each count is then multiplied on
		 * its own (pot 3) and flies on its own to the counter line at `to` (board-local). `amount` (book
		 * units) = what that Collect pays; `onland(amount)` as each one reaches the counter
		 */
		| {
				type: 'coinCollect';
				collectors: (Position & { amount: number })[];
				coins: (Position & { value: number })[];
				/** pot 3: the multiplier bar's value in every `amount`; above 1 a copy of it flies onto every count */
				multiplier?: number;
				to: { x: number; y: number };
				onland?: (amount: number) => void;
		  }
		/** a multiplier value ("x3") flies from the multiplier reel to the win it multiplies */
		| { type: 'valueFly'; value: number; from: { x: number; y: number }; to: { x: number; y: number } }
		/** a Collect takes a coin: the roaming Collect answers it (Collector.svelte) */
		| { type: 'collectorPunch'; position: Position };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicIn, cubicOut, sineInOut } from 'svelte/easing';

	import { Container, Sprite } from 'pixi-svelte';
	import { waitForTimeout } from 'utils-shared/wait';
	import { bookEventAmountToWinCurrencyString, numberToCurrencyString } from 'utils-shared/amount';
	import { stateBet, stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { cellCentre, getCellKey } from '../game/utils';
	import { coinsTaken } from '../game/stateGame.svelte';
	import CoinValue from './CoinValue.svelte';
	import { BAG_LAYOUT, COIN_KEEPS_VALUE, COIN_REVEAL, COIN_TAKE_RATES, COLLECTED_RATE, EXPAND_HEIGHT, MULTIPLIED_RATE, SYMBOL_SIZE, ladderRate, symbolScale } from '../game/constants';
	import { stageProgress } from '../game/stateGame.svelte';
	import { POT_RIG, SYMBOL_ART } from '../game/heistArt';
	import { POTS } from '../game/types';
	import { drawnOrder } from '../i18n/format';
	import Lettering from './Lettering.svelte';
	import MultValue from './MultValue.svelte';

	/**
	 * What travels over the board: a pot symbol to its bag, a Coin's value to a Collect,
	 * a collected total to the counter line. Board-local units, drawn over the symbols
	 * and the frame. Each flight is one Tween (0 to 1) along an arc; nothing here knows
	 * about books, the handlers pass plain positions.
	 */
	const context = getContext();

	type Point = { x: number; y: number };
	type Flyer = {
		id: number;
		key: string;
		from: Point;
		to: Point;
		/** the arc's height at mid-flight */
		lift: number;
		/** drawn height at the start and at the end */
		size: [number, number];
		ratio: number;
		turn: number;
		label?: string;
		t: Tween<number>;
	};
	type Tally = { id: number; at: Point; text: string; pop: Tween<number>; move: Tween<number>; to?: Point };
	type Burst = { id: number; at: Point; t: Tween<number> };

	let flyers = $state<Flyer[]>([]);
	let tallies = $state<Tally[]>([]);
	let bursts = $state<Burst[]>([]);
	type ValueFlyer = { id: number; value: number; from: Point; to: Point; t: Tween<number> };
	let values = $state<ValueFlyer[]>([]);
	// a Coin's value on its way to a Collect (a copy: the coin keeps its value, COIN_KEEPS_VALUE)
	let coinValues = $state<ValueFlyer[]>([]);
	const flyCoinValue = async (value: number, from: Point, to: Point, duration: number) => {
		coinValues.push({ id: nextId++, value, from, to, t: new Tween(0) });
		const flyer = coinValues[coinValues.length - 1];
		await flyer.t.set(1, { duration: duration / speed(), easing: sineInOut });
		coinValues = coinValues.filter((other) => other.id !== flyer.id);
	};
	let nextId = 0;
	// a pot symbol on its way to its bag: it hangs a moment, then is thrown: slow off the cell, fast into the
	// bag's mouth, turning over once, three fading copies of itself behind it
	type PotFlyer = { id: number; key: string; from: Point; to: Point; size: [number, number]; ratio: number; turn: number; t: Tween<number> };
	let potFlyers = $state<PotFlyer[]>([]);
	const POT_TRAIL = [0, 0.07, 0.14, 0.21];
	// the pot symbols whose rigs have not reached `launch` yet, by cell
	const launches = new Map<string, () => void>();
	const potAt = (flyer: PotFlyer, lag: number) => {
		const t = Math.max(0, flyer.t.current - lag);
		// a throw: it gathers speed
		const k = t ** 2.1;
		const lift = SYMBOL_SIZE * 1.1 * 4 * k * (1 - k) * 0.55 + SYMBOL_SIZE * 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (1 - k);
		const height = lerp(flyer.size[0], flyer.size[1], k);
		return { x: lerp(flyer.from.x, flyer.to.x, k), y: lerp(flyer.from.y, flyer.to.y, k) - lift, height, rotation: flyer.turn * k, t };
	};

	const speed = () => stateBetDerived.timeScale();
	const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
	const ratioOf = (name: keyof typeof SYMBOL_ART) => SYMBOL_ART[name].canvas[0] / SYMBOL_ART[name].canvas[1];

	const fly = async (flight: Omit<Flyer, 'id' | 't'>, duration: number) => {
		const flyer: Flyer = { ...flight, id: nextId++, t: new Tween(0) };
		flyers.push(flyer);
		await flyer.t.set(1, { duration: duration / speed(), easing: sineInOut });
		flyers = flyers.filter((other) => other.id !== flyer.id);
	};
	// a short flash where something arrives
	const burst = (at: Point) => {
		const item: Burst = { id: nextId++, at, t: new Tween(0) };
		bursts.push(item);
		item.t.set(1, { duration: 320 / speed(), easing: cubicOut }).then(() => {
			bursts = bursts.filter((other) => other.id !== item.id);
		});
	};

	// every landing is an impact: a light shake (SceneShake `hit`, after Harbour of Hell)
	const hit = () => context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'hit' });

	const TALLY_LIFT = SYMBOL_SIZE * 0.58;
	const HOLD_MS = 520;

	context.eventEmitter.subscribeOnMount({
		potLaunched: ({ position }) => launches.get(getCellKey(position))?.(),
		valueFly: async ({ value, from, to }) => {
			const flyer: ValueFlyer = { id: nextId++, value, from, to, t: new Tween(0) };
			values.push(flyer);
			await flyer.t.set(1, { duration: 480 / speed(), easing: cubicIn });
			values = values.filter((other) => other.id !== flyer.id);
			burst(to);
			hit();
		},
		potFly: async ({ pots }) => {
			// each pot symbol's own rig plays THE GRAB meanwhile (its `win`: it trembles, swells and jumps with a
			// burst, throwing its loot); at the rig's `launch`, the top of the jump, a COPY of it leaves from here,
			// in the pose the rig is in (POT_RIG), for its bag. The symbol itself settles back and stays on the
			// board (Evtim, 2026-12-02: "they should not dissapear from the board")
			// (the rig's own cue, potLaunched, so the two cannot drift apart on a slow device; a timer only if a
			// rig never answers)
			let framed = false;
			await Promise.all(
				pots.map(async ({ pot, ...position }) => {
					const key = getCellKey(position);
					await Promise.race([
						new Promise<void>((resolve) => launches.set(key, resolve)),
						waitForTimeout((POT_RIG.launch * 1000 + 900) / speed()),
					]);
					launches.delete(key);
					// the reel frame sends two lights up its sides to the bags (FrameFx)
					if (!framed) context.eventEmitter.broadcast({ type: 'frameFx', kind: 'pots' });
					framed = true;
					const bag = POTS[pot].bag;
					const mouth = BAG_LAYOUT[bag].mouth;
					const art = SYMBOL_ART[pot];
					const k = symbolScale(pot);
					const inkHeight = (art.box[3] - art.box[1]) * k;
					const at = cellCentre(position);
					context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_fly' });
					potFlyers.push({
						id: nextId++,
						key: `${pot}.png`,
						from: { x: at.x, y: at.y - ((POT_RIG.popScale - 1) * inkHeight) / 2 - POT_RIG.popLift * k },
						// the bags ride up with the frame when it has grown
						to: { x: mouth.x, y: mouth.y - EXPAND_HEIGHT * stageProgress.expand.current },
						size: [art.canvas[1] * k * POT_RIG.popScale, SYMBOL_SIZE * 0.4],
						ratio: ratioOf(pot),
						// it turns over once on the way, away from the side it flies to
						turn: (mouth.x >= at.x ? 1 : -1) * Math.PI * 2,
						t: new Tween(0),
					});
					const flyer = potFlyers[potFlyers.length - 1];
					await flyer.t.set(1, { duration: 600 / speed() });
					potFlyers = potFlyers.filter((other) => other.id !== flyer.id);
					context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_bag_take' });
					burst(flyer.to);
					hit();
					await context.eventEmitter.broadcastAsync({ type: 'bagTake', bag });
				}),
			);
		},
		coinCollect: async ({ collectors, coins, multiplier, to, onland }) => {
			// Evtim, 2026-12-02 (a free spin with a landed Collect and the roaming one): "Every collect should
			// show its collected amount and be multiplied separately by the relevant multiplier, then every
			// collect should fly its amount to the winbox". So nothing is added up on the board: each Collect
			// keeps its own figure from the first Coin to the counter.
			const counted: { tally: Tally; amount: number }[] = [];
			for (const collector of collectors) {
				const at = cellCentre(collector);
				tallies.push({
					id: nextId++,
					at: { x: at.x, y: at.y - TALLY_LIFT },
					text: '',
					pop: new Tween(0),
					move: new Tween(0),
				});
				// the reactive copy: changes to the plain object would not be drawn
				const tally = tallies[tallies.length - 1];
				let sum = 0;
				await Promise.all(
					coins.map(async (coin, order) => {
						await waitForTimeout((order * 150) / speed());
						// the value lifts off its coin and flies (Evtim, 2026-12-01: "reveals the coin amount which
						// then if a collect is present flyes to the collect symbol")
						if (COIN_REVEAL) {
							// a copy of the value flies; the coin keeps its own for the next Collect (COIN_KEEPS_VALUE)
							if (!COIN_KEEPS_VALUE) coinsTaken[getCellKey(coin)] = true;
							await flyCoinValue(coin.value, cellCentre(coin), at, 460);
						} else {
							await fly(
								{
									key: 'C.png',
									from: cellCentre(coin),
									to: at,
									lift: SYMBOL_SIZE * 0.5,
									size: [SYMBOL_SIZE * 0.66, SYMBOL_SIZE * 0.4],
									ratio: ratioOf('C'),
									turn: 0,
								},
								430,
							);
						}
						sum += coin.value;
						tally.text = drawnOrder(numberToCurrencyString(sum * stateBet.betAmount));
						// each coin taken punches the figure up
						tally.pop.set(0.55, { duration: 0 });
						tally.pop.set(1, { duration: 240 / speed(), easing: backOut });
						burst(at);
						hit();
						context.eventEmitter.broadcast({ type: 'collectorPunch', position: collector });
						// each value taken is heard a step higher than the one before
						context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_collect_take', forcePlay: true, rate: ladderRate(COIN_TAKE_RATES, order) });
					}),
				);
				await waitForTimeout(220 / speed());
				// its figure STAYS up while the next Collect counts
				counted.push({ tally, amount: collector.amount });
			}
			if (!counted.length) return;
			// the multiplier bar's value: a copy of it flies onto EVERY figure, one after the other
			// (MultiplierReel -> valueFly), and each becomes what its own Collect pays
			await Promise.all(
				counted.map(async ({ tally, amount }, order) => {
					await waitForTimeout((order * 170) / speed());
					if (multiplier && multiplier > 1) {
						await context.eventEmitter.broadcastAsync({ type: 'multiplierReelApply', to: tally.at });
						// the Collect's amount is multiplied: the multiplier reel's own bell, higher
						context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_mult_stop', forcePlay: true, rate: MULTIPLIED_RATE });
					} else {
						// what this Collect has collected pops on it (Evtim, 2026-12-07: "When amounts are collected and pop-up in the
						// collect symbols we need sound for this"): the count's end bell, a step higher
						context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_count_end', forcePlay: true, rate: COLLECTED_RATE });
					}
					tally.text = drawnOrder(bookEventAmountToWinCurrencyString(amount));
					tally.pop.set(0.7, { duration: 0 });
					hit();
					await tally.pop.set(1.25, { duration: 260 / speed(), easing: backOut });
				}),
			);
			await waitForTimeout(HOLD_MS / speed());
			// each goes down to the counter on its own, one after the other; the counter takes each as it lands
			await Promise.all(
				counted.map(async ({ tally, amount }, order) => {
					await waitForTimeout((order * 260) / speed());
					tally.to = to;
					await tally.move.set(1, { duration: 420 / speed(), easing: cubicIn });
					tallies = tallies.filter((other) => other.id !== tally.id);
					onland?.(amount);
				}),
			);
		},
	});

</script>

{#each bursts as item (item.id)}
	<!-- an arrival: a round flash that opens and a four-point glint that turns in it -->
	<Sprite
		key="fx_glow.png"
		anchor={0.5}
		x={item.at.x}
		y={item.at.y}
		width={SYMBOL_SIZE * (0.8 + 1.3 * item.t.current)}
		height={SYMBOL_SIZE * (0.8 + 1.3 * item.t.current)}
		alpha={0.85 * (1 - item.t.current)}
		blendMode="add"
		tint={0xffe08a}
	/>
	<Sprite
		key="fx_star.png"
		anchor={0.5}
		x={item.at.x}
		y={item.at.y}
		width={SYMBOL_SIZE * 1.5 * Math.sin(Math.PI * item.t.current) ** 0.6}
		height={SYMBOL_SIZE * 1.5 * Math.sin(Math.PI * item.t.current) ** 0.6}
		rotation={0.8 * item.t.current}
		alpha={1 - item.t.current ** 2}
		blendMode="add"
	/>
{/each}

{#each flyers as flyer (flyer.id)}
	{@const t = flyer.t.current}
	{@const height = lerp(flyer.size[0], flyer.size[1], t)}
	<Sprite
		key={flyer.key}
		anchor={0.5}
		x={lerp(flyer.from.x, flyer.to.x, t)}
		y={lerp(flyer.from.y, flyer.to.y, t) - flyer.lift * 4 * t * (1 - t)}
		width={height * flyer.ratio}
		{height}
		rotation={flyer.turn * Math.sin(t * Math.PI)}
	/>
{/each}

{#each potFlyers as flyer (flyer.id)}
	<!-- the copies behind it first (the last is the faintest), then the symbol itself -->
	{#each [...POT_TRAIL].reverse() as lag (lag)}
		{@const at = potAt(flyer, lag)}
		<Sprite
			key={flyer.key}
			anchor={0.5}
			x={at.x}
			y={at.y}
			width={at.height * flyer.ratio}
			height={at.height}
			rotation={at.rotation}
			alpha={lag === 0 ? 1 : flyer.t.current > lag ? 0.42 * (1 - lag / 0.28) : 0}
			blendMode={lag === 0 ? 'normal' : 'add'}
		/>
	{/each}
{/each}

{#each coinValues as flyer (flyer.id)}
	{@const t = flyer.t.current}
	<!-- up off the coin first, then on a low arc into the Collect, a little smaller -->
	<Container
		x={lerp(flyer.from.x, flyer.to.x, t)}
		y={lerp(flyer.from.y, flyer.to.y, t) - SYMBOL_SIZE * 0.55 * 4 * t * (1 - t)}
	>
		<CoinValue value={flyer.value} scale={1.12 + 0.2 * Math.sin(Math.min(t * 2, 1) * Math.PI) - 0.42 * t} />
	</Container>
{/each}

{#each values as flyer (flyer.id)}
	{@const t = flyer.t.current}
	<Container
		x={lerp(flyer.from.x, flyer.to.x, t)}
		y={lerp(flyer.from.y, flyer.to.y, t) - SYMBOL_SIZE * 0.5 * 4 * t * (1 - t)}
	>
		<MultValue value={flyer.value} scale={1.35 - 0.45 * t} />
	</Container>
{/each}

{#each tallies as tally (tally.id)}
	{@const m = tally.move.current}
	<Container
		x={tally.to ? lerp(tally.at.x, tally.to.x, m) : tally.at.x}
		y={tally.to ? lerp(tally.at.y, tally.to.y, m) : tally.at.y}
		scale={tally.pop.current * (1 - 0.45 * m)}
		alpha={1 - m * m}
	>
		<Lettering text={tally.text} look="gold" size={SYMBOL_SIZE * 0.34} maxWidth={SYMBOL_SIZE * 3} />
	</Container>
{/each}
