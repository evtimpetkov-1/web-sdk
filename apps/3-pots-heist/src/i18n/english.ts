import { stateUrlDerived } from 'state-shared';

/**
 * English-only copy that is not in the catalogs yet (3 Pot Heist's rules and paytable, written from the
 * math's spec on 2026-12-02; Evtim: "For now english only"). `standard` is the wording everywhere;
 * `social` the stake.us wording where the sentence holds a restricted term (bet -> play amount,
 * pay -> award, payout -> win amount, cost -> value, paytable -> win table: memory
 * reference_social_terms). When the texts are translated, each call becomes a catalog key.
 */
export const en = (standard: string, social?: string) =>
	social !== undefined && stateUrlDerived.social() ? social : standard;
