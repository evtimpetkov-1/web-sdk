/**
 * MADE-UP rounds for `vite dev` without an rgs_url (no RGS, no math yet): each Spin drops `?balls=N`
 * balls (default 1) on random paths through the selected mode's placeholder table. A ball that touches
 * one of config's multiplier pins multiplies its win (a made-up rule until the spec says how they work).
 * The shape follows the made-up book contract in typesBookEvent.ts.
 */
import { stateBet } from 'state-shared';

import config from '../../game/config';
import { stateGameDerived } from '../../game/stateGame.svelte';
import type { BookEvent } from '../../game/typesBookEvent';

const API = 1_000_000;

/** the pins a path touches: at row r the ball meets the peg `rights so far - r / 2` gaps from the centre */
const pinHits = (path: (0 | 1)[]) => {
	const hits: { row: number; x: number; multiplier: number }[] = [];
	let rights = 0;
	for (let row = 0; row < path.length; row++) {
		const x = rights - row / 2;
		const pin = config.multiplierPins.find((p) => p.row === row && p.x === x);
		if (pin) hits.push({ row, x, multiplier: pin.multiplier });
		rights += path[row];
	}
	return hits;
};

export const mockRequestBet = async () => {
	const balls = Math.max(1, Math.min(20, Number(new URLSearchParams(location.search).get('balls')) || 1));
	const table = stateGameDerived.multipliers();
	const events: BookEvent[] = [];
	let total = 0;
	for (let ball = 0; ball < balls; ball++) {
		const path = Array.from({ length: config.rows }, () => (Math.random() < 0.5 ? 0 : 1)) as (0 | 1)[];
		const slot = path.reduce<number>((sum, bit) => sum + bit, 0);
		const hits = pinHits(path);
		const multiplier = Number((table[slot] * hits.reduce((m, h) => m * h.multiplier, 1)).toFixed(2));
		total += multiplier;
		events.push({ index: events.length, type: 'drop', ball, rows: config.rows, path, slot, pinHits: hits, multiplier, amount: Math.round(multiplier * 100) });
	}
	const amount = Math.round(total * 100);
	events.push({ index: events.length, type: 'setTotalWin', amount });
	events.push({ index: events.length, type: 'finalWin', amount });
	const bet = stateBet.betAmount * balls;
	// the mock "RGS" balance holds every win already paid, like the real one after end-round
	mockBalance = (mockBalance ?? stateBet.balanceAmount) - bet + stateBet.betAmount * total;
	return {
		balance: { amount: Math.round(mockBalance * API), currency: stateBet.currency || 'USD' },
		round: {
			betID: Date.now(),
			amount: Math.round(stateBet.betAmount * API),
			payout: Math.round(stateBet.betAmount * total * API),
			payoutMultiplier: total,
			active: false,
			mode: stateBet.activeBetModeKey,
			state: events,
		},
	};
};
let mockBalance: number | undefined;
