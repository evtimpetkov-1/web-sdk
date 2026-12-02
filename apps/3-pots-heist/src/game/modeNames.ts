import { i18nDerived } from '../i18n/i18nDerived';
import type { BetMode } from './types';

/**
 * The player-facing name of each RGS mode. The rules' mode table and the replay card
 * both read it here, so they cannot drift. Keys = config.betModes (the non-base ones are a
 * guess until the RGS has accepted them, see config.ts).
 */
const MODE_NAMES: Record<BetMode, () => string> = {
	base: i18nDerived.modeBase,
	ante_1: i18nDerived.offerPotBoost,
	ante_2: i18nDerived.offerSuperPotBoost,
	buy_single: i18nDerived.offerSinglePot,
	buy_double: i18nDerived.offerDoublePot,
	buy_triple: i18nDerived.offerTriplePot,
};

/** `mode` in either case: the math's 'base' or the RGS's 'BASE' */
export const modeName = (mode: string): string | undefined =>
	MODE_NAMES[mode.toLowerCase() as BetMode]?.();
