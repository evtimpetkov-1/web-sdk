import { i18nDerived } from '../i18n/i18nDerived';
import { parseMode, type RiskMode } from './stateGame.svelte';

/**
 * The player-facing name of an RGS mode (the risk switch, the replay card, the rules' mode table): the risk, then
 * "+ Ante" and "+ 100 Balls" for the spec's ante and 100-ball modes ("High + Ante + 100 Balls").
 * Engine rule [225]: a shown mode name must not contain buy / bet / pay.
 */
export const RISK_NAMES: Record<RiskMode, () => string> = {
	base: i18nDerived.modeBase,
	high: i18nDerived.modeHigh,
	extreme: i18nDerived.modeExtreme,
};

/** `mode` in either case: the math's 'high_ante' or the RGS's 'HIGH_ANTE' */
export const modeName = (mode: string): string | undefined => {
	const { risk, ante, hundred } = parseMode(mode);
	const name = RISK_NAMES[risk]?.();
	if (!name) return undefined;
	return [name, ante ? i18nDerived.ante() : '', hundred ? i18nDerived.hundredBalls() : ''].filter(Boolean).join(' + ');
};
