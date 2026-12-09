/**
 * Christmas Plinko: game-wide constants. Board units = Evtim's plate in its own pixels (1402 x 1122);
 * the stage (stateGame boardStage) scales them onto the canvas.
 */
export const GAME_VERSION = '1.0.0';

// the shared HTML bar (components-ui-html src/generic)
export const UI_KIND: 'generic' | 'themed' = 'generic';

/**
 * Spin is a DROP button in this game only (Evtim, 2026-12-08: "We can swap the spin button of this game with
 * something else"): the game's snowball with a down arrow (DropFace.svelte), the rim in the risk's colour.
 * false = the bar's own Spin.
 */
export const DROP_BUTTON = true;

/**
 * The bar as ONE COLUMN at the right edge on desktop and phone landscape (Evtim, 2026-12-08 night: "move the whole UI
 * to the right, this way we will free some space to make the tree, respectively the board bigger"): the shared
 * GenericUI's `rail`. The board then has the full height. false = the bar along the bottom.
 */
export const UI_RAIL = true;

/**
 * SPAMMED DROPS (Evtim, 2026-12-08 night: the faster drops should be "only on spamming the spin button or during
 * turbo, it also should temporary activate the turbo button by itself"): `presses` drop presses within `windowMs`
 * switch turbo on for now (the Turbo button lights up), and `calmMs` with no press hands it back to the player's
 * own setting. Autoplay and a held Space do not count.
 */
export const SPAM_TURBO = { presses: 3, windowMs: 1100, calmMs: 900 };

/** each risk's colour: the bar's switch, its RISK button and the DROP button's rim; `ink` = text on it */
export const RISK_TONES: Record<string, { tone: string; ink: string }> = {
	base: { tone: '#ffc83d', ink: '#1a1205' },
	high: { tone: '#ff8a3d', ink: '#1a1205' },
	extreme: { tone: '#e0283f', ink: '#ffffff' },
};

/**
 * The scene behind the board: a snowy village square at night (Evtim, 2026-12-08, picked from six mock-ups), painted
 * without the tree, its presents and the chimney smoke so the game can draw and animate those; a wide and an upright
 * painting (stake-engine/art-review/christmas-plinko/village_2026-12-08/). Its life: VillageLife.svelte.
 */
export const VILLAGE = {
	wide: { width: 3072, height: 1715 },
	upright: { width: 1536, height: 2752 },
};
/**
 * THE BOARD'S ART AND GEOMETRY, board units (x 0 = the board's centre). The looks tried before this one (his first
 * framed plate, the flat green triangle, the snowy tree with a code-drawn glass globe, four earlier painted globes)
 * were removed from the code on 2026-12-09 at his word ("remove switch code"); their pictures are parked in
 * art-review/christmas-plinko/alt/unused_static_2026-12-09/ and the source as it was with every switch in
 * art-review/christmas-plinko/alt/src_before_switch_cleanup_2026-12-09/.
 */
export const ART = {
	// THE TREE v5 (Evtim, 2026-12-08 evening: "i dont like the tree snow", "the tree should be bigger", "the
	// presents should be below the tree all the time"): no snow, painted into a silhouette whose last tier ENDS
	// above the presents and which hugs the pegs (34 units of boughs past the outer pegs, v4 had 58), so the box
	// is smaller and the board is drawn larger. art-review/christmas-plinko/tree_v5_2026-12-08/
	// (make_tree_guide_v5.py, install_tree_v5.py); pegs are v3's to the unit. The presents stand under the hem on
	// a shadow (slot y 884, was 858); the painted SNOW-GLOBE (GLOBES) sits on the apex.
	plate: { key: 'pkTreeV5', width: 1066, height: 826, centreX: 537, top: 42.5 },
	logo: { width: 300, centreY: 50, x: -405, ratio: 981 / 879 },
	pegGap: 52,
	rowH: 46,
	firstRowY: 126,
	pinSize: 19,
	// (35 until 2026-12-09: Evtim, "can we increase the size of the multiplier pins just a bit")
	multPinSize: 40,
	ballSize: 30,
	slot: { y: 884, width: 50, height: 58.9 },
	box: { left: -555, right: 555, top: -160, bottom: 920 },
};

/**
 * THE SNOW-GLOBE DISPENSER on the treetop (GlobeDispenser.svelte), ONE painted piece: a glass sphere on a plain gold
 * bowl with a round opening, a star on top (globe_v7_2026-12-09/: one Scenario edit of the globe he picked, its `front`
 * = the whole base, by SAM). Board units relative to its MOUTH (where a ball comes out): the image's top-left (`left`,
 * `top`) and size, the glass circle, the star's centre. `pile`: the snowballs in the glass are the game's own, moved by
 * physics: `count` of them, `ball` units each, resting on `floor` (glass coords: the base's rim). `hole`: the opening
 * PAINTED on the base's front (measured off globe_a7.webp), mouth coords: the board draws its balls over the globe and
 * shows them only through it and below it, so a ball comes out of the hole (Evtim, 2026-12-09: "balls should be
 * coming from the whole, not behind it"). `mouth` = where the board puts it.
 */
/** a ball's way out of the pile and through the base (ms at turbo off) */
export const GLOBE_FEED_MS = 520;
export const GLOBE = { key: 'pkGlobeA7', front: 'pkGlobeA7Front', hole: { x: -0.2, y: -3.8, rx: 15.9, ry: 3.4 }, pile: { ball: 20, floor: 58, count: 30 }, width: 151.5, height: 245.4, left: -76.1, top: -241.8, glass: { x: -0.3, y: -102.5, r: 74.6 }, star: { x: -0.3, y: -209.8 }, mouth: { x: 0.3, y: 92 } };


// the names the board code reads
export const PLATE = ART.plate;
export const LOGO = ART.logo;
export const PEG_GAP = ART.pegGap;
export const ROW_H = ART.rowH;
export const FIRST_ROW_Y = ART.firstRowY;
export const PIN_SIZE = ART.pinSize;
export const MULT_PIN_SIZE = ART.multPinSize;
export const BALL_SIZE = ART.ballSize;
export const SLOT = ART.slot;
/** the present for each value tier (VALUE_FILLS in PlinkoBoard, highest first) */
export const GIFT_KEYS = ['pkGiftRed', 'pkGiftOrange', 'pkGiftYellow', 'pkGiftCream'];

/**
 * HOT BALLS (Evtim, 2026-12-08: "the balls which are heading toward multipliers bigger than the middle of the
 * multiplier board needs to be highlighted somehow during their travels"). "The middle" read as the table's
 * MIDDLE VALUE: a ball whose slot pays more than it glows and leaves a trail in that slot's colour. The glow
 * starts `from` of the way down (the drop is not given away at the top) and is full on the last row; the slot it
 * heads for pulses as it comes. `on: false` = no highlight.
 */
/**
 * Where the logo stands on an UPRIGHT screen: 'globe' = centred over the snow globe, in the sky above the tree (a
 * TEST at Evtim's word, 2026-12-09: "for potrait, can you try to put the logo on top of the globe, just to test how
 * it would look"); 'corner' = the sky's top-left corner, as before.
 */
/**
 * THE VILLAGE'S LIFE (VillageLife.svelte): snow, chimney smoke, flickering windows, the street lamp, twinkling stars.
 * `VILLAGE_LIFE_ON = false` = the still painting. `FRONT_SNOW`: a few large soft flakes also fall in FRONT of the
 * board (false = snow behind it only).
 */
export const VILLAGE_LIFE_ON = true;
export const FRONT_SNOW = true;

export const LOGO_UPRIGHT: 'globe' | 'corner' = 'globe';
/**
 * That logo stands ON the globe's star, covering it (`cover` board units of the box's top: Evtim, 2026-12-09, "the logo
 * can be put on top of the start which is on the globe"), and is drawn as large as the sky above allows. So that the
 * BOARD is as large as it can be on an upright screen ("increase the size of the board as much as possible ... its
 * fine if the tree is cut a bit on the sides"), the stage keeps sky only for a SMALL logo there: `minShare` of the
 * screen's width; a tall phone has more sky and the logo grows into it. `tablet`: the sky kept on a near-square
 * window, which is fitted by its height.
 */
// `cover` = the star's whole height (from its tip down to the top of the glass); `notch` = how far the logo's own lower
// edge dips in above its two bottom points, a share of its height: the logo comes down by that much more, so the star
// does not show in the dip (Evtim, 2026-12-09: "move the logo even lower, ideally to cover the whole star")
export const LOGO_OVER = { cover: 66, notch: 0.1, minShare: 0.2, tablet: 180 };

/**
 * HOT BALLS: the glow and trail of a ball that is on course for the coloured presents (red, orange, yellow) at the
 * tree's two edges. It follows where the ball IS, never where the round says it will land, so it gives nothing away
 * (Evtim, 2026-12-09: "highlight somehow balls which are heading towards the red and orange and yellow presents, but
 * not reveal from the beginning that a ball wins any of them"; his corridor rule):
 *   - nothing for the first `start` rows;
 *   - from there a ball in the OUTERMOST corridor (it has gone the same way at every pin) is hot;
 *   - every few rows one more corridor in from the edge counts, until, `settle` rows above the presents, as many
 *     corridors count as there are coloured presents a side (3 on Base, 4 on High and Extreme), so at the bottom the
 *     hot corridors are exactly the coloured presents;
 *   - a ball that steps inwards out of them loses its trail (it fades where it was) and can win it back lower down.
 * The trail's colour is the present straight below the ball's corridor; its strength grows with the ball's chance of
 * ending in a coloured present from where it is; that present starts to pulse from strength `glowFrom`.
 * (Until then a ball was hot by its TARGET, from a fifth of the way down: it told the outcome.)
 */
export const HOT_BALLS = { on: true, start: 4, settle: 2, glowFrom: 0.6, trailMs: 750, sparks: true };

/**
 * MULTIPLIER PINS on a ball's way (Evtim, 2026-12-08: "when the ball is passing through a multiplier on its way,
 * it needs to either take its multiplier so far (it can pass multiple multipliers and accomodate multipliers) or
 * maybe we can change its color"): both. The ball carries a badge with what it has collected so far (x2, then x6
 * after a x3 ...: multiplied, as the made-up rounds pay; the spec decides) and turns the colour of that value. The
 * same colours mark the history chips of balls that collected any. Lighter `tint` for the snowball, `badge` = the
 * badge's fill (the pins' own red / green / purple, gold from x10).
 */
export const PIN_TONES: { min: number; tint: number; badge: number }[] = [
	{ min: 10, tint: 0xffd75e, badge: 0xe0a100 },
	{ min: 5, tint: 0xdcaaff, badge: 0x8e1fc0 },
	// x3 is his BLUE pin since 2026-12-09 (the green one blended with the tree)
	{ min: 3, tint: 0xa9d2ff, badge: 0x1f6fe0 },
	{ min: 2, tint: 0xffa8a0, badge: 0xd8261e },
];

/**
 * THE PINS ARE THE TREE'S LIGHTS (Evtim, 2026-12-08 evening: "the pins should act a bit like glowing lamps";
 * PinLights.svelte): each pin's halo and hot core in its colour (`tones` by multiplier, else `gold`), sized x the
 * pin; they breathe, `twinklesPerSecond` bulbs flare at random, a band of light chases down the tree every
 * `chaseEvery` s (`chaseRowMs` a row) and on a landing worth `chaseOnWin` x or more, a touched pin flashes for
 * `flashMs`. `on: false` = plain pins.
 */
export const PIN_LIGHTS = {
	on: true,
	gold: { halo: 0xffb43a, core: 0xfff1c4 },
	tones: {
		2: { halo: 0xff4a36, core: 0xffd2c8 },
		3: { halo: 0x3f9bff, core: 0xd6ecff },
		5: { halo: 0xc46bff, core: 0xf0dcff },
	} as Record<number, { halo: number; core: number }>,
	haloScale: 4.6,
	haloAlpha: 0.8,
	coreScale: 1.0,
	coreAlpha: 0.34,
	twinklesPerSecond: 4,
	chaseEvery: 9,
	chaseRowMs: 70,
	chaseOnWin: 10,
	flashMs: 480,
};

/**
 * The last balls landed (Evtim, 2026-12-08: "we need to show somewhere the last 10 landed balls - history"):
 * chips in the slots' colours with what each ball paid, newest first; a column right of the board on wide
 * screens, a row under it on upright ones (board px; the stage keeps room for them). Not in a replay.
 */
export const HISTORY = { size: 10, chipW: 92, rowChipW: 72, rowGap: 18, chipH: 48, gap: 26, margin: 44 };

/**
 * The history INSIDE THE BAR (Evtim, 2026-12-09: "I think we should implement the history inside the bar too"):
 * with the bar as a column at the right (UI_RAIL), the last balls are chips in its upper half, just above the
 * DROP row (BallHistory.svelte, GenericUI `railInfo`), and the board takes the room its own column had. Upright
 * screens keep the row under the board. false = the column beside the board, as before.
 */
export const HISTORY_IN_BAR = true;
/** its grid (Evtim, same day: "make it three rows with sufficient vertical padding"): 3 rows of 4 = the last 12 balls */
export const HISTORY_BAR = { columns: 4, rows: 3 };
/** how many landed balls are kept: enough for the bar's grid and the board's row */
export const HISTORY_KEEP = Math.max(HISTORY.size, HISTORY_BAR.columns * HISTORY_BAR.rows);

/**
 * The presents' and the history chips' colours by what a slot pays (min x, fill, text): red from 100x, orange from
 * 10x, yellow from 2x, cream below (Evtim's v2 art: flat painted boxes, hotter towards the high edges).
 */
export const SLOT_FILLS: [min: number, fill: number, text: number][] = [
	[100, 0xd8261e, 0xffffff],
	[10, 0xee7a1c, 0xffffff],
	[2, 0xf5bd1f, 0x5a2a06],
	[0, 0xf8e6b0, 0x5a2a06],
];

/**
 * timings, ms at turbo off (turbo halves them). Evtim, 2026-12-08: "the drop of the ball is way way too fast"
 * (it was 300 / 105 / 160: about 2.2 s from the top to its slot): now about 3.9 s.
 */
export const DROP_IN_MS = 450;
export const ROW_MS = 200;
export const LAND_MS = 260;
/** several balls in one round leave the top this far apart */
export const BALL_STAGGER_MS = 160;
/**
 * A 100-BALL round (the spec: "100 balls released together") streams its balls out of the globe this far apart
 * (turbo halves it): 100 balls leave in about 3.5 s and land over about 7 s.
 */
export const HUNDRED_STAGGER_MS = 35;
/**
 * THE GLOBE UNDER PRESSURE on a 100-BALL round (Evtim, 2026-12-09: "when 100 balls are purchased, we need to animate the
 * top globe somehow, it needs to expand a bit and be under pressure/tention"; and "it doesnt look nice that balls are
 * outside of the globe and on a queue, just staying static"): GlobeDispenser. ms at turbo off (turbo halves them).
 * - `chargeMs`: before the first ball the globe swells by up to `swell` (a share of its size, about its base), shivers
 *   harder and harder, the balls in it are blown up and swirl like a lottery drum, the glass strains (light on its rim)
 *   and snow starts to leak from the opening; then it lets go with a burst of snow and a shock ring.
 * - the pour: the balls SHOOT out of the opening (`pourInMs` from inside the base to the first pin, fast from the start,
 *   not falling out from rest), each `pourFeedMs` after its release, a little off the middle (`pourSpread` units);
 *   the globe stays swollen (`pourSwell` of `swell`) and shakes until the last is out, then settles.
 * - `armed`: while 100 BALLS is switched on and nothing falls, the globe stands a little swollen and breathes, its
 *   balls stirring: the switch is seen on the board too.
 */
export const GLOBE_PRESSURE = { chargeMs: 1100, swell: 0.1, pourSwell: 0.6, armed: 0.025, pourInMs: 150, pourFeedMs: 90, pourSpread: 4 };
/** how high a ball hops off a peg, x ROW_H (0.34 at the faster pace) */
export const HOP = 0.42;
/** sideways wobble of a hop, x PEG_GAP; seeded from the round so a replay is identical */
export const JITTER = 0.07;

/**
 * RAPID DROPS (Evtim, 2026-12-08: "we should not wait for the ball to drop all the way down until
 * be able to drop another ball"): each drop is its own round, closed at once (end-round right after
 * /wallet/play, or the math's `endRound: "always"`), while its ball still falls.
 * Spacing between two requests (the RGS rate-limits fast traffic: 429), and the most balls in the air.
 */
export const DROP_GAP_MS = 220;
/**
 * AUTOPLAY lets its balls go this far apart, start to start (Evtim, 2026-12-09: "autoplay should release the balls a
 * bit slower, the speed and the travel is fine, just the release of the balls, round starts should be slower"; it
 * used the manual gap, about four balls a second). Turbo halves it. The fall itself is unchanged.
 */
export const AUTO_DROP_GAP_MS = 700;
export const MAX_BALLS_IN_AIR = 24;
