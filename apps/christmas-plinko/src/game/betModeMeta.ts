import { stateMeta, stateUrlDerived, type BetModeData, type BetModeMeta } from 'state-shared';

import config from './config';
import { ANTE_OPTIONS, BUY_OPTIONS, type ShopOffer } from './buyOptions';
import { modeName } from './modeNames';
import { parseMode } from './stateGame.svelte';

const NO_ASSETS = { icon: '', dialogImage: '', dialogVolatility: '', volatility: '', button: '' };
const NO_TEXT = { title: '', dialog: '', button: '', betAmountLabel: '', tickerIdle: '', tickerSpin: '' };

/**
 * Bet-mode metadata for the SDK's bet-mode plumbing: the mode name sent to the
 * RGS, the cost multiplier ('activate' modes charge bet x cost on every spin),
 * and the bottom-bar label shown while a mode is active. Replaces the SDK
 * sample defaults. The shop SCREENS (BuyShop/BuyConfirm) draw from
 * buyOptions.ts, which is also where these modes' titles and costs come from.
 *
 * A function, not a module const: social-mode wording depends on the URL state.
 */
const buildBetModeMeta = (): BetModeMeta => {
	const social = stateUrlDerived.social();
	const mode = (
		option: ShopOffer,
		type: BetModeData['type'],
		text: Partial<BetModeData['text']>,
	): [string, BetModeData] => [
		option.key,
		{
			mode: option.key,
			costMultiplier: option.costMultiplier,
			type,
			parent: '',
			children: '',
			assets: { ...NO_ASSETS, dialogImage: option.image },
			text: { ...NO_TEXT, title: option.title(), description: option.description(), ...text },
			maxWin: option.maxWin,
		},
	];
	return {
		// the spec's 12 modes (risk x ante x 1 / 100 balls). Single ball without ante = type 'default' (the base game:
		// no paid-mode marks); ante and 100 balls are SWITCHES = 'activate' (confirmed once when switched on, then every
		// drop costs the mode's multiplier: the bar's BET shows the cost and DROP wears the paid-mode rim and cost box).
		// Not 'buy': the generic bar would ask to confirm an armed buy again before every round (Evtim, 2026-12-09: "100
		// balls should be active for a next spin, we just need the first confirmation")
		...Object.fromEntries(
			(Object.keys(config.betModes) as (keyof typeof config.betModes)[]).map((key) => {
				const { ante, hundred } = parseMode(key);
				return [
					key.toUpperCase(),
					{
						mode: key.toUpperCase(),
						costMultiplier: config.betModes[key].cost,
						type: hundred || ante ? ('activate' as const) : ('default' as const),
						parent: '',
						children: '',
						assets: NO_ASSETS,
						text: { ...NO_TEXT, title: modeName(key) ?? key },
						maxWin: config.betModes[key].max_win,
					},
				];
			}),
		),
		// betAmountLabel only shows through the SDK's LabelBet, which the
		// layouts don't use: the bar reads "BET" plus bet x cost
		// (stateBetDerived.betCost), the real per-spin cost Stake wants on screen
		...Object.fromEntries(
			ANTE_OPTIONS.map((option) =>
				mode(option, 'activate', { betAmountLabel: option.title() }),
			),
		),
		...Object.fromEntries(
			BUY_OPTIONS.map((option) =>
				mode(option, 'buy', {
					button: social ? 'PLAY' : 'BUY',
					betAmountLabel: social ? 'FEATURE' : 'BONUS BUY',
					tickerIdle: social ? 'COME AND PLAY' : 'PLACE YOUR BET',
					tickerSpin: social ? 'FEATURE ACTIVATED' : 'BONUS BUY ACTIVATED',
				}),
			),
		),
	};
};

export function applyBetModeMeta() {
	stateMeta.betModeMeta = buildBetModeMeta();
}
