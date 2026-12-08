<script lang="ts" module>
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';

	import type { BagKey } from '../game/types';

	export type EmitterEventBags =
		/** the bag takes a hit: a pot symbol has just landed in it */
		| { type: 'bagHit'; bag: BagKey }
		/**
		 * a pot symbol has landed in the bag: it counts one item more and, when that reaches the next of
		 * the spec's levels (3 / 8 / 16 / 30 items), fills one level; otherwise it takes a hit. Resolves when
		 * the loot has settled
		 */
		| { type: 'bagTake'; bag: BagKey }
		/** the bag's feature is triggered: its win animation, ending on the same level */
		| { type: 'bagWin'; bag: BagKey }
		| { type: 'bagLevelSet'; bag: BagKey; level: number };

	/**
	 * How hard each bag's name is punched right now, 0..1 (BagLabels draws it: the names are another layer,
	 * over the frame's steel, while the bags may stand behind it). 1 when the bag opens, 0.5 when it fills a level.
	 */
	export const labelPunch: Record<BagKey, Tween<number>> = { cash: new Tween(0), gem: new Tween(0), gold: new Tween(0) };
	const punchLabel = async (bag: BagKey, strength: number) => {
		await labelPunch[bag].set(strength, { duration: 90, easing: cubicOut });
		await labelPunch[bag].set(0, { duration: 420, easing: cubicOut });
	};
</script>

<script lang="ts">
	import { Container, SpineProvider, SpineTrack } from 'pixi-svelte';
	import { waitForResolve } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { BAG_KEYS } from '../game/types';
	import { BAG_LAYOUT, BAG_LEVELS, BAG_LEVEL_ITEMS, EXPAND_HEIGHT, bagLevelFor } from '../game/constants';
	import { stageProgress } from '../game/stateGame.svelte';

	/**
	 * The three loot bags over the frame: cash (P1), gems (P2), gold (P3). One rig each
	 * (art-review/3-pots-heist/pots), five fill levels: `idle_N` loops at level N,
	 * `hit_N` and `win_N` play at it and end on it, `up_N_M` fills it one level.
	 * The level is stateGame.bagLevels and follows the spec's "Pots Visual Levels": the items a bag
	 * has collected (stateGame.bagItems, one per pot symbol that lands in it: BoardFx potFly) against
	 * 3 / 8 / 16 / 30 (constants.ts bagLevelFor). A bag that opened starts again from empty, unless the round was
 * bought (stateGame.roundBought: a buy neither fills nor empties a bag). The counts are kept across page loads
 * (game/bagProgress.ts).
	 * They stand on the frame's top bar, in front of it (constants.ts BAG_LABEL); their names, across their
	 * feet, are BagLabels.
	 */
	const context = getContext();
	const ASSET: Record<BagKey, string> = { cash: 'phBagCash', gem: 'phBagGem', gold: 'phBagGold' };

	// a one-shot playing over the idle loop, per bag
	let oneShot = $state<Partial<Record<BagKey, { animationName: string; done: () => void }>>>({});
	const level = (bag: BagKey) => context.stateGame.bagLevels[bag];
	const play = (bag: BagKey, animationName: string) =>
		waitForResolve((resolve) => {
			// a new one-shot replaces the one playing: let its waiter go first
			oneShot[bag]?.done();
			oneShot[bag] = { animationName, done: resolve };
		});

	context.eventEmitter.subscribeOnMount({
		bagHit: async ({ bag }) => await play(bag, `hit_${level(bag)}`),
		bagWin: async ({ bag }) => {
			void punchLabel(bag, 1);
			await play(bag, `win_${level(bag)}`);
		},
		bagTake: async ({ bag }) => {
			// a bought round leaves the bags' progress alone (stateGame.roundBought): the bag takes the hit, no count
			if (context.stateGame.roundBought) return await play(bag, `hit_${level(bag)}`);
			context.stateGame.bagItems[bag] += 1;
			const from = level(bag);
			// one step at a time (an item is one step at most)
			if (from < BAG_LEVELS && bagLevelFor(context.stateGame.bagItems[bag]) > from) {
				void punchLabel(bag, 0.5);
				await play(bag, `up_${from}_${from + 1}`);
			}
			else await play(bag, `hit_${from}`);
		},
		bagLevelSet: ({ bag, level: value }) => {
			const to = Math.max(1, Math.min(BAG_LEVELS, Math.round(value)));
			context.stateGame.bagLevels[bag] = to;
			// its count goes to where that level begins (level 1 = emptied: nothing collected)
			context.stateGame.bagItems[bag] = to > 1 ? BAG_LEVEL_ITEMS[to - 2] : 0;
		},
	});
</script>

<!-- they ride up with the frame when it grows. Base game only: in free spins they are off the screen (Evtim,
     2026-12-02); the scene flips behind the black veil, so they are never seen to go. Hidden, not unmounted:
     their levels and rigs carry on -->
<Container y={-EXPAND_HEIGHT * stageProgress.expand.current} visible={context.stateGame.gameType !== 'freegame'}>
{#each BAG_KEYS as bag (bag)}
	{@const layout = BAG_LAYOUT[bag]}
	{@const shot = oneShot[bag]}
	<SpineProvider key={ASSET[bag]} x={layout.x} y={layout.y} width={layout.width} height={layout.height}>
		{#if shot}
			<SpineTrack
				trackIndex={0}
				animationName={shot.animationName}
				listener={{
					complete: () => {
						// the fill ends on the next level: the idle loop takes over there.
						// `shot` is read off oneShot: take what is needed before clearing it
						const { animationName, done } = shot;
						if (animationName.startsWith('up_')) context.stateGame.bagLevels[bag] += 1;
						oneShot[bag] = undefined;
						done();
					},
				}}
			/>
		{:else}
			<SpineTrack trackIndex={0} loop animationName={`idle_${level(bag)}`} />
		{/if}
	</SpineProvider>
{/each}
</Container>
