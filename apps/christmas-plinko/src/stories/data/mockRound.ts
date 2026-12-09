/**
 * MADE-UP rounds for `vite dev` without an rgs_url: the REAL contract's shape (typesBookEvent.ts, the spec) on random
 * paths through the spec's prizes and pins, in the mode asked for (`BASE`, `HIGH_ANTE`, `EXTREME_100` ...). Fair
 * bounces, so the outer buckets are far commoner here than in the real weighted tables. `?lean=0.85` tilts the bounces
 * (the side flips per ball) to see the high buckets and the hot-ball glow without waiting for luck.
 */
import { stateBet } from 'state-shared';

import config, { ANTE_PIN_FACTOR } from '../../game/config';
import { parseMode } from '../../game/stateGame.svelte';
import type { BookEvent, PlinkoBall } from '../../game/typesBookEvent';

const API = 1_000_000;

/** one ball: a path and what it touches, in the spec's terms (rows 1-based, pin index from the row's left) */
const dropBall = (risk: keyof typeof config.tables, ante: boolean, right: number): PlinkoBall => {
	const path = Array.from({ length: config.rows }, () => (Math.random() < right ? 'R' : 'L'));
	const pins: PlinkoBall['pins'] = [];
	let rights = 0;
	for (let row = 1; row <= config.rows; row++) {
		const index = rights + 1;
		const pin = config.multiplierPins[risk].find((p) => p.row === row - 1 && p.x === index - (row + 1) / 2);
		if (pin) pins.push({ row, index, multiplier: pin.multiplier * (ante ? ANTE_PIN_FACTOR : 1) });
		if (path[row - 1] === 'R') rights += 1;
	}
	const bucket = rights;
	const prize = Math.round(config.tables[risk][bucket] * 100);
	const multiplier = pins.reduce((m, pin) => m * pin.multiplier, 1);
	return { path: path.join(''), bucket, prize, pins, multiplier, win: prize * multiplier };
};

export const mockRequestBet = async (modeKey: string) => {
	const { risk, ante, hundred } = parseMode(modeKey);
	const lean = Math.max(0, Math.min(1, Number(new URLSearchParams(location.search).get('lean')) || 0.5));
	const numBalls = hundred ? config.hundred : 1;
	const balls = Array.from({ length: numBalls }, (_, i) => dropBall(risk, ante, i % 2 === 0 ? lean : 1 - lean));
	const totalWin = balls.reduce((sum, ball) => sum + ball.win, 0);
	const events: BookEvent[] = [{ index: 0, type: 'plinkoDrop', risk, ante, numBalls, balls, totalWin }];
	if (totalWin > 0) events.push({ index: events.length, type: 'setWin', amount: totalWin, winLevel: 1 });
	events.push({ index: events.length, type: 'setTotalWin', amount: totalWin });
	events.push({ index: events.length, type: 'finalWin', amount: totalWin });
	const cost = config.betModes[modeKey.toLowerCase() as keyof typeof config.betModes]?.cost ?? 1;
	const payoutMultiplier = totalWin / 100;
	// the mock "RGS" balance holds every win already paid, like the real one after end-round
	mockBalance = (mockBalance ?? stateBet.balanceAmount) - stateBet.betAmount * cost + stateBet.betAmount * payoutMultiplier;
	return {
		balance: { amount: Math.round(mockBalance * API), currency: stateBet.currency || 'USD' },
		round: {
			betID: Date.now(),
			amount: Math.round(stateBet.betAmount * API),
			payout: Math.round(stateBet.betAmount * payoutMultiplier * API),
			payoutMultiplier,
			active: false,
			mode: modeKey.toUpperCase(),
			state: events,
		},
	};
};
let mockBalance: number | undefined;
