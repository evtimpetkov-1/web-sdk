import _ from 'lodash';

import { stateBet, stateBetDerived } from 'state-shared';
import { checkIsMultipleRevealEvents } from 'utils-book';
import { createPrimaryMachines, createIntermediateMachines, createGameActor } from 'utils-xstate';

import type { Bet } from './typesBookEvent';
import { stateXstateDerived } from './stateXstate';
import { playBet, convertTorResumableBet } from './utils';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { eventEmitter } from './eventEmitter';

const primaryMachines = createPrimaryMachines<Bet>({
	onResumeGameActive: (betToResume) => convertTorResumableBet(betToResume),
	onResumeGameInactive: (betToResume) => {
		const lastRevealEvent = _.findLast(
			betToResume.state,
			(bookEvent) => bookEvent?.type === 'reveal',
		);

		if (lastRevealEvent) stateGameDerived.reelsSettle(lastRevealEvent.board);
	},
	onNewGameStart: async () => {
		// the last round's WIN line leaves on the press
		eventEmitter.broadcast({ type: 'winCounterHide' });
		if ((stateBet.isTurbo && stateXstateDerived.isAutoBetting()) || stateBet.isSpaceHold) return;
		stateBet.winBookEventAmount = 0;
		// a bought round goes straight into free spins, with no base-game spin (the spec): the board
		// stands until the curtains close over it. Should a bought book open with a reveal after
		// all, its handler starts the reels itself.
		if (stateBetDerived.activeBetMode()?.type === 'buy') return;
		// the reels start on the press and spin on filler until the book is back
		// (the reveal handler starts them itself on the paths that skip this)
		await stateGameDerived.reelsStart(stateGame.gameType);
	},
	onNewGameError: () => stateGameDerived.reelsSettle(),
	onPlayGame: async (bet) => await playBet(bet),
	checkIsBonusGame: (bet) => checkIsMultipleRevealEvents({ bookEvents: bet.state }),
});

const intermediateMachines = createIntermediateMachines(primaryMachines);

export const gameActor = createGameActor(intermediateMachines);
