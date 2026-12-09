/**
 * CHRISTMAS PLINKO (game #7). The MATH IS THE PARTNER'S SPEC (iCloud `christmas plinko/Christmas Plinko — Game Spec.docx`,
 * 2026-12-08; math-sdk game `christmas_plinko`, uploaded to Stake): 16 rows, 17 buckets, three risks, fixed multiplier
 * pins, an ante (pins x5, cost 10x) and a 100-ball option (cost 100x, 1,000x with ante): 12 bet modes, RTP 96.50% each.
 *
 * Board (the spec's words): rows 1 (top) to 16; row r has r + 2 pins, index 0 from the left; a ball touches pin index
 * R + 1 on row r (R = rights so far), bounces L / R, and its bucket = the number of R. Here rows are 0-based (row = the
 * spec's r - 1) and a pin is placed by its offset from the centre in peg gaps: off = index - (r + 1) / 2.
 */
type Risk = 'base' | 'high' | 'extreme';

/** bucket prizes, x bet, bucket 0 to 16 (the spec's table) */
const tables: Record<Risk, number[]> = {
	base: [1000, 200, 15, 1.5, 1, 0.5, 0.2, 0.2, 0.1, 0.2, 0.2, 0.5, 1, 1.5, 15, 200, 1000],
	high: [5000, 500, 20, 2, 1, 0.4, 0.2, 0.1, 0.1, 0.1, 0.2, 0.4, 1, 2, 20, 500, 5000],
	extreme: [20000, 1000, 50, 4, 0.4, 0.3, 0.2, 0.1, 0.1, 0.1, 0.2, 0.3, 0.4, 4, 50, 1000, 20000],
};

/** the spec's multiplier pins, (row 1-based, index from the left): multiplier; mirrored pairs listed both */
const SPEC_PINS: Record<Risk, [row: number, index: number, multiplier: number][]> = {
	base: [[8, 3, 2], [8, 6, 2], [12, 5, 3], [12, 8, 3], [13, 2, 2], [13, 12, 2], [14, 4, 5], [14, 11, 5]],
	high: [[7, 4, 2], [11, 2, 2], [11, 10, 2], [12, 5, 3], [12, 8, 3], [14, 4, 5], [14, 11, 5]],
	extreme: [[7, 4, 3], [10, 2, 2], [10, 9, 2], [12, 5, 2], [12, 8, 2], [14, 4, 5], [14, 11, 5]],
};
/** a pin of the spec (row 1-based, index from the left) as the board places it: 0-based row, offset from the centre */
export const boardPin = (row: number, index: number) => ({ row: row - 1, x: index - (row + 1) / 2 });
const multiplierPins = Object.fromEntries(
	(Object.keys(SPEC_PINS) as Risk[]).map((risk) => [
		risk,
		SPEC_PINS[risk].map(([row, index, multiplier]) => ({ ...boardPin(row, index), multiplier })),
	]),
) as Record<Risk, { row: number; x: number; multiplier: number }[]>;

/** ante: every pin multiplier x5 (x2 -> x10, x3 -> x15, x5 -> x25); bucket prizes do not change */
export const ANTE_PIN_FACTOR = 5;

/** the 12 modes: cost x bet and max win x bet, from the spec's mode table */
const mode = (cost: number, max_win: number) => ({ cost, feature: true, buyBonus: false, rtp: 0.965, max_win });

export default {
	providerName: 'royal_cat_gaming',
	gameName: 'christmas_plinko',
	gameID: 'christmas-plinko',
	rtp: 0.965,
	betModes: {
		base: mode(1, 1000),
		base_ante: mode(10, 2000),
		high: mode(1, 5000),
		high_ante: mode(10, 5000),
		extreme: mode(1, 20000),
		extreme_ante: mode(10, 20000),
		base_100: mode(100, 5487.8),
		base_ante_100: mode(1000, 11202.4),
		high_100: mode(100, 21123),
		high_ante_100: mode(1000, 26671.9),
		extreme_100: mode(100, 80137.6),
		extreme_ante_100: mode(1000, 80795.4),
	},
	rows: 16,
	tables,
	multiplierPins,
	/** balls in a 100-ball mode */
	hundred: 100,
};
