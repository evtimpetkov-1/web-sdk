/**
 * CHRISTMAS PLINKO (game #7; the name is Evtim's logo, 2026-12-08).
 *
 * EVERYTHING BELOW IS A PLACEHOLDER until the math partner's spec and books arrive:
 * three risk modes at 1x each (Evtim: "three modes ... base high extreme"), made-up 16-row
 * tables, made-up multiplier pins, no RTP or max win from real math. Engine's limits the real
 * figures must meet: RTP 96.0-96.7% per mode, at most 20 modes, every 1.0x mode std dev >= 0.6
 * (a Stake-style LOW risk table fails it: BASE must be at least medium), multipliers with at
 * most 2 decimals, mode names without buy / bet / pay (memory reference_stake_docs.md).
 */
const tables = {
	base: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
	high: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000],
	extreme: [5000, 400, 60, 12, 2, 0.4, 0.2, 0.1, 0.1, 0.1, 0.2, 0.4, 2, 12, 60, 400, 5000],
};

const mode = (table: number[]) => ({
	cost: 1.0,
	feature: false,
	buyBonus: false,
	rtp: 0.965,
	max_win: Math.max(...table),
});

export default {
	providerName: 'royal_cat_gaming',
	gameName: 'christmas_plinko',
	gameID: 'christmas-plinko',
	rtp: 0.965,
	betModes: {
		base: mode(tables.base),
		high: mode(tables.high),
		extreme: mode(tables.extreme),
	},
	rows: 16,
	tables,
	/**
	 * MADE-UP multiplier pins, where Evtim's mock-up (pp.png) draws them: row (0 = top) and offset
	 * from the centre in peg gaps. A ball that hits one multiplies its win (in the made-up rounds).
	 */
	multiplierPins: [
		{ row: 2, x: 0, multiplier: 2 },
		{ row: 5, x: -2.5, multiplier: 3 },
		{ row: 5, x: 2.5, multiplier: 3 },
		{ row: 8, x: 0, multiplier: 5 },
		{ row: 10, x: -4, multiplier: 2 },
		{ row: 10, x: 4, multiplier: 2 },
		{ row: 14, x: -6, multiplier: 5 },
		{ row: 14, x: 0, multiplier: 3 },
		{ row: 14, x: 6, multiplier: 5 },
	],
};
