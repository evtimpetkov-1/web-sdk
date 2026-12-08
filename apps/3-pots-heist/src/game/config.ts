/**
 * 3 Pot Heist. Figures from the math's spec of 2026-12-01 (iCloud "3 Pots Heist/3 Pot Heist - Game
 * Rules Specification.docx"; memory reference_3_pot_heist_spec.md):
 * - `symbols`: the spec's pays PER WAY, x base bet, for 3 / 4 / 5 / 6 of a kind (checked against a real
 *   round: H4, 4 of a kind, 12 ways paid 4.8x);
 * - `betModes`: the spec's six modes, cost and RTP (96.50% each). `max_win` = each mode's top win, x BASE bet,
 *   off the Stake dashboard's Modes table (pasted by Evtim, 2026-12-08; every mode's checks read Pass). They
 *   differ, so there is no win cap; the rules list one per mode and the intro shows the largest (`topMaxWin`).
 *   The keys are the RGS mode names (sent uppercase). CONFIRMED by Evtim, 2026-12-01: BUY_DOUBLE (my guess
 *   BUY_DOUBLE_POT was refused with ERR_VAL "invalid amount"), so the buys are buy_single / buy_double /
 *   buy_triple. ante_1 / ante_2 are the dashboard's own mode names (2026-12-08); no bet in them has been
 *   SEEN yet. Rename them HERE and nowhere else: the shop, the mode meta and the mode names key off these.
 * - `paddingReels`: made-up strips, used only as the filler that passes while the reels spin. They
 *   decide nothing: every landing comes from the book.
 */

// x base bet PER WAY for 3 / 4 / 5 / 6 of a kind (the spec's table)
const pays = (three: number, four: number, five: number, six: number) => ({
	paytable: [{ 6: six }, { 5: five }, { 4: four }, { 3: three }],
});

// A fixed pseudo-random strip per reel (mulberry32), drawn from `weights`: the same
// filler on every load, no symbol twice in a row.
const strip = <T extends string>(seed: number, weights: Record<T, number>, length = 60) => {
	let state = seed;
	const random = () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const bag = (Object.keys(weights) as T[]).flatMap((name) => Array<T>(weights[name]).fill(name));
	const symbols: { name: T }[] = [];
	while (symbols.length < length) {
		const name = bag[Math.floor(random() * bag.length)];
		if (symbols[symbols.length - 1]?.name !== name) symbols.push({ name });
	}
	return symbols;
};

const FILLER_WEIGHTS = {
	A: 9, K: 9, Q: 9, J: 9, T: 9,
	H1: 5, H2: 5, H3: 5, H4: 5, H5: 4,
	W: 2, C: 4, X: 1, P1: 1, P2: 1, P3: 1,
}; // prettier-ignore

const NUM_REELS = 6;
const fillerReels = (seed: number) =>
	Array.from({ length: NUM_REELS }, (_, reelIndex) => strip(seed + reelIndex * 97, FILLER_WEIGHTS));

// cost / rtp / max_win per RGS mode (see the header)
const betModes = {
	base: { cost: 1.0, feature: true, buyBonus: false, rtp: 0.965, max_win: 18366, description: 'main game' },
	// the antes: free spins trigger more often (2x / 10x), more Wilds and Collects in the base game
	ante_1: { cost: 2.0, feature: true, buyBonus: false, rtp: 0.965, max_win: 39000, description: 'ante 1' },
	ante_2: { cost: 6.0, feature: true, buyBonus: false, rtp: 0.965, max_win: 43239, description: 'ante 2' },
	// the buys: straight into 10 free spins with one / two / all three Pot features (drawn at random)
	buy_single: { cost: 60, feature: false, buyBonus: true, rtp: 0.965, max_win: 24036, description: 'buy single pot' },
	buy_double: { cost: 120, feature: false, buyBonus: true, rtp: 0.965, max_win: 46239, description: 'buy double pot' },
	buy_triple: { cost: 600, feature: false, buyBonus: true, rtp: 0.965, max_win: 58726, description: 'buy triple pot' },
};

export default {
	// identity (metadata: nothing reads these at runtime). gameID = the Stake game id /
	// url slug, ours until Stake assigns one.
	providerName: 'royal_cat_gaming',
	gameName: '3_pots_heist',
	gameID: '3-pots-heist',
	// the game's top win, x base bet: the largest of the modes' (58,726x, Triple Pot). The intro's WIN UP TO reads it.
	topMaxWin: Math.max(...Object.values(betModes).map((mode) => mode.max_win)),
	rtp: 0.965,
	// the spec's obtainable values, x base bet: what a Coin can carry, what the multiplier reel can stop on
	coinValues: [1, 2, 3, 5, 8, 10, 15, 25, 50, 100],
	multiplierValues: [1, 2, 3, 5, 10, 25, 100],
	// the spec's ways counts (6x4 and, with Pot 1, 6x6)
	ways: { base: 4096, expanded: 46656 },
	numReels: NUM_REELS,
	numRows: [4, 4, 4, 4, 4, 4],
	betModes,
	symbols: {
		// the four thieves and the vault (Evtim's T1-T5)
		H1: pays(0.5, 1, 1.5, 2.5),
		H2: pays(0.3, 0.5, 0.8, 2),
		H3: pays(0.3, 0.5, 0.8, 2),
		H4: pays(0.2, 0.4, 0.7, 1.5),
		H5: pays(0.2, 0.4, 0.7, 1.5),
		// A K Q J 10
		A: pays(0.1, 0.2, 0.5, 1),
		K: pays(0.1, 0.2, 0.5, 1),
		Q: pays(0.1, 0.2, 0.5, 1),
		J: pays(0.1, 0.2, 0.5, 1),
		T: pays(0.1, 0.2, 0.5, 1),
		W: { special_properties: ['wild'] },
		// Coin: carries a value (x total bet); Collect awards the sum of the Coins in view
		C: { special_properties: ['coin'] },
		X: { special_properties: ['collect'] },
		// the pot symbols: cash, gems, gold. Each fills its bag over the reels.
		P1: { special_properties: ['pot'] },
		P2: { special_properties: ['pot'] },
		P3: { special_properties: ['pot'] },
	},
	paddingReels: {
		basegame: fillerReels(11),
		freegame: fillerReels(4242),
	},
};
