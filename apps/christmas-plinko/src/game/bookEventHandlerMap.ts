import { stateBet, stateBetDerived } from 'state-shared';
import type { BookEventHandlerMap } from 'utils-book';
import { waitForTimeout } from 'utils-shared/wait';

import { BALL_STAGGER_MS, GLOBE_PRESSURE, HUNDRED_STAGGER_MS } from './constants';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';

/**
 * A round is ONE `plinkoDrop` with all its balls (the spec): they leave the globe one after another (a 100-ball round
 * streams them, HUNDRED_STAGGER_MS apart) and the event waits for the last to land. Several rounds can be in the air
 * at once (rapid drops: drop.ts). A 100-ball round's WIN counts up as its balls land; a single ball's win comes with
 * setTotalWin.
 */
export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	plinkoDrop: async (bookEvent: BookEventOfType<'plinkoDrop'>) => {
		stateGame.dropMode = { risk: bookEvent.risk, ante: bookEvent.ante };
		const many = bookEvent.balls.length > 1;
		const landing: Promise<unknown>[] = [];
		let landed = 0;
		try {
			if (many) {
				// the globe builds up pressure first (GLOBE_PRESSURE), then pours
				const ms = GLOBE_PRESSURE.chargeMs / stateBetDerived.timeScale();
				stateGame.charge = { at: performance.now(), ms };
				// the build is as long as the charge (1.1 s at normal speed): turbo plays it that much faster
				eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_cp_pressure', rate: stateBetDerived.timeScale(), forcePlay: true });
				await waitForTimeout(ms);
				stateGame.pouring = true;
				eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_cp_pressure' });
				eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_cp_burst', forcePlay: true });
				eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_cp_pour' });
			}
			for (const [number, ball] of bookEvent.balls.entries()) {
				if (number > 0) await waitForTimeout((many ? HUNDRED_STAGGER_MS : BALL_STAGGER_MS) / stateBetDerived.timeScale());
				landing.push(
					eventEmitter.broadcastAsync({ type: 'plinkoBall', ball, number, pour: many }).then(() => {
						if (!many) return;
						landed += ball.win;
						stateBet.winBookEventAmount = landed;
					}),
				);
			}
		} finally {
			if (many) {
				stateGame.pouring = false;
				stateGame.charge = null;
				// the last ball is out of the globe: the stream stops (the balls still falling have their own sounds)
				void eventEmitter.broadcastAsync({ type: 'soundFade', name: 'sfx_cp_pour', from: 1, to: 0, duration: 260 }).then(() => eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_cp_pour' }));
			}
		}
		await Promise.all(landing);
		if (many) eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_cp_round_end', forcePlay: true });
	},
	setWin: async () => {},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	finalWin: async () => {},
	// a plinko round is short: a resumed one replays from its first event
	createBonusSnapshot: async () => {},
};
