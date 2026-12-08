import { stateI18nDerived, stateUrlDerived } from 'state-shared';

import { fill } from './format';

/**
 * A sentence of the rules or the paytable, in the player's language (2026-12-03, when Evtim approved the
 * English: "ok english is approved now, you can do the translations").
 *   `key`     the English sentence, which is its key in every messagesMap file; a figure in it is a __n__
 *             placeholder, filled from `values` (config.ts, format.ts), never typed into a translation
 *   `social`  the stake.us wording of the same sentence, where it holds a restricted term (bet -> play
 *             amount, pay -> award, payout -> win amount, cost -> value, paytable -> win table: memory
 *             reference_social_terms). Social mode is English-only (LoadI18n forces the en catalog), so this
 *             is plain English with the same placeholders, and no catalog carries it.
 * The translations write their own word for "bet" and the like into each sentence.
 */
export const tx = (key: string, values: (string | number)[] = [], social?: string) =>
	fill(social !== undefined && stateUrlDerived.social() ? social : stateI18nDerived.translate(key), ...values)
		// the game's name keeps its own order inside a right-to-left sentence (Arabic showed "Pot Heist 3"):
		// an isolate round it, which changes nothing in a left-to-right one
		.replace(/3 Pot Heist/g, '\u20683 Pot Heist\u2069');
