import { stateUrlDerived } from 'state-shared';
import { createPrimaryMachines, createIntermediateMachines, createGameActor } from 'utils-xstate';

import type { Bet } from './typesBookEvent';
import { playBet, convertTorResumableBet, ballCount } from './utils';
import { requestDrop, closeResumed } from './drop';

const primaryMachines = createPrimaryMachines<Bet>({
	onResumeGameActive: (betToResume) => {
		const resumable = convertTorResumableBet(betToResume);
		void closeResumed(betToResume as never, resumable);
		return resumable;
	},
	onResumeGameInactive: () => {},
	// the WIN readout keeps the last landed round's win (several rounds can be in the air)
	onNewGameStart: async () => {},
	onNewGameError: () => {},
	// RAPID DROPS: the bet flow does not wait for the ball (drop.ts). It waits for a round of many balls (100 BALLS:
	// the next 100-ball round, a press or autoplay, starts when the last one has landed; a press on DROP meanwhile is
	// the bar's STOP = the balls fall faster) and for a replay
	onPlayGame: async (bet) => {
		if (stateUrlDerived.replay() || ballCount(bet) > 1) await playBet(bet);
		else void playBet(bet);
	},
	// one round, no feature that spans several requests (yet: see the math spec)
	checkIsBonusGame: () => false,
	// every drop's request goes through drop.ts (the RGS, or made-up rounds under `vite dev` without rgs_url)
	onRequestBet: requestDrop as never,
});

const intermediateMachines = createIntermediateMachines(primaryMachines);

export const gameActor = createGameActor(intermediateMachines);
