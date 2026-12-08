import { i18nDerived } from '../i18n/i18nDerived';
import type { RgsMode } from './rulesData';

/**
 * The player-facing name of each RGS mode (the risk switch, the replay card, the rules' mode table).
 * Engine rule [225]: a shown mode name must not contain buy / bet / pay.
 */
const MODE_NAMES: Record<RgsMode, () => string> = {
	base: i18nDerived.modeBase,
	high: i18nDerived.modeHigh,
	extreme: i18nDerived.modeExtreme,
};

/** `mode` in either case: the math's 'base' or the RGS's 'BASE' */
export const modeName = (mode: string): string | undefined =>
	MODE_NAMES[mode.toLowerCase() as RgsMode]?.();
