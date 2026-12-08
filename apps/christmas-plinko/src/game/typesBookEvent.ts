import type { BetType } from 'rgs-requests';

/**
 * The book contract. MADE UP by the front end on 2026-12-08, before the math spec:
 * replace with the measured shapes once the partner's books arrive.
 *
 * `drop`: one ball. `path` holds one entry per row, 0 = the ball goes left of the peg, 1 = right;
 * the slot is the number of rights (0 .. rows). The path is IN THE BOOK so a replay shows the exact
 * drop the player saw (Engine: replays render the recorded round). `pinHits`: the multiplier pins
 * it touched (row, offset from the centre in peg gaps, multiplier). `multiplier` = what the ball
 * pays in all; `amount` in book units (100 = 1x the bet), as every amount in the book.
 */
type BookEventDrop = {
	index: number;
	type: 'drop';
	/** 0-based ball number within the round (several balls may drop in one round) */
	ball: number;
	rows: number;
	path: (0 | 1)[];
	slot: number;
	pinHits?: { row: number; x: number; multiplier: number }[];
	multiplier: number;
	amount: number;
};

type BookEventSetWin = {
	index: number;
	type: 'setWin';
	amount: number;
	winLevel: number;
};

type BookEventSetTotalWin = {
	index: number;
	type: 'setTotalWin';
	amount: number;
};

type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	amount: number;
};

// the resume snapshot (utils.ts convertTorResumableBet)
type BookEventCreateBonusSnapshot = {
	index: number;
	type: 'createBonusSnapshot';
	bookEvents: BookEvent[];
};

export type BookEvent =
	| BookEventDrop
	| BookEventSetWin
	| BookEventSetTotalWin
	| BookEventFinalWin
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
