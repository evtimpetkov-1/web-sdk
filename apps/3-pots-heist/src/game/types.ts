import { type SpinningReelSymbolState } from 'utils-slots';
import type config from './config';

export type SymbolName = keyof typeof config.symbols;
/**
 * A symbol as the book sends it (MEASURED off real responses, 2026-12-01):
 * a Coin is `{ name: 'C', prize }` with its value in book units (100 = 1x the total bet),
 * the Collect is `{ name: 'X', collect: true }`, a pot symbol `{ name: 'P2', pot: true }`,
 * the Wild `{ name: 'W', wild: true }`.
 * The one place that reads a coin's value is coinValue in utils.ts.
 */
export type RawSymbol = {
	name: SymbolName;
	prize?: number;
	collect?: boolean;
	pot?: boolean;
	wild?: boolean;
	/**
	 * MEASURED (pot 2's free spins): the roaming Collector's cell is `{ name: 'R', wild: true,
	 * collect: true, roaming: true }`. 'R' is not in config.symbols and has no picture of its own:
	 * Collector.svelte stands on that cell, the board draws nothing there (isRoaming in utils.ts).
	 */
	roaming?: boolean;
};
export type BetMode = keyof typeof config.betModes;
// the book's values (reveal.gameType); the presentation flips at the curtains
export type GameType = keyof typeof config.paddingReels;

// (`pending` is never a reel's own state: ReelSymbol shows a resting pot symbol in it while it waits for its fly)
export const SYMBOL_STATES = ['static', 'spin', 'land', 'win', 'postWinStatic', 'pending'] as const;

export type SymbolState = SpinningReelSymbolState | (typeof SYMBOL_STATES)[number];

export type Position = {
	reel: number;
	row: number;
};

/**
 * The three pots. Each has a symbol (P1 cash stack, P2 diamond, P3 gold bars), a loot bag
 * over the reels that the symbol fills, and the free-spins feature its bag opens
 * (Evtim, 2026-11-30): EXPAND adds two rows, the roaming COLLECTOR is a Collect that is
 * also Wild and moves every spin, the MULTIPLIER reel spins every spin and its value
 * multiplies every win of that spin.
 */
export const FEATURE_KEYS = ['expand', 'collector', 'multiplier'] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];
export const POTS = {
	P1: { bag: 'cash', feature: 'expand' },
	P2: { bag: 'gem', feature: 'collector' },
	P3: { bag: 'gold', feature: 'multiplier' },
} as const;
export type PotSymbol = keyof typeof POTS;
export const FEATURE_POT: Record<FeatureKey, PotSymbol> = { expand: 'P1', collector: 'P2', multiplier: 'P3' };

/** the three loot bags over the reels: P1 fills cash, P2 gems, P3 gold */
export const BAG_KEYS = ['cash', 'gem', 'gold'] as const;
export type BagKey = (typeof BAG_KEYS)[number];
