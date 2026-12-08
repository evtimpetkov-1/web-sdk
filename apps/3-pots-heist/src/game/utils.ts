import _ from 'lodash';
import { stateBet, stateBetDerived, stateUrlDerived } from 'state-shared';
import { bookEventAmountToNormalisedAmount } from 'utils-shared/amount';
import { createPlayBookUtils } from 'utils-book';
import { createGetEmptyPaddedBoard } from 'utils-slots';

import config from './config';
import { SYMBOL_SIZE, SYMBOL_WIDTH, SYMBOL_INFO_MAP, BOARD_DIMENSIONS, bagLevelFor } from './constants';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import type { Bet, BookEventOfType } from './typesBookEvent';
import { bookEventHandlerMap, bagItemsAfter } from './bookEventHandlerMap';
import { BAG_KEYS, type Position, type RawSymbol, type SymbolState } from './types';
import { loadBags, saveBags } from './bagProgress';

// general utils
export const { getEmptyBoard } = createGetEmptyPaddedBoard({ reelsDimensions: BOARD_DIMENSIONS });
export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

/** a round's id as the RGS gives it (`roundID` in its schema, `betID` in what it sends) */
const roundIdOf = (bet: Bet | null | undefined) => {
	const id = (bet as { roundID?: unknown; betID?: unknown } | null | undefined)?.roundID ?? (bet as { betID?: unknown } | null | undefined)?.betID;
	return id === undefined || id === null ? undefined : String(id);
};
/**
 * Was this round bought? The server marks a bought trigger (freeSpinTrigger.bought); else the round's own mode (a
 * resumed round too), else the mode selected when it was played. Known before the book plays, so not one of its
 * pot symbols counts (Bags bagTake)
 */
const isBought = (bet: Bet) => {
	if (bet.state.some((bookEvent) => bookEvent.type === 'freeSpinTrigger' && bookEvent.bought === true)) return true;
	const mode = String((bet as { mode?: unknown }).mode ?? stateBet.activeBetModeKey ?? '').toLowerCase();
	const known = config.betModes[mode as keyof typeof config.betModes];
	return known ? known.buyBonus : stateBetDerived.activeBetMode()?.type === 'buy';
};

export const playBet = async (bet: Bet) => {
	stateBet.winBookEventAmount = 0;
	stateGame.roundActive = true;
	stateGame.roundBought = isBought(bet);
	// the bags' progress is saved as the round starts, with what the round will do to it (bagProgress.ts)
	const keep = !stateUrlDerived.replay();
	if (keep) {
		const start = { ...stateGame.bagItems };
		const id = roundIdOf(bet);
		saveBags({ items: bagItemsAfter(bet.state, start, stateGame.roundBought), round: id ? { id, start } : undefined });
	}
	try {
		await playBookEvents(bet.state);
	} finally {
		stateGame.roundActive = false;
	}
	// ... and once it is over, as the bags show it (a round that failed keeps the start-of-round record)
	if (keep) saveBags({ items: { ...stateGame.bagItems } });
	stateGame.roundBought = false;
	eventEmitter.broadcast({ type: 'stopButtonEnable' });
};

/**
 * The bags as the last session left them (bagProgress.ts), on entering the game (Game.svelte startGame, after
 * /authenticate, before the board mounts). A round Stake is resuming that the save was made for, and that replays
 * from its start, goes back to the counts it started from: its pots fly again and are counted then. A round
 * resumed inside its free spins does not replay its base-game spin, so it takes the counts the round ends on.
 */
export const restoreBagProgress = () => {
	if (stateUrlDerived.replay()) return;
	const saved = loadBags();
	if (!saved) return;
	const resume = stateBet.betToResume as Bet | null;
	const replaysFromStart = !!saved.round && !!resume?.active && roundIdOf(resume) === saved.round.id && getResumingIndex(resume) === 0;
	const items = replaysFromStart && saved.round ? saved.round.start : saved.items;
	for (const bag of BAG_KEYS) {
		stateGame.bagItems[bag] = items[bag];
		stateGame.bagLevels[bag] = bagLevelFor(items[bag]);
	}
};

// resume bet
const BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT = [
	// (the free spins' features come with freeSpinTrigger's flags, the roaming Collector's cell
	// with the last reveal's board, the multiplier with the last multiplierBar)
	// the snapshot settles the board that triggered the free spins
	'reveal',
	'multiplierBar',
	'freeSpinTrigger',
	'updateFreeSpin',
	'setTotalWin',
];

/**
 * Where a resumed round picks up: the last event the client recorded with
 * /bet/event (free spins only). A round with none recorded, e.g. a base-game
 * win refreshed mid-spin, comes back from /authenticate WITHOUT an `event`
 * field: Number(undefined) is NaN, which matched no event at all, so the round
 * was ended without being shown (Stake review 2026-10-29). It replays from the
 * start instead.
 */
const getResumingIndex = (bet: Bet) => {
	const index = Number(bet.event);
	return Number.isInteger(index) && index > 0 ? index : 0;
};

export const convertTorResumableBet = (betToResume: Bet) => {
	const resumingIndex = getResumingIndex(betToResume);
	const bookEventsBeforeResume = betToResume.state.filter(
		(_, eventIndex) => eventIndex < resumingIndex,
	);
	const bookEventsAfterResume = betToResume.state.filter(
		(_, eventIndex) => eventIndex >= resumingIndex,
	);

	const bookEventToCreateSnapshot: BookEventOfType<'createBonusSnapshot'> = {
		index: 0,
		type: 'createBonusSnapshot',
		bookEvents: bookEventsBeforeResume.filter((bookEvent) =>
			BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT.includes(bookEvent.type),
		),
	};

	const stateToResume = [bookEventToCreateSnapshot, ...bookEventsAfterResume];

	return { ...betToResume, state: stateToResume };
};

/**
 * The free spins entry of a bet being resumed, when the player left it inside
 * the free spins: the entry lies before the server's event cursor. Undefined
 * otherwise.
 */
export const getResumedFreeSpinsEntry = (bet: Bet | null) => {
	if (!bet?.active) return undefined;
	const resumingIndex = getResumingIndex(bet);
	const bookEventsBeforeResume = bet.state.filter((_, eventIndex) => eventIndex < resumingIndex);
	return _.findLast(bookEventsBeforeResume, (bookEvent) => bookEvent.type === 'freeSpinTrigger') as
		| BookEventOfType<'freeSpinTrigger'>
		| undefined;
};

// other utils
export const getSymbolX = (reelIndex: number) => SYMBOL_WIDTH * (reelIndex + 0.5);
export const getSymbolY = (symbolIndexOfBoard: number) => (symbolIndexOfBoard + 0.5) * SYMBOL_SIZE;

/**
 * A cell's centre, board-local units (the frame, the bags and every effect share this
 * space). `row` is a book row (1 = the top visible row); the 6x6 board's two extra rows
 * lie above y 0.
 */
export const cellCentre = ({ reel, row }: Position) => ({
	x: getSymbolX(reel),
	y: (row - 0.5) * SYMBOL_SIZE - (stateGame.rows - BOARD_DIMENSIONS.y) * SYMBOL_SIZE,
});

// Book positions index the PADDED reel (rows 1..4 are the visible cells), so the reel
// board's symbols array index is the row itself.
export const getCellKey = (position: Position) => `${position.reel}-${position.row}`;

/**
 * Does a win (book units) reach the total bet (the BET in the bar)? Only such wins
 * count up and are celebrated; smaller ones just show.
 */
export const reachesTotalBet = (bookAmount: number) =>
	bookEventAmountToNormalisedAmount(bookAmount) >= stateBetDerived.betCost() - 1e-9;

/**
 * A symbol the game has no picture for (a name the math sends and the front end does not
 * know) is drawn as NOTHING and reported once, instead of throwing: on 2026-12-01 the first
 * real server named the royals A K Q J T where the game had L1-L5, the throw came out of
 * the board's draw and the whole reel window went empty.
 */
const reportedUnknown = new Set<string>();
const unknownSymbol = (name: string) => {
	if (!reportedUnknown.has(name)) {
		reportedUnknown.add(name);
		console.error(`Unknown symbol "${name}": no picture for it (heistArt.ts SYMBOL_ART). It is drawn as an empty cell.`);
	}
	const blank = { ...SYMBOL_INFO_MAP.A.static, sizeRatios: { width: 0, height: 0 } };
	return blank;
};
/** the roaming Collector's cell (MEASURED: name 'R', roaming true): Collector.svelte draws it, the board nothing */
export const isRoaming = (rawSymbol: RawSymbol | undefined) =>
	!!rawSymbol && (rawSymbol.roaming === true || (rawSymbol.name as string) === 'R');
/** P1 / P2 / P3: the symbols that fly to the loot bags (MEASURED: `{ name: 'P2', pot: true }`) */
export const isPotSymbol = (rawSymbol: RawSymbol | undefined) => !!rawSymbol && /^P[123]$/.test(String(rawSymbol.name));
const NOTHING = () => ({ ...SYMBOL_INFO_MAP.A.static, sizeRatios: { width: 0, height: 0 } });
export const getSymbolInfo = ({
	rawSymbol,
	state,
}: {
	rawSymbol: RawSymbol;
	state: SymbolState;
}) => (isRoaming(rawSymbol) ? NOTHING() : (SYMBOL_INFO_MAP[rawSymbol.name]?.[state] ?? unknownSymbol(String(rawSymbol?.name))));

/**
 * A Coin's value in x total bet, or undefined for a coin without one (the filler that
 * spins by) and for every other symbol. The book sends `prize` in book units (100 = 1x).
 * The ONE place that reads the book's field.
 */
export const BOOK_UNITS_PER_BET = 100;
export const coinValue = (rawSymbol: RawSymbol) =>
	rawSymbol.name === 'C' && typeof rawSymbol.prize === 'number' ? rawSymbol.prize / BOOK_UNITS_PER_BET : undefined;

// Objects that spill over their cell (the Collect plate, the pot symbols) and the
// thieves' heads sort above the plain tiles; a Coin's value is never under a neighbour.
const Z_INDEX: Partial<Record<RawSymbol['name'], number>> = { X: 2, C: 2, P1: 1, P2: 1, P3: 1, W: 1 };
/**
 * In the masked board layer the frame's grid lines (FrameGrid) sort at GRID_Z_INDEX: the symbols of a reel
 * that is turning go MOVING_Z below it (they pass behind the frame's rectangles), the rest stay over it.
 */
export const GRID_Z_INDEX = -5;
const MOVING_Z = 10;
export const getSymbolZIndex = ({ rawSymbol, moving = false }: { rawSymbol: RawSymbol; moving?: boolean }) =>
	(Z_INDEX[rawSymbol.name] ?? 0) - (moving ? MOVING_Z : 0);
