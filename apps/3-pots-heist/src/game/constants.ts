import type { RawSymbol, SymbolName, SymbolState, BagKey } from './types';
import { FRAME_ART, FRAME6_ART, MULT_ART, SYMBOL_ART, BAG_ART } from './heistArt';

// Shown in the paytable and rules footers. 0.x = in development; 1.0.0 = the
// first submission (Kraken's numbering, bumped on each resubmission).
export const GAME_VERSION = '0.1.0';

// How the Egyptian pound is written: 'arabic' = "10.00 م.ج" (the sign the SDK had), 'docs' = "10.00 EGP" (the
// shared table, as the Engine docs list it). This game only; applied by game/currency.ts.
export const EGP_SIGN: 'arabic' | 'docs' = 'arabic';

// The music under the FREE SPINS INTRO. He picked no intro piece on 2026-12-08 ("leave intro without sound for
// now"), then the same day: "for the free spins intro can you start playing the free spins music, but at a lower
// level, like 0.3 volume, then after the intro to volume up to 1".
//   'quiet'      the free spins music starts with the intro at FS_INTRO_MUSIC_LEVEL and rises to full as the intro
//                is pressed away (now)
//   'none'       no music under the intro; the free spins music starts as the intro is pressed away
//   'freespins'  the free spins music at full level from the intro on (how it was before 2026-12-08)
// In every case the base music fades out as the veil closes, and the intro's own effects (trigger, slams) play.
export const FS_INTRO_MUSIC: 'quiet' | 'none' | 'freespins' = 'quiet';
export const FS_INTRO_MUSIC_LEVEL = 0.3;

// 6 reels x 4 rows; the Expand pot adds EXPAND_ROWS above them for the free spins (6x6)
export const BOARD_DIMENSIONS = { x: 6, y: 4 };
export const EXPAND_ROWS = 2;
export type Rows = 4 | 6;

// Cell height (row pitch). Also the unit every size ratio is expressed in.
export const SYMBOL_SIZE = 100;
/** frame-art px per board unit: the art's cell height is one SYMBOL_SIZE */
export const FRAME_UNIT = FRAME_ART.cells.height / BOARD_DIMENSIONS.y / SYMBOL_SIZE;
// the column pitch follows the frame art's own cells (198 x 193 px), so the painted
// grid lines fall between the symbols and nothing is stretched
export const SYMBOL_WIDTH = FRAME_ART.cells.width / BOARD_DIMENSIONS.x / FRAME_UNIT;

export const BOARD_SIZES = {
	width: SYMBOL_WIDTH * BOARD_DIMENSIONS.x,
	height: SYMBOL_SIZE * BOARD_DIMENSIONS.y,
};

/** The frame art around the board, board-local units (origin = the cells' top-left). */
export const FRAME_BOX = {
	x: -FRAME_ART.cells.x / FRAME_UNIT,
	y: -FRAME_ART.cells.y / FRAME_UNIT,
	width: FRAME_ART.width / FRAME_UNIT,
	height: FRAME_ART.height / FRAME_UNIT,
};
/**
 * The 6x6 frame (Expand): frame.png with two more rows, so it shares the 6x4 frame's
 * bottom and grows UPWARDS: board-local y 0 stays the top of the four base rows, the
 * two new rows are y -200..0. `FRAME_CAP` is the top strip (steel bar + corner plates)
 * that rides up while the frame grows (BoardFrame).
 */
export const EXPAND_HEIGHT = EXPAND_ROWS * SYMBOL_SIZE;
export const FRAME6_BOX = {
	x: FRAME_BOX.x,
	y: FRAME_BOX.y - EXPAND_HEIGHT,
	width: FRAME6_ART.width / FRAME_UNIT,
	height: FRAME6_ART.height / FRAME_UNIT,
};
export const FRAME_CAP = { height: FRAME6_ART.cap / FRAME_UNIT, solid: FRAME6_ART.capSolid / FRAME_UNIT };

/**
 * The multiplier reel (pot 3) stands against the frame's right side, drawn at the
 * frame's own px scale as on Evtim's preview. Two sizes (his art, 2026-12-02): `small`
 * beside the 6x4 board (five cells in view), `large` beside the 6x6 board when Expand
 * is open too (seven cells; that frame grows upwards, so the large reel's box starts
 * EXPAND_HEIGHT higher). Board-local units: the art's box, the window between its
 * rails, the pitch of its cells and where its steel starts and ends (the pointers sit
 * on the rails).
 */
const MULT_GAP = 3; // the frame's ink -> the reel's ink
const FRAME_INK_RIGHT = 1286; // frame.png: its last opaque column
// frame.png's first and last opaque rows (measured by the install script: his frame of 2026-12-02 has no feet
// under its bottom bar, so it ends 16 px higher than the first one did)
// the frame WITHOUT the rows its taller top bar added (FRAME_ART.rise): the reel stands beside that, as it did
const FRAME_BODY = FRAME_ART.body;
export type MultSize = 'small' | 'large';
const multLayout = (size: MultSize) => {
	const art = MULT_ART[size];
	const rise = size === 'large' ? EXPAND_HEIGHT : 0;
	const box = {
		x: FRAME_BOX.x + FRAME_INK_RIGHT / FRAME_UNIT + MULT_GAP,
		// centred on the frame's body, top to bottom
		y: FRAME_BOX.y - rise + ((FRAME_BODY.top + FRAME_BODY.bottom) / FRAME_UNIT + rise - art.height / FRAME_UNIT) / 2,
		width: art.width / FRAME_UNIT,
		height: art.height / FRAME_UNIT,
	};
	return {
		box,
		window: {
			x: box.x + art.window.x / FRAME_UNIT,
			y: box.y + art.window.y / FRAME_UNIT,
			width: art.window.width / FRAME_UNIT,
			height: art.window.height / FRAME_UNIT,
		},
		cells: art.cells,
		pitch: art.window.height / art.cells / FRAME_UNIT,
		steel: { left: box.x + art.steel[0] / FRAME_UNIT, right: box.x + art.steel[1] / FRAME_UNIT },
		/** asset names: phMultPanel / phMultBorder and mult_cell / mult_glow + this */
		suffix: art.suffix,
	};
};
export const MULT_LAYOUTS = { small: multLayout('small'), large: multLayout('large') };
export const MULT_LAYOUT = {
	/** sheet px of the digits -> board units */
	unit: 1 / (FRAME_UNIT * MULT_ART.scale),
	/** frame-art px (the plates, the pointers) -> board units */
	artUnit: 1 / FRAME_UNIT,
	/** how far the stack reaches right of the frame's box while the reel is out (both sizes are one width) */
	reach: MULT_LAYOUTS.small.box.x + MULT_LAYOUTS.small.box.width - (FRAME_BOX.x + FRAME_BOX.width),
};

// How far the steel border covers past the cells, top and bottom (frame.png: steel
// over y 24-59 and 832-865). The board mask reaches this far, so a spinning symbol
// leaves under the steel instead of being cut at the cells' edge.
export const FRAME_COVER = 14;

/**
 * The loot bags stand over the frame's top edge (Evtim's preview), on what carries their names (BAG_LABEL).
 * Board-local units. `width`: the empty bag's width.
 */
const BAG_WIDTH = FRAME_BOX.width * 0.3;
/**
 * The bags' feature names (+2 ROWS, MOVING COLLECT, MULTIPLIER REEL: Evtim's lettering, static/labels) in the
 * base game, laid out as on his mock-up of 2026-12-02 ("revert the reels frame how it was before and do it like
 * the attached"): his own frame, the bags standing on its top bar in front of it as they always did, and each
 * name across the FOOT of its bag, just over the bar. No plate, bar or brush stroke behind the names.
 * Turned down that day, in this order: his riveted plates under the bags, a header row with dark compartments,
 * a second bar laid on the frame's own, the frame redrawn with a taller top bar (with and without purple brush
 * strokes behind the names; `TALL_TOP` in the install script brings that frame back).
 * Board-local units: where the bags stand (`ground`, `centres`) and where a name goes (`text`).
 */
const art = (px: number) => px / FRAME_UNIT;
const frameY = (px: number) => FRAME_BOX.y + art(px);
// the bags' ground line, this far below the frame art's top (12 until Evtim's "move the bags in base game down a
// bit", 2026-12-02): the bags sit a little further into the top bar. Their names keep their place on the bar
const BAG_SINK = 22;
export const BAG_LABEL = {
	ground: FRAME_BOX.y + BAG_SINK,
	centres: [1 / 6, 1 / 2, 5 / 6].map((share) => FRAME_BOX.x + FRAME_BOX.width * share),
	// read off his mock-up (MOVING COLLECT is 150 units long there, +2 ROWS 111): the +2 ROWS lettering is 38 units
	// tall. Then 7 units lower than on the mock-up, so the names lap the top bar's edge ("now they are good, just
	// pull them down a bit")
	text: { y: frameY(FRAME_ART.bar.inkTop) - 7.5, height: 38, maxWidth: FRAME_BOX.width * 0.3 },
};
const BAG_ORDER: readonly BagKey[] = ['cash', 'gem', 'gold'];
const bagLayout = (key: BagKey) => {
	const art = BAG_ART[key];
	const [x0, , x1] = art.bagBox;
	const [width, height] = art.canvas;
	const scale = BAG_WIDTH / (x1 - x0);
	const ground = BAG_LABEL.ground;
	const centre = BAG_LABEL.centres[BAG_ORDER.indexOf(key)];
	return {
		key,
		scale,
		centre,
		// the rig's origin is its canvas centre
		x: centre + (width / 2 - (x0 + x1) / 2) * scale,
		y: ground - (art.groundY - height / 2) * scale,
		width: width * scale,
		height: height * scale,
		/** the top of the loot at level 1-5 */
		tops: art.topY.map((topY) => ground - (art.groundY - topY) * scale),
		/** where a pot symbol flies to: the bag's mouth */
		mouth: { x: centre, y: ground - (art.groundY - art.rimY) * scale },
	};
};
export const BAG_LAYOUT = { cash: bagLayout('cash'), gem: bagLayout('gem'), gold: bagLayout('gold') };
/** the highest any bag's loot reaches (level 5), board-local y: the layout keeps it on screen */
export const BAGS_TOP = Math.min(...Object.values(BAG_LAYOUT).flatMap((bag) => bag.tops));
export const BAG_LEVELS = 5;
/**
 * The spec's "Pots Visual Levels": a bag steps up when it has collected 3, 8, 16 and 30 of its pot
 * symbols. The rigs have five levels with 1 = the empty bag, so: 0-2 items = level 1 (empty), 3-7 =
 * level 2, 8-15 = level 3, 16-29 = level 4, 30 and more = level 5. Purely a picture: whether a pot
 * opens is the math's draw. The count starts again when the bag has opened (and with every page load:
 * the game keeps no state between sessions).
 */
export const BAG_LEVEL_ITEMS = [3, 8, 16, 30] as const;
export const bagLevelFor = (items: number) => 1 + BAG_LEVEL_ITEMS.filter((needed) => items >= needed).length;
/** the top of a bag's loot at `level`, board-local y (the 6x4 frame) */
export const bagTop = (key: BagKey, level: number) => BAG_LAYOUT[key].tops[Math.max(1, Math.min(BAG_LEVELS, level)) - 1];

// initial board, each reel = [top padding, rows 1-4, bottom padding]. Laid out after
// Evtim's preview (preview_2.png). No win and no Collect + Coin pair that would pay.
const s = (name: SymbolName): RawSymbol => ({ name });
export const INITIAL_BOARD: RawSymbol[][] = [
	[s('Q'), s('H2'), s('A'), s('A'), s('Q'), s('H4')],
	[s('H1'), s('K'), s('H3'), s('H5'), s('P2'), s('T')],
	[s('J'), s('H1'), s('T'), s('Q'), s('H3'), s('K')],
	[s('H2'), s('W'), s('T'), s('P1'), s('T'), s('H5')],
	[s('A'), s('J'), s('P3'), s('J'), s('H2'), s('Q')],
	[s('K'), s('H1'), s('K'), s('H4'), s('H4'), s('A')],
];

export const INITIAL_SYMBOL_STATE: SymbolState = 'static';

/**
 * The least time between the press and the first reel starting to stop, on a normal spin (Evtim,
 * 2026-12-01: stop when the response is in, "or maybe implement a minimum of 1 second between spin
 * click and reels start to stop"). Nothing else holds a spin back: 0 = stop the moment the response
 * arrives. Turbo, a STOP press and the free spins' own spins do not wait.
 * Evtim, a third time: "can you do 0.2 for the spin duration before we start to stop reels?": 600 -> 200 ms (the
 * stops' own pace he called fine). The figures below are the 600 ms ones: take 0.4 s off them.
 * Evtim later that day: "The spin duration is again too long": 1000 -> 600 ms here, and the beat between two
 * reels stopping halved (reelPaddingMultiplierNormal 1 -> 0.5). A normal spin, press to the last reel at
 * rest, with the response in by the minimum: about 1.8 s (it was about 2.9 s): 0.6 s minimum, then the six
 * reels stop over 0.9 s (the last one runs 3 x 6 + 6 symbols at 26 symbols a second), then its bounce.
 */
export const MIN_SPIN_MS = 200;
/**
 * Base game: when the Coins on reels 1-5 are worth this much (x bet) or more, reel 6 is waited for: the only
 * reel a Collect can land on there (the spec), so a Collect would pay them (Evtim, 2026-12-01). Not in turbo.
 */
export const COLLECT_ANTICIPATION_X = 5;

// speeds in board units / ms (the shared spinning reel)
const SPIN_OPTIONS_SHARED = {
	reelBounceBackSpeed: 0.15,
	// how many reel lengths of filler each reel adds to the one before it: what sets the beat between two
	// reels stopping (0.5 = three symbols, about 0.12 s at the normal speed; it was 1, and 1.2 before that).
	// Reel length x this must be a whole number of symbols (6 x 0.5 = 3; the 6x6 board's 8 x 0.5 = 4)
	reelPaddingMultiplierNormal: 0.5,
	// the reel that is waited for (the Collect anticipation on the last reel) runs this many reel lengths
	// longer: 8 x 6 symbols, about 1.85 s at the normal speed
	reelPaddingMultiplierAnticipated: 8,
	reelSpinDelay: 90,
};
// Evtim, 2026-12-01: "can you reduce the spin speed a bit": about a fifth slower than the
// first build (it was 5 / 3.2 / 4), so the symbols can be read as they pass
export const SPIN_OPTIONS_DEFAULT = {
	...SPIN_OPTIONS_SHARED,
	reelPreSpinSpeed: 4,
	reelSpinSpeed: 2.6,
	reelSpinSpeedBeforeBounce: 3.2,
	reelBounceSizeMulti: 0.25,
};
export const SPIN_OPTIONS_FAST = {
	...SPIN_OPTIONS_SHARED,
	reelSpinSpeedBeforeBounce: 4,
	reelPreSpinSpeed: 5,
	reelSpinSpeed: 5,
	reelBounceSizeMulti: 0.05,
};

/**
 * Symbol layout. Each symbol is drawn at its own scale (below) and centred in the cell
 * by its `box`: the TILE of a tiled symbol (royals, thieves; a thief's head stands out
 * over his tile), the ink of an object (Wild, Coin, Collect, the pot symbols). The
 * picture is drawn at `sizeRatios` (in SYMBOL_SIZE units) about the cell centre + `offset`.
 * Rigs are built on their static's canvas (1 rig unit = 1 static px), so a static
 * picture and its rig land on the same pixels: no jump when a rig takes over.
 */
// Evtim's preview (preview_2.png) is the size reference (2026-12-01: "increase the
// symbols size ... not like in the preview"). Every symbol's scale was measured off it by
// matching the symbol's own picture against the preview (scores 0.99+), in FRAME-ART px
// per source px: royals 0.40, thieves 0.444-0.463 (one figure here, so their tiles are one
// size), the objects each their own. The first build fitted every tile into 0.82 of the
// cell, which drew the royals 11% and the thieves 15% smaller than he painted them.
// 2026-12-01 (his new royals and Wild): the new tablets are 426 px tall where the old were 441-444,
// so 0.415 draws them exactly as tall as the preview's (177 frame-art px); the new Wild is a tile
// of the same height, so it takes the same figure (the old one was drawn 2% shorter than the royals)
const ROYAL_SCALE = 0.415;
const THIEF_SCALE = 0.455;
const PREVIEW_SCALE: Record<SymbolName, number> = {
	A: ROYAL_SCALE,
	K: ROYAL_SCALE,
	Q: ROYAL_SCALE,
	J: ROYAL_SCALE,
	T: ROYAL_SCALE,
	H1: THIEF_SCALE,
	H2: THIEF_SCALE,
	H3: THIEF_SCALE,
	H4: THIEF_SCALE,
	H5: THIEF_SCALE,
	W: ROYAL_SCALE,
	C: 0.548,
	// his new Collect (2026-12-01, a hexagon on a 440 x 519 canvas). Evtim the same day: "collect symbol needs to
	// be bigger, its fine to spill out on top and bottom": as wide as its cell, 18% taller than it
	X: 0.44,
	P1: 0.551,
	P2: 0.538,
	P3: 0.469,
};

type Art = (typeof SYMBOL_ART)[SymbolName];
/** board units per source px of `name`'s picture */
export const symbolScale = (name: SymbolName) => PREVIEW_SCALE[name] / FRAME_UNIT;
// the picture is centred by its `box` (the tile of a tiled symbol, the ink of an object)
const fit = (name: SymbolName, art: Art) => {
	const [width, height] = art.canvas;
	const [x0, y0, x1, y1] = art.box;
	const k = symbolScale(name);
	return {
		sizeRatios: { width: (width * k) / SYMBOL_SIZE, height: (height * k) / SYMBOL_SIZE },
		offset: { x: (width / 2 - (x0 + x1) / 2) * k, y: (height / 2 - (y0 + y1) / 2) * k },
	};
};

/** the asset key of a symbol's rig (assets.ts) */
export const rigKey = (name: SymbolName) => `phRig${name}`;

/**
 * The theme symbols (the four thieves and the vault) are alive at rest: their rig's `idle` loop
 * plays whenever they stand on the board (Evtim, 2026-12-01: "we dont have idle animations for
 * the theme symbols"). false = they rest as still pictures.
 */
export const REST_IDLE = true;

/**
 * Two switches of 2026-12-01 (Evtim), false = how it was before:
 * - COIN_REVEAL: the Coin spins and lands with its crown and no value; its rig takes the crown off and the
 *   value pops in; on a collect the VALUE flies to the Collect and the coin is left empty. false = the still
 *   coin with its value always on it, the whole coin flying to the Collect.
 * - GRID_OVER_SPINNING: the frame's grid lines are drawn over the symbols of a turning reel, so they pass
 *   behind the frame's rectangles. false = every symbol over the lines.
 */
/** two ways that start on the same cell: the second amount stands this far under the first (WinMarks; the multiplier's flight aims at it) */
export const WIN_LABEL_STACK = SYMBOL_SIZE * 0.36;
export const COIN_REVEAL = true;
/**
 * A Coin KEEPS its value after a Collect has taken it: a copy flies, the figure stays on the coin (Evtim,
 * 2026-12-07: "dont remove the multipliers on the coins, if there is more then one collect, for the second
 * collection the coins are empty"). Every Collect of the spin takes the same values off the same coins.
 * false = the value leaves its coin and the face is empty until the next spin (BoardFx coinsTaken).
 */
export const COIN_KEEPS_VALUE = true;
/**
 * The pot symbols WAIT for their fly (Evtim, 2026-12-03): from their landing until potTrigger sends them to their
 * bags, while the spin's wins are shown first, they play their rigs' `pending` loop, lit over the win shade
 * (ReelSymbol, stateGame.potsPending). false = they rest on their idle and go under the shade like any symbol.
 */
export const POTS_WAIT = true;
/**
 * The game intro's three feature demos (PotDemo) are acted out LARGE: on its turn a pot's demo rises out of its bag's
 * place to almost the screen's width, centred over the intro, plays there, holds, and goes back to its place, where it
 * stays small as before (Evtim, 2026-12-04, portrait: "we need to find a way to increase the size of the presentations
 * of the 3 features, they are not very readable at the moment"; on a phone a demo was ~95 CSS px wide).
 * 'auto' = upright screens, and wide ones (desktop, landscape) LOWER than INTRO_SPOTLIGHT_BELOW CSS px (Evtim,
 * 2026-12-08: "Can we do the same for landscape/desktop when the height is smaller than 700 lets say?"; Stake's
 * desktop frame is 1200x675, its popouts 800x450 and 400x225); 'tall' = upright screens only (as it was until then),
 * 'all' = every layout, 'off' = the demos stay in their places.
 */
export const INTRO_SPOTLIGHT: 'auto' | 'tall' | 'all' | 'off' = 'auto';
export const INTRO_SPOTLIGHT_BELOW = 700;
/**
 * A spin whose ways pay this many times the bet or more, and that is not a big win, throws banknotes up from under
 * the reels as its winners act (Evtim, 2026-12-03; NoteSpray.svelte). 0 = never.
 */
export const NOTE_SPRAY_X = 5;
/**
 * What a spin's ways pay FLIES to the counter under the frame, amount by amount, as the collected coins' values do,
 * and the counter grows as each lands: TOTAL WIN in free spins, WIN in the base game (Evtim, 2026-12-03; WinMarks
 * winMarksFly). false = the amounts fade on their cells; WIN shows the spin's win at once and TOTAL WIN changes at
 * the spin's end, as it was.
 */
export const WAYS_FLY_TO_TOTAL = true;
/**
 * Where the free spins counter is (Evtim, 2026-12-03: "I want the free spins counter for the free spins left
 * embedded in the spin button"): 'button' = the spins LEFT inside the generic bar's Spin, and TOTAL WIN alone
 * and centred on the frame's bottom steel; 'frame' = how it was, FREE SPINS n / total on the steel's left half
 * and TOTAL WIN on its right; 'both'. A replay has no bar, so it always shows the frame's line.
 */
export const FS_COUNTER: 'button' | 'frame' | 'both' = 'button';
/**
 * Free spins on a WIDE screen (desktop, phone landscape): where the logo stands. 'top' = the one-row logo over the
 * frame, the board as large as the screen lets it and centred (Evtim, 2026-12-08, with a screenshot of exactly that:
 * "I dont like these arrangements in desktop and phone landscape. We should show the one line logo on top of reels,
 * then try to fill in the empty space with the reels board and center it"); 'side' = the two-row logo left of the
 * frame (his ask of 2026-12-03, reversed on 2026-12-08). Tablet and upright screens: always over the frame.
 */
export const FS_LOGO_WIDE: 'side' | 'top' = 'top';
/**
 * Free spins on a WIDE screen: how far TOTAL WIN's brush stroke is pulled up onto the frame's bottom steel, board
 * units (Evtim, 2026-12-08: "We can put the total win counter and its background just a touch on the bottom part of
 * the reels frame"). The stroke is 70 units tall (stateGame TOTAL_BELOW) and the steel bar 17; 0 = under the frame
 * as it was. The base game's WIN and the upright screens keep their place.
 */
export const TOTAL_ON_FRAME = 24;
/**
 * The win counters: TOTAL WIN in free spins (Evtim, 2026-12-03: "I dont like the total counter, maybe we should put
 * it below the reels, make it bigger, implement some background behind it - maybe the purple brush effect
 * background which we have in the game intro") and, the same day, the base game's WIN ("the win amount which is on
 * top of the reels frame (bottom part) needs to have purple background similiar to total win and be below the
 * reels frame"). 'below' = under the frame, larger, on the intro's purple brush stroke (the stage keeps room for
 * it there in both games: stateGame TOTAL_BELOW); 'frame' = how it was, small on the frame's bottom steel.
 */
export const TOTAL_WIN_PLACE: 'below' | 'frame' = 'below';
export const GRID_OVER_SPINNING = true;

type RigAnimation = 'land' | 'win' | 'idle' | 'pending';
const symbolInfo = (name: SymbolName) => {
	const art: Art = SYMBOL_ART[name];
	const layout = fit(name, art);
	const still = { type: 'sprite' as const, assetKey: art.file, ...layout };
	const animations: Record<string, number> = 'animations' in art ? art.animations : {};
	const rig = (animationName: RigAnimation) =>
		animationName in animations
			? { type: 'spine' as const, assetKey: rigKey(name), animationName, ...layout }
			: still;
	// the Coin rests on its EMPTY face, the value written over it by the game (CoinValue); it spins and lands with
	// its crown, and its landing rig takes the crown off (Evtim, 2026-12-01: "land without the coin value, then the
	// crown animates ... and reveals the coin amount")
	const blank = COIN_REVEAL && 'blank' in art ? { ...still, assetKey: art.blank } : undefined;
	// the Coin's rig plays only with its reveal
	const coinStill = name === 'C' && !COIN_REVEAL;
	const rest = blank ?? (REST_IDLE ? rig('idle') : still);
	// while its reel spins a symbol is its picture smeared along the travel (the install script's
	// second sheet); the Wild, the Coin and the Collect have none and stay sharp, so they can be
	// picked out of a spinning reel (Evtim, 2026-12-01)
	const blur = 'blur' in art ? art.blur : undefined;
	const spinning = blur
		? {
				type: 'sprite' as const,
				assetKey: blur.file,
				sizeRatios: { width: layout.sizeRatios.width, height: (layout.sizeRatios.height * blur.canvas[1]) / art.canvas[1] },
				offset: layout.offset,
			}
		: still;
	return {
		static: rest,
		// a spinning strip is pictures: a rig per passing cell would cost and be seen by nobody
		spin: spinning,
		// thieves, the vault and the Coin have a landing; the royals land still
		land: coinStill ? still : rig('land'),
		win: coinStill ? still : rig('win'),
		postWinStatic: rest,
		// a pot symbol that waits for its fly to its bag while the spin's wins are shown first (ReelSymbol):
		// its rig's `pending` loop; no other symbol has one
		pending: 'pending' in animations ? rig('pending') : rest,
	};
};

export const SYMBOL_NAMES = Object.keys(SYMBOL_ART) as SymbolName[];
export const SYMBOL_INFO_MAP = Object.fromEntries(
	SYMBOL_NAMES.map((name) => [name, symbolInfo(name)]),
) as Record<SymbolName, ReturnType<typeof symbolInfo>>;
export type SymbolInfo = ReturnType<typeof symbolInfo>[keyof ReturnType<typeof symbolInfo>];

// Pitch ladders: ONE file replayed at a rising Howler rate (soundOnce `rate`),
// never numbered files.
/** the reel stop, one step per column left to right */
export const REEL_LAND_RATES = [1.0, 1.04, 1.08, 1.12, 1.16, 1.2] as const;
/** each winning way as it lights up, and each Coin value a Collect takes: a semitone per step */
export const WAY_RATES = [1.0, 1.06, 1.12, 1.19, 1.26, 1.33, 1.41, 1.5] as const;
export const COIN_TAKE_RATES = [1.0, 1.06, 1.12, 1.19, 1.26, 1.33, 1.41, 1.5] as const;
/**
 * The win sound plays ONCE PER WINNING WAY, as that way lights up, each a step higher than the one before
 * (Evtim, 2026-12-07: "play it the amount of ways wins we have, so once per symbol"): three ways = three hits,
 * one way = one. For an hour that day every way had three hits (his "try to play it three times"; first 95 ms
 * apart, which ran into one sound, then 220 ms apart): WAY_HITS 3 brings that back. The sound's loud part lasts
 * 140 ms, so hits closer than WAY_HIT_GAP_MS are not heard apart.
 */
export const WAY_HITS = 1;
export const WAY_HIT_GAP_MS = 220;
/** in turbo the hits come closer, but never closer than this (still apart) */
export const WAY_HIT_GAP_MIN_MS = 160;
/** a Collect's amount standing on it, counted (no multiplier): the count's end bell, this much higher */
export const COLLECTED_RATE = 1.12;
/** an amount multiplied by the multiplier reel: the reel's own stop sound, this much higher */
export const MULTIPLIED_RATE = 1.26;
/** the slam: the heavier hit is lower. The popup's plate, its main words, a lighter arrival (the multiplier reel) */
export const SLAM_RATES = { plate: 1.0, words: 0.88, light: 1.14 } as const;
/** the big win title's slam: BIG, then a step higher as it climbs to MEGA and to EPIC */
export const WIN_TITLE_RATES = { big: 1.0, mega: 1.06, epic: 1.12 } as const;
export const ladderRate = (rates: readonly number[], step: number) =>
	rates[Math.max(0, Math.min(step, rates.length - 1))];
