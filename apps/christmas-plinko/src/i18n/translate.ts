import { stateI18nDerived, stateUrlDerived } from 'state-shared';

import { fill } from './format';

/**
 * A sentence of the rules, the win table or the intro, in the player's language (2026-12-09, when Evtim approved
 * the English: "game rules are approved, you can continue with the translations").
 *   `key`     the English sentence, which is its key in every messagesMap file; a figure or a name in it is a
 *             __n__ placeholder, filled from `values` (config.ts, format.ts, the switches' names), never typed into
 *             a translation
 *   `social`  the stake.us wording of the same sentence where it holds a restricted term (bet -> play amount,
 *             cost -> value: memory reference_social_terms). Social mode is English-only (LoadI18n forces the en
 *             catalog), so this is plain English with the same placeholders, and no catalog carries it.
 */
export const tx = (key: string, values: (string | number)[] = [], social?: string) =>
	fill(social !== undefined && stateUrlDerived.social() ? social : stateI18nDerived.translate(key), ...values);
