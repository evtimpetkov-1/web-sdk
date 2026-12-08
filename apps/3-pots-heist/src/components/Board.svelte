<script lang="ts" module>
	import type { RawSymbol, Position } from '../game/types';

	export type EmitterEventBoard =
		| { type: 'boardSettle'; board: RawSymbol[][] }
		/** pot 1: the frame grows by two rows (the 6x6 board); resolves when it has locked */
		| { type: 'boardExpand' }
		/** the board as 6x6 or 6x4 at once, no animation (a resumed round, the free spins' end) */
		| { type: 'boardExpandSet'; expanded: boolean }
		| { type: 'boardWithAnimateSymbols'; symbolPositions: Position[] };
</script>

<script lang="ts">
	import _ from 'lodash';
	import { waitForResolve, waitForFrames } from 'utils-shared/wait';
	import { BoardContext } from 'components-shared';

	import { getContext } from '../game/context';
	import { getCellKey } from '../game/utils';
	import BoardContainer from './BoardContainer.svelte';
	import BoardMask from './BoardMask.svelte';
	import BoardBase from './BoardBase.svelte';
	import BoardFrame from './BoardFrame.svelte';
	import Bags from './Bags.svelte';
	import BagLabels from './BagLabels.svelte';
	import BoardFx from './BoardFx.svelte';
	import Collector from './Collector.svelte';
	import MultiplierReel from './MultiplierReel.svelte';
	import WinMarks from './WinMarks.svelte';
	import Anticipation from './Anticipation.svelte';
	import FrameFx from './FrameFx.svelte';
	import NoteSpray from './NoteSpray.svelte';
	import { cubicInOut } from 'svelte/easing';
	import { stateBetDerived } from 'state-shared';
	import { expandRawBoard, collapseRawBoard, stageProgress, reelTurning } from '../game/stateGame.svelte';
	import { BOARD_DIMENSIONS, GRID_OVER_SPINNING } from '../game/constants';

	const BOARD_REELS = _.range(BOARD_DIMENSIONS.x);

	const context = getContext();

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => {
			context.stateGameDerived.reelsStopPress();
			context.stateGameDerived.enhancedBoard().stop();
		},
		boardSettle: ({ board }) => {
			// a board of the other shape (a resumed round's base-game reveal on a grown board)
			const rows = board[0].length - 2;
			if (rows === context.stateGame.rows) context.stateGameDerived.reelsSettle(board);
			else if (rows < context.stateGame.rows) context.stateGameDerived.reelsSettle(expandRawBoard(board));
			else context.stateGameDerived.reelsSettle(collapseRawBoard(board));
		},
		/**
		 * Pot 1: the board takes its 6x6 shape at once (the two new rows are still hidden:
		 * the reel window follows the frame's top), then the frame rises over them with a
		 * rumble and locks with a thump. The layout re-fits the whole group as it grows.
		 */
		boardExpand: async () => {
			if (context.stateGame.rows === 6) return;
			context.stateGameDerived.setRows(6, expandRawBoard(context.stateGameDerived.boardRaw()));
			// the 6x6 board's symbols mount on this frame: the rise starts on the ones after
			await waitForFrames(3);
			// ONE sound: the shutter grinds up and its clank falls 1.15 s in, as the frame locks (the take is cut
			// to that); in turbo the rise is twice as fast, and so is the sound
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_ph_expand', forcePlay: true, rate: stateBetDerived.timeScale() });
			context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'expand' });
			await stageProgress.expand.set(1, { duration: 1150 / stateBetDerived.timeScale(), easing: cubicInOut });
			context.eventEmitter.broadcast({ type: 'sceneShake', preset: 'thump' });
		},
		boardExpandSet: ({ expanded }) => {
			stageProgress.expand.set(expanded ? 1 : 0, { duration: 0 });
			const raw = context.stateGameDerived.boardRaw();
			if (expanded && context.stateGame.rows === 4) context.stateGameDerived.setRows(6, expandRawBoard(raw));
			if (!expanded && context.stateGame.rows === 6) context.stateGameDerived.setRows(4, collapseRawBoard(raw));
		},
		boardWithAnimateSymbols: async ({ symbolPositions }) => {
			// Every winner acts at once; the wins are over when the longest is.
			// One animation per CELL: a Wild counted by two ways arrives twice, and a
			// second `oncomplete = resolve` on the same symbol orphans the first
			// promise (a round that hangs with no error).
			await Promise.all(
				_.uniqBy(symbolPositions, getCellKey).map(async (position) => {
					const reelSymbol = context.stateGame.board[position.reel].reelState.symbols[position.row];
					reelSymbol.symbolState = 'win';
					await waitForResolve((resolve) => (reelSymbol.oncomplete = resolve));
					reelSymbol.symbolState = 'postWinStatic';
				}),
			);
		},
	});

	context.stateGameDerived.readyToSpinEffect();

	// a reel that started this spin is turning until it is at rest again after its bounce: then its
	// symbols go back over the grid lines (stateGame.reelTurning, FrameGrid)
	const bounced = BOARD_REELS.map(() => false);
	$effect(() => {
		context.stateGame.board.forEach((reel, reelIndex) => {
			const motion = reel.reelState.motion;
			if (motion === 'bouncing') bounced[reelIndex] = true;
			else if (motion === 'stopped' && bounced[reelIndex]) {
				bounced[reelIndex] = false;
				reelTurning[reelIndex] = false;
			}
		});
	});
</script>

<!--
	The board group, bottom to top: the multiplier reel (it comes out from BEHIND the
	frame), the frame's panel (the dark cells and their grid), the reels behind their
	mask, the shade and the win frames of a win, the frame's steel border, the symbols that
	are acting (winners, and the ones that rest on a rig), unmasked and over the steel, the bags'
	names, and over all of it the roaming Collect and whatever flies (coins, pot symbols). The loot
	bags themselves stand behind the steel border.
-->
<BoardContainer>
	<MultiplierReel />
	<BoardFrame layer="panel" />
</BoardContainer>

<!-- the reels behind their mask; the frame's grid lines sort among their symbols: over the ones of a reel
     that is turning, under the ones at rest (FrameGrid) -->
<BoardContext animate={false}>
	<BoardContainer>
		<BoardMask />
		<BoardBase grid={GRID_OVER_SPINNING} />
	</BoardContainer>
</BoardContext>

<!-- a win: the cells that do not pay are shaded, the ones that do are lit (under the winners) -->
<BoardContainer>
	<WinMarks layer="under" />
</BoardContainer>

<!-- the loot bags stand BEHIND the frame: its top bar covers their feet (Evtim, 2026-12-03: "bags on top of the
     reels should be behind the reels frame"; they stood in front of it since his mock-up of 2026-12-02) -->
<BoardContainer>
	<Bags />
</BoardContainer>

<!-- the steel border: over everything that moves with a reel (and over the Collect anticipation's light) -->
<BoardContainer>
	<Anticipation />
	<BoardFrame layer="border" />
	<!-- the steel answers the round: a flash, lights racing along it, a glint on its corner plates -->
	<FrameFx />
</BoardContainer>

<!-- the symbols that are acting, unmasked and OVER the steel: winners, and the thieves and the vault at
     rest on their idle (Evtim, 2026-12-01: "Symbol animations should be on top of the reels and not being
     cut of by the mask"; it reverses his earlier "put the symbols behind the reels frame" for these) -->
<BoardContext animate={true}>
	<BoardContainer>
		<BoardBase />
	</BoardContainer>
</BoardContext>

<!-- each bag's feature name lies across its foot, over the frame's top bar -->
<BoardContainer>
	<BagLabels />
</BoardContainer>

<BoardContainer>
	<!-- the Collect anticipation's Collect: over the reels, the acting symbols, the steel and its own lightning -->
	<Anticipation layer="over" />
	<Collector />
	<!-- a good win's banknotes, thrown up from under the frame: over the board, under the amounts -->
	<NoteSpray />
	<BoardFx />
	<!-- what each way pays, over everything -->
	<WinMarks layer="over" />
</BoardContainer>
