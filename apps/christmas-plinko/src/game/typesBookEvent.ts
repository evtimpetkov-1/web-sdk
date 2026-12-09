import type { BetType } from 'rgs-requests';

/**
 * The book contract, from the math spec (Christmas Plinko — Game Spec.docx, 2026-12-08) and the first real
 * /wallet/play answer (2026-12-09). Every round is ONE `plinkoDrop` with all its balls (1, or 100 in a 100-ball
 * mode), then setWin (only when it pays), setTotalWin and finalWin. Amounts in hundredths of the base bet (5x = 500).
 */
export type PlinkoBall = {
	/** 16 bounces, row 1 first: 'L' / 'R' */
	path: string;
	/** 0 to 16 = the number of R */
	bucket: number;
	/** the bucket's prize */
	prize: number;
	/** the multiplier pins touched, in row order; row 1-based, index from the row's left pin; ante value already x5 */
	pins: { row: number; index: number; multiplier: number }[];
	/** the product of the touched pins (1 if none) */
	multiplier: number;
	/** prize x multiplier */
	win: number;
};

type BookEventPlinkoDrop = {
	index: number;
	type: 'plinkoDrop';
	risk: 'base' | 'high' | 'extreme';
	ante: boolean;
	numBalls: number;
	balls: PlinkoBall[];
	totalWin: number;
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
	| BookEventPlinkoDrop
	| BookEventSetWin
	| BookEventSetTotalWin
	| BookEventFinalWin
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
