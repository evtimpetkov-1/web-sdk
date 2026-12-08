import { stateI18nDerived, stateUrlDerived } from 'state-shared';

import { i18nDerived as i18nDerivedUiPixi } from 'components-ui-pixi';
import { i18nDerived as i18nDerivedUiHtml } from 'components-ui-html';

const t = (key: string) => stateI18nDerived.translate(key);
/**
 * Social mode (stake.us) forbids gambling terms and is English-only (LoadI18n
 * forces the en catalog), so the replacement is a plain English string.
 * Wording: the operator's social terms table (Buy -> Play, Cost -> Value,
 * Paytable -> Win Table) ahead of stake-engine.com/docs/reference/social-mode.
 */
const social = (socialText: string, key: string) =>
	stateUrlDerived.social() ? socialText : t(key);

/**
 * English and social draw the baked English lettering art (the bags' feature names, the free spins
 * popup's titles); every other language draws the matching key as text in its place (Kraken's
 * pattern). The big win titles stay art in every language, as Kraken's did.
 */
export const showsBakedArt = () => stateUrlDerived.social() || stateUrlDerived.lang() === 'en';

/**
 * 3 Pot Heist's own strings (the Blast Drop strings it was copied with went on 2026-12-03, with the
 * translations). English sentences are the keys in all 17 messagesMap files. The rules' and the paytable's
 * sentences are keyed where they are written, through tx() (i18n/translate.ts): the checker
 * (tools/i18n-check/check-3-pots-heist.mjs) reads both places.
 */
export const i18nDerived = {
	...i18nDerivedUiPixi,
	...i18nDerivedUiHtml,
	pressToContinue: () => t('PRESS ANYWHERE TO CONTINUE'),
	// the replay strip's free spins column (ReplayHud): the spins still to be played
	freeSpinsLeft: () => t('FREE SPINS LEFT'),

	/**
	 * In-game texts. FREE SPINS, WIN, BET and CONFIRM are the SDK's keys
	 * (freeSpins / win / bet / confirm, spread in above), already translated
	 * there; the SDK's catalogs merge last, so the game never redefines them.
	 */
	// the intro screen
	introCoins: () => t('COINS'),
	introCoinsText: () => t('LAND WITH VALUES'),
	introCollectText: () => t('AWARDS THE SUM OF COINS'),
	// the pot features' names: his lettering art's words (PotRow and BagLabels draw the art in English,
	// these in the other languages)
	introPotExpand: () => t('+2 ROWS'),
	introPotCollector: () => t('MOVING COLLECT (WILD)'),
	introPotMultiplier: () => t('MULTIPLIER REEL'),
	// the shop's offers
	offerPotBoost: () => t('POT BOOST'),
	offerSuperPotBoost: () => t('SUPER POT BOOST'),
	offerSinglePot: () => t('SINGLE POT FREE SPINS'),
	offerDoublePot: () => t('DOUBLE POT FREE SPINS'),
	offerTriplePot: () => t('TRIPLE POT FREE SPINS'),
	// __0__ = the number of free spins
	offerSinglePotText: () => t('__0__ Free Spins with one Pot feature, drawn at random.'),
	offerDoublePotText: () => t('__0__ Free Spins with two Pot features, drawn at random.'),
	offerTriplePotText: () => t('__0__ Free Spins with all three Pot features.'),
	// __0__ = "2×" / "10×" (buyOptions.ts)
	offerBoostText: () => t('Free Spins trigger __0__ more often.'),
	// the modes as running text (the rules' table and sentences, the replay card: modeNames.ts)
	modeBase: () => t('Main game'),
	modePotBoost: () => t('Pot Boost'),
	modeSuperPotBoost: () => t('Super Pot Boost'),
	modeSinglePot: () => t('Single Pot Free Spins'),
	modeDoublePot: () => t('Double Pot Free Spins'),
	modeTriplePot: () => t('Triple Pot Free Spins'),
	// the free spins popups: the art's words, for the languages without the art (showsBakedArt)
	popupWith: () => t('WITH'),
	wild: () => t('WILD'),
	youWon: () => t('YOU WON'),
	// __0__ = the top max win, formatted per locale
	winUpTo: () => t('WIN UP TO __0__'),
	// the counter under the frame + the free spins outro
	totalWin: () => t('TOTAL WIN'),

	/**
	 * GameRules + PayTable: the headers and the general texts the earlier games were approved with. A lone
	 * "bet" swaps through betWord() in English; the translations write their own word.
	 */
	betWord: () => social('play', 'bet'),
	rulesOverview: () => t('Game Overview'),
	rulesGameModes: () => t('Game Modes'),
	rulesOrderOfPlay: () => t('Order of Play'),
	rulesFreeSpins: () => t('Free Spins'),
	rulesGeneral: () => t('General Rules'),
	rulesUiGuide: () => t('User Interface Guide'),
	rulesDisclaimer: () => t('Disclaimer'),
	colCost: () => social('Value', 'Cost'),
	// User Interface Guide (__0__ = betWord)
	uiSpin: () => t('Spin: Start a spin at the current __0__ amount.'),
	uiStop: () => t('Stop: Stop the reels early during a spin.'),
	uiAutoplay: () => t('Autoplay: Spin automatically a set number of times.'),
	uiTurbo: () => t('Turbo: Speed up animations.'),
	uiPlusMinus: () => t('+/−: Increase or decrease the __0__ amount.'),
	uiMenu: () => t('Menu (☰): Open the menu.'),
	uiGameRules: () => t('Game Rules: View the game rules and the disclaimer.'),
	uiSound: () => t('Sound: Turn game sounds on or off.'),
	// Disclaimer (Stake's template; the copyright line is not translated)
	rulesDisclaimerText: () =>
		t('Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser.'),
	ptSpecialSymbols: () => t('Special Symbols'),
	ptSymbolPayouts: () => social('Symbol Wins', 'Symbol Payouts'),

	/**
	 * Replay card + HUD (ReplayOverlay / ReplayHud), as in Kraken's Wilds. The
	 * social replacements are the ones Kraken's reviewer named verbatim: Base
	 * Bet -> Base Play, Cost Multiplier -> Feature Multiplier, Payout
	 * Multiplier -> Final Multiplier; Cost -> Value per the operator table. The
	 * mode row reads modeNames.ts, the names the rules use.
	 */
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
