import type { BetType } from 'rgs-requests';

import type { SymbolName, RawSymbol, GameType, Position, PotSymbol } from './types';

/**
 * The book events the game plays: the math SDK's standard events (a reveal, ways wins,
 * the win totals, the free spins' frame) and, marked MADE UP, what the front end needs
 * for the three pot features in free spins, which no real round has shown yet. Those
 * names and fields exist only in src/stories/data/mock_feature_books.js and are renamed
 * to whatever the math sends. Each is read in ONE place (bookEventHandlerMap.ts).
 * MEASURED off the first real response (2026-12-01, src/stories/data/
 * rgs_base_spin_2026-12-01.json): the royals are named A K Q J T, a pot symbol carries
 * `pot: true`, and `potTrigger` follows setTotalWin on a spin that lands one; the Collect
 * is named X, a Coin carries `prize`, and `collectCoins` comes before winInfo.
 */
/**
 * MEASURED in free spins (2026-12-01, rgs_books.js 104-106): the board is 6 reels x (rows + 2), rows 6
 * with the expand. With pot 2 the roaming Collector is ON THE BOARD, one per reveal:
 * `{ name: 'R', wild: true, collect: true, roaming: true }` (roamingCell in bookEventHandlerMap.ts reads it).
 * The multiplier bar's stop is NOT here: it is the `multiplierBar` event that follows the reveal.
 */
type BookEventReveal = {
	index: number;
	type: 'reveal';
	/** per reel: [top padding, the visible rows, bottom padding] */
	board: RawSymbol[][];
	paddingPositions: number[];
	anticipation: number[];
	gameType: GameType;
};

/**
 * MEASURED (2026-12-01, rgs_pot3_multiplier_bar_2026-12-01.json): pot 3's bar, right after every free
 * spin's reveal. `multiplier` = the spin's multiplier; `reel` = the seven values in view with the
 * multiplier at `centreIndex` (3); `stopIndex` = where the math's strip stopped (reel[i] is strip
 * [stopIndex - centreIndex + i]: the responses agree with one fixed strip); `anticipation` true was seen
 * once, with a 25 next to the centre. Which end of `reel` is the top is NOT known (taken as index 0).
 */
type BookEventMultiplierBar = {
	index: number;
	type: 'multiplierBar';
	reel: number[];
	centreIndex: number;
	multiplier: number;
	anticipation?: boolean;
	stopIndex?: number;
};

/**
 * MEASURED (2026-12-01, rgs_base_collect_win_2026-12-01.json). Every Collect in view takes every
 * Coin in view. Amounts are book units (100 = 1x bet): a coin's `prize`, `coinSum` their sum,
 * `multiplier` what multiplies it (1 in the base game), `totalWin` what the collect pays, and each
 * collector's own `amount`. `roaming` marks the free spins' roaming Collector (MEASURED true with pot 2:
 * then the event follows EVERY free spin, with `coins: []` and `totalWin: 0` when no Coin is in view,
 * and the winInfo repeat names symbol R).
 * The SAME payout comes again inside the winInfo that follows, as a win of symbol X with
 * `meta.collect: true`: it must not be counted or acted twice (see winInfo's handler).
 */
type BookEventCollectCoins = {
	index: number;
	type: 'collectCoins';
	collectors: (Position & { roaming?: boolean; amount: number })[];
	coins: (Position & { prize: number })[];
	coinSum: number;
	multiplier: number;
	totalWin: number;
};

/**
 * MEASURED (2026-12-01), on a spin with a pot symbol and NO trigger: the pot symbols in view
 * (`potType` 1 / 2 / 3 = P1 / P2 / P3, rows index the padded reel), `potTypes` the same as a
 * list, `triggered` false, `features` and `openPots` empty. What those two hold on a
 * TRIGGERING spin has not been seen: they are read leniently (potFeatures in
 * bookEventHandlerMap.ts) and anything unexpected is reported in the console.
 */
type BookEventPotTrigger = {
	index: number;
	type: 'potTrigger';
	pots: (Position & { potType: number })[];
	potTypes: number[];
	triggered: boolean;
	features: unknown[];
	openPots: unknown[];
};

/** MADE UP (the mock rounds only; the math sends potTrigger). Pot symbols in view: each goes into its bag. */
type BookEventPotLand = {
	index: number;
	type: 'potLand';
	pots: (Position & { pot: PotSymbol })[];
};

type BookEventWinInfo = {
	index: number;
	type: 'winInfo';
	totalWin: number;
	wins: {
		symbol: SymbolName;
		/** how many reels the way runs over */
		kind: number;
		win: number;
		/** rows index the PADDED reel, like every position in a book */
		positions: Position[];
		meta: {
			ways: number;
			globalMult: number;
			winWithoutMult: number;
			symbolMult?: number;
			/** MEASURED: this entry repeats the collectCoins payout (symbol X); it is not a ways win */
			collect?: boolean;
		};
	}[];
};

type BookEventSetTotalWin = {
	index: number;
	type: 'setTotalWin';
	amount: number;
};

/**
 * MEASURED (a real trigger, 2026-12-01, rgs_bonus_trigger_2026-12-01.json):
 * `{ totalFs: 10, features: [1], combo: 'P1', rows: 6, expand: true, roamingCollector: false,
 * multiplierBar: false, bought: false }`, no `positions`. `features` are POT NUMBERS (1-3) there;
 * the mock rounds put FeatureKey names in it. Read by `triggerFeatures` only.
 */
type BookEventFreeSpinTrigger = {
	index: number;
	type: 'freeSpinTrigger';
	totalFs: number;
	/** not sent by the math (the mock rounds only) */
	positions?: Position[];
	/** the pots that opened: numbers 1-3 (measured) or FeatureKey names (mock rounds) */
	features?: (number | string)[];
	/** the opened pots as one name, 'P1' (measured; seen with one pot only) */
	combo?: string;
	/** the board's rows in these free spins, 6 with the expand (measured) */
	rows?: number;
	/** one flag per feature (measured): pot 1, pot 2, pot 3 */
	expand?: boolean;
	roamingCollector?: boolean;
	multiplierBar?: boolean;
	bought?: boolean;
};

type BookEventFreeSpinRetrigger = {
	index: number;
	type: 'freeSpinRetrigger';
	totalFs: number;
	positions: Position[];
};

type BookEventUpdateFreeSpin = {
	index: number;
	type: 'updateFreeSpin';
	amount: number;
	total: number;
};

type BookEventFreeSpinEnd = {
	index: number;
	type: 'freeSpinEnd';
	amount: number;
	winLevel: number;
};

type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	amount: number;
};

type BookEventSetWin = {
	index: number;
	type: 'setWin';
	amount: number;
	winLevel: number;
};

// customised
type BookEventCreateBonusSnapshot = {
	index: number;
	type: 'createBonusSnapshot';
	bookEvents: BookEvent[];
};

export type BookEvent =
	| BookEventReveal
	| BookEventWinInfo
	| BookEventCollectCoins
	| BookEventMultiplierBar
	| BookEventPotLand
	| BookEventPotTrigger
	| BookEventSetTotalWin
	| BookEventFreeSpinTrigger
	| BookEventFreeSpinRetrigger
	| BookEventUpdateFreeSpin
	| BookEventFreeSpinEnd
	| BookEventFinalWin
	| BookEventSetWin
	// customised
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
