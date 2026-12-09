/**
 * RAPID DROPS (Evtim, 2026-12-08: "we should not wait for the ball to drop all the way down until be
 * able to drop another ball").
 *
 * The RGS allows ONE open round per player, so a drop's round must be CLOSED before the next
 * /wallet/play: a winning round is ended right after /wallet/play answers (or the math's index.json
 * sets `endRound: "always"` and the RGS closes it itself; both are handled), while its ball is still
 * falling. The game actor's bet flow then returns to idle at once (onPlayGame does not wait for the
 * ball, except in a replay) and the next press can drop another ball.
 *
 * The money: the RGS has paid the win before the ball lands, so its balance already holds it. The bar
 * shows the balance WITHOUT the wins of balls still in the air (`pending`), and each ball adds its own
 * win as it lands (creditLanding).
 *
 * Ending the round at once is CONFIRMED (Evtim, 2026-12-09, after a few hours with the round kept open until its
 * ball landed: "it should be sent right away after the response is received ... We've checked anouther plinko on
 * stake and this is how it works"). Do not move end-round to the landing again.
 *
 * This is the createPrimaryMachines `onRequestBet` hook: with it the shared machine does not call
 * /wallet/end-round itself, so this module owns the whole money side of a drop, including the errors
 * the shared request handler would have shown.
 */
import { requestBet, requestEndRound } from 'rgs-requests';
import { stateBet, stateBetDerived, stateModal, stateUrlDerived } from 'state-shared';
import { API_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { waitForTimeout } from 'utils-shared/wait';

import { AUTO_DROP_GAP_MS, DROP_GAP_MS, MAX_BALLS_IN_AIR, SPAM_TURBO } from './constants';
import { modeKey, parseMode, stateGame } from './stateGame.svelte';
import { mockRequestBet } from '../stories/data/mockRound';

type RgsRound = {
	betID?: number;
	amount: number;
	payoutMultiplier: number;
	active: boolean;
	mode?: string;
	state: unknown[];
};
type PlayResponse = { balance?: { amount: number; currency: string }; round?: RgsRound; error?: string; message?: string };

// `vite dev` with no rgs_url: made-up rounds (never in a build, never with an RGS)
const devMock = () => import.meta.env.DEV && !stateUrlDerived.rgsUrl() && !stateUrlDerived.replay();

/** wins paid by the RGS whose balls are still falling, by round */
const pending = new Map<RgsRound, number>();
const pendingTotal = () => [...pending.values()].reduce((sum, win) => sum + win, 0);
let lastRequest = 0;

const shown = (apiBalance: number) => apiBalance - Math.round(pendingTotal() * API_AMOUNT_MULTIPLIER);

const fail = (error: unknown) => {
	stateBet.autoSpinsCounter = 0;
	const insufficient = (error as { error?: string } | null)?.error === 'ERR_IPB';
	stateModal.modal = insufficient ? { name: 'insufficientFunds' } : { name: 'error', error };
	console.error(error);
	throw error;
};

/** end a winning round now; returns the balance after it (undefined if it could not be ended) */
const endNow = async () => {
	try {
		const data = (await requestEndRound({ sessionID: stateUrlDerived.sessionID(), rgsUrl: stateUrlDerived.rgsUrl() })) as PlayResponse;
		if (data?.error || data?.balance?.amount === undefined) throw data;
		return data.balance.amount;
	} catch (error) {
		console.error(error);
		return undefined;
	}
};

/**
 * SPAMMED DROPS turn turbo on for as long as they last (SPAM_TURBO). Before this a press that landed while the
 * bar's button was a STOP set the shared temporary turbo (a slam stop), which nothing in a plinko round ever handed
 * back, so balls kept falling fast after the spamming stopped (Evtim, 2026-12-08). The calm timer always hands turbo
 * back to the player's own setting.
 */
const presses: number[] = [];
let calm: ReturnType<typeof setTimeout> | undefined;
const notePress = () => {
	if (stateBet.autoSpinsCounter > 0 || stateBet.isSpaceHold) return;
	const now = Date.now();
	presses.push(now);
	while (presses.length > SPAM_TURBO.presses) presses.shift();
	if (presses.length === SPAM_TURBO.presses && now - presses[0] <= SPAM_TURBO.windowMs) stateBet.isTurbo = true;
	clearTimeout(calm);
	calm = setTimeout(() => {
		presses.length = 0;
		stateBet.isTurbo = stateBet.isTurboPersistent;
	}, SPAM_TURBO.calmMs);
};

/**
 * 100 BALLS (the spec's _100 modes) is a switch like the ante (Evtim, 2026-12-09: "100 balls should be active for a
 * next spin, we just need the first confirmation, once they fall down the feature should remain active"): while it is
 * on, stateBet.activeBetModeKey IS the _100 mode and every drop is one 100-ball round. Such a round is played to its
 * last ball before the bet flow is idle again (actor.ts), so the in-air cap and the spam turbo are for single balls.
 */
/** the RGS mode 100 BALLS of the current choice is, e.g. HIGH_ANTE_100 */
export const hundredMode = () => {
	const { risk, ante } = parseMode(stateBet.activeBetModeKey);
	return modeKey(risk, ante, true);
};

export const requestDrop = async (): Promise<PlayResponse | undefined> => {
	const mode = stateBet.activeBetModeKey;
	const hundred = parseMode(mode).hundred;
	if (!hundred && stateGame.ballsInFlight >= MAX_BALLS_IN_AIR) return undefined;
	stateGame.dropCount += 1;
	if (!hundred) notePress();
	// autoplay releases its balls further apart than a player's own presses may come
	const gap = stateBet.autoSpinsCounter > 0 ? AUTO_DROP_GAP_MS / stateBetDerived.timeScale() : DROP_GAP_MS;
	const wait = lastRequest + gap - Date.now();
	if (wait > 0) await waitForTimeout(wait);
	lastRequest = Date.now();

	let data: PlayResponse;
	try {
		data = devMock()
			? ((await mockRequestBet(mode)) as PlayResponse)
			: ((await requestBet({
					rgsUrl: stateUrlDerived.rgsUrl(),
					sessionID: stateUrlDerived.sessionID(),
					currency: stateBet.currency,
					mode,
					amount: stateBet.betAmount,
				})) as PlayResponse);
		if (data?.error) throw data;
		if (!data?.round?.state?.length) throw { error: 'Empty state in data.round', message: JSON.stringify({ data }) };
	} catch (error) {
		return fail(error);
	}

	const round = data.round!;
	const win = stateBet.betAmount * round.payoutMultiplier;
	let balance = data.balance?.amount;
	if (!devMock() && round.active) {
		// default endRound: the RGS keeps a win open until end-round; close it now so the next drop can go
		const after = await endNow();
		if (after !== undefined) balance = after;
		round.active = false;
	}
	if (win > 0) pending.set(round, win);
	return { ...data, balance: balance === undefined ? data.balance : { amount: shown(balance), currency: data.balance!.currency } };
};

/**
 * A resumed round left open (a reload between /wallet/play and our end-round): close it, and credit
 * its win when its ball lands. `key` = the object the bet flow will play (the resume converts the
 * round into a new object).
 */
export const closeResumed = async (round: RgsRound, key: object) => {
	if (!round.active || stateUrlDerived.replay()) return;
	const win = stateBet.betAmount * round.payoutMultiplier;
	if (win > 0) pending.set(key as RgsRound, win);
	const after = await endNow();
	if (after !== undefined) stateBet.balanceAmount = shown(after) / API_AMOUNT_MULTIPLIER;
};

/** a ball's round has landed: its win joins the shown balance */
export const creditLanding = (round: object) => {
	const win = pending.get(round as RgsRound);
	if (win === undefined) return;
	pending.delete(round as RgsRound);
	stateBet.balanceAmount += win;
};
