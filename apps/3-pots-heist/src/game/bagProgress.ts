import { BAG_KEYS, type BagKey } from './types';

/**
 * The loot bags' progress (stateGame.bagItems: pot symbols collected since each bag last opened) kept across page
 * loads (Evtim, 2026-12-07: "they still reset on refresh - check if you can use cookies or some network local
 * storage to save pot progress").
 *
 * Where: the browser's localStorage. Stake's RGS keeps nothing for a game between rounds (no player store), and
 * cookies are the worse choice inside Stake's iframe: Safari blocks third-party cookies outright. localStorage in
 * an iframe is kept per top-level site (stake.com and stake.us apart) and per browser: another browser or device
 * starts with empty bags, and Safari may clear it after a week without a visit. It is for show only: the math
 * never reads it.
 *
 * What: `items`, the counts once the last round is over, and, while a round is in play, `round`: its id and the
 * counts at its start. A round is saved as it STARTS, with its outcome worked out from its whole book
 * (bookEventHandlerMap bagItemsAfter), so a page closed mid-round loses nothing; on the next load a round that
 * replays from its start (Stake resumes it) goes back to the counts it started from, so its pots are not counted
 * twice (utils.ts restoreBagProgress). Replays of rounds never read or write it.
 */
const KEY = '3-pots-heist.bags.v1';

type Counts = Record<BagKey, number>;
export type SavedBags = { items: Counts; round?: { id: string; start: Counts } };

const counts = (value: unknown): Counts | undefined => {
	if (!value || typeof value !== 'object') return undefined;
	const out = {} as Counts;
	for (const bag of BAG_KEYS) {
		const n = (value as Record<string, unknown>)[bag];
		if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return undefined;
		out[bag] = Math.floor(n);
	}
	return out;
};

export const loadBags = (): SavedBags | undefined => {
	try {
		const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		const items = counts(raw?.items);
		if (!items) return undefined;
		const start = counts(raw?.round?.start);
		const id = raw?.round?.id;
		return { items, round: start && typeof id === 'string' ? { id, start } : undefined };
	} catch {
		// storage blocked (a private window, a browser setting) or a broken entry: the bags start empty
		return undefined;
	}
};

export const saveBags = (saved: SavedBags) => {
	try {
		localStorage.setItem(KEY, JSON.stringify(saved));
	} catch {
		// storage blocked or full: the progress lasts until the page is closed, as before
	}
};
