import config from './config';
import { i18nDerived } from '../i18n/i18nDerived';
import { fill, formatNumber, formatTimes } from '../i18n/format';

/**
 * The bonus shop's offers (GenericShop): one per non-base mode of the math's spec (2026-12-01).
 * - BUY_OPTIONS: 'buy' modes, one round each, behind a confirmation step (Stake requires one for
 *   modes above 2x): free spins with one, two or all three Pot features.
 * - ANTE_OPTIONS: 'activate' modes that stay on until switched off: the two antes.
 * Cost comes from config.betModes (never typed here), so the shop cannot drift from what the RGS
 * charges; titles and pitches are read when drawn (translations load after this module).
 * The RGS MODE NAMES ARE A GUESS until a bet in each mode has been accepted: see config.ts.
 * Player-facing names are MINE and await Evtim's (the spec says Ante 1 / Ante 2 / Buy Single / Double /
 * Triple Pot): "ante" and "buy" are restricted words in social mode, so the names avoid both and
 * read the same in both modes. The pictures are placeholders made from his bags and symbols
 * (art-review/3-pots-heist/app/build_shop_cards.py).
 */
type RgsMode = Exclude<keyof typeof config.betModes, 'base'>;

export type ShopOffer = {
	/** RGS bet mode, uppercase like every mode the FE sends (betModeMeta key) */
	key: string;
	title: () => string;
	/** one-liner under the title */
	description: () => string;
	/** x base bet */
	costMultiplier: number;
	maxWin: number;
	image: string;
};

// Each path must be a string LITERAL (Vite turns a template-literal `new URL` into a glob lookup)
const ART = {
	single: new URL('../../assets/heist/buy/single.webp', import.meta.url).href,
	double: new URL('../../assets/heist/buy/double.webp', import.meta.url).href,
	triple: new URL('../../assets/heist/buy/triple.webp', import.meta.url).href,
	boost1: new URL('../../assets/heist/buy/boost1.webp', import.meta.url).href,
	boost2: new URL('../../assets/heist/buy/boost2.webp', import.meta.url).href,
};

const offer = (mode: RgsMode, fields: Pick<ShopOffer, 'title' | 'description' | 'image'>): ShopOffer => ({
	key: mode.toUpperCase(),
	costMultiplier: config.betModes[mode].cost,
	maxWin: config.betModes[mode].max_win,
	...fields,
});

/** the spec's figures: every round is 10 free spins; the antes' trigger rates against the main game */
export const FREE_SPINS = 10;
export const ANTE_1_FACTOR = 2;
export const ANTE_2_FACTOR = 10;

export const BUY_OPTIONS: ShopOffer[] = [
	offer('buy_single', {
		title: i18nDerived.offerSinglePot,
		description: () => fill(i18nDerived.offerSinglePotText(), formatNumber(FREE_SPINS)),
		image: ART.single,
	}),
	offer('buy_double', {
		title: i18nDerived.offerDoublePot,
		description: () => fill(i18nDerived.offerDoublePotText(), formatNumber(FREE_SPINS)),
		image: ART.double,
	}),
	offer('buy_triple', {
		title: i18nDerived.offerTriplePot,
		description: () => fill(i18nDerived.offerTriplePotText(), formatNumber(FREE_SPINS)),
		image: ART.triple,
	}),
];

// the "N x more often" figure stays on the shop cards, as in Chaos Lab and Blast Drop (Evtim,
// 2026-10-28); since 2026-12-03 this game's rules state the same two figures, at his word (GameRules.svelte)
export const ANTE_OPTIONS: ShopOffer[] = [
	offer('ante_1', {
		title: i18nDerived.offerPotBoost,
		description: () => fill(i18nDerived.offerBoostText(), formatTimes(ANTE_1_FACTOR)),
		image: ART.boost1,
	}),
	offer('ante_2', {
		title: i18nDerived.offerSuperPotBoost,
		description: () => fill(i18nDerived.offerBoostText(), formatTimes(ANTE_2_FACTOR)),
		image: ART.boost2,
	}),
];
