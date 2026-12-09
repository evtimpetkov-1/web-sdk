import { stateI18nDerived, stateUrlDerived } from 'state-shared';

import { i18nDerived as i18nDerivedUiPixi } from 'components-ui-pixi';
import { i18nDerived as i18nDerivedUiHtml } from 'components-ui-html';

/**
 * stake.us restricts "cash" (docs/reference/social-mode: cash -> coins), so in
 * social mode the feature reads COIN RESPINS: every string this file returns
 * passes through here. English only (social forces the en catalog).
 */
const socialWords = (text: string) =>
	text.replace(/\bCASH\b/g, 'COIN').replace(/\bCash\b/g, 'Coin').replace(/\bcash\b/g, 'coin');
const t = (key: string) => {
	const text = stateI18nDerived.translate(key);
	return stateUrlDerived.social() ? socialWords(text) : text;
};
/**
 * Social mode (stake.us) forbids gambling terms and is English-only (LoadI18n
 * forces the en catalog), so the replacement is a plain English string.
 * Wording: the operator's social terms table (Buy -> Play, Cost -> Value,
 * Paytable -> Win Table) ahead of stake-engine.com/docs/reference/social-mode.
 * The mode names (Evtim, 2026-10-24) carry no restricted word.
 */
const social = (socialText: string, key: string) =>
	stateUrlDerived.social() ? socialWords(socialText) : t(key);

/** a game key, translated (and social-safe): for keys held in data, e.g. the intro's PANELS */
export const translateGame = t;

/**
 * English and social draw the baked English title art (the FS popup's titles,
 * the FREE SPINS word, the intro's WIN UP TO banner); every other language
 * draws the matching key as text in its place (Kraken's pattern). The big win
 * titles stay art in every language, as Kraken's did.
 */
export const showsBakedArt = () => stateUrlDerived.social() || stateUrlDerived.lang() === 'en';

export const i18nDerived = {
	...i18nDerivedUiPixi,
	...i18nDerivedUiHtml,
	pressToContinue: () => t('PRESS ANYWHERE TO CONTINUE'),
	rulesGameModes: () => t('Game Modes'),
	rulesGeneral: () => t('General Rules'),
	rulesUiGuide: () => t('User Interface Guide'),
	rulesDisclaimer: () => t('Disclaimer'),
	risk: () => t('Risk'),
	history: () => t('History'),
	ante: () => social('Enhanced', 'Ante'),
	hundredBalls: () => t('100 Balls'),
	antePins: () => t('Pins ×5'),
	anteText: () =>
		social(
			'Every multiplier pin is 5 times bigger: ×10, ×15 and ×25. Each drop is valued at 10 times the play.',
			'Every multiplier pin is 5 times bigger: ×10, ×15 and ×25. Each drop costs 10 times the bet.',
		),
	hundredText: () =>
		t('100 balls are dropped as you confirm, and every drop after that releases 100 balls until you switch it off. Each ball wins on its own; the drop wins the sum of all 100.'),
	costPerDrop: () => social('Value per drop', 'Cost per drop'),
	confirm: () => t('Confirm'),
	modeBase: () => t('Base'),
	modeHigh: () => t('High'),
	modeExtreme: () => t('Extreme'),
	colMode: () => t('Mode'),
	colCost: () => social('Value', 'Cost'),
	colRtp: () => t('RTP'),
	colMaxWin: () => t('Max win'),
	rulesDisclaimerText: () =>
		t('Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser.'),
	ptTitle: () => social('Win Table', 'Paytable'),
	replay: () => t('REPLAY'),
	replayTitle: () => social('Play Replay', 'Bet Replay'),
	replayMode: () => t('Mode'),
	replayBaseBet: () => social('Base Play', 'Base Bet'),
	replayCostMultiplier: () => social('Feature Multiplier', 'Cost Multiplier'),
	replayTotalCost: () => social('Total Play Value', 'Total Bet Cost'),
	replayPayoutMultiplier: () => social('Final Multiplier', 'Payout Multiplier'),
	replayTotalWin: () => t('Total Win'),
	replayStart: () => t('Start Replay'),
	replayAgain: () => t('Replay Again'),
	replayDisclaimer: () =>
		social(
			'This is a replay of a previous round. No plays will be placed.',
			'This is a replay of a previous bet round. No bets will be placed.',
		),
};