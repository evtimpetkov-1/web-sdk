import { createPlayBookUtils } from 'utils-book';

import { creditLanding } from './drop';
import { stateGame } from './stateGame.svelte';
import type { Bet, BookEventOfType } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';

export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

/** how many balls a round drops (100 in a 100 BALLS round) */
export const ballCount = (bet: Bet) => bet.state.reduce((sum, event) => sum + (event.type === 'plinkoDrop' ? event.balls.length : 0), 0);

/**
 * Plays one round's balls. Several rounds can be in the air at once (rapid drops: drop.ts), so this is
 * started without being awaited by the bet flow; the round's win joins the shown balance when its last
 * ball lands. The WIN readout is NOT cleared on a new drop: it holds the last landed round's win.
 */
export const playBet = async (bet: Bet) => {
	const balls = ballCount(bet);
	stateGame.ballsInFlight += balls;
	try {
		await playBookEvents(bet.state);
	} finally {
		stateGame.ballsInFlight -= balls;
		creditLanding(bet);
	}
};

/**
 * Where a resumed round picks up: the last event recorded with /bet/event. A round with none recorded
 * comes back from /authenticate WITHOUT an `event` field (Number(undefined) is NaN): it replays from the
 * start (Stake review 2026-10-29).
 */
const getResumingIndex = (bet: Bet) => {
	const index = Number(bet.event);
	return Number.isInteger(index) && index > 0 ? index : 0;
};

export const convertTorResumableBet = (betToResume: Bet) => {
	const resumingIndex = getResumingIndex(betToResume);
	const snapshot: BookEventOfType<'createBonusSnapshot'> = { index: 0, type: 'createBonusSnapshot', bookEvents: [] };
	const after = betToResume.state.filter((_, eventIndex) => eventIndex >= resumingIndex);
	return { ...betToResume, state: [snapshot, ...after] };
};
