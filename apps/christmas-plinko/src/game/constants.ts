/**
 * Christmas Plinko: game-wide constants. Board units = Evtim's plate in its own pixels (1402 x 1122);
 * the stage (stateGame boardStage) scales them onto the canvas.
 */
export const GAME_VERSION = '0.1.0';

// the shared HTML bar (components-ui-html src/generic)
export const UI_KIND: 'generic' | 'themed' = 'generic';

/**
 * The board art: 'v3' (v2 with his pp_plate_3: a smaller tree with a straight base, the same day), 'v2' (Evtim, 2026-12-08 afternoon: a flat painted set; the board is a green TRIANGLE,
 * the tree, and the logo a gold STAR on its apex; no snow drift) or 'v1' (his first set: a framed red
 * plate with a marquee logo and a snow drift). Must match SET in
 * stake-engine/art-review/christmas-plinko/build_assets.py (which installs that set's files).
 * Plate px; `centreX` = the board's centre in the plate image, which is the board's x 0.
 */
export const BOARD_ART: 'v1' | 'v2' | 'v3' = 'v3';
const ART_SETS = {
	v1: {
		plate: { width: 1402, height: 1122, centreX: 701 },
		bg: { width: 1402, height: 1122 },
		logo: { width: 640, centreY: 70, ratio: 1400 / 443 },
		drift: { width: 1760, ratio: 2172 / 155, overlap: 0.55 } as { width: number; ratio: number; overlap: number } | null,
		pegGap: 62,
		rowH: 44,
		firstRowY: 236,
		ballStartY: 166,
		pinSize: 22,
		multPinSize: 40,
		ballSize: 34,
		slot: { y: 984, width: 56, height: 62, style: 'mock' as 'mock' | 'value' },
		box: { left: -701, right: 701, top: -31, bottom: 1179 },
	},
	v2: {
		// the triangle: apex (rounded) y 33, widest 603 either side at y 1040, edges 0.58 px out per px down
		plate: { width: 1402, height: 1122, centreX: 695 },
		bg: { width: 1401, height: 1123 },
		logo: { width: 300, centreY: 60, ratio: 974 / 797 },
		drift: null as { width: number; ratio: number; overlap: number } | null,
		// rows step 56 / 2 sideways per 49 down: a touch steeper than the edges, so the field keeps its margin
		pegGap: 56,
		rowH: 49,
		firstRowY: 196,
		ballStartY: 150,
		pinSize: 20,
		multPinSize: 38,
		ballSize: 32,
		slot: { y: 981, width: 52, height: 54, style: 'value' as 'mock' | 'value' },
		box: { left: -612, right: 612, top: -65, bottom: 1092 },
	},
	v3: {
		// pp_plate_3 (1264 x 1006): apex (rounded) y 23, the base a straight edge at y 905, widest 544 either
		// side, centre x 627, edges 0.58 px out per px down (as v2)
		plate: { width: 1264, height: 1006, centreX: 627 },
		bg: { width: 1401, height: 1123 },
		logo: { width: 270, centreY: 10, ratio: 974 / 797 },
		drift: null as { width: number; ratio: number; overlap: number } | null,
		// 16 rows from y 126 to 816, 52 apart / 46 down; the slots 20 px above the base
		pegGap: 52,
		rowH: 46,
		firstRowY: 126,
		ballStartY: 92,
		pinSize: 19,
		multPinSize: 35,
		ballSize: 30,
		slot: { y: 861, width: 48, height: 48, style: 'value' as 'mock' | 'value' },
		box: { left: -556, right: 556, top: -100, bottom: 916 },
	},
};
export const ART = ART_SETS[BOARD_ART];

// the names the board code reads
export const PLATE = ART.plate;
export const LOGO = ART.logo;
export const DRIFT = ART.drift;
export const PEG_GAP = ART.pegGap;
export const ROW_H = ART.rowH;
export const FIRST_ROW_Y = ART.firstRowY;
export const PIN_SIZE = ART.pinSize;
export const MULT_PIN_SIZE = ART.multPinSize;
export const BALL_SIZE = ART.ballSize;
export const SLOT = ART.slot;

/** timings, ms at turbo off (turbo halves them) */
export const DROP_IN_MS = 300;
export const ROW_MS = 105;
export const LAND_MS = 160;
/** several balls in one round leave the top this far apart */
export const BALL_STAGGER_MS = 160;
/** how high a ball hops off a peg, x ROW_H */
export const HOP = 0.34;
/** sideways wobble of a hop, x PEG_GAP; seeded from the round so a replay is identical */
export const JITTER = 0.07;

/**
 * RAPID DROPS (Evtim, 2026-12-08: "we should not wait for the ball to drop all the way down until
 * be able to drop another ball"): each drop is its own round, closed at once (end-round right after
 * /wallet/play, or the math's `endRound: "always"`), while its ball still falls.
 * Spacing between two requests (the RGS rate-limits fast traffic: 429), and the most balls in the air.
 */
export const DROP_GAP_MS = 220;
export const MAX_BALLS_IN_AIR = 24;
