import { stateBet } from 'state-shared';
import type { BookEventHandlerMap } from 'utils-book';
import { waitForTimeout } from 'utils-shared/wait';

import { BALL_STAGGER_MS } from './constants';
import { eventEmitter } from './eventEmitter';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';

/**
 * Balls of one round fall together: each `drop` starts its ball and, when another drop follows,
 * only waits the stagger before the next leaves the top; the round's last drop waits for its own
 * balls. Several rounds can be in the air at once (rapid drops), so the waiting is per round.
 * The WIN readout takes the round's total as its last ball lands (setTotalWin).
 */
const falling = new WeakMap<BookEvent[], Promise<unknown>[]>();

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	drop: async (bookEvent: BookEventOfType<'drop'>, { bookEvents }: BookEventContext) => {
		const mine = falling.get(bookEvents) ?? [];
		falling.set(bookEvents, mine);
		mine.push(eventEmitter.broadcastAsync({ type: 'plinkoDrop', drop: bookEvent }));
		const next = bookEvents[bookEvents.indexOf(bookEvent) + 1];
		if (next?.type === 'drop') {
			await waitForTimeout(BALL_STAGGER_MS);
			return;
		}
		await Promise.all(mine);
	},
	setWin: async () => {},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	finalWin: async () => {},
	// a plinko round is short: a resumed one replays from its first event
	createBonusSnapshot: async () => {},
};
